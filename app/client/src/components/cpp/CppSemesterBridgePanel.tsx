import React, { useEffect, useMemo, useState } from 'react';
import {
  BookmarkPlus,
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Code2,
  Eye,
  EyeOff,
  Lightbulb,
  Loader2,
  Lock,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  XCircle,
} from 'lucide-react';
import { CPP_SEMESTER_BRIDGE_PROBLEMS } from '../../data/cppSemesterBridgeData';
import {
  CPP_CURATED_EXAM_SETS,
  type CppCuratedExamProblem,
  type CppCuratedExamSet,
} from '../../data/cppExamSetsData';
import { runCodeRemote } from '../../services/aiClient';
import type { CodeRunResponse, MistakeItem } from '../../types';
import {
  ExamAttemptRecord,
  buildMistakeItemFromTopic,
  loadExamAttemptHistory,
  recordExamAttempt,
} from '../../utils/examWeaknessStorage';
import { ExamWeaknessStrip } from '../ExamWeaknessStrip';
import { InlineMathText } from '../MarkdownRenderer';
import {
  CppBridgeExamState,
  loadCppBridgeExamState,
  saveCppBridgeExamState,
} from '../../utils/mathStudioStorage';

function fmtClock(msLeft: number): string {
  const s = Math.max(0, Math.floor(msLeft / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

type PanelMode = 'curated_exams' | 'bridge';

interface CuratedExamSession {
  active: boolean;
  submitted: boolean;
  examSetId: string;
  deadlineMs: number;
  drafts: Record<string, string>;
  rubricChecks: Record<string, boolean[]>;
  submittedAt?: string;
}

const CURATED_LS_KEY = 'scholaros_cpp_curated_exams_v1';

interface CuratedPersist {
  activeSession: CuratedExamSession | null;
  draftsByProblem: Record<string, string>;
  rubricsByProblem: Record<string, boolean[]>;
}

function loadCuratedPersist(): CuratedPersist {
  try {
    const raw = window.localStorage.getItem(CURATED_LS_KEY);
    if (!raw) return { activeSession: null, draftsByProblem: {}, rubricsByProblem: {} };
    const parsed = JSON.parse(raw) as Partial<CuratedPersist>;
    return {
      activeSession: parsed.activeSession ?? null,
      draftsByProblem: parsed.draftsByProblem ?? {},
      rubricsByProblem: parsed.rubricsByProblem ?? {},
    };
  } catch {
    return { activeSession: null, draftsByProblem: {}, rubricsByProblem: {} };
  }
}

function saveCuratedPersist(state: CuratedPersist): void {
  try {
    window.localStorage.setItem(CURATED_LS_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors safely
  }
}

function calcCuratedSetScore(set: CppCuratedExamSet, rubrics: Record<string, boolean[]>): number {
  let sum = 0;
  for (const p of set.problems) {
    const checks = rubrics[p.id] ?? [];
    p.rubric.forEach((r, idx) => {
      if (checks[idx]) sum += r.points;
    });
  }
  return sum;
}

export interface CppSemesterBridgePanelProps {
  initialProblemId?: string | null;
  onConsumeInitialProblemId?: () => void;
  initialMode?: PanelMode | null;
  initialExamSetId?: string | null;
  onConsumeInitialExam?: () => void;
  onAskTutor?: (prompt: string) => void;
  onSaveMistake?: (item: MistakeItem) => void;
}

export const CppSemesterBridgePanel: React.FC<CppSemesterBridgePanelProps> = ({
  initialProblemId,
  onConsumeInitialProblemId,
  initialMode = null,
  initialExamSetId = null,
  onConsumeInitialExam,
  onAskTutor,
  onSaveMistake,
}) => {
  const [attemptRecords, setAttemptRecords] = useState<ExamAttemptRecord[]>(() =>
    loadExamAttemptHistory()
  );
  const [savedPitfallIds, setSavedPitfallIds] = useState<string[]>([]);
  const [panelMode, setPanelMode] = useState<PanelMode>(() =>
    initialProblemId ? 'bridge' : 'curated_exams'
  );

  // ---- MODE A: 4 Curated Array-Prioritized C++17 Exams ----
  const [curatedState, setCuratedState] = useState<CuratedPersist>(() => loadCuratedPersist());
  const [selectedSetId, setSelectedSetId] = useState<string>(() => {
    const init = loadCuratedPersist();
    if (init.activeSession?.active && !init.activeSession.submitted) {
      return init.activeSession.examSetId;
    }
    return CPP_CURATED_EXAM_SETS[0].id;
  });
  const [selectedCuratedProbId, setSelectedCuratedProbId] = useState<string>(
    CPP_CURATED_EXAM_SETS[0].problems[0].id
  );

  // ---- MODE B: 22 Legacy Bridge Problems (N01–N20 + P01/P02) ----
  const [selectedBridgeId, setSelectedBridgeId] = useState(
    initialProblemId && CPP_SEMESTER_BRIDGE_PROBLEMS.some((p) => p.id === initialProblemId)
      ? initialProblemId
      : CPP_SEMESTER_BRIDGE_PROBLEMS[0].id
  );
  const [bridgeDrafts, setBridgeDrafts] = useState<Record<string, string>>({});
  const [bridgeExam, setBridgeExam] = useState<CppBridgeExamState | null>(() =>
    loadCppBridgeExamState()
  );
  const [bridgeExamPack, setBridgeExamPack] = useState<'p01_p02' | 'p01_n15_n16'>('p01_p02');

  // ---- Shared interactive states ----
  const [hintCount, setHintCount] = useState<Record<string, number>>({});
  const [showSolution, setShowSolution] = useState<Record<string, boolean>>({});
  const [runResult, setRunResult] = useState<Record<string, CodeRunResponse>>({});
  const [runningId, setRunningId] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!initialProblemId) return;
    if (CPP_SEMESTER_BRIDGE_PROBLEMS.some((p) => p.id === initialProblemId)) {
      setPanelMode('bridge');
      setSelectedBridgeId(initialProblemId);
    }
    onConsumeInitialProblemId?.();
  }, [initialProblemId, onConsumeInitialProblemId]);

  useEffect(() => {
    saveCuratedPersist(curatedState);
  }, [curatedState]);

  useEffect(() => {
    saveCppBridgeExamState(bridgeExam);
  }, [bridgeExam]);

  const activeCuratedSet: CppCuratedExamSet = useMemo(
    () => CPP_CURATED_EXAM_SETS.find((s) => s.id === selectedSetId) || CPP_CURATED_EXAM_SETS[0],
    [selectedSetId]
  );

  useEffect(() => {
    if (!activeCuratedSet.problems.some((p) => p.id === selectedCuratedProbId)) {
      setSelectedCuratedProbId(activeCuratedSet.problems[0].id);
    }
  }, [activeCuratedSet, selectedCuratedProbId]);

  const activeCuratedProb: CppCuratedExamProblem = useMemo(
    () =>
      activeCuratedSet.problems.find((p) => p.id === selectedCuratedProbId) ||
      activeCuratedSet.problems[0],
    [activeCuratedSet, selectedCuratedProbId]
  );

  const curatedLocked = Boolean(
    curatedState.activeSession?.active && !curatedState.activeSession.submitted
  );
  const bridgeLocked = Boolean(bridgeExam?.active && !bridgeExam.submitted);

  useEffect(() => {
    if (!initialMode && !initialExamSetId) return;
    if (initialMode === 'bridge') {
      setPanelMode('bridge');
    } else if (initialExamSetId) {
      setPanelMode('curated_exams');
      const target = CPP_CURATED_EXAM_SETS.find((s) => s.id === initialExamSetId);
      if (target && !curatedLocked) {
        setSelectedSetId(target.id);
        setSelectedCuratedProbId(target.problems[0].id);
      }
    } else if (initialMode === 'curated_exams') {
      setPanelMode('curated_exams');
    }
    onConsumeInitialExam?.();
  }, [initialMode, initialExamSetId, curatedLocked, onConsumeInitialExam]);

  // Live countdown timer for whichever exam is active
  useEffect(() => {
    if (!curatedLocked && !bridgeLocked) return;
    const id = window.setInterval(() => {
      const t = Date.now();
      setNowMs(t);
      if (curatedLocked && curatedState.activeSession && t >= curatedState.activeSession.deadlineMs) {
        setCuratedState((prev) =>
          prev.activeSession
            ? {
                ...prev,
                activeSession: {
                  ...prev.activeSession,
                  active: false,
                  submitted: true,
                  submittedAt: new Date().toISOString(),
                },
              }
            : prev
        );
      }
      if (bridgeLocked && bridgeExam && t >= bridgeExam.deadlineMs) {
        setBridgeExam((prev) =>
          prev
            ? { ...prev, active: false, submitted: true, submittedAt: new Date().toISOString() }
            : null
        );
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [curatedLocked, bridgeLocked, curatedState.activeSession, bridgeExam]);

  const curatedMsLeft =
    curatedLocked && curatedState.activeSession
      ? curatedState.activeSession.deadlineMs - nowMs
      : 0;
  const curatedTimerTone =
    curatedMsLeft <= 5 * 60 * 1000
      ? 'bg-rose-100 dark:bg-rose-950/60 border-rose-300 dark:border-rose-800 text-rose-900 dark:text-rose-200'
      : curatedMsLeft <= 10 * 60 * 1000
        ? 'bg-amber-100 dark:bg-amber-950/60 border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200'
        : 'bg-indigo-50 dark:bg-indigo-950/50 border-indigo-300 dark:border-indigo-800 text-indigo-900 dark:text-indigo-200';

  async function handleRunCode(
    problemId: string,
    code: string,
    testCases: Array<{ label?: string; input: string; expectedOutput: string }>
  ) {
    setRunningId(problemId);
    try {
      const res = await runCodeRemote({
        language: 'cpp',
        code,
        mode: 'tests',
        testCases: testCases.map((tc, idx) => ({
          label: tc.label || `Test #${idx + 1}`,
          input: tc.input,
          expectedOutput: tc.expectedOutput,
        })),
      });
      setRunResult((prev) => ({ ...prev, [problemId]: res }));
    } catch (err) {
      const fallback: CodeRunResponse = {
        language: 'cpp',
        compiled: false,
        status: 'RE',
        timeMs: 0,
        passed: 0,
        total: testCases.length,
        testResults: [],
        stderr:
          err instanceof Error
            ? err.message
            : 'Chưa kết nối được trình biên dịch C++ (bản APK/web tĩnh không có g++ server). Anh vẫn có thể kiểm tra bằng rubric & lời giải mẫu!',
      };
      setRunResult((prev) => ({ ...prev, [problemId]: fallback }));
    } finally {
      setRunningId(null);
    }
  }

  function renderRunResultCard(problemId: string) {
    const res = runResult[problemId];
    if (!res) return null;
    const isAc = res.status === 'AC';
    const isCe = res.status === 'CE';
    const isTle = res.status === 'TLE';
    const isOffline = res.status === 'RE' && (!res.testResults || res.testResults.length === 0);
    const passed = res.passed ?? (res.testResults?.filter((r) => r.status === 'AC').length ?? 0);
    const total = res.total ?? (res.testResults?.length ?? 0);
    const tone = isAc
      ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/60 dark:bg-emerald-950/25 text-emerald-900 dark:text-emerald-200'
      : isCe || isTle
        ? 'border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/25 text-amber-950 dark:text-amber-200'
        : 'border-rose-300 dark:border-rose-800 bg-rose-50/60 dark:bg-rose-950/25 text-rose-900 dark:text-rose-200';
    return (
      <div className={`rounded-xl border p-3 text-xs space-y-2 ${tone}`}>
        <div className="flex flex-wrap items-center justify-between gap-2 font-semibold">
          <span className="inline-flex items-center gap-1.5">
            {isAc ? <CheckCircle2 className="w-4 h-4" /> : isOffline ? <AlertCircle className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
            {isAc
              ? `AC — Đạt ${passed}/${total} test case!`
              : isCe
                ? 'CE — Lỗi biên dịch C++17'
                : isTle
                  ? 'TLE — Chạy quá thời gian'
                  : isOffline
                    ? 'Chưa kết nối được trình chấm C++ trực tiếp trên thiết bị này'
                    : `WA — Đạt ${passed}/${total} test case`}
          </span>
          {res.timeMs > 0 && <span className="font-mono text-[10px] opacity-80">{res.timeMs} ms</span>}
        </div>
        {(res.compileError || res.stderr) && (
          <pre className="m-0 p-2 rounded-lg bg-[#1C1917] text-amber-100 font-mono text-[11px] overflow-x-auto whitespace-pre-wrap">
            {(res.compileError || res.stderr || '').slice(0, 800)}
          </pre>
        )}
        {res.testResults && res.testResults.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse font-mono text-[11px]">
              <thead>
                <tr className="opacity-80">
                  <th className="py-1 pr-2">Test</th>
                  <th className="py-1 pr-2">Kết quả</th>
                  <th className="py-1">Ghi chú</th>
                </tr>
              </thead>
              <tbody>
                {res.testResults.map((r, i) => (
                  <tr key={i} className="border-t border-current/15">
                    <td className="py-1 pr-2">{r.label || `#${i + 1}`}</td>
                    <td className="py-1 pr-2 font-semibold">{r.status === 'AC' ? 'PASS' : r.status}</td>
                    <td className="py-1 truncate max-w-[260px]">
                      {r.status === 'AC'
                        ? 'Khớp hoàn toàn'
                        : `Nhận: ${(r.actualOutput || '').replace(/\n/g, ' ↵ ').slice(0, 80)}`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
  }

  // ---- Render Mode A: 4 Curated Array-focused C++17 Exams ----
  const curatedCodeValue = curatedLocked
    ? (curatedState.activeSession?.drafts[activeCuratedProb.id] ??
      curatedState.draftsByProblem[activeCuratedProb.id] ??
      activeCuratedProb.starterCode)
    : (curatedState.draftsByProblem[activeCuratedProb.id] ?? activeCuratedProb.starterCode);

  const updateCuratedCode = (val: string) => {
    setCuratedState((prev) => ({
      ...prev,
      draftsByProblem: { ...prev.draftsByProblem, [activeCuratedProb.id]: val },
      activeSession:
        prev.activeSession && prev.activeSession.active
          ? {
              ...prev.activeSession,
              drafts: { ...prev.activeSession.drafts, [activeCuratedProb.id]: val },
            }
          : prev.activeSession,
    }));
  };

  const toggleCuratedRubric = (probId: string, idx: number, total: number) => {
    setCuratedState((prev) => {
      const cur = prev.rubricsByProblem[probId] ?? Array.from({ length: total }, () => false);
      const nextArr = [...cur];
      nextArr[idx] = !nextArr[idx];
      return {
        ...prev,
        rubricsByProblem: { ...prev.rubricsByProblem, [probId]: nextArr },
      };
    });
  };

  const startCuratedExam = () => {
    const start = Date.now();
    setNowMs(start);
    setShowSolution({});
    setCuratedState((prev) => ({
      ...prev,
      activeSession: {
        active: true,
        submitted: false,
        examSetId: activeCuratedSet.id,
        deadlineMs: start + activeCuratedSet.durationMinutes * 60 * 1000,
        drafts: {},
        rubricChecks: {},
      },
    }));
  };

  // ---- Render Mode B helpers (Legacy 22 Bridge Problems) ----
  const allowedBridgeIds = useMemo(() => {
    if (!bridgeLocked || !bridgeExam) return null;
    return bridgeExam.packId === 'p01_p02' ? ['cpp-p01', 'cpp-p02'] : ['cpp-p01', 'cpp-n15', 'cpp-n16'];
  }, [bridgeLocked, bridgeExam]);

  const visibleBridgeProblems = useMemo(() => {
    if (!allowedBridgeIds) return CPP_SEMESTER_BRIDGE_PROBLEMS;
    return CPP_SEMESTER_BRIDGE_PROBLEMS.filter((p) => allowedBridgeIds.includes(p.id));
  }, [allowedBridgeIds]);

  const activeBridgeProblem =
    visibleBridgeProblems.find((p) => p.id === selectedBridgeId) || visibleBridgeProblems[0];

  const bridgeCodeValue = bridgeLocked
    ? (bridgeExam?.drafts[activeBridgeProblem.id] ?? activeBridgeProblem.starterCode)
    : (bridgeDrafts[activeBridgeProblem.id] ?? activeBridgeProblem.starterCode);

  function updateBridgeCode(val: string) {
    if (bridgeLocked) {
      setBridgeExam((prev) =>
        prev ? { ...prev, drafts: { ...prev.drafts, [activeBridgeProblem.id]: val } } : null
      );
    } else {
      setBridgeDrafts((prev) => ({ ...prev, [activeBridgeProblem.id]: val }));
    }
  }

  function startBridge60MinExam() {
    const start = Date.now();
    setSelectedBridgeId('cpp-p01');
    setShowSolution({});
    setNowMs(start);
    setBridgeExam({
      active: true,
      packId: bridgeExamPack,
      startedAt: new Date(start).toISOString(),
      deadlineMs: start + 60 * 60 * 1000,
      drafts: {},
      submitted: false,
    });
  }

  const curatedShownHints = curatedLocked ? 0 : (hintCount[activeCuratedProb.id] ?? 0);
  const curatedSolVisible = !curatedLocked && Boolean(showSolution[activeCuratedProb.id]);
  const bridgeShownHints = bridgeLocked ? 0 : (hintCount[activeBridgeProblem.id] ?? 0);
  const bridgeSolVisible = !bridgeLocked && Boolean(showSolution[activeBridgeProblem.id]);

  return (
    <section
      aria-label="Bộ đề thi C++17 (ưu tiên Mảng 1D/2D) & Cầu nối N01–N20"
      className="rounded-2xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] p-4 sm:p-6 space-y-4 min-w-0 max-w-full"
    >
      {/* Top 2-Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#EFECE6] dark:border-[#2A2824]">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={bridgeLocked}
            onClick={() => setPanelMode('curated_exams')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold cursor-pointer disabled:opacity-40 ${
              panelMode === 'curated_exams'
                ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-900 dark:text-indigo-200'
                : 'border-[#E6E2DA] dark:border-[#2D2B28] text-[#6B655E] dark:text-[#9B958C]'
            }`}
          >
            <Trophy className="w-3.5 h-3.5" />
            <span>Đề thi C++17 (4 đề · Ưu tiên Mảng)</span>
          </button>
          <button
            type="button"
            disabled={curatedLocked}
            onClick={() => setPanelMode('bridge')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold cursor-pointer disabled:opacity-40 ${
              panelMode === 'bridge'
                ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-900 dark:text-indigo-200'
                : 'border-[#E6E2DA] dark:border-[#2D2B28] text-[#6B655E] dark:text-[#9B958C]'
            }`}
          >
            <Code2 className="w-3.5 h-3.5" />
            <span>22 bài Cầu nối (N01–N20 &amp; P01/P02)</span>
          </button>
        </div>
      </div>

      {/* ==================== MODE A: 4 CURATED ARRAY-PRIORITIZED EXAMS ==================== */}
      {panelMode === 'curated_exams' && (
        <div className="space-y-4">
          <ExamWeaknessStrip
            subjectCode="CS101"
            domain="it"
            records={attemptRecords}
            onSaveMistake={onSaveMistake}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            {CPP_CURATED_EXAM_SETS.map((set) => {
              const selected = set.id === activeCuratedSet.id;
              const score = calcCuratedSetScore(set, curatedState.rubricsByProblem);
              const disabled = curatedLocked && !selected;
              return (
                <button
                  key={set.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => {
                    if (disabled) return;
                    setSelectedSetId(set.id);
                    setSelectedCuratedProbId(set.problems[0].id);
                  }}
                  className={`text-left rounded-xl border p-3 space-y-1 cursor-pointer transition-colors disabled:opacity-40 disabled:cursor-not-allowed min-w-0 ${
                    selected
                      ? 'border-indigo-600 bg-indigo-50/80 dark:bg-indigo-950/40'
                      : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6]/60 dark:bg-[#141312] hover:border-indigo-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-semibold text-[11px] text-[#1C1917] dark:text-[#F2EFE9] truncate">
                      {set.code} · {set.durationMinutes}p
                    </span>
                    <span className="text-[10px] font-mono tabular-nums text-emerald-700 dark:text-emerald-400 shrink-0">
                      {score.toFixed(1).replace('.', ',')}/10
                    </span>
                  </div>
                  <p className="text-[11px] font-medium text-[#292524] dark:text-[#E5E0D8] line-clamp-1">
                    {set.title.replace(/^Đề \d+ · /, '')}
                  </p>
                  <p className="text-[10px] text-[#6B655E] dark:text-[#9B958C]">
                    {set.levelBadge} · {set.problems.length} bài
                  </p>
                </button>
              );
            })}
          </div>

          <div className="rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5 min-w-0">
              <p className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                {activeCuratedSet.title} ({activeCuratedSet.durationMinutes} phút · 10,0đ)
              </p>
              <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C]">
                {activeCuratedSet.focusSummary}
              </p>
            </div>
            {curatedLocked && curatedState.activeSession ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold tabular-nums ${curatedTimerTone}`}>
                  <Lock className="w-3.5 h-3.5" /> Còn {fmtClock(curatedMsLeft)}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const missedTopics = activeCuratedSet.problems.flatMap((p) => {
                      const checks = curatedState.rubricsByProblem[p.id] ?? [];
                      return p.rubric.some((_, idx) => !checks[idx])
                        ? [{ topic: p.arrayFocusTag, detail: `${p.title}: ${p.pitfall}` }]
                        : [];
                    });
                    const score = calcCuratedSetScore(activeCuratedSet, curatedState.rubricsByProblem);
                    setAttemptRecords(
                      recordExamAttempt({
                        subjectCode: 'CS101',
                        examId: activeCuratedSet.id,
                        examLabel: activeCuratedSet.code,
                        score,
                        maxScore: 10,
                        submittedAt: new Date().toISOString(),
                        missedTopics,
                      })
                    );
                    setCuratedState((prev) =>
                      prev.activeSession
                        ? {
                            ...prev,
                            activeSession: {
                              ...prev.activeSession,
                              active: false,
                              submitted: true,
                              submittedAt: new Date().toISOString(),
                            },
                          }
                        : prev
                    );
                  }}
                  className="px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                >
                  Nộp bài &amp; Mở lời giải
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={startCuratedExam}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-semibold cursor-pointer"
              >
                <Clock className="w-3.5 h-3.5" /> Bắt đầu thi thử {activeCuratedSet.durationMinutes}p
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-4 space-y-2">
              {activeCuratedSet.problems.map((p) => {
                const checks = curatedState.rubricsByProblem[p.id] ?? [];
                const pScore = p.rubric.reduce((s, r, i) => s + (checks[i] ? r.points : 0), 0);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSelectedCuratedProbId(p.id)}
                    className={`w-full text-left p-3 rounded-xl border text-xs cursor-pointer transition-colors space-y-1 ${
                      p.id === activeCuratedProb.id
                        ? 'border-indigo-500 bg-indigo-50/80 dark:bg-indigo-950/40'
                        : 'border-[#E6E2DA] dark:border-[#2D2B28] hover:bg-[#FAF9F6] dark:hover:bg-[#24221F]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#1C1917] dark:text-[#F2EFE9]">{p.label}</span>
                      <span className="text-[10px] font-mono text-emerald-700 dark:text-emerald-400">
                        {pScore.toFixed(1).replace('.', ',')}/{p.points}đ
                      </span>
                    </div>
                    <p className="text-[11px] text-[#44403C] dark:text-[#D6D3CD] line-clamp-2">{p.title}</p>
                    <span className="inline-block px-2 py-0.5 rounded bg-[#EFECE6] dark:bg-[#2A2824] text-[10px] font-medium">
                      {p.arrayFocusTag} · {p.testCases.length} test
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-8 space-y-3 min-w-0">
              <div className="rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] p-4 space-y-2.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold flex items-center gap-1.5 text-[#1C1917] dark:text-[#F2EFE9]">
                    <Code2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                    <span>{activeCuratedProb.label}: {activeCuratedProb.title}</span>
                  </h3>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-100 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-200">
                    {activeCuratedProb.complexity}
                  </span>
                </div>
                <div className="text-[#292524] dark:text-[#E5E0D8] leading-relaxed">
                  <InlineMathText text={activeCuratedProb.statement} />
                </div>
                <p className="text-[11px] text-[#57534E] dark:text-[#C7C2BA]">
                  <strong>Input:</strong> {activeCuratedProb.inputFormat} · <strong>Output:</strong> {activeCuratedProb.outputFormat}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 font-mono text-[11px]">
                  <div className="p-2 rounded bg-[#FFFFFF] dark:bg-[#1C1B19] border border-[#E6E2DA] dark:border-[#2D2B28] overflow-x-auto">
                    <span className="text-[10px] text-[#6B655E] block font-sans">Ví dụ Input</span>
                    <pre className="whitespace-pre-wrap">{activeCuratedProb.sampleInput}</pre>
                  </div>
                  <div className="p-2 rounded bg-[#FFFFFF] dark:bg-[#1C1B19] border border-[#E6E2DA] dark:border-[#2D2B28] overflow-x-auto">
                    <span className="text-[10px] text-[#6B655E] block font-sans">Ví dụ Output</span>
                    <pre className="whitespace-pre-wrap">{activeCuratedProb.sampleOutput}</pre>
                  </div>
                </div>
                {!curatedLocked && (
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                    <p className="text-[11px] text-rose-700 dark:text-rose-300 flex-1 min-w-0">
                      <strong>Bẫy hay mất điểm:</strong> {activeCuratedProb.pitfall}
                    </p>
                    {onSaveMistake && (
                      <button
                        type="button"
                        disabled={savedPitfallIds.includes(activeCuratedProb.id)}
                        onClick={() => {
                          if (savedPitfallIds.includes(activeCuratedProb.id)) return;
                          onSaveMistake(
                            buildMistakeItemFromTopic({
                              domain: 'it',
                              topic: `CS101 · ${activeCuratedProb.arrayFocusTag}`,
                              question: `${activeCuratedProb.label}: ${activeCuratedProb.title}`,
                              correction: activeCuratedProb.pitfall,
                              explanation: `Độ phức tạp chuẩn: ${activeCuratedProb.complexity}. ${activeCuratedProb.pitfall}`,
                            })
                          );
                          setSavedPitfallIds((prev) => [...prev, activeCuratedProb.id]);
                        }}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                          savedPitfallIds.includes(activeCuratedProb.id)
                            ? 'border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/35 text-emerald-700 dark:text-emerald-300 cursor-default'
                            : 'border-rose-300 dark:border-rose-700/70 bg-rose-50 dark:bg-rose-950/35 text-rose-800 dark:text-rose-200 hover:bg-rose-100 dark:hover:bg-rose-950/55 cursor-pointer'
                        }`}
                      >
                        {savedPitfallIds.includes(activeCuratedProb.id) ? (
                          <Check className="w-3 h-3" />
                        ) : (
                          <BookmarkPlus className="w-3 h-3" />
                        )}
                        <span>
                          {savedPitfallIds.includes(activeCuratedProb.id)
                            ? 'Đã lưu SM-2'
                            : 'Lưu bẫy → SM-2'}
                        </span>
                      </button>
                    )}
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-[#57534E] dark:text-[#C7C2BA]">Code C++17 (tự lưu cục bộ):</span>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={runningId === activeCuratedProb.id}
                      onClick={() =>
                        handleRunCode(activeCuratedProb.id, curatedCodeValue, activeCuratedProb.testCases)
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                    >
                      {runningId === activeCuratedProb.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Play className="w-3.5 h-3.5" />
                      )}
                      <span>Chạy &amp; Chấm {activeCuratedProb.testCases.length} test</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => updateCuratedCode(activeCuratedProb.starterCode)}
                      className="inline-flex items-center gap-1 text-[11px] text-[#6B655E] cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" /> Khung gốc
                    </button>
                  </div>
                </div>
                <textarea
                  value={curatedCodeValue}
                  onChange={(e) => updateCuratedCode(e.target.value)}
                  rows={10}
                  spellCheck={false}
                  className="w-full p-3 rounded-xl border border-[#D8D3C8] dark:border-[#34322E] bg-[#1C1917] text-[#FAF9F6] font-mono text-xs leading-relaxed"
                />
                {renderRunResultCard(activeCuratedProb.id)}
              </div>

              {!curatedLocked && (
                <div className="space-y-2.5 text-xs">
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={curatedShownHints >= activeCuratedProb.hints.length}
                      onClick={() =>
                        setHintCount((prev) => ({
                          ...prev,
                          [activeCuratedProb.id]: Math.min(
                            activeCuratedProb.hints.length,
                            (prev[activeCuratedProb.id] ?? 0) + 1
                          ),
                        }))
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-indigo-300 dark:border-indigo-700 cursor-pointer disabled:opacity-40"
                    >
                      <Lightbulb className="w-3.5 h-3.5" /> Mở gợi ý ({curatedShownHints}/{activeCuratedProb.hints.length})
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setShowSolution((prev) => ({
                          ...prev,
                          [activeCuratedProb.id]: !prev[activeCuratedProb.id],
                        }))
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] cursor-pointer"
                    >
                      {curatedSolVisible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      <span>{curatedSolVisible ? 'Ẩn lời giải mẫu' : 'Xem lời giải C++17 (đã kiểm g++)'}</span>
                    </button>
                    {onAskTutor && (
                      <button
                        type="button"
                        onClick={() =>
                          onAskTutor(
                            `Kiểm tra giúp anh bài C++17 **${activeCuratedSet.code} · ${activeCuratedProb.label} — ${activeCuratedProb.title}**:\n${activeCuratedProb.statement}\nCode hiện tại:\n\`\`\`cpp\n${curatedCodeValue}\n\`\`\``
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-300 cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" /> Hỏi Em soát lỗi
                      </button>
                    )}
                  </div>
                  {curatedShownHints > 0 && (
                    <ul className="list-disc pl-5 space-y-1 text-[#292524] dark:text-[#E5E0D8]">
                      {activeCuratedProb.hints.slice(0, curatedShownHints).map((h, i) => (
                        <li key={i}>{h}</li>
                      ))}
                    </ul>
                  )}
                  {curatedSolVisible && (
                    <pre className="p-3 rounded-xl bg-[#1C1917] text-emerald-200 font-mono text-[11px] overflow-x-auto leading-relaxed">
                      {activeCuratedProb.solutionCode}
                    </pre>
                  )}
                  <div className="rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] p-3 space-y-1.5">
                    <p className="font-semibold text-[11px] text-[#6B655E] dark:text-[#9B958C]">
                      Barem tự chấm ({activeCuratedProb.points}đ):
                    </p>
                    {activeCuratedProb.rubric.map((r, idx) => (
                      <label key={idx} className="flex items-start gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(curatedState.rubricsByProblem[activeCuratedProb.id]?.[idx])}
                          onChange={() =>
                            toggleCuratedRubric(
                              activeCuratedProb.id,
                              idx,
                              activeCuratedProb.rubric.length
                            )
                          }
                          className="mt-0.5"
                        />
                        <span className="text-[11px]">
                          <strong className="text-emerald-700 dark:text-emerald-400">
                            (+{r.points}đ)
                          </strong>{' '}
                          {r.criterion}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==================== MODE B: LEGACY 22 BRIDGE PROBLEMS (N01–N20 + P01/P02) ==================== */}
      {panelMode === 'bridge' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-indigo-700 dark:text-indigo-400">
                CS101 · Cầu nối Ôn học kỳ (Tách riêng khỏi 70 bài Arena gốc)
              </p>
              <h2 className="text-base font-editorial font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                20 bài nền tảng N01–N20 + Đề luyện 60p (P01 / P02 · b1.cpp &amp; b2.cpp)
              </h2>
            </div>

            {bridgeLocked && bridgeExam ? (
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-rose-100 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-800 text-xs font-semibold text-rose-900 dark:text-rose-200 tabular-nums">
                  <Lock className="w-3.5 h-3.5" /> Còn {fmtClock(bridgeExam.deadlineMs - nowMs)}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setBridgeExam((prev) =>
                      prev
                        ? { ...prev, active: false, submitted: true, submittedAt: new Date().toISOString() }
                        : null
                    )
                  }
                  className="px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                >
                  Nộp bài 60p
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={bridgeExamPack}
                  onChange={(e) => setBridgeExamPack(e.target.value as 'p01_p02' | 'p01_n15_n16')}
                  className="px-2.5 py-1.5 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FAF9F6] dark:bg-[#141312] text-xs"
                >
                  <option value="p01_p02">Đề 60p: P01 + P02 (có Chuỗi)</option>
                  <option value="p01_n15_n16">Đề 60p: P01 + N15 + N16 (đến Mảng 2D)</option>
                </select>
                <button
                  type="button"
                  onClick={startBridge60MinExam}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-semibold cursor-pointer"
                >
                  <Clock className="w-3.5 h-3.5" /> Bắt đầu thi thử 60p
                </button>
              </div>
            )}
          </div>

          {bridgeLocked && (
            <div className="rounded-xl border border-amber-300 dark:border-amber-700/70 bg-amber-50/80 dark:bg-amber-950/30 px-4 py-2 text-xs text-amber-950 dark:text-amber-100">
              <strong>Chế độ thi 60 phút đang bật:</strong> Đã khóa toàn bộ gợi ý, lời giải mẫu và AI; code nháp &amp; đồng hồ tự lưu khi tải lại trang.
            </div>
          )}

          {bridgeExam?.submitted && (
            <div className="rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50/60 dark:bg-emerald-950/20 px-4 py-2 text-xs text-emerald-900 dark:text-emerald-200 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" /> Đã nộp bài luyện 60p lúc {new Date(bridgeExam.submittedAt!).toLocaleTimeString('vi-VN')} — anh có thể mở lời giải mẫu để tự đối chiếu từng yêu cầu!
              </span>
              <button
                type="button"
                onClick={() => setBridgeExam(null)}
                className="underline font-medium cursor-pointer shrink-0"
              >
                Đóng thông báo
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-4 space-y-1.5 max-h-[420px] overflow-y-auto pr-1">
              {visibleBridgeProblems.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedBridgeId(p.id)}
                  className={`w-full text-left px-3 py-2 rounded-lg border text-xs cursor-pointer transition-colors ${
                    p.id === activeBridgeProblem.id
                      ? 'border-indigo-500 bg-indigo-50/80 dark:bg-indigo-950/40 font-semibold text-indigo-950 dark:text-indigo-100'
                      : 'border-[#E6E2DA] dark:border-[#2D2B28] hover:bg-[#FAF9F6] dark:hover:bg-[#24221F]'
                  }`}
                >
                  {p.title}
                </button>
              ))}
            </div>

            <div className="lg:col-span-8 space-y-3 min-w-0">
              <div className="rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] p-4 space-y-2 text-xs">
                <h3 className="text-sm font-semibold flex items-center gap-1.5">
                  <Code2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  <span>{activeBridgeProblem.title}</span>
                </h3>
                <div className="text-[#292524] dark:text-[#E5E0D8] leading-relaxed">
                  <InlineMathText text={activeBridgeProblem.statement} />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 font-mono text-[11px]">
                  <div className="p-2 rounded bg-[#FFFFFF] dark:bg-[#1C1B19] border border-[#E6E2DA] dark:border-[#2D2B28] overflow-x-auto">
                    <span className="text-[10px] text-[#6B655E] block font-sans">Ví dụ Input</span>
                    <pre className="whitespace-pre-wrap">{activeBridgeProblem.sampleInput}</pre>
                  </div>
                  <div className="p-2 rounded bg-[#FFFFFF] dark:bg-[#1C1B19] border border-[#E6E2DA] dark:border-[#2D2B28] overflow-x-auto">
                    <span className="text-[10px] text-[#6B655E] block font-sans">Ví dụ Output</span>
                    <pre className="whitespace-pre-wrap">{activeBridgeProblem.sampleOutput}</pre>
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-[#57534E] dark:text-[#C7C2BA]">Nháp code C++17 (tự lưu cục bộ):</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={runningId === activeBridgeProblem.id}
                      onClick={() =>
                        handleRunCode(activeBridgeProblem.id, bridgeCodeValue, activeBridgeProblem.testCases)
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                    >
                      {runningId === activeBridgeProblem.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Play className="w-3.5 h-3.5" />
                      )}
                      <span>Chạy &amp; Chấm {activeBridgeProblem.testCases.length} test</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => updateBridgeCode(activeBridgeProblem.starterCode)}
                      className="inline-flex items-center gap-1 text-[11px] text-[#6B655E] cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" /> Khung gốc
                    </button>
                  </div>
                </div>
                <textarea
                  value={bridgeCodeValue}
                  onChange={(e) => updateBridgeCode(e.target.value)}
                  rows={9}
                  spellCheck={false}
                  className="w-full p-3 rounded-xl border border-[#D8D3C8] dark:border-[#34322E] bg-[#1C1917] text-[#FAF9F6] font-mono text-xs leading-relaxed"
                />
                {renderRunResultCard(activeBridgeProblem.id)}
              </div>

              {!bridgeLocked && (
                <div className="space-y-2">
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={bridgeShownHints >= activeBridgeProblem.hints.length}
                      onClick={() =>
                        setHintCount((prev) => ({
                          ...prev,
                          [activeBridgeProblem.id]: Math.min(
                            activeBridgeProblem.hints.length,
                            (prev[activeBridgeProblem.id] ?? 0) + 1
                          ),
                        }))
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-indigo-300 dark:border-indigo-700 text-xs cursor-pointer disabled:opacity-40"
                    >
                      <Lightbulb className="w-3.5 h-3.5" /> Mở gợi ý ({bridgeShownHints}/{activeBridgeProblem.hints.length})
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setShowSolution((prev) => ({
                          ...prev,
                          [activeBridgeProblem.id]: !prev[activeBridgeProblem.id],
                        }))
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] text-xs cursor-pointer"
                    >
                      {bridgeSolVisible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      <span>{bridgeSolVisible ? 'Ẩn lời giải mẫu' : 'Xem lời giải mẫu C++17'}</span>
                    </button>
                  </div>
                  {bridgeShownHints > 0 && (
                    <ul className="list-disc pl-5 text-xs space-y-1 text-[#292524] dark:text-[#E5E0D8]">
                      {activeBridgeProblem.hints.slice(0, bridgeShownHints).map((h, i) => (
                        <li key={i}>{h}</li>
                      ))}
                    </ul>
                  )}
                  {bridgeSolVisible && (
                    <pre className="p-3 rounded-xl bg-[#1C1917] text-emerald-200 font-mono text-[11px] overflow-x-auto leading-relaxed">
                      {activeBridgeProblem.solutionCode}
                    </pre>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

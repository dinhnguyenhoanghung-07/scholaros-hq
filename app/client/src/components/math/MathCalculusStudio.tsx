import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  BookmarkPlus,
  BookOpen,
  Calculator,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Compass,
  Flag,
  Lightbulb,
  Lock,
  RotateCcw,
  Search,
  Sparkles,
} from 'lucide-react';
import {
  CALCULUS_FORMULA_CARDS,
  CASIO_FX880_GUIDE_ITEMS,
  CalculusChapterCode,
  K26_001_MCQS,
  MATH101_ESSAY_PROBLEMS,
  searchFormulaCards,
} from '../../data/calculusStudioData';
import {
  CALCULUS_EXAM_PACKS,
  type CalculusExamPack,
} from '../../data/calculusPracticeExamsData';
import {
  analyzeMatrix2x2,
  computeHomogeneous2D,
  computeNewtonCooling,
  evaluateTrigPoint,
  fmtNum,
  parseLocalizedNumber,
} from '../../utils/mathLabEngine';
import {
  MATH101_STUDIO_LS_KEY,
  MathExamSession,
  MathStudioState,
  finalizeExamSessionOnce,
  loadMathStudioState,
  recordEssayAttemptImmutable,
  saveMathStudioState,
} from '../../utils/mathStudioStorage';
import { MarkdownRenderer, InlineMathText } from '../MarkdownRenderer';
import type { MistakeItem } from '../../types';
import {
  ExamAttemptRecord,
  buildMistakeItemFromTopic,
  loadExamAttemptHistory,
  recordExamAttempt,
} from '../../utils/examWeaknessStorage';
import { ExamWeaknessStrip } from '../ExamWeaknessStrip';

export type MathStudioTab = 'lab' | 'k26_exam' | 'essays' | 'formulas' | 'casio';

export interface MathCalculusStudioProps {
  initialTab?: MathStudioTab | null;
  initialExamPackId?: string | null;
  onConsumeInitialTarget?: () => void;
  onAskTutor?: (prompt: string) => void;
  onPushFormulaToSm2?: (card: { front: string; back: string; tags: string[] }) => void;
  onSaveMistake?: (item: MistakeItem) => void;
}

function formatTimer(msLeft: number): string {
  const sec = Math.max(0, Math.floor(msLeft / 1000));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const MathCalculusStudio: React.FC<MathCalculusStudioProps> = ({
  initialTab = null,
  initialExamPackId = null,
  onConsumeInitialTarget,
  onAskTutor,
  onPushFormulaToSm2,
  onSaveMistake,
}) => {
  const [attemptRecords, setAttemptRecords] = useState<ExamAttemptRecord[]>(() =>
    loadExamAttemptHistory()
  );
  const [savedMistakeKeys, setSavedMistakeKeys] = useState<string[]>([]);
  const [tab, setTab] = useState<MathStudioTab>('k26_exam');
  const [studioState, setStudioState] = useState<MathStudioState>(() =>
    loadMathStudioState(MATH101_STUDIO_LS_KEY)
  );
  const [nowMs, setNowMs] = useState(() => Date.now());

  // Persist changes safely
  useEffect(() => {
    saveMathStudioState(studioState, MATH101_STUDIO_LS_KEY);
  }, [studioState]);

  // Live exam timer + auto-submit once when deadline passes
  useEffect(() => {
    if (!studioState.activeExam || studioState.activeExam.submitted) return;
    const id = window.setInterval(() => {
      const t = Date.now();
      setNowMs(t);
      if (t >= studioState.activeExam!.deadlineMs) {
        setStudioState((prev) =>
          prev.activeExam ? finalizeExamSessionOnce(prev, prev.activeExam) : prev
        );
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [studioState.activeExam]);

  const examLocked = Boolean(studioState.activeExam && !studioState.activeExam.submitted);

  // ---- Lab 2D State (6.8 + C01 + C05 + C06) ----
  const [labSection, setLabSection] = useState<'transform68' | 'trig' | 'newton' | 'matrix'>(
    'transform68'
  );
  const [px, setPx] = useState('1');
  const [py, setPy] = useState('2');
  const [tx, setTx] = useState('3');
  const [ty, setTy] = useState('2');
  const [angleStr, setAngleStr] = useState('90');
  const [angleUnit, setAngleUnit] = useState<'DEG' | 'RAD'>('DEG');
  const [txOrder, setTxOrder] = useState<'translate_then_rotate' | 'rotate_then_translate'>(
    'translate_then_rotate'
  );

  const transformResult = useMemo(() => {
    const x = parseLocalizedNumber(px) ?? 0;
    const y = parseLocalizedNumber(py) ?? 0;
    const vx = parseLocalizedNumber(tx) ?? 0;
    const vy = parseLocalizedNumber(ty) ?? 0;
    const ang = parseLocalizedNumber(angleStr) ?? 0;
    return computeHomogeneous2D({ x, y, tx: vx, ty: vy, angle: ang, unit: angleUnit, order: txOrder });
  }, [px, py, tx, ty, angleStr, angleUnit, txOrder]);

  // C01 Trig Lab
  const [trigAngle, setTrigAngle] = useState(90);
  const [trigUnit, setTrigUnit] = useState<'DEG' | 'RAD'>('DEG');
  const trigPoint = useMemo(() => evaluateTrigPoint(trigAngle, trigUnit), [trigAngle, trigUnit]);

  // C05 Newton Lab
  const [newtonTm, setNewtonTm] = useState(25);
  const [newtonT0, setNewtonT0] = useState(90);
  const [newtonK, setNewtonK] = useState(Math.log(13 / 8) / 10);
  const [newtonTime, setNewtonTime] = useState(20);

  // C06 Matrix 2x2 Lab (T06 preset default)
  const [m00, setM00] = useState('1');
  const [m01, setM01] = useState('2');
  const [m10, setM10] = useState('2');
  const [m11, setM11] = useState('4');
  const matResult = useMemo(
    () =>
      analyzeMatrix2x2([
        [parseLocalizedNumber(m00) ?? 0, parseLocalizedNumber(m01) ?? 0],
        [parseLocalizedNumber(m10) ?? 0, parseLocalizedNumber(m11) ?? 0],
      ]),
    [m00, m01, m10, m11]
  );

  // ---- 4 Parallel K26 Exams Config ----
  const [selectedExamPackId, setSelectedExamPackId] = useState<string>(() => {
    const activeId = loadMathStudioState(MATH101_STUDIO_LS_KEY).activeExam?.examId;
    if (activeId && CALCULUS_EXAM_PACKS.some((p) => p.id === activeId)) return activeId;
    return CALCULUS_EXAM_PACKS[0].id;
  });
  const [onlyMissedReview, setOnlyMissedReview] = useState(false);
  const [lastSubmitted, setLastSubmitted] = useState<MathExamSession | null>(null);

  const activeExamPack: CalculusExamPack = useMemo(() => {
    const targetId = studioState.activeExam?.examId || selectedExamPackId;
    return CALCULUS_EXAM_PACKS.find((p) => p.id === targetId) || CALCULUS_EXAM_PACKS[0];
  }, [studioState.activeExam?.examId, selectedExamPackId]);

  useEffect(() => {
    if (!initialTab && !initialExamPackId) return;
    if (initialTab) setTab(initialTab);
    if (
      initialExamPackId &&
      !examLocked &&
      CALCULUS_EXAM_PACKS.some((p) => p.id === initialExamPackId)
    ) {
      setSelectedExamPackId(initialExamPackId);
    }
    onConsumeInitialTarget?.();
  }, [initialTab, initialExamPackId, examLocked, onConsumeInitialTarget]);

  const msLeftCalc =
    examLocked && studioState.activeExam ? studioState.activeExam.deadlineMs - nowMs : 0;
  const calcTimerTone =
    msLeftCalc <= 5 * 60 * 1000
      ? 'bg-rose-100 dark:bg-rose-950/60 border-rose-300 dark:border-rose-800 text-rose-900 dark:text-rose-200'
      : msLeftCalc <= 10 * 60 * 1000
        ? 'bg-amber-100 dark:bg-amber-950/60 border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200'
        : 'bg-indigo-50 dark:bg-indigo-950/50 border-indigo-300 dark:border-indigo-800 text-indigo-900 dark:text-indigo-200';

  // ---- Essay 5-step Hint Ladder ----
  const allEssayChoices = useMemo(() => {
    const seen = new Set<string>();
    const out = [...MATH101_ESSAY_PROBLEMS];
    for (const e of out) seen.add(e.id);
    for (const pack of CALCULUS_EXAM_PACKS) {
      for (const e of pack.essays) {
        if (!seen.has(e.id)) {
          seen.add(e.id);
          out.push(e);
        }
      }
    }
    return out;
  }, []);
  const [selectedEssayId, setSelectedEssayId] = useState(MATH101_ESSAY_PROBLEMS[0].id);
  const [revealedHintsByEssay, setRevealedHintsByEssay] = useState<Record<string, number>>({});
  const [essayChecksById, setEssayChecksById] = useState<Record<string, boolean[]>>({});
  const [essayNote, setEssayNote] = useState('');

  // ---- Formulas & Flashcard ----
  const [formulaQuery, setFormulaQuery] = useState('');
  const [formulaChapter, setFormulaChapter] = useState<'ALL' | CalculusChapterCode>('ALL');
  const [flippedFormulaIds, setFlippedFormulaIds] = useState<Record<string, boolean>>({});
  const [pushedToast, setPushedToast] = useState<string | null>(null);

  const filteredFormulas = useMemo(
    () => searchFormulaCards(CALCULUS_FORMULA_CARDS, formulaQuery, formulaChapter),
    [formulaQuery, formulaChapter]
  );

  // Helper SVG coords for 2D Transform Lab (Oy UP, CCW positive angle)
  const svgTransform = useMemo(() => {
    const pts = [
      { x: 0, y: 0 },
      transformResult.start,
      transformResult.mid,
      transformResult.end,
    ];
    const maxAbs = Math.max(
      5,
      ...pts.map((p) => Math.max(Math.abs(p.x), Math.abs(p.y)))
    );
    const span = maxAbs * 1.25;
    const size = 280;
    const toSvg = (p: { x: number; y: number }) => ({
      sx: size / 2 + (p.x / span) * (size / 2 - 20),
      sy: size / 2 - (p.y / span) * (size / 2 - 20), // Oy UP!
    });
    const rPx =
      Math.hypot(
        txOrder === 'translate_then_rotate' ? transformResult.mid.x : transformResult.start.x,
        txOrder === 'translate_then_rotate' ? transformResult.mid.y : transformResult.start.y
      ) /
      span *
      (size / 2 - 20);
    return { size, span, toSvg, rPx };
  }, [transformResult, txOrder]);

  function startK26Exam() {
    const pack = CALCULUS_EXAM_PACKS.find((p) => p.id === selectedExamPackId) || CALCULUS_EXAM_PACKS[0];
    const dur = pack.durationMinutes;
    const started = Date.now();
    const session: MathExamSession = {
      examId: pack.id,
      startedAt: new Date(started).toISOString(),
      deadlineMs: started + dur * 60 * 1000,
      durationMinutes: dur,
      mcqResponses: {},
      essayNotes: {},
      essayRubricChecks: {},
      flaggedIds: [],
      submitted: false,
    };
    setLastSubmitted(null);
    setOnlyMissedReview(false);
    setNowMs(started);
    setStudioState((prev) => ({ ...prev, activeExam: session }));
  }

  function submitActiveExam() {
    if (!studioState.activeExam) return;
    const pack =
      CALCULUS_EXAM_PACKS.find((p) => p.id === studioState.activeExam!.examId) ||
      CALCULUS_EXAM_PACKS[0];
    const gradable = pack.mcqs.filter((q) => !q.pendingVerification);
    const correctCount = gradable.filter(
      (q) => studioState.activeExam!.mcqResponses[q.id] === q.correctIndex
    ).length;
    const mcqPts =
      gradable.length > 0 ? (correctCount / gradable.length) * pack.mcqPointsTotal : 0;
    const essayPts = pack.essays.reduce((sum, es) => {
      const checks = studioState.activeExam!.essayRubricChecks[es.id] ?? [];
      return sum + es.rubric.reduce((s, r, i) => s + (checks[i] ? r.points : 0), 0);
    }, 0);
    const missedTopics = [
      ...gradable
        .filter((q) => studioState.activeExam!.mcqResponses[q.id] !== q.correctIndex)
        .map((q) => ({ topic: `TN ${q.chapter}`, detail: q.explanation })),
      ...pack.essays
        .filter((es) => {
          const checks = studioState.activeExam!.essayRubricChecks[es.id] ?? [];
          return es.rubric.some((_, i) => !checks[i]);
        })
        .map((es) => ({ topic: `TL ${es.code}`, detail: es.title })),
    ];
    setAttemptRecords(
      recordExamAttempt({
        subjectCode: 'MATH101',
        examId: pack.id,
        examLabel: pack.code,
        score: mcqPts + essayPts,
        maxScore: 10,
        submittedAt: new Date().toISOString(),
        missedTopics,
      })
    );
    const sealed = {
      ...studioState.activeExam,
      submitted: true,
      submittedAt: new Date().toISOString(),
      submissionId: `sub-${studioState.activeExam.examId}-${studioState.activeExam.startedAt}`,
    };
    setLastSubmitted(sealed);
    setOnlyMissedReview(false);
    setStudioState((prev) => finalizeExamSessionOnce(prev, sealed));
  }

  function toggleReviewEssayRubric(essayId: string, stepIdx: number, totalSteps: number) {
    if (!lastSubmitted) return;
    const curArr = lastSubmitted.essayRubricChecks[essayId] ?? Array.from({ length: totalSteps }, () => false);
    const nextArr = [...curArr];
    nextArr[stepIdx] = !nextArr[stepIdx];
    const updated: MathExamSession = {
      ...lastSubmitted,
      essayRubricChecks: {
        ...lastSubmitted.essayRubricChecks,
        [essayId]: nextArr,
      },
    };
    setLastSubmitted(updated);
    setStudioState((prev) => ({
      ...prev,
      examHistory: prev.examHistory.map((h) =>
        h.submissionId && h.submissionId === updated.submissionId ? updated : h
      ),
    }));
  }

  const activeEssay =
    allEssayChoices.find((e) => e.id === selectedEssayId) || allEssayChoices[0];
  const curHintsShown = revealedHintsByEssay[activeEssay.id] ?? 0;
  const curRubricChecks =
    essayChecksById[activeEssay.id] ?? activeEssay.rubric.map(() => false);
  const essayScore = activeEssay.rubric.reduce(
    (sum, step, idx) => sum + (curRubricChecks[idx] ? step.points : 0),
    0
  );
  const essayHistory = studioState.essayAttemptsByProblem[activeEssay.id] ?? [];

  const STUDIO_TABS: Array<{ id: MathStudioTab; label: string; icon: React.ReactNode }> = [
    { id: 'k26_exam', label: 'Đề thi K26 (4 đề)', icon: <ClipboardCheck className="w-3.5 h-3.5" /> },
    { id: 'lab', label: 'Math Lab 2D', icon: <Compass className="w-3.5 h-3.5" /> },
    { id: 'essays', label: 'Tự luận 5 nấc gợi ý', icon: <Lightbulb className="w-3.5 h-3.5" /> },
    { id: 'formulas', label: 'Sổ tay công thức', icon: <BookOpen className="w-3.5 h-3.5" /> },
    { id: 'casio', label: 'Casio fx-880BTG PLUS', icon: <Calculator className="w-3.5 h-3.5" /> },
  ];

  const renderExamReview = (session: MathExamSession) => {
    const pack = CALCULUS_EXAM_PACKS.find((p) => p.id === session.examId) || CALCULUS_EXAM_PACKS[0];
    const gradable = pack.mcqs.filter((q) => !q.pendingVerification);
    const correctCount = gradable.filter(
      (q) => session.mcqResponses[q.id] === q.correctIndex
    ).length;
    const mcqPts =
      gradable.length > 0 ? (correctCount / gradable.length) * pack.mcqPointsTotal : 0;
    const essayPts = pack.essays.reduce((sum, es) => {
      const checks = session.essayRubricChecks[es.id] ?? [];
      return (
        sum + es.rubric.reduce((s, r, i) => s + (checks[i] ? r.points : 0), 0)
      );
    }, 0);
    const combinedPts = mcqPts + essayPts;

    const shownMcqs = onlyMissedReview
      ? pack.mcqs.filter((q) => q.pendingVerification || session.mcqResponses[q.id] !== q.correctIndex)
      : pack.mcqs;
    const shownEssays = onlyMissedReview
      ? pack.essays.filter((es) => {
          const checks = session.essayRubricChecks[es.id] ?? [];
          return es.rubric.some((_, idx) => !checks[idx]);
        })
      : pack.essays;

    return (
      <div className="rounded-xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/50 dark:bg-emerald-950/20 p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-0.5">
            <p className="text-sm font-semibold text-emerald-900 dark:text-emerald-200">
              Kết quả {pack.code} ({session.durationMinutes} phút) · Tổng tạm tính: {combinedPts.toFixed(2).replace('.', ',')}/10,00đ
            </p>
            <p className="text-xs text-emerald-800/80 dark:text-emerald-300/80">
              Trắc nghiệm: <strong>{correctCount}/{gradable.length}</strong> câu ({mcqPts.toFixed(2).replace('.', ',')}/{pack.mcqPointsTotal}đ)
              {pack.mcqs.some((q) => q.pendingVerification) ? ' · Câu 9 chờ đối chiếu bản in, không tính 0đ' : ''} ·
              Tự luận tự chấm: <strong>{essayPts.toFixed(2).replace('.', ',')}/{pack.essayPointsTotal}đ</strong>.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setOnlyMissedReview((v) => !v)}
              className={`px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${
                onlyMissedReview
                  ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200'
                  : 'border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200'
              }`}
            >
              {onlyMissedReview ? 'Đang lọc: Câu sai / chưa đạt' : 'Lọc câu sai / chưa đạt'}
            </button>
            <button
              type="button"
              onClick={() => {
                setLastSubmitted(null);
                setOnlyMissedReview(false);
              }}
              className="px-3 py-1.5 rounded-lg border border-emerald-300 dark:border-emerald-700 text-xs font-medium text-emerald-900 dark:text-emerald-200 cursor-pointer"
            >
              Quay lại chọn đề
            </button>
          </div>
        </div>

        <div className="space-y-2 pt-2 border-t border-emerald-200/70 dark:border-emerald-800/50">
          <p className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9]">Phần Trắc nghiệm ({shownMcqs.length} câu)</p>
          {shownMcqs.map((q) => {
            const picked = session.mcqResponses[q.id];
            const ok = !q.pendingVerification && picked === q.correctIndex;
            return (
              <div
                key={q.id}
                className="rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] p-3 text-xs space-y-1.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                    Câu {q.number} ({q.chapter}) ·{' '}
                    {q.pendingVerification
                      ? '⏳ Chờ xác minh bản in (không chấm 0)'
                      : ok
                        ? '✅ Đúng'
                        : `❌ Chưa đúng (Đáp án ${String.fromCharCode(65 + q.correctIndex)})`}
                  </p>
                  <div className="flex items-center gap-2 shrink-0">
                    {onSaveMistake && !ok && !q.pendingVerification && (
                      <button
                        type="button"
                        disabled={savedMistakeKeys.includes(`mcq-${q.id}`)}
                        onClick={() => {
                          const key = `mcq-${q.id}`;
                          if (savedMistakeKeys.includes(key)) return;
                          onSaveMistake(
                            buildMistakeItemFromTopic({
                              domain: 'exam',
                              topic: `MATH101 · ${q.chapter}`,
                              question: `${pack.code} Câu ${q.number}: ${q.prompt}`,
                              correction: `${String.fromCharCode(65 + q.correctIndex)}. ${q.options[q.correctIndex]}`,
                              explanation: q.explanation,
                            })
                          );
                          setSavedMistakeKeys((prev) => [...prev, key]);
                        }}
                        className={`inline-flex items-center gap-1 text-[11px] font-medium whitespace-nowrap ${
                          savedMistakeKeys.includes(`mcq-${q.id}`)
                            ? 'text-emerald-700 dark:text-emerald-300 cursor-default'
                            : 'text-rose-700 dark:text-rose-300 underline underline-offset-2 cursor-pointer'
                        }`}
                      >
                        {savedMistakeKeys.includes(`mcq-${q.id}`) ? (
                          <Check className="w-3 h-3" />
                        ) : (
                          <BookmarkPlus className="w-3 h-3" />
                        )}
                        <span>{savedMistakeKeys.includes(`mcq-${q.id}`) ? 'SM-2' : 'Lưu SM-2'}</span>
                      </button>
                    )}
                    {onAskTutor && !ok && !q.pendingVerification && (
                      <button
                        type="button"
                        onClick={() =>
                          onAskTutor(
                            `Giải thích giúp anh câu ${q.number} đề ${pack.code} (${q.chapter}): ${q.prompt}\nĐáp án đúng: ${String.fromCharCode(65 + q.correctIndex)}. ${q.options[q.correctIndex]}`
                          )
                        }
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-700 dark:text-amber-300 cursor-pointer"
                      >
                        <Sparkles className="w-3 h-3" /> Hỏi Em
                      </button>
                    )}
                  </div>
                </div>
                <div className="text-[#57534E] dark:text-[#C7C2BA] overflow-x-auto">
                  <InlineMathText text={q.explanation} />
                </div>
              </div>
            );
          })}
        </div>

        <div className="space-y-2 pt-2 border-t border-emerald-200/70 dark:border-emerald-800/50">
          <p className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9]">Phần Tự luận &amp; Barem tự chấm ({shownEssays.length} câu)</p>
          {shownEssays.map((es) => {
            const checks = session.essayRubricChecks[es.id] ?? [];
            const score = es.rubric.reduce((s, r, i) => s + (checks[i] ? r.points : 0), 0);
            return (
              <div
                key={es.id}
                className="rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] p-3 text-xs space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                    {es.code} · {es.title}
                  </p>
                  <div className="flex items-center gap-2 shrink-0">
                    {onSaveMistake && score < es.maxPoints && (
                      <button
                        type="button"
                        disabled={savedMistakeKeys.includes(`es-${es.id}`)}
                        onClick={() => {
                          const key = `es-${es.id}`;
                          if (savedMistakeKeys.includes(key)) return;
                          const missedSteps = es.rubric
                            .filter((_, i) => !checks[i])
                            .map((r) => r.label)
                            .join(' · ');
                          onSaveMistake(
                            buildMistakeItemFromTopic({
                              domain: 'exam',
                              topic: `MATH101 · ${es.code}`,
                              question: `${pack.code} ${es.code}: ${es.title}`,
                              correction: missedSteps || es.title,
                              explanation: `Tự luận ${es.code} — Các ý chưa đạt: ${missedSteps}`,
                            })
                          );
                          setSavedMistakeKeys((prev) => [...prev, key]);
                        }}
                        className={`inline-flex items-center gap-1 text-[11px] font-medium whitespace-nowrap ${
                          savedMistakeKeys.includes(`es-${es.id}`)
                            ? 'text-emerald-700 dark:text-emerald-300 cursor-default'
                            : 'text-rose-700 dark:text-rose-300 underline underline-offset-2 cursor-pointer'
                        }`}
                      >
                        {savedMistakeKeys.includes(`es-${es.id}`) ? (
                          <Check className="w-3 h-3" />
                        ) : (
                          <BookmarkPlus className="w-3 h-3" />
                        )}
                        <span>{savedMistakeKeys.includes(`es-${es.id}`) ? 'SM-2' : 'Lưu bẫy'}</span>
                      </button>
                    )}
                    <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                      {score.toFixed(2).replace('.', ',')}/{es.maxPoints.toFixed(2).replace('.', ',')}đ
                    </span>
                  </div>
                </div>
                <div className="text-[#57534E] dark:text-[#C7C2BA] overflow-x-auto">
                  <MarkdownRenderer content={es.solutionMarkdown} compact />
                </div>
                <div className="space-y-1 pt-1 border-t border-[#EFECE6] dark:border-[#2A2824]">
                  {es.rubric.map((step, i) => (
                    <label key={i} className="flex items-start gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(checks[i])}
                        onChange={() => toggleReviewEssayRubric(es.id, i, es.rubric.length)}
                        className="mt-0.5"
                      />
                      <span className="text-[11px]">{step.label}</span>
                      <span className="ml-auto font-mono text-[11px] text-[#6B655E] shrink-0">
                        +{step.points.toFixed(2).replace('.', ',')}đ
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <section
      aria-label="Phòng luyện Toán Cao Cấp & Math Lab 2D"
      className="rounded-2xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] p-4 sm:p-6 space-y-5 min-w-0 max-w-full"
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-400">
            MATH101 · Phòng luyện Toán & Math Lab 2D (Ngoại tuyến 100%)
          </p>
          <h2 className="text-base sm:text-lg font-editorial font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
            Luyện sâu 6 chương C01–C06, Biến đổi 2D (6.8) & Đề mẫu K26-001
          </h2>
        </div>
        {examLocked && studioState.activeExam && (
          <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-semibold tabular-nums ${calcTimerTone}`}>
            <Lock className="w-3.5 h-3.5" />
            <span>Đang thi {activeExamPack.code} · Còn {formatTimer(msLeftCalc)}</span>
          </div>
        )}
      </div>

      {/* Inner navigation (locked to exam tab while exam active!) */}
      <div className="flex flex-wrap gap-1.5 p-1 rounded-xl bg-[#F2EFE9] dark:bg-[#141312] border border-[#E6E2DA] dark:border-[#2D2B28]">
        {STUDIO_TABS.map((t) => {
          const disabled = examLocked && t.id !== 'k26_exam';
          const active = (examLocked ? 'k26_exam' : tab) === t.id;
          return (
            <button
              key={t.id}
              type="button"
              disabled={disabled}
              onClick={() => !disabled && setTab(t.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                active
                  ? 'bg-[#FFFFFF] dark:bg-[#2C2A26] text-[#1C1917] dark:text-[#F2EFE9] shadow-sm ring-1 ring-[#E6E2DA] dark:ring-[#3A3732]'
                  : 'text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {examLocked && (
        <div className="rounded-xl border border-amber-300 dark:border-amber-700/70 bg-amber-50/80 dark:bg-amber-950/30 px-4 py-2.5 text-xs text-amber-950 dark:text-amber-100 flex items-center gap-2">
          <Lock className="w-4 h-4 shrink-0" />
          <span>
            <strong>Chế độ thi nghiêm túc đang bật:</strong> Đã khóa sổ tay công thức, gợi ý, đáp án và trợ lý AI trong ứng dụng. Máy Casio cá nhân vẫn được phép dùng.
          </span>
        </div>
      )}

      {/* ==================== TAB 1: MATH LAB 2D ==================== */}
      {!examLocked && tab === 'lab' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'transform68', label: '6.8 Biến đổi 2D thuần nhất' },
                { id: 'trig', label: 'C01 Lượng giác DEG/RAD' },
                { id: 'newton', label: 'C05 Nguội dần Newton' },
                { id: 'matrix', label: 'C06 Ma trận 2×2 (det/rank/A⁻¹)' },
              ] as const
            ).map((sub) => (
              <button
                key={sub.id}
                type="button"
                onClick={() => setLabSection(sub.id)}
                className={`px-3 py-1.5 rounded-full border text-xs font-medium cursor-pointer transition-colors ${
                  labSection === sub.id
                    ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40 text-amber-950 dark:text-amber-100'
                    : 'border-[#E6E2DA] dark:border-[#2D2B28] text-[#6B655E] dark:text-[#9B958C]'
                }`}
              >
                {sub.label}
              </button>
            ))}
          </div>

          {labSection === 'transform68' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              <div className="lg:col-span-6 space-y-3 min-w-0">
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setPx('1'); setPy('2'); setTx('3'); setTy('2'); setAngleStr('90'); setAngleUnit('DEG'); setTxOrder('translate_then_rotate');
                    }}
                    className="px-2.5 py-1 rounded-md border border-[#D8D3C8] dark:border-[#34322E] text-[11px] font-medium cursor-pointer hover:bg-[#FAF9F6] dark:hover:bg-[#24221F]"
                  >
                    Preset T15: M(1;2) v(3;2) 90°
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPx('2'); setPy('4'); setTx('2'); setTy('5'); setAngleStr('106'); setAngleUnit('DEG'); setTxOrder('translate_then_rotate');
                    }}
                    className="px-2.5 py-1 rounded-md border border-amber-400/80 bg-amber-50/70 dark:bg-amber-950/30 text-[11px] font-medium cursor-pointer"
                  >
                    K26-001 Câu 2: M(2;4) v(2;5) 106°
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPx('-2'); setPy('5'); setTx('2'); setTy('-1'); setAngleStr('-90'); setAngleUnit('DEG'); setTxOrder('translate_then_rotate');
                    }}
                    className="px-2.5 py-1 rounded-md border border-[#D8D3C8] dark:border-[#34322E] text-[11px] font-medium cursor-pointer hover:bg-[#FAF9F6] dark:hover:bg-[#24221F]"
                  >
                    Tự luyện: M(−2;5) v(2;−1) −90°
                  </button>
                </div>

                <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C]">
                  Quy ước chuẩn: <strong>vector cột M = (x, y, 1)ᵀ · nhân bên TRÁI · Oy hướng lên · góc dương ngược chiều KĐH</strong>.
                </p>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  <label className="text-[11px] space-y-1">
                    <span className="text-[#6B655E]">x</span>
                    <input value={px} onChange={(e) => setPx(e.target.value)} className="w-full px-2 py-1.5 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FAF9F6] dark:bg-[#141312] text-xs font-mono" />
                  </label>
                  <label className="text-[11px] space-y-1">
                    <span className="text-[#6B655E]">y</span>
                    <input value={py} onChange={(e) => setPy(e.target.value)} className="w-full px-2 py-1.5 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FAF9F6] dark:bg-[#141312] text-xs font-mono" />
                  </label>
                  <label className="text-[11px] space-y-1">
                    <span className="text-[#6B655E]">tₓ</span>
                    <input value={tx} onChange={(e) => setTx(e.target.value)} className="w-full px-2 py-1.5 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FAF9F6] dark:bg-[#141312] text-xs font-mono" />
                  </label>
                  <label className="text-[11px] space-y-1">
                    <span className="text-[#6B655E]">tᵧ</span>
                    <input value={ty} onChange={(e) => setTy(e.target.value)} className="w-full px-2 py-1.5 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FAF9F6] dark:bg-[#141312] text-xs font-mono" />
                  </label>
                  <label className="text-[11px] space-y-1">
                    <span className="text-[#6B655E]">Góc α ({angleUnit})</span>
                    <input value={angleStr} onChange={(e) => setAngleStr(e.target.value)} className="w-full px-2 py-1.5 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FAF9F6] dark:bg-[#141312] text-xs font-mono" />
                  </label>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setTxOrder((o) =>
                        o === 'translate_then_rotate' ? 'rotate_then_translate' : 'translate_then_rotate'
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium cursor-pointer"
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5" />
                    <span>
                      Đổi thứ tự: {txOrder === 'translate_then_rotate' ? 'Tịnh tiến → Quay (R_α·T)' : 'Quay → Tịnh tiến (T·R_α)'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setAngleUnit((u) => (u === 'DEG' ? 'RAD' : 'DEG'))}
                    className="px-3 py-1.5 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] text-xs font-mono cursor-pointer"
                  >
                    Đơn vị: {angleUnit}
                  </button>
                </div>

                <div className="rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] p-3.5 space-y-2 text-xs">
                  <div className="grid grid-cols-3 gap-2 font-mono tabular-nums">
                    <div>
                      <span className="text-[10px] text-[#6B655E] block">Điểm đầu M</span>
                      <strong>({fmtNum(transformResult.start.x)}; {fmtNum(transformResult.start.y)})</strong>
                    </div>
                    <div>
                      <span className="text-[10px] text-[#6B655E] block">Trung gian M′</span>
                      <strong>({fmtNum(transformResult.mid.x)}; {fmtNum(transformResult.mid.y)})</strong>
                    </div>
                    <div>
                      <span className="text-[10px] text-amber-700 dark:text-amber-400 block">Điểm cuối N</span>
                      <strong className="text-amber-800 dark:text-amber-300">
                        ({fmtNum(transformResult.end.x)}; {fmtNum(transformResult.end.y)})
                      </strong>
                    </div>
                  </div>
                  <p className="text-[11px] text-[#57534E] dark:text-[#C7C2BA] pt-1 border-t border-[#E6E2DA] dark:border-[#2D2B28]">
                    Bất biến quay quanh O: <code>x²+y²</code> ngay trước quay ={' '}
                    <strong>{fmtNum(transformResult.distSqBeforeRotation)}</strong> · sau quay ={' '}
                    <strong>{fmtNum(transformResult.distSqAfterRotation)}</strong>{' '}
                    {transformResult.rotationInvariantOk ? '✓' : '≠'}
                  </p>
                  <div className="font-mono text-[11px] overflow-x-auto pt-1">
                    <p className="font-sans text-[10px] text-[#6B655E] mb-1">
                      Ma trận kết hợp A = {txOrder === 'translate_then_rotate' ? 'R_α · T' : 'T · R_α'} (chú ý cột thứ 3!):
                    </p>
                    <table className="border-collapse">
                      <tbody>
                        {transformResult.combined.map((row, ri) => (
                          <tr key={ri}>
                            {row.map((val, ci) => (
                              <td
                                key={ci}
                                className={`px-2.5 py-1 border border-[#E6E2DA] dark:border-[#2D2B28] text-right tabular-nums ${
                                  ci === 2 && ri < 2 ? 'bg-amber-100/70 dark:bg-amber-950/40 font-semibold' : ''
                                }`}
                              >
                                {fmtNum(val)}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* SVG Plane (Oy UP, CCW positive) */}
              <div className="lg:col-span-6 flex flex-col items-center justify-center rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] p-3">
                <svg
                  viewBox={`0 0 ${svgTransform.size} ${svgTransform.size}`}
                  className="w-full max-w-[300px] h-auto"
                  aria-label="Mặt phẳng Oxy biểu diễn phép tịnh tiến và quay 2D"
                >
                  {/* Axes */}
                  <line x1={0} y1={svgTransform.size / 2} x2={svgTransform.size} y2={svgTransform.size / 2} stroke="currentColor" strokeOpacity="0.25" />
                  <line x1={svgTransform.size / 2} y1={0} x2={svgTransform.size / 2} y2={svgTransform.size} stroke="currentColor" strokeOpacity="0.25" />
                  <text x={svgTransform.size - 12} y={svgTransform.size / 2 - 6} fontSize="10" fill="currentColor" opacity="0.6">x</text>
                  <text x={svgTransform.size / 2 + 6} y={12} fontSize="10" fill="currentColor" opacity="0.6">y</text>

                  {/* Rotation circle guide around origin O */}
                  {svgTransform.rPx > 4 && (
                    <circle
                      cx={svgTransform.size / 2}
                      cy={svgTransform.size / 2}
                      r={svgTransform.rPx}
                      fill="none"
                      stroke="#6366f1"
                      strokeDasharray="3 3"
                      strokeOpacity="0.45"
                    />
                  )}

                  {(() => {
                    const pStart = svgTransform.toSvg(transformResult.start);
                    const pMid = svgTransform.toSvg(transformResult.mid);
                    const pEnd = svgTransform.toSvg(transformResult.end);
                    return (
                      <>
                        <line x1={pStart.sx} y1={pStart.sy} x2={pMid.sx} y2={pMid.sy} stroke="#0f766e" strokeWidth="2" strokeDasharray={txOrder === 'translate_then_rotate' ? '5 3' : undefined} />
                        <line x1={pMid.sx} y1={pMid.sy} x2={pEnd.sx} y2={pEnd.sy} stroke="#d97706" strokeWidth="2" strokeDasharray={txOrder === 'rotate_then_translate' ? '5 3' : undefined} />
                        <circle cx={pStart.sx} cy={pStart.sy} r={5} fill="#0f766e" />
                        <text x={pStart.sx + 7} y={pStart.sy - 6} fontSize="10" fill="#0f766e" fontWeight="600">M</text>
                        <circle cx={pMid.sx} cy={pMid.sy} r={4.5} fill="#6366f1" />
                        <text x={pMid.sx + 7} y={pMid.sy + 12} fontSize="10" fill="#6366f1" fontWeight="600">M′</text>
                        <circle cx={pEnd.sx} cy={pEnd.sy} r={5.5} fill="#d97706" />
                        <text x={pEnd.sx + 7} y={pEnd.sy - 6} fontSize="11" fill="#d97706" fontWeight="700">N</text>
                      </>
                    );
                  })()}
                </svg>
                <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C] mt-1">
                  Nét đứt = tịnh tiến · Đường tròn nét mảnh = quỹ đạo quay quanh O (góc dương ngược chiều KĐH)
                </p>
              </div>
            </div>
          )}

          {labSection === 'trig' && (
            <div className="rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] p-4 grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
              <div className="space-y-3">
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => { setTrigUnit('DEG'); setTrigAngle(90); }} className="px-2.5 py-1 rounded-md border border-[#D8D3C8] dark:border-[#34322E] text-[11px] font-medium cursor-pointer">
                    Preset T04: 90° → π/2
                  </button>
                  <button type="button" onClick={() => setTrigUnit((u) => {
                    const next = u === 'DEG' ? 'RAD' : 'DEG';
                    setTrigAngle(next === 'RAD' ? Number(((trigAngle * Math.PI) / 180).toFixed(4)) : Number(((trigAngle * 180) / Math.PI).toFixed(2)));
                    return next;
                  })} className="px-2.5 py-1 rounded-md bg-[#1C1917] text-white dark:bg-[#F2EFE9] dark:text-[#141312] text-[11px] font-mono cursor-pointer">
                    Đổi sang {trigUnit === 'DEG' ? 'RAD' : 'DEG'}
                  </button>
                </div>
                <label className="block text-xs space-y-1">
                  <span>Góc α ({trigUnit}): <strong>{trigAngle}</strong></span>
                  <input
                    type="range"
                    min={trigUnit === 'DEG' ? -180 : -3.1416}
                    max={trigUnit === 'DEG' ? 360 : 6.2832}
                    step={trigUnit === 'DEG' ? 15 : 0.05}
                    value={trigAngle}
                    onChange={(e) => setTrigAngle(Number(e.target.value))}
                    className="w-full"
                  />
                </label>
                <div className="grid grid-cols-2 gap-2 text-xs font-mono tabular-nums">
                  <div className="p-2 rounded-lg bg-[#FFFFFF] dark:bg-[#1C1B19] border border-[#E6E2DA] dark:border-[#2D2B28]">sin α = <strong>{fmtNum(trigPoint.sin)}</strong></div>
                  <div className="p-2 rounded-lg bg-[#FFFFFF] dark:bg-[#1C1B19] border border-[#E6E2DA] dark:border-[#2D2B28]">cos α = <strong>{fmtNum(trigPoint.cos)}</strong></div>
                  <div className="p-2 rounded-lg bg-[#FFFFFF] dark:bg-[#1C1B19] border border-[#E6E2DA] dark:border-[#2D2B28]">tan α = <strong>{trigPoint.tan === null ? 'KXĐ' : fmtNum(trigPoint.tan)}</strong></div>
                  <div className="p-2 rounded-lg bg-[#FFFFFF] dark:bg-[#1C1B19] border border-[#E6E2DA] dark:border-[#2D2B28]">cot α = <strong>{trigPoint.cot === null ? 'KXĐ' : fmtNum(trigPoint.cot)}</strong></div>
                </div>
                <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C] font-mono">
                  {fmtNum(trigPoint.deg, 2)}° = {Math.abs(trigPoint.rad - Math.PI / 2) < 1e-3 ? 'π/2 rad' : `${fmtNum(trigPoint.rad, 4)} rad`}
                </p>
              </div>
              <div className="flex justify-center">
                <svg viewBox="0 0 180 180" className="w-40 h-40" aria-label="Đường tròn lượng giác đơn vị">
                  <line x1={10} y1={90} x2={170} y2={90} stroke="currentColor" strokeOpacity="0.25" />
                  <line x1={90} y1={10} x2={90} y2={170} stroke="currentColor" strokeOpacity="0.25" />
                  <circle cx={90} cy={90} r={65} fill="none" stroke="currentColor" strokeOpacity="0.4" />
                  <line x1={90} y1={90} x2={90 + trigPoint.cos * 65} y2={90 - trigPoint.sin * 65} stroke="#d97706" strokeWidth="2.5" />
                  <circle cx={90 + trigPoint.cos * 65} cy={90 - trigPoint.sin * 65} r={5} fill="#d97706" />
                </svg>
              </div>
            </div>
          )}

          {labSection === 'newton' && (
            <div className="rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] p-4 grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
              <div className="space-y-2.5 text-xs">
                <div className="flex flex-wrap gap-1.5">
                  <button type="button" onClick={() => { setNewtonTm(25); setNewtonT0(90); setNewtonK(Math.log(13 / 8) / 10); setNewtonTime(20); }} className="px-2.5 py-1 rounded-md border border-[#D8D3C8] dark:border-[#34322E] text-[11px] font-medium cursor-pointer">
                    Mẫu 2: 90°C → 65°C (10p)
                  </button>
                  <button type="button" onClick={() => { setNewtonTm(24); setNewtonT0(280); setNewtonK(Math.log(128 / 111) / 2); setNewtonTime(35.78); }} className="px-2.5 py-1 rounded-md border border-amber-400/80 bg-amber-50/70 dark:bg-amber-950/30 text-[11px] font-medium cursor-pointer">
                    K26-001 Câu 4: 280°C → 44°C
                  </button>
                </div>
                <p className="text-[11px] text-amber-800 dark:text-amber-300 font-medium">Nhãn nguồn: Giảng viên bổ sung · T(t) = T_m + (T₀ − T_m)e^(−kt)</p>
                <label className="block">Môi trường T_m = {newtonTm}°C <input type="range" min={0} max={50} value={newtonTm} onChange={(e) => setNewtonTm(Number(e.target.value))} className="w-full" /></label>
                <label className="block">Ban đầu T₀ = {newtonT0}°C <input type="range" min={40} max={300} value={newtonT0} onChange={(e) => setNewtonT0(Number(e.target.value))} className="w-full" /></label>
                <label className="block">Thời điểm t = {newtonTime.toFixed(2)} phút <input type="range" min={0} max={60} step={0.5} value={newtonTime} onChange={(e) => setNewtonTime(Number(e.target.value))} className="w-full" /></label>
                <p className="p-2 rounded-lg bg-[#FFFFFF] dark:bg-[#1C1B19] border border-[#E6E2DA] dark:border-[#2D2B28] font-mono">
                  T({fmtNum(newtonTime, 2)}) = <strong>{fmtNum(computeNewtonCooling({ Tm: newtonTm, T0: newtonT0, k: newtonK, t: newtonTime }), 2)} °C</strong> (k ≈ {fmtNum(newtonK, 5)} p⁻¹)
                </p>
              </div>
              <svg viewBox="0 0 260 140" className="w-full h-36 bg-[#FFFFFF] dark:bg-[#1C1B19] rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28]" aria-label="Đồ thị nguội dần Newton">
                {(() => {
                  const maxT = Math.max(newtonT0, newtonTm + 10) * 1.05;
                  const yTm = 125 - (newtonTm / maxT) * 110;
                  const pts = Array.from({ length: 41 }, (_, i) => {
                    const tt = (i / 40) * 60;
                    const tv = computeNewtonCooling({ Tm: newtonTm, T0: newtonT0, k: newtonK, t: tt });
                    return `${15 + (tt / 60) * 230},${125 - (tv / maxT) * 110}`;
                  }).join(' ');
                  const cx = 15 + (Math.min(60, newtonTime) / 60) * 230;
                  const cy = 125 - (computeNewtonCooling({ Tm: newtonTm, T0: newtonT0, k: newtonK, t: newtonTime }) / maxT) * 110;
                  return (
                    <>
                      <line x1={15} y1={yTm} x2={245} y2={yTm} stroke="#0f766e" strokeDasharray="4 3" />
                      <text x={18} y={Math.max(12, yTm - 4)} fontSize="9" fill="#0f766e">T_m = {newtonTm}°C</text>
                      <polyline fill="none" stroke="#d97706" strokeWidth="2.5" points={pts} />
                      <circle cx={cx} cy={cy} r={4.5} fill="#b45309" />
                    </>
                  );
                })()}
              </svg>
            </div>
          )}

          {labSection === 'matrix' && (
            <div className="rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] p-4 space-y-3 text-xs">
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => { setM00('1'); setM01('2'); setM10('2'); setM11('4'); }} className="px-2.5 py-1 rounded-md border border-[#D8D3C8] dark:border-[#34322E] text-[11px] font-medium cursor-pointer">
                  Preset T06: [[1,2],[2,4]] (suy biến)
                </button>
                <button type="button" onClick={() => { setM00('-1'); setM01('2'); setM10('-6'); setM11('13'); }} className="px-2.5 py-1 rounded-md border border-[#D8D3C8] dark:border-[#34322E] text-[11px] font-medium cursor-pointer">
                  K26 TN7: [[-1,2],[-6,13]]
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-5">
                <div className="grid grid-cols-2 gap-1.5 w-36">
                  {[
                    [m00, setM00],
                    [m01, setM01],
                    [m10, setM10],
                    [m11, setM11],
                  ].map(([v, setV], i) => (
                    <input
                      key={i}
                      value={v as string}
                      onChange={(e) => (setV as (x: string) => void)(e.target.value)}
                      className="w-full px-2 py-2 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] text-center font-mono"
                    />
                  ))}
                </div>
                <div className="space-y-1 font-mono">
                  <p>det(A) = <strong>{fmtNum(matResult.det)}</strong> · rank(A) = <strong>{matResult.rank}</strong></p>
                  {matResult.invertible && matResult.inverse ? (
                    <p className="text-emerald-700 dark:text-emerald-400">
                      Khả nghịch! A⁻¹ = [[{fmtNum(matResult.inverse[0][0])}, {fmtNum(matResult.inverse[0][1])}], [{fmtNum(matResult.inverse[1][0])}, {fmtNum(matResult.inverse[1][1])}]]
                    </p>
                  ) : (
                    <p className="text-rose-700 dark:text-rose-400 font-sans">
                      Không tồn tại ma trận nghịch đảo A⁻¹ vì det(A) = 0 (hai hàng phụ thuộc tuyến tính).
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 2: 4 PARALLEL K26 EXAMS ==================== */}
      {tab === 'k26_exam' && (
        <div className="space-y-4">
          {!examLocked && (
            <ExamWeaknessStrip
              subjectCode="MATH101"
              domain="exam"
              records={attemptRecords}
              onSaveMistake={onSaveMistake}
            />
          )}
          {lastSubmitted ? (
            renderExamReview(lastSubmitted)
          ) : !studioState.activeExam ? (
            <div className="rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] p-4 sm:p-5 space-y-4">
              <div className="space-y-1">
                <h3 className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                  Bộ 4 đề thi thử Toán Cao Cấp K26 (75 phút · 10 TN + 4 TL · Thang 10)
                </h3>
                <p className="text-xs text-[#6B655E] dark:text-[#9B958C]">
                  Gồm 1 đề mẫu gốc <code>K26-001</code> và 3 đề song song mới (<code>K26-002</code>, <code>K26-003</code>, <code>K26-004</code>) đã kiểm toán chính xác phân số &amp; đối chiếu chéo ChatGPT ↔ Gemini. Trong giờ thi, hệ thống khóa sổ tay, gợi ý và AI.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {CALCULUS_EXAM_PACKS.map((pack) => {
                  const active = selectedExamPackId === pack.id;
                  return (
                    <button
                      key={pack.id}
                      type="button"
                      onClick={() => setSelectedExamPackId(pack.id)}
                      className={`text-left rounded-xl border p-3.5 space-y-1 cursor-pointer transition-colors min-w-0 ${
                        active
                          ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40'
                          : 'border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] hover:border-amber-300'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                          {pack.shortLabel}
                        </span>
                        <span className="text-[10px] font-mono text-amber-700 dark:text-amber-300">
                          {pack.durationMinutes}p
                        </span>
                      </div>
                      <p className="text-[11px] font-medium text-[#44403C] dark:text-[#D6D3CD]">
                        {pack.code} · {pack.levelBadge}
                      </p>
                      <p className="text-[10px] text-[#6B655E] dark:text-[#9B958C] line-clamp-2">
                        {pack.subtitle}
                      </p>
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={startK26Exam}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-semibold cursor-pointer"
              >
                <Clock className="w-4 h-4" />
                <span>Bắt đầu làm {activeExamPack.code} ({activeExamPack.durationMinutes} phút)</span>
              </button>

              {studioState.examHistory.length > 0 && (
                <div className="pt-3 border-t border-[#E6E2DA] dark:border-[#2D2B28] space-y-1.5">
                  <p className="text-[11px] font-semibold text-[#6B655E] dark:text-[#9B958C]">
                    Lịch sử thi gần đây ({studioState.examHistory.length} lượt):
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {studioState.examHistory.slice(0, 6).map((h) => {
                      const p = CALCULUS_EXAM_PACKS.find((x) => x.id === h.examId) || CALCULUS_EXAM_PACKS[0];
                      const grad = p.mcqs.filter((q) => !q.pendingVerification);
                      const ok = grad.filter((q) => h.mcqResponses[q.id] === q.correctIndex).length;
                      return (
                        <button
                          key={h.submissionId || h.startedAt}
                          type="button"
                          onClick={() => {
                            setLastSubmitted(h);
                            setOnlyMissedReview(false);
                          }}
                          className="px-2.5 py-1 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[11px] cursor-pointer hover:border-amber-400"
                        >
                          {p.code} · TN {ok}/{grad.length}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-[#6B655E] dark:text-[#9B958C]">
                  Phần I · 10 câu Trắc nghiệm ({activeExamPack.mcqPointsTotal}đ · Chú ý chế độ Casio RAD)
                </p>
                {activeExamPack.mcqs.map((q) => {
                  const picked = studioState.activeExam!.mcqResponses[q.id];
                  const flagged = studioState.activeExam!.flaggedIds.includes(q.id);
                  return (
                    <div key={q.id} className="rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] p-4 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-semibold text-[#1C1917] dark:text-[#F2EFE9]">Câu {q.number}</span>
                          <span className="px-2 py-0.5 rounded-full bg-[#F2EFE9] dark:bg-[#2A2824] text-[10px] font-medium">{q.chapter} · {q.topic}</span>
                          {q.mode && q.mode !== 'NONE' && (
                            <span className="px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-950/50 text-indigo-800 dark:text-indigo-200 text-[10px] font-semibold">
                              Casio {q.mode}
                            </span>
                          )}
                          {q.pendingVerification && (
                            <span className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/50 text-amber-900 dark:text-amber-200 text-[10px] font-semibold inline-flex items-center gap-1">
                              <AlertTriangle className="w-3 h-3" /> Chờ đối chiếu bản in (không chấm 0)
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setStudioState((prev) => {
                              if (!prev.activeExam) return prev;
                              const set = new Set(prev.activeExam.flaggedIds);
                              if (set.has(q.id)) set.delete(q.id);
                              else set.add(q.id);
                              return { ...prev, activeExam: { ...prev.activeExam, flaggedIds: [...set] } };
                            })
                          }
                          className={`inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded border cursor-pointer ${
                            flagged ? 'border-amber-500 bg-amber-50 text-amber-900 dark:bg-amber-950/40 dark:text-amber-200' : 'border-[#E6E2DA] dark:border-[#2D2B28] text-[#6B655E]'
                          }`}
                        >
                          <Flag className="w-3 h-3" /> {flagged ? 'Đã gắn cờ' : 'Đánh dấu'}
                        </button>
                      </div>
                      <div className="text-xs sm:text-sm text-[#1C1917] dark:text-[#F2EFE9] overflow-x-auto">
                        <InlineMathText text={q.prompt} />
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {q.options.map((opt, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() =>
                              setStudioState((prev) =>
                                prev.activeExam
                                  ? {
                                      ...prev,
                                      activeExam: {
                                        ...prev.activeExam,
                                        mcqResponses: { ...prev.activeExam.mcqResponses, [q.id]: idx },
                                      },
                                    }
                                  : prev
                              )
                            }
                            className={`text-left px-3 py-2 rounded-lg border text-xs cursor-pointer transition-colors overflow-x-auto ${
                              picked === idx
                                ? 'border-amber-600 bg-amber-50 dark:bg-amber-950/40 text-amber-950 dark:text-amber-100 font-medium'
                                : 'border-[#E6E2DA] dark:border-[#2D2B28] hover:bg-[#FAF9F6] dark:hover:bg-[#24221F]'
                            }`}
                          >
                            <span className="font-semibold mr-1.5">{String.fromCharCode(65 + idx)}.</span>
                            <InlineMathText text={opt} />
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="space-y-3 pt-3 border-t border-[#E6E2DA] dark:border-[#2D2B28]">
                <p className="text-xs font-semibold uppercase tracking-wide text-[#6B655E] dark:text-[#9B958C]">
                  Phần II · 4 câu Tự luận ({activeExamPack.essayPointsTotal}đ · Nháp tự lưu, mở barem sau khi nộp)
                </p>
                {activeExamPack.essays.map((es) => (
                  <div key={es.id} className="rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] p-4 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                        {es.code} · {es.title}
                      </span>
                      <span className="text-[11px] font-mono text-amber-700 dark:text-amber-300">
                        {es.maxPoints.toFixed(2).replace('.', ',')}đ {es.angleMode ? `· Casio ${es.angleMode}` : ''}
                      </span>
                    </div>
                    <div className="text-xs text-[#292524] dark:text-[#E5E0D8] overflow-x-auto">
                      <InlineMathText text={es.prompt} />
                    </div>
                    <textarea
                      rows={3}
                      value={studioState.activeExam!.essayNotes[es.id] ?? ''}
                      onChange={(e) =>
                        setStudioState((prev) =>
                          prev.activeExam
                            ? {
                                ...prev,
                                activeExam: {
                                  ...prev.activeExam,
                                  essayNotes: {
                                    ...prev.activeExam.essayNotes,
                                    [es.id]: e.target.value,
                                  },
                                },
                              }
                            : prev
                        )
                      }
                      placeholder="Ghi dàn ý hoặc đáp số làm trên giấy tại đây..."
                      className="w-full px-3 py-2 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FAF9F6] dark:bg-[#141312] text-xs font-mono"
                    />
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#E6E2DA] dark:border-[#2D2B28]">
                <p className="text-xs text-[#6B655E] dark:text-[#9B958C]">
                  Bấm Nộp bài để chấm tự động TN &amp; mở barem tự chấm TL1–TL4.
                </p>
                <button
                  type="button"
                  onClick={submitActiveExam}
                  className="px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer"
                >
                  Nộp bài &amp; Xem lời giải
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 3: ESSAYS (5-STEP HINT LADDER) ==================== */}
      {!examLocked && tab === 'essays' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {allEssayChoices.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedEssayId(p.id)}
                className={`px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${
                  activeEssay.id === p.id
                    ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40 text-amber-950 dark:text-amber-100'
                    : 'border-[#E6E2DA] dark:border-[#2D2B28] text-[#6B655E] dark:text-[#9B958C]'
                }`}
              >
                {p.code}
              </button>
            ))}
          </div>

          <div className="rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] p-4 space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              <span className="font-semibold text-amber-800 dark:text-amber-300">{activeEssay.bookRef}</span>
              <span className="px-2 py-0.5 rounded-full bg-[#E6E2DA]/70 dark:bg-[#2A2824]">{activeEssay.sourceLabel}</span>
              {activeEssay.inK26Sample && (
                <span className="px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-950/50 text-indigo-800 dark:text-indigo-200 font-semibold">
                  Có trong đề mẫu 001
                </span>
              )}
              {activeEssay.angleMode && (
                <span className="px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950/50 text-rose-800 dark:text-rose-200 font-semibold">
                  Casio {activeEssay.angleMode}
                </span>
              )}
            </div>
            <h3 className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9]">{activeEssay.title}</h3>
            {activeEssay.pendingFigureNote && (
              <p className="text-[11px] text-amber-800 dark:text-amber-300">⚠️ {activeEssay.pendingFigureNote}</p>
            )}
            <div className="text-xs sm:text-sm text-[#1C1917] dark:text-[#F2EFE9]">
              <InlineMathText text={activeEssay.prompt} />
            </div>

            {/* 5-step Hint Ladder */}
            <div className="space-y-2 pt-2 border-t border-[#E6E2DA] dark:border-[#2D2B28]">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={curHintsShown >= 5}
                  onClick={() =>
                    setRevealedHintsByEssay((prev) => ({
                      ...prev,
                      [activeEssay.id]: Math.min(5, (prev[activeEssay.id] ?? 0) + 1),
                    }))
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-indigo-300 dark:border-indigo-700 bg-indigo-50 dark:bg-indigo-950/30 text-xs font-medium text-indigo-900 dark:text-indigo-200 cursor-pointer disabled:opacity-40"
                >
                  <Lightbulb className="w-3.5 h-3.5" />
                  <span>Mở gợi ý nấc {Math.min(5, curHintsShown + 1)}/5</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setRevealedHintsByEssay((prev) => ({ ...prev, [activeEssay.id]: 0 }))
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] text-xs cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" /> Làm lại sạch
                </button>
                <span className="text-[11px] text-[#6B655E]">
                  {curHintsShown === 0 ? 'Trạng thái: Tự giải độc lập (chưa mở gợi ý)' : `Đã mở ${curHintsShown}/5 nấc gợi ý (tính là có hỗ trợ)`}
                </span>
              </div>
              {curHintsShown > 0 && (
                <ol className="space-y-1.5 pl-4 list-decimal text-xs text-[#292524] dark:text-[#E5E0D8]">
                  {activeEssay.hints.slice(0, curHintsShown).map((h, i) => (
                    <li key={i}><InlineMathText text={h} /></li>
                  ))}
                </ol>
              )}
              {curHintsShown >= 5 && (
                <div className="p-3 rounded-lg bg-[#FFFFFF] dark:bg-[#1C1B19] border border-[#E6E2DA] dark:border-[#2D2B28] text-xs space-y-1">
                  <MarkdownRenderer content={activeEssay.solutionMarkdown} compact />
                  <p className="text-[11px] text-emerald-700 dark:text-emerald-400">
                    ✓ Cách giải tương đương: {activeEssay.equivalentNote}
                  </p>
                </div>
              )}
            </div>

            {/* Barem self-check */}
            <div className="space-y-2 pt-2 border-t border-[#E6E2DA] dark:border-[#2D2B28]">
              <p className="text-xs font-semibold">
                Barem tự chấm: {essayScore.toFixed(2).replace('.', ',')} / {activeEssay.maxPoints.toFixed(2).replace('.', ',')} điểm
              </p>
              <div className="space-y-1">
                {activeEssay.rubric.map((step, i) => (
                  <label key={i} className="flex items-center gap-2 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(curRubricChecks[i])}
                      onChange={(e) => {
                        const next = [...curRubricChecks];
                        next[i] = e.target.checked;
                        setEssayChecksById((prev) => ({ ...prev, [activeEssay.id]: next }));
                      }}
                    />
                    <span>{step.label}</span>
                    <span className="ml-auto font-mono text-[11px] text-[#6B655E]">
                      +{step.points.toFixed(2).replace('.', ',')}đ
                    </span>
                  </label>
                ))}
              </div>
              <textarea
                value={essayNote}
                onChange={(e) => setEssayNote(e.target.value)}
                rows={2}
                placeholder="Ghi chú ngắn bước làm trên giấy hoặc lỗi sai đầu tiên (tùy chọn)..."
                className="w-full px-3 py-2 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] text-xs"
              />
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setStudioState((prev) =>
                      recordEssayAttemptImmutable(prev, activeEssay.id, {
                        maxHintLevel: curHintsShown,
                        rubricChecks: curRubricChecks,
                        score: essayScore,
                        maxScore: activeEssay.maxPoints,
                        note: essayNote.trim() || undefined,
                      })
                    );
                    setEssayNote('');
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-semibold cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" /> Lưu lượt chấm (không ghi đè lượt trước)
                </button>
                {onAskTutor && (
                  <button
                    type="button"
                    onClick={() =>
                      onAskTutor(
                        `Nhờ em kiểm tra bài tự luận Toán Cao Cấp **${activeEssay.code} (${activeEssay.bookRef})**: ${activeEssay.prompt}\nNháp của anh: ${essayNote || '(anh muốn em gợi mở từng bước trước khi xem đáp án)'}`
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] text-xs font-medium cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-amber-500" /> Hỏi Em chữa bài
                  </button>
                )}
              </div>
              {essayHistory.length > 0 && (
                <div className="pt-2 text-[11px] text-[#6B655E] space-y-1">
                  <p className="font-semibold">Lịch sử nộp ({essayHistory.length} lượt — giữ nguyên lượt đầu):</p>
                  {essayHistory.map((h, i) => (
                    <p key={h.attemptId}>
                      Lượt {i + 1}: <strong>{h.score.toFixed(2).replace('.', ',')}/{h.maxScore.toFixed(2).replace('.', ',')}đ</strong> ·{' '}
                      {h.assisted ? `Có hỗ trợ (gợi ý ${h.maxHintLevel}/5)` : 'Tự giải độc lập ✓'}
                    </p>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 4: FORMULA HANDBOOK ==================== */}
      {!examLocked && tab === 'formulas' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#8A837A]" />
              <input
                value={formulaQuery}
                onChange={(e) => setFormulaQuery(e.target.value)}
                placeholder="Tìm không dấu: cos2a, cong thuc nhan doi, tinh tien, newton..."
                className="w-full pl-8 pr-3 py-2 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-xs"
              />
            </div>
            {(['ALL', 'C01', 'C02', 'C03', 'C04', 'C05', 'C06'] as const).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setFormulaChapter(c)}
                className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${
                  formulaChapter === c
                    ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40'
                    : 'border-[#E6E2DA] dark:border-[#2D2B28] text-[#6B655E]'
                }`}
              >
                {c === 'ALL' ? 'Tất cả' : c}
              </button>
            ))}
          </div>
          {pushedToast && (
            <p className="text-xs text-emerald-700 dark:text-emerald-400">✓ {pushedToast}</p>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredFormulas.map((card) => {
              const flipped = Boolean(flippedFormulaIds[card.id]);
              return (
                <div
                  key={card.id}
                  className="rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] p-3.5 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[10px] font-semibold text-amber-700 dark:text-amber-400">
                        {card.bookRef} · {card.sourceLabel} {card.inK26Sample ? '· K26-001' : ''}
                      </p>
                      <h4 className="text-xs sm:text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                        {card.title}
                      </h4>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setFlippedFormulaIds((prev) => ({ ...prev, [card.id]: !prev[card.id] }))
                      }
                      className="px-2 py-1 rounded border border-[#D8D3C8] dark:border-[#34322E] text-[10px] font-medium shrink-0 cursor-pointer"
                    >
                      {flipped ? 'Hiện công thức' : 'Lật thẻ'}
                    </button>
                  </div>
                  {!flipped ? (
                    <div className="overflow-x-auto py-1">
                      <InlineMathText text={`$$${card.latex}$$`} />
                    </div>
                  ) : (
                    <div className="text-xs space-y-1 text-[#292524] dark:text-[#E5E0D8]">
                      <p><strong>Điều kiện:</strong> <InlineMathText text={`$${card.conditions}$`} /></p>
                      <p className="text-rose-700 dark:text-rose-400"><strong>Bẫy:</strong> {card.trap}</p>
                      <p className="text-emerald-700 dark:text-emerald-400"><strong>Mẹo:</strong> {card.memoryTip}</p>
                    </div>
                  )}
                  <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1 border-t border-[#E6E2DA] dark:border-[#2D2B28]">
                    <div className="flex gap-1">
                      {(['again', 'hard', 'good', 'easy'] as const).map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() =>
                            setStudioState((prev) => ({
                              ...prev,
                              formulaMastery: { ...prev.formulaMastery, [card.id]: r },
                            }))
                          }
                          className={`px-2 py-0.5 rounded text-[10px] cursor-pointer border ${
                            studioState.formulaMastery[card.id] === r
                              ? 'border-amber-600 bg-amber-100 dark:bg-amber-950/50 font-semibold'
                              : 'border-[#E6E2DA] dark:border-[#2D2B28]'
                          }`}
                        >
                          {r === 'again' ? 'Quên' : r === 'hard' ? 'Khó' : r === 'good' ? 'Tốt' : 'Dễ'}
                        </button>
                      ))}
                    </div>
                    {onPushFormulaToSm2 && (
                      <button
                        type="button"
                        onClick={() => {
                          onPushFormulaToSm2({
                            front: `${card.title} (${card.bookRef})`,
                            back: `$${card.latex}$\n\nĐiều kiện: $${card.conditions}$\nBẫy: ${card.trap}`,
                            tags: ['math101', card.chapter.toLowerCase()],
                          });
                          setPushedToast(`Đã đẩy "${card.title}" vào Flashcard SM-2!`);
                          window.setTimeout(() => setPushedToast(null), 2500);
                        }}
                        className="text-[10px] font-semibold text-indigo-700 dark:text-indigo-300 cursor-pointer"
                      >
                        + Đẩy SM-2
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ==================== TAB 5: CASIO GUIDE ==================== */}
      {!examLocked && tab === 'casio' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {CASIO_FX880_GUIDE_ITEMS.map((item) => (
            <div key={item.id} className="rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] p-4 space-y-2 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="font-semibold text-[#1C1917] dark:text-[#F2EFE9]">{item.title}</h4>
                <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                  item.verificationStatus.startsWith('Đã kiểm')
                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                    : 'bg-amber-100 text-amber-900 dark:bg-amber-950/50 dark:text-amber-200'
                }`}>
                  {item.verificationStatus}
                </span>
              </div>
              <p className="text-[#6B655E] dark:text-[#9B958C]"><InlineMathText text={item.purpose} /></p>
              <ol className="list-decimal pl-4 space-y-1 text-[#292524] dark:text-[#E5E0D8]">
                {item.steps.map((s, i) => (
                  <li key={i}><InlineMathText text={s} /></li>
                ))}
              </ol>
              <p className="text-rose-700 dark:text-rose-400"><strong>Bẫy:</strong> <InlineMathText text={item.trap} /></p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};

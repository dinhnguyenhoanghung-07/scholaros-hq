import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Code2,
  Eye,
  EyeOff,
  Lightbulb,
  Lock,
  RotateCcw,
} from 'lucide-react';
import { CPP_SEMESTER_BRIDGE_PROBLEMS } from '../../data/cppSemesterBridgeData';
import {
  CppBridgeExamState,
  loadCppBridgeExamState,
  saveCppBridgeExamState,
} from '../../utils/mathStudioStorage';

function fmtClock(msLeft: number): string {
  const s = Math.max(0, Math.floor(msLeft / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export interface CppSemesterBridgePanelProps {
  initialProblemId?: string | null;
  onConsumeInitialProblemId?: () => void;
}

export const CppSemesterBridgePanel: React.FC<CppSemesterBridgePanelProps> = ({
  initialProblemId,
  onConsumeInitialProblemId,
}) => {
  const [selectedId, setSelectedId] = useState(
    initialProblemId && CPP_SEMESTER_BRIDGE_PROBLEMS.some((p) => p.id === initialProblemId)
      ? initialProblemId
      : CPP_SEMESTER_BRIDGE_PROBLEMS[0].id
  );
  const [hintCount, setHintCount] = useState<Record<string, number>>({});
  const [showSolution, setShowSolution] = useState<Record<string, boolean>>({});
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [exam, setExam] = useState<CppBridgeExamState | null>(() => loadCppBridgeExamState());
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [examPack, setExamPack] = useState<'p01_p02' | 'p01_n15_n16'>('p01_p02');

  useEffect(() => {
    if (!initialProblemId) return;
    if (CPP_SEMESTER_BRIDGE_PROBLEMS.some((p) => p.id === initialProblemId)) {
      setSelectedId(initialProblemId);
    }
    onConsumeInitialProblemId?.();
  }, [initialProblemId, onConsumeInitialProblemId]);

  useEffect(() => {
    saveCppBridgeExamState(exam);
  }, [exam]);

  useEffect(() => {
    if (!exam || !exam.active || exam.submitted) return;
    const id = window.setInterval(() => {
      const t = Date.now();
      setNowMs(t);
      if (t >= exam.deadlineMs) {
        setExam((prev) =>
          prev ? { ...prev, active: false, submitted: true, submittedAt: new Date().toISOString() } : null
        );
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [exam]);

  const examLocked = Boolean(exam && exam.active && !exam.submitted);
  const allowedExamIds = useMemo(() => {
    if (!examLocked || !exam) return null;
    return exam.packId === 'p01_p02' ? ['cpp-p01', 'cpp-p02'] : ['cpp-p01', 'cpp-n15', 'cpp-n16'];
  }, [examLocked, exam]);

  const visibleProblems = useMemo(() => {
    if (!allowedExamIds) return CPP_SEMESTER_BRIDGE_PROBLEMS;
    return CPP_SEMESTER_BRIDGE_PROBLEMS.filter((p) => allowedExamIds.includes(p.id));
  }, [allowedExamIds]);

  const activeProblem =
    visibleProblems.find((p) => p.id === selectedId) || visibleProblems[0];

  const codeValue = examLocked
    ? (exam?.drafts[activeProblem.id] ?? activeProblem.starterCode)
    : (drafts[activeProblem.id] ?? activeProblem.starterCode);

  function updateCode(val: string) {
    if (examLocked) {
      setExam((prev) =>
        prev ? { ...prev, drafts: { ...prev.drafts, [activeProblem.id]: val } } : null
      );
    } else {
      setDrafts((prev) => ({ ...prev, [activeProblem.id]: val }));
    }
  }

  function start60MinExam() {
    const start = Date.now();
    const firstId = 'cpp-p01';
    setSelectedId(firstId);
    setShowSolution({});
    setNowMs(start);
    setExam({
      active: true,
      packId: examPack,
      startedAt: new Date(start).toISOString(),
      deadlineMs: start + 60 * 60 * 1000,
      drafts: {},
      submitted: false,
    });
  }

  const shownHints = examLocked ? 0 : (hintCount[activeProblem.id] ?? 0);
  const solVisible = !examLocked && Boolean(showSolution[activeProblem.id]);

  return (
    <section
      aria-label="Cầu nối Ôn học kỳ C++17 (N01–N20 & Đề 60p P01/P02)"
      className="rounded-2xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] p-4 sm:p-6 space-y-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-indigo-700 dark:text-indigo-400">
            CS101 · Cầu nối Ôn học kỳ (Tách riêng khỏi 70 bài Arena gốc)
          </p>
          <h2 className="text-base font-editorial font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
            20 bài nền tảng N01–N20 + Đề luyện 60p (P01 / P02 · b1.cpp & b2.cpp)
          </h2>
        </div>

        {examLocked && exam ? (
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-rose-100 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-800 text-xs font-semibold text-rose-900 dark:text-rose-200 tabular-nums">
              <Lock className="w-3.5 h-3.5" /> Còn {fmtClock(exam.deadlineMs - nowMs)}
            </span>
            <button
              type="button"
              onClick={() =>
                setExam((prev) =>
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
              value={examPack}
              onChange={(e) => setExamPack(e.target.value as 'p01_p02' | 'p01_n15_n16')}
              className="px-2.5 py-1.5 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FAF9F6] dark:bg-[#141312] text-xs"
            >
              <option value="p01_p02">Đề 60p: P01 + P02 (có Chuỗi)</option>
              <option value="p01_n15_n16">Đề 60p: P01 + N15 + N16 (đến Mảng 2D)</option>
            </select>
            <button
              type="button"
              onClick={start60MinExam}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-semibold cursor-pointer"
            >
              <Clock className="w-3.5 h-3.5" /> Bắt đầu thi thử 60p
            </button>
          </div>
        )}
      </div>

      {examLocked && (
        <div className="rounded-xl border border-amber-300 dark:border-amber-700/70 bg-amber-50/80 dark:bg-amber-950/30 px-4 py-2 text-xs text-amber-950 dark:text-amber-100">
          <strong>Chế độ thi 60 phút đang bật:</strong> Đã khóa toàn bộ gợi ý, lời giải mẫu và AI; code nháp & đồng hồ tự lưu khi tải lại trang (CP10/CP11).
        </div>
      )}

      {exam?.submitted && (
        <div className="rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50/60 dark:bg-emerald-950/20 px-4 py-2 text-xs text-emerald-900 dark:text-emerald-200 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" /> Đã nộp bài luyện 60p lúc {new Date(exam.submittedAt!).toLocaleTimeString('vi-VN')} — anh có thể mở lời giải mẫu để tự đối chiếu từng yêu cầu!
          </span>
          <button
            type="button"
            onClick={() => setExam(null)}
            className="underline font-medium cursor-pointer shrink-0"
          >
            Đóng thông báo
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-4 space-y-1.5 max-h-[420px] overflow-y-auto pr-1">
          {visibleProblems.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setSelectedId(p.id)}
              className={`w-full text-left px-3 py-2 rounded-lg border text-xs cursor-pointer transition-colors ${
                p.id === activeProblem.id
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
              <span>{activeProblem.title}</span>
            </h3>
            <p className="text-[#292524] dark:text-[#E5E0D8] leading-relaxed">{activeProblem.statement}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 font-mono text-[11px]">
              <div className="p-2 rounded bg-[#FFFFFF] dark:bg-[#1C1B19] border border-[#E6E2DA] dark:border-[#2D2B28]">
                <span className="text-[10px] text-[#6B655E] block font-sans">Ví dụ Input</span>
                <pre className="whitespace-pre-wrap">{activeProblem.sampleInput}</pre>
              </div>
              <div className="p-2 rounded bg-[#FFFFFF] dark:bg-[#1C1B19] border border-[#E6E2DA] dark:border-[#2D2B28]">
                <span className="text-[10px] text-[#6B655E] block font-sans">Ví dụ Output</span>
                <pre className="whitespace-pre-wrap">{activeProblem.sampleOutput}</pre>
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[#57534E] dark:text-[#C7C2BA]">Nháp code C++17 (tự lưu cục bộ):</span>
              <button
                type="button"
                onClick={() => updateCode(activeProblem.starterCode)}
                className="inline-flex items-center gap-1 text-[11px] text-[#6B655E] cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" /> Khung gốc
              </button>
            </div>
            <textarea
              value={codeValue}
              onChange={(e) => updateCode(e.target.value)}
              rows={9}
              spellCheck={false}
              className="w-full p-3 rounded-xl border border-[#D8D3C8] dark:border-[#34322E] bg-[#1C1917] text-[#FAF9F6] font-mono text-xs leading-relaxed"
            />
          </div>

          {!examLocked && (
            <div className="space-y-2">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={shownHints >= activeProblem.hints.length}
                  onClick={() =>
                    setHintCount((prev) => ({
                      ...prev,
                      [activeProblem.id]: Math.min(activeProblem.hints.length, (prev[activeProblem.id] ?? 0) + 1),
                    }))
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-indigo-300 dark:border-indigo-700 text-xs cursor-pointer disabled:opacity-40"
                >
                  <Lightbulb className="w-3.5 h-3.5" /> Mở gợi ý ({shownHints}/{activeProblem.hints.length})
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setShowSolution((prev) => ({ ...prev, [activeProblem.id]: !prev[activeProblem.id] }))
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] text-xs cursor-pointer"
                >
                  {solVisible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  <span>{solVisible ? 'Ẩn lời giải mẫu' : 'Xem lời giải mẫu C++17'}</span>
                </button>
              </div>
              {shownHints > 0 && (
                <ul className="list-disc pl-5 text-xs space-y-1 text-[#292524] dark:text-[#E5E0D8]">
                  {activeProblem.hints.slice(0, shownHints).map((h, i) => (
                    <li key={i}>{h}</li>
                  ))}
                </ul>
              )}
              {solVisible && (
                <pre className="p-3 rounded-xl bg-[#1C1917] text-emerald-200 font-mono text-[11px] overflow-x-auto leading-relaxed">
                  {activeProblem.solutionCode}
                </pre>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

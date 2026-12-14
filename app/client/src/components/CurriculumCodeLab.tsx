import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Code2,
  Eye,
  FlaskConical,
  Lightbulb,
  Loader2,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Terminal,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  CURRICULUM_LESSONS,
  CURRICULUM_TRACKS,
  CurriculumExercise,
  CurriculumTrackId,
  ExerciseDifficulty,
} from '../data/curriculumData';
import { CodeCapabilities, fetchCodeCapabilities, runCodeRemote } from '../services/aiClient';
import {
  CodeLanguage,
  CodeRunResponse,
  CodeTestCase,
  CodeVerdict,
  TutorContextInfo,
} from '../types';
import { MarkdownRenderer, InlineMathText } from './MarkdownRenderer';
import { AlgorithmVisualizer } from './AlgorithmVisualizer';
import {
  isTypingSoundEnabled,
  playTypingKeySound,
  setTypingSoundEnabled,
  subscribeAudioPrefs,
} from '../utils/audio';

interface CurriculumCodeLabProps {
  userName: string;
  companionName: string;
  onActiveContextChange?: (ctx: TutorContextInfo | null) => void;
  onAllTestsPassed?: (exerciseId?: string) => void;
}

type ExtendedCodeCapabilities = CodeCapabilities & {
  engines?: {
    cpp?: string;
    python?: string;
    javascript?: string;
  };
};

type ExtendedCodeRunResponse = CodeRunResponse & {
  engine?: string;
  engineLabel?: string;
};

function getEngineBadgeMeta(
  language: CodeLanguage,
  engine?: string,
  engineLabel?: string
): { label: string; cls: string } {
  const normEngine = (engine || '').toLowerCase();
  const normLabel = (engineLabel || '').toLowerCase();

  if (normEngine === 'native' || normEngine === 'native-node') {
    const label =
      language === 'cpp'
        ? 'GCC 17 Native'
        : language === 'python'
          ? 'Python 3 Native'
          : 'Node.js Native';
    return {
      label,
      cls: 'border-emerald-300/80 bg-emerald-50/90 text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300',
    };
  }

  if (
    normEngine === 'wandbox-gcc17' ||
    normEngine === 'wandbox-py3' ||
    normLabel.includes('wandbox') ||
    normLabel.includes('cloud')
  ) {
    const label =
      language === 'cpp'
        ? 'Cloud GCC 17'
        : language === 'python'
          ? 'Cloud Python 3'
          : 'Cloud Node.js';
    return {
      label,
      cls: 'border-sky-300/80 bg-sky-50/90 text-sky-800 dark:border-sky-800/60 dark:bg-sky-950/40 dark:text-sky-300',
    };
  }

  if (normEngine === 'ai-sandbox' || normLabel.includes('ai') || normLabel.includes('sandbox')) {
    const label =
      language === 'cpp'
        ? 'AI C++17 Sandbox'
        : language === 'python'
          ? 'AI Python Sandbox'
          : 'AI JS Sandbox';
    return {
      label,
      cls: 'border-violet-300/80 bg-violet-50/90 text-violet-800 dark:border-violet-800/60 dark:bg-violet-950/40 dark:text-violet-300',
    };
  }

  if (normLabel.includes('native') || normLabel.includes('g++') || normLabel.includes('clang')) {
    const label =
      language === 'cpp'
        ? 'GCC 17 Native'
        : language === 'python'
          ? 'Python 3 Native'
          : 'Node.js Native';
    return {
      label,
      cls: 'border-emerald-300/80 bg-emerald-50/90 text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300',
    };
  }

  const fallbackLabel =
    language === 'cpp'
      ? 'Judge chưa kết nối'
      : language === 'python'
        ? 'Python chưa kết nối'
        : 'Node.js chưa kết nối';
  return {
    label: fallbackLabel,
    cls: 'border-amber-300/80 bg-amber-50/90 text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-300',
  };
}

const DEFAULT_SANDBOX_SNIPPETS: Record<CodeLanguage, string> = {
  cpp: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n;
    if (cin >> n) {
        long long sum = 0;
        for (int i = 1; i <= n; ++i) sum += i;
        cout << "Tong 1..n = " << sum << "\\n";
    } else {
        cout << "Xin chao tu C++17 (GCC) ✨\\n";
    }
    return 0;
}`,
  python: `import sys

data = sys.stdin.read().strip()
if data:
    nums = [int(x) for x in data.split()]
    print("Tong =", sum(nums))
else:
    print("Xin chao tu Python 3 ✨")`,
  javascript: `const fs = require('fs');
const input = fs.readFileSync(0, 'utf8').trim();
if (input) {
  const nums = input.split(/\\s+/).map(Number);
  console.log('Tong =', nums.reduce((a, b) => a + b, 0));
} else {
  console.log('Xin chao tu Node.js ✨');
}`,
};

const DIFFICULTY_META: Record<ExerciseDifficulty, { label: string; badgeClass: string }> = {
  easy: {
    label: 'Dễ',
    badgeClass:
      'border-emerald-300/80 bg-emerald-50/80 text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300',
  },
  medium: {
    label: 'Vừa',
    badgeClass:
      'border-amber-300/80 bg-amber-50/80 text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-300',
  },
  hard: {
    label: 'Khó',
    badgeClass:
      'border-rose-300/80 bg-rose-50/80 text-rose-800 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-300',
  },
};

function verdictBadge(status: CodeVerdict): { label: string; cls: string } {
  switch (status) {
    case 'AC':
      return {
        label: 'AC · Chính xác',
        cls: 'text-[#15803D] dark:text-[#4ADE80] border-[#15803D]/40 bg-[#F0FDF4] dark:bg-[#12261A]',
      };
    case 'WA':
      return {
        label: 'WA · Sai kết quả',
        cls: 'text-[#B91C1C] dark:text-[#FCA5A5] border-[#B91C1C]/40 bg-[#FEF2F2] dark:bg-[#2A1515]',
      };
    case 'CE':
      return {
        label: 'CE · Lỗi biên dịch',
        cls: 'text-[#B45309] dark:text-[#FBBF24] border-[#B45309]/40 bg-[#FFFBEB] dark:bg-[#261E10]',
      };
    case 'TLE':
      return {
        label: 'TLE · Quá thời gian',
        cls: 'text-[#B45309] dark:text-[#FBBF24] border-[#B45309]/40 bg-[#FFFBEB] dark:bg-[#261E10]',
      };
    case 'RE':
      return {
        label: 'RE · Lỗi chạy',
        cls: 'text-[#B91C1C] dark:text-[#FCA5A5] border-[#B91C1C]/40 bg-[#FEF2F2] dark:bg-[#2A1515]',
      };
  }
}

export const CurriculumCodeLab: React.FC<CurriculumCodeLabProps> = ({
  userName,
  companionName,
  onActiveContextChange,
  onAllTestsPassed,
}) => {
  const anhLower = (userName || 'Anh').trim().toLowerCase();
  const em = (companionName || 'Em').trim() || 'Em';
  const emLower = em.toLowerCase();

  const [selectedTrack, setSelectedTrack] = useState<CurriculumTrackId>('cpp');
  const trackLessons = useMemo(
    () => CURRICULUM_LESSONS.filter((l) => l.trackId === selectedTrack),
    [selectedTrack]
  );
  const [selectedLessonId, setSelectedLessonId] = useState<string>(CURRICULUM_LESSONS[0].id);

  const activeLesson = useMemo(
    () => trackLessons.find((l) => l.id === selectedLessonId) || trackLessons[0],
    [trackLessons, selectedLessonId]
  );

  // Lab top-level mode: Curriculum & Compiler vs Step-by-Step Algorithm Visualizer
  const [labMode, setLabMode] = useState<'curriculum' | 'visualizer'>('curriculum');
  // Mobile or desktop layout switch: Lesson vs Compiler vs Split
  const [mobilePane, setMobilePane] = useState<'lesson' | 'compiler'>('lesson');
  const [expandedHints, setExpandedHints] = useState<Record<string, boolean>>({});
  const [expandedSolutions, setExpandedSolutions] = useState<Record<string, boolean>>({});

  // Interactive Code Runner & Auto-Grader state
  const [capabilities, setCapabilities] = useState<ExtendedCodeCapabilities | null>(null);
  const [language, setLanguage] = useState<CodeLanguage>('cpp');
  const [code, setCode] = useState<string>(DEFAULT_SANDBOX_SNIPPETS.cpp);
  const [stdin, setStdin] = useState<string>('10');
  const [activeExercise, setActiveExercise] = useState<CurriculumExercise | null>(null);
  const [testCases, setTestCases] = useState<CodeTestCase[]>([
    { label: 'Ví dụ 1', input: '10', expectedOutput: 'Tong 1..n = 55' },
  ]);
  const [testEditorOpen, setTestEditorOpen] = useState(false);
  const [running, setRunning] = useState(false);
  const [runError, setRunError] = useState<string | null>(null);
  const [runResult, setRunResult] = useState<ExtendedCodeRunResponse | null>(null);
  const [typingSoundOn, setTypingSoundOn] = useState<boolean>(() => isTypingSoundEnabled());

  useEffect(() => {
    return subscribeAudioPrefs(() => {
      setTypingSoundOn(isTypingSoundEnabled());
    });
  }, []);

  useEffect(() => {
    let mounted = true;
    void fetchCodeCapabilities().then((caps) => {
      if (mounted) setCapabilities(caps as ExtendedCodeCapabilities);
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!onActiveContextChange || !activeLesson) return;
    const track = CURRICULUM_TRACKS.find((t) => t.id === activeLesson.trackId);
    onActiveContextChange({
      id: `curriculum-${activeLesson.id}-${activeExercise?.id || 'theory'}`,
      kind: 'curriculum',
      label: `Giáo trình · ${activeLesson.title}`,
      title: activeExercise ? `${activeLesson.title} — ${activeExercise.title}` : activeLesson.title,
      content: `${activeLesson.theoryMarkdown.slice(0, 2200)}${
        activeExercise
          ? `\n\nBài đang làm (${activeExercise.title}):\n${activeExercise.prompt}\n\nCode hiện tại (${language}):\n\`\`\`${language}\n${code.slice(0, 2000)}\n\`\`\``
          : ''
      }`,
      domain: track?.domain || 'it',
    });
  }, [activeLesson, activeExercise, language, code, onActiveContextChange]);

  const handleSelectTrack = (trackId: CurriculumTrackId) => {
    setSelectedTrack(trackId);
    const first = CURRICULUM_LESSONS.find((l) => l.trackId === trackId);
    if (first) setSelectedLessonId(first.id);
  };

  const handleLoadExerciseToCompiler = (exercise: CurriculumExercise) => {
    if (!exercise.codeExercise) return;
    setActiveExercise(exercise);
    setLanguage(exercise.codeExercise.language);
    setCode(exercise.codeExercise.starterCode);
    setStdin(exercise.codeExercise.testCases[0]?.input || '');
    setTestCases(exercise.codeExercise.testCases);
    setRunResult(null);
    setRunError(null);
    setMobilePane('compiler');
  };

  const handleSwitchLanguage = (nextLang: CodeLanguage) => {
    setLanguage(nextLang);
    if (!activeExercise) {
      setCode(DEFAULT_SANDBOX_SNIPPETS[nextLang]);
      if (nextLang === 'cpp') {
        setStdin('10');
        setTestCases([{ label: 'Ví dụ 1', input: '10', expectedOutput: 'Tong 1..n = 55' }]);
      } else {
        setStdin('3 4 5');
        setTestCases([{ label: 'Ví dụ 1', input: '3 4 5', expectedOutput: 'Tong = 12' }]);
      }
    }
    setRunResult(null);
    setRunError(null);
  };

  const handleRunCustom = async () => {
    if (running) return;
    setRunning(true);
    setRunError(null);
    try {
      const res = (await runCodeRemote({
        language,
        code,
        stdin,
      })) as ExtendedCodeRunResponse;
      setRunResult(res);
    } catch (err) {
      setRunError(err instanceof Error ? err.message : 'Không thực thi được mã nguồn.');
    } finally {
      setRunning(false);
    }
  };

  const handleRunTestCases = async () => {
    if (running || testCases.length === 0) return;
    setRunning(true);
    setRunError(null);
    try {
      const res = (await runCodeRemote({
        language,
        code,
        testCases,
      })) as ExtendedCodeRunResponse;
      setRunResult(res);
      if (
        res.status === 'AC' &&
        typeof res.passed === 'number' &&
        typeof res.total === 'number' &&
        res.total > 0 &&
        res.passed === res.total
      ) {
        onAllTestsPassed?.(activeExercise?.id);
      }
    } catch (err) {
      setRunError(err instanceof Error ? err.message : 'Không chấm được test case lúc này.');
    } finally {
      setRunning(false);
    }
  };

  const handleAskEmReviewCode = () => {
    if (typeof window === 'undefined') return;
    const diagnostic = runResult
      ? `\n\n// Kết quả chạy gần nhất: ${runResult.status}${
          runResult.compileError ? `\n// Lỗi biên dịch: ${runResult.compileError.slice(0, 500)}` : ''
        }`
      : '';
    window.dispatchEvent(
      new CustomEvent('scholaros:explain-code', {
        detail: {
          language,
          code: `${activeExercise ? `// Bài tập: ${activeExercise.title}\n` : ''}${code}${diagnostic}`,
        },
      })
    );
  };

  return (
    <div className="space-y-5">
      {/* Mode Switcher: Giáo trình & Biên dịch vs Mô phỏng Thuật toán */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Chế độ thực hành"
          className="inline-flex p-1 rounded-xl bg-[#F2EFE9] dark:bg-[#1E1C19] border border-[#E6E2DA] dark:border-[#2D2B28]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={labMode === 'curriculum'}
            onClick={() => setLabMode('curriculum')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
              labMode === 'curriculum'
                ? 'bg-[#FFFFFF] dark:bg-[#2C2A26] text-[#1C1917] dark:text-[#F2EFE9] shadow-[0_1px_2px_rgba(28,25,23,0.08)]'
                : 'text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
            }`}
          >
            <Code2 className="w-3.5 h-3.5" />
            <span>Giáo trình & Luyện Code</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={labMode === 'visualizer'}
            onClick={() => setLabMode('visualizer')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
              labMode === 'visualizer'
                ? 'bg-[#FFFFFF] dark:bg-[#2C2A26] text-[#1C1917] dark:text-[#F2EFE9] shadow-[0_1px_2px_rgba(28,25,23,0.08)]'
                : 'text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
            }`}
          >
            <Play className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
            <span>Mô phỏng Thuật toán 🎬</span>
          </button>
        </div>

        {labMode === 'curriculum' && (
          <p className="text-xs text-stone-600 dark:text-stone-300">
            Hỗ trợ công thức toán KaTeX, biên dịch C++/Python/JS & tự chấm Test Cases
          </p>
        )}
      </div>

      {labMode === 'visualizer' ? (
        <AlgorithmVisualizer
          initialAlgo={selectedTrack === 'discrete' ? 'bfs' : 'binary-search'}
        />
      ) : (
      <>
      {/* Track Selector Strip */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
        {CURRICULUM_TRACKS.filter((track) =>
          CURRICULUM_LESSONS.some((l) => l.trackId === track.id)
        ).map((track) => {
          const isSelected = track.id === selectedTrack;
          const lessonCount = CURRICULUM_LESSONS.filter((l) => l.trackId === track.id).length;
          return (
            <button
              key={track.id}
              type="button"
              onClick={() => handleSelectTrack(track.id)}
              className={`p-4 rounded-xl border text-left transition-colors cursor-pointer ${
                isSelected
                  ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF9F6] dark:border-[#F2EFE9] dark:bg-[#F2EFE9] dark:text-[#141312]'
                  : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] hover:border-[#A8A29E]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold">
                  {track.icon} {track.label}
                </span>
                <span className={`text-[11px] font-mono tabular-nums ${isSelected ? 'opacity-80' : 'text-[#6B655E] dark:text-[#9B958C]'}`}>
                  {lessonCount} bài
                </span>
              </div>
              <p className={`mt-1.5 text-xs leading-relaxed ${isSelected ? 'opacity-85' : 'text-[#6B655E] dark:text-[#9B958C]'}`}>
                {track.description}
              </p>
            </button>
          );
        })}
      </div>

      {/* Mobile View Switcher (Lesson vs Compiler) */}
      <div className="xl:hidden flex items-center justify-between gap-2">
        <div className="inline-flex p-1 rounded-lg bg-[#F3F1EC] dark:bg-[#22201E] w-full">
          <button
            type="button"
            onClick={() => setMobilePane('lesson')}
            className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md text-xs font-medium cursor-pointer ${
              mobilePane === 'lesson'
                ? 'bg-[#FFFFFF] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9]'
                : 'text-[#6B655E] dark:text-[#9B958C]'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Giáo trình & Bài tập</span>
          </button>
          <button
            type="button"
            onClick={() => setMobilePane('compiler')}
            className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md text-xs font-medium cursor-pointer ${
              mobilePane === 'compiler'
                ? 'bg-[#FFFFFF] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9]'
                : 'text-[#6B655E] dark:text-[#9B958C]'
            }`}
          >
            <Terminal className="w-3.5 h-3.5" />
            <span>Trình biên dịch & Chấm Test</span>
          </button>
        </div>
      </div>

      {/* Main Split Curriculum + Live Compiler Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN: Lesson Selector + Theory Comparison Tables + Tiered Exercises */}
        <div
          className={`xl:col-span-7 space-y-5 ${
            mobilePane === 'lesson' ? 'block' : 'hidden xl:block'
          }`}
        >
          {/* Lesson Tabs */}
          <div className="p-3 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] flex flex-wrap gap-1.5">
            {trackLessons.map((lesson) => {
              const active = lesson.id === activeLesson?.id;
              return (
                <button
                  key={lesson.id}
                  type="button"
                  onClick={() => setSelectedLessonId(lesson.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] font-medium'
                      : 'bg-[#F5F3EE] dark:bg-[#24221F] text-[#44403C] dark:text-[#D6D1C8] hover:bg-[#EAE6DE] dark:hover:bg-[#2D2B28]'
                  }`}
                >
                  {lesson.title}
                </button>
              );
            })}
          </div>

          {activeLesson && (
            <div className="space-y-5">
              {/* Theory & Comparison Tables Card */}
              <div className="p-5 sm:p-6 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#EFECE6] dark:border-[#262422]">
                  <div className="space-y-1">
                    <h2 className="text-lg sm:text-xl font-editorial font-semibold leading-snug text-[#1C1917] dark:text-[#F2EFE9]">
                      {activeLesson.title}
                    </h2>
                    <p className="text-xs text-stone-600 dark:text-stone-300">
                      Ước lượng đọc & thực hành: ~{activeLesson.estimatedMinutes} phút · {activeLesson.summary}
                    </p>
                  </div>
                </div>
                <MarkdownRenderer content={activeLesson.theoryMarkdown} />
              </div>

              {/* Tiered Exercises: Dễ / Vừa / Khó */}
              <div className="space-y-3">
                <h2 className="text-base font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                  Bài tập phân bậc (Dễ · Vừa · Khó) 🎯
                </h2>

                {activeLesson.exercises.map((ex) => {
                  const diff = DIFFICULTY_META[ex.difficulty];
                  const showHint = Boolean(expandedHints[ex.id]);
                  const showSol = Boolean(expandedSolutions[ex.id]);
                  const isLoadedInCompiler = activeExercise?.id === ex.id;

                  return (
                    <div
                      key={ex.id}
                      className={`p-5 rounded-xl border bg-[#FFFFFF] dark:bg-[#1C1B19] space-y-3 transition-colors ${
                        isLoadedInCompiler
                          ? 'border-[#1C1917] dark:border-[#F2EFE9]'
                          : 'border-[#E6E2DA] dark:border-[#2D2B28]'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-medium ${diff.badgeClass}`}
                            >
                              Mức: {diff.label}
                            </span>
                            {ex.codeExercise && (
                              <span className="text-[11px] font-mono text-[#6B655E] dark:text-[#9B958C]">
                                {ex.codeExercise.language === 'cpp' ? 'C++17' : ex.codeExercise.language === 'python' ? 'Python 3' : 'JS'} · {ex.codeExercise.testCases.length} test cases
                              </span>
                            )}
                          </div>
                          <h3 className="text-sm sm:text-base font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                            {ex.title}
                          </h3>
                        </div>

                        {ex.codeExercise && (
                          <button
                            type="button"
                            onClick={() => handleLoadExerciseToCompiler(ex)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium hover:opacity-90 whitespace-nowrap cursor-pointer"
                          >
                            <Code2 className="w-3.5 h-3.5" />
                            <span>
                              {isLoadedInCompiler ? 'Đang mở bên trình biên dịch' : 'Làm bài trên trình biên dịch 💻'}
                            </span>
                          </button>
                        )}
                      </div>

                      <p className="text-sm text-[#292524] dark:text-[#E5E0D8] leading-relaxed">
                        <InlineMathText text={ex.prompt} />
                      </p>

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedHints((prev) => ({ ...prev, [ex.id]: !prev[ex.id] }))
                          }
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] text-xs text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
                        >
                          <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
                          <span>{showHint ? 'Ẩn gợi ý' : 'Xem gợi ý'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedSolutions((prev) => ({ ...prev, [ex.id]: !prev[ex.id] }))
                          }
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] text-xs text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>{showSol ? 'Ẩn lời giải' : 'Xem lời giải chi tiết'}</span>
                          {showSol ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                        </button>
                      </div>

                      {showHint && (
                        <div className="p-3 rounded-lg bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200/70 dark:border-amber-800/50 text-xs text-amber-900 dark:text-amber-200">
                          <strong>Gợi ý từ {emLower}:</strong> <InlineMathText text={ex.hint} />
                        </div>
                      )}

                      {showSol && (
                        <div className="p-4 rounded-lg bg-[#F5F3EE] dark:bg-[#181715] border border-[#E6E2DA] dark:border-[#2D2B28]">
                          <MarkdownRenderer content={ex.solutionMarkdown} compact />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: Live Code Runner & Auto Test Grader */}
        <div
          className={`xl:col-span-5 xl:sticky xl:top-20 space-y-4 ${
            mobilePane === 'compiler' ? 'block' : 'hidden xl:block'
          }`}
        >
          <div className="rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] overflow-hidden shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
            {/* Compiler Header */}
            <div className="px-4 py-3 border-b border-[#E6E2DA] dark:border-[#2D2B28] bg-[#F5F3EE] dark:bg-[#181715] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Terminal className="w-4 h-4 text-[#1C1917] dark:text-[#F2EFE9] shrink-0" />
                <div className="min-w-0 space-y-0.5">
                  <p className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9] truncate">
                    {activeExercise ? activeExercise.title : 'Trình biên dịch thực hành'}
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(() => {
                      const activeEngineKey =
                        (runResult && runResult.language === language ? runResult.engine : undefined) ||
                        capabilities?.engines?.[language];
                      const activeEngineLabel =
                        (runResult && runResult.language === language ? runResult.engineLabel : undefined) ||
                        capabilities?.versions?.[language];
                      const isReady = capabilities ? Boolean(capabilities[language]) : false;

                      if (!capabilities) {
                        return (
                          <span className="text-[11px] text-stone-600 dark:text-stone-300">
                            Đang kết nối động cơ biên dịch...
                          </span>
                        );
                      }

                      if (isReady) {
                        const badge = getEngineBadgeMeta(
                          language,
                          activeEngineKey,
                          activeEngineLabel
                        );
                        return (
                          <>
                            <span
                              className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[10px] font-mono font-medium leading-none ${badge.cls}`}
                            >
                              {badge.label}
                            </span>
                            <span className="text-[11px] text-stone-600 dark:text-stone-300 truncate">
                              Sẵn sàng
                            </span>
                          </>
                        );
                      }

                      return (
                        <span className="text-[11px] text-stone-600 dark:text-stone-300">
                          Đang kết nối sandbox {language.toUpperCase()}...
                        </span>
                      );
                    })()}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    const next = setTypingSoundEnabled(!typingSoundOn);
                    setTypingSoundOn(next);
                    if (next) playTypingKeySound('a', true);
                  }}
                  aria-pressed={typingSoundOn}
                  aria-label="Bật/tắt tiếng gõ phím"
                  title={
                    typingSoundOn
                      ? 'Bật/tắt tiếng gõ phím (Đang bật)'
                      : 'Bật/tắt tiếng gõ phím (Đang tắt)'
                  }
                  className={`inline-flex items-center justify-center px-2 py-1.5 rounded-lg border text-xs transition-colors cursor-pointer ${
                    typingSoundOn
                      ? 'border-[#1C1917]/35 dark:border-[#F2EFE9]/35 bg-[#FFFFFF] dark:bg-[#262420] text-[#1C1917] dark:text-[#F2EFE9]'
                      : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF]/60 dark:bg-[#1C1B19]/60 text-stone-400 dark:text-stone-500 opacity-65 hover:opacity-100'
                  }`}
                >
                  <span aria-hidden="true" className={typingSoundOn ? '' : 'grayscale'}>
                    ⌨️
                  </span>
                </button>
                <select
                  value={language}
                  onChange={(e) => handleSwitchLanguage(e.target.value as CodeLanguage)}
                  aria-label="Chọn ngôn ngữ lập trình"
                  className="px-2.5 py-1.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9]"
                >
                  <option value="cpp">C++ (GCC 17)</option>
                  <option value="python">Python 3</option>
                  <option value="javascript">JavaScript (Node)</option>
                </select>
                {activeExercise && (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveExercise(null);
                      setCode(DEFAULT_SANDBOX_SNIPPETS[language]);
                      setStdin('10');
                      setRunResult(null);
                    }}
                    className="px-2 py-1.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] text-[11px] text-[#6B655E] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
                    title="Chuyển về chế độ viết code tự do"
                  >
                    Tự do
                  </button>
                )}
              </div>
            </div>

            {/* Active Exercise Brief + Starter/Sample Controls */}
            {activeExercise && (
              <div className="px-4 py-2.5 border-b border-[#EFECE6] dark:border-[#262422] bg-[#FAF9F6] dark:bg-[#141312] space-y-2">
                <p className="text-xs text-[#292524] dark:text-[#E5E0D8] leading-relaxed">
                  {activeExercise.prompt}
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (activeExercise.codeExercise) {
                        setCode(activeExercise.codeExercise.starterCode);
                        setRunResult(null);
                      }
                    }}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#E6E2DA] dark:border-[#2D2B28] text-[11px] text-[#6B655E] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Khôi phục khung bài</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (activeExercise.codeExercise) {
                        setCode(activeExercise.codeExercise.sampleSolution);
                        setRunResult(null);
                      }
                    }}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#E6E2DA] dark:border-[#2D2B28] text-[11px] text-[#6B655E] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
                  >
                    <Eye className="w-3 h-3" />
                    <span>Nạp code mẫu</span>
                  </button>
                </div>
              </div>
            )}

            {/* Code Editor */}
            <div className="p-3">
              <textarea
                value={code}
                onChange={(e) => setCode(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Tab') {
                    e.preventDefault();
                    const el = e.currentTarget;
                    const start = el.selectionStart;
                    const end = el.selectionEnd;
                    const next = code.slice(0, start) + '  ' + code.slice(end);
                    setCode(next);
                    requestAnimationFrame(() => {
                      el.setSelectionRange(start + 2, start + 2);
                    });
                    return;
                  }
                  if (!e.ctrlKey && !e.metaKey && !e.altKey) {
                    playTypingKeySound(e.key);
                  }
                }}
                rows={13}
                spellCheck={false}
                aria-label="Trình soạn thảo mã nguồn"
                className="w-full p-3 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] font-mono text-[12.5px] leading-relaxed text-[#1C1917] dark:text-[#ECE8E1] focus:outline-none focus:border-[#1C1917] dark:focus:border-[#F2EFE9] resize-y"
              />
            </div>

            {/* Custom Stdin & Action Bar */}
            <div className="px-3 pb-3 space-y-2.5">
              <div>
                <label className="block text-[11px] text-[#6B655E] dark:text-[#9B958C] mb-1">
                  Đầu vào thử nghiệm (Custom stdin):
                </label>
                <textarea
                  value={stdin}
                  onChange={(e) => setStdin(e.target.value)}
                  onKeyDown={(e) => {
                    if (!e.ctrlKey && !e.metaKey && !e.altKey) {
                      playTypingKeySound(e.key);
                    }
                  }}
                  rows={2}
                  spellCheck={false}
                  placeholder="Ví dụ: 3 5"
                  className="w-full px-3 py-1.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] font-mono text-xs text-[#1C1917] dark:text-[#F2EFE9] focus:outline-none resize-y"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={running || !code.trim()}
                  onClick={() => void handleRunCustom()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F] disabled:opacity-45 cursor-pointer"
                >
                  {running ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                  <span>Chạy code</span>
                </button>

                <button
                  type="button"
                  disabled={running || !code.trim() || testCases.length === 0}
                  onClick={() => void handleRunTestCases()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium hover:opacity-90 disabled:opacity-45 cursor-pointer"
                >
                  {running ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FlaskConical className="w-3.5 h-3.5" />}
                  <span>Chấm Test Case ({testCases.length})</span>
                </button>

                <button
                  type="button"
                  onClick={() => setTestEditorOpen((v) => !v)}
                  className="px-2.5 py-2 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] text-xs text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
                >
                  {testEditorOpen ? 'Ẩn Test' : 'Sửa Test'}
                </button>

                <button
                  type="button"
                  onClick={handleAskEmReviewCode}
                  className="ml-auto inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-amber-300/80 dark:border-amber-700/60 bg-amber-50/80 dark:bg-amber-950/35 text-xs font-medium text-amber-900 dark:text-amber-200 hover:bg-amber-100/80 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Nhờ {emLower} review ✨</span>
                </button>
              </div>
            </div>

            {/* Editable Test Case Drawer */}
            {testEditorOpen && (
              <div className="px-3 pb-3 pt-2 border-t border-[#EFECE6] dark:border-[#262422] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium text-[#6B655E] dark:text-[#9B958C]">
                    Danh sách Test Case tự động
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setTestCases((prev) => [
                        ...prev,
                        { label: `Test #${prev.length + 1}`, input: '', expectedOutput: '' },
                      ])
                    }
                    className="inline-flex items-center gap-1 text-[11px] text-[#1C1917] dark:text-[#F2EFE9] underline cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Thêm Test</span>
                  </button>
                </div>
                <div className="space-y-2 max-h-56 overflow-y-auto">
                  {testCases.map((tc, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <input
                          type="text"
                          value={tc.label || ''}
                          onChange={(e) => {
                            const next = [...testCases];
                            next[idx] = { ...next[idx], label: e.target.value };
                            setTestCases(next);
                          }}
                          placeholder={`Test #${idx + 1}`}
                          className="flex-1 px-2 py-1 text-[11px] rounded border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19]"
                        />
                        {testCases.length > 1 && (
                          <button
                            type="button"
                            onClick={() => setTestCases((prev) => prev.filter((_, i) => i !== idx))}
                            className="p-1 text-[#8A837A] hover:text-[#B91C1C] cursor-pointer"
                            aria-label="Xóa test case"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        <textarea
                          rows={2}
                          value={tc.input}
                          onChange={(e) => {
                            const next = [...testCases];
                            next[idx] = { ...next[idx], input: e.target.value };
                            setTestCases(next);
                          }}
                          placeholder="Input..."
                          className="px-2 py-1 font-mono text-[11px] rounded border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19]"
                        />
                        <textarea
                          rows={2}
                          value={tc.expectedOutput}
                          onChange={(e) => {
                            const next = [...testCases];
                            next[idx] = { ...next[idx], expectedOutput: e.target.value };
                            setTestCases(next);
                          }}
                          placeholder="Output kỳ vọng..."
                          className="px-2 py-1 font-mono text-[11px] rounded border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19]"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Execution Output & Test Case Results */}
            {(runError || runResult) && (
              <div className="border-t border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] p-3.5 space-y-3">
                {runError && (
                  <div className="p-2.5 rounded-lg border border-[#B91C1C]/40 bg-[#FEF2F2] dark:bg-[#2A1515] text-xs text-[#B91C1C] dark:text-[#FCA5A5]">
                    {runError}
                  </div>
                )}

                {runResult && (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-medium ${verdictBadge(runResult.status).cls}`}
                        >
                          {runResult.status === 'AC' ? (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          ) : (
                            <XCircle className="w-3.5 h-3.5" />
                          )}
                          <span>{verdictBadge(runResult.status).label}</span>
                        </span>
                        {(runResult.engine || runResult.engineLabel) && (() => {
                          const runBadge = getEngineBadgeMeta(
                            runResult.language,
                            runResult.engine,
                            runResult.engineLabel
                          );
                          return (
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[10px] font-mono font-medium ${runBadge.cls}`}
                            >
                              {runBadge.label}
                            </span>
                          );
                        })()}
                      </div>

                      <span className="text-[11px] font-mono tabular-nums text-stone-600 dark:text-stone-300">
                        {typeof runResult.passed === 'number' && typeof runResult.total === 'number'
                          ? `Đạt ${runResult.passed}/${runResult.total} test · `
                          : ''}
                        {runResult.timeMs}ms
                      </span>
                    </div>

                    {runResult.status === 'AC' &&
                      typeof runResult.passed === 'number' &&
                      runResult.passed === runResult.total && (
                        <p className="text-xs text-[#15803D] dark:text-[#4ADE80]">
                          Tuyệt vời {anhLower} ơi ✨ Qua trọn bộ test case rồi đó!
                        </p>
                      )}

                    {!runResult.compiled && runResult.compileError && (
                      <pre className="p-3 rounded-lg border border-[#B45309]/40 bg-[#FFFBEB] dark:bg-[#261E10] font-mono text-[11px] text-[#B45309] dark:text-[#FBBF24] whitespace-pre-wrap overflow-x-auto max-h-48 overflow-y-auto">
                        {runResult.compileError}
                      </pre>
                    )}

                    {/* Single Run Output */}
                    {runResult.compiled && !runResult.testResults && (
                      <div className="space-y-2">
                        <div>
                          <span className="block text-[11px] text-[#6B655E] dark:text-[#9B958C] mb-1">
                            Stdout:
                          </span>
                          <pre className="p-2.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] font-mono text-xs text-[#1C1917] dark:text-[#E5E0D8] whitespace-pre-wrap overflow-x-auto max-h-44 overflow-y-auto">
                            {runResult.stdout || '(Không có đầu ra stdout)'}
                          </pre>
                        </div>
                        {runResult.stderr && (
                          <div>
                            <span className="block text-[11px] text-[#B91C1C] dark:text-[#FCA5A5] mb-1">
                              Stderr:
                            </span>
                            <pre className="p-2.5 rounded-lg border border-[#B91C1C]/40 bg-[#FEF2F2] dark:bg-[#2A1515] font-mono text-[11px] text-[#B91C1C] dark:text-[#FCA5A5] whitespace-pre-wrap overflow-x-auto">
                              {runResult.stderr}
                            </pre>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Auto Test Case Grader Cards */}
                    {runResult.testResults && runResult.testResults.length > 0 && (
                      <div className="space-y-2 max-h-72 overflow-y-auto">
                        {runResult.testResults.map((tc) => {
                          const vb = verdictBadge(tc.status);
                          return (
                            <div
                              key={tc.index}
                              className="p-3 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] space-y-2 text-xs"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                                  {tc.label}
                                </span>
                                <span className={`px-2 py-0.5 rounded border text-[11px] font-mono ${vb.cls}`}>
                                  {tc.status} · {tc.timeMs}ms
                                </span>
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 font-mono text-[11px]">
                                <div className="p-2 rounded bg-[#F5F3EE] dark:bg-[#181715]">
                                  <span className="block text-[10px] text-[#6B655E] dark:text-[#9B958C]">
                                    Input:
                                  </span>
                                  <pre className="whitespace-pre-wrap break-all">{tc.input || '(trống)'}</pre>
                                </div>
                                <div className="p-2 rounded bg-[#F5F3EE] dark:bg-[#181715]">
                                  <span className="block text-[10px] text-[#6B655E] dark:text-[#9B958C]">
                                    Kỳ vọng:
                                  </span>
                                  <pre className="whitespace-pre-wrap break-all">{tc.expectedOutput}</pre>
                                </div>
                                <div className="p-2 rounded bg-[#F5F3EE] dark:bg-[#181715]">
                                  <span className="block text-[10px] text-[#6B655E] dark:text-[#9B958C]">
                                    Thực tế:
                                  </span>
                                  <pre className="whitespace-pre-wrap break-all">
                                    {tc.actualOutput || tc.stderr || '(trống)'}
                                  </pre>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
      </>
      )}
    </div>
  );
};

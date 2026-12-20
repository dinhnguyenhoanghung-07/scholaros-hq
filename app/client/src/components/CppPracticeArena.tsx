import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookmarkPlus,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Code2,
  Copy,
  Eye,
  EyeOff,
  FastForward,
  History,
  Layers,
  Lightbulb,
  Loader2,
  Lock,
  MessageSquare,
  Pause,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  Terminal,
  Timer,
  Trash2,
  Trophy,
  Volume2,
  VolumeX,
  X,
  XCircle,
} from 'lucide-react';
import {
  CPP_ARENA_PROBLEMS,
  CPP_ARENA_TOPIC_MAP,
  CPP_ARENA_TOPICS,
  CppArenaDifficulty,
  CppArenaProblem,
  CppArenaTopicId,
} from '../data/cppPracticeArenaData';
import { CodeRunResponse, CodeVerdict, MistakeItem } from '../types';
import { getScholarAuthHeaders, resolveAiUrl, runCodeRemote } from '../services/aiClient';
import {
  JUDGE_SUITE_HASHES,
  JUDGE_SUITE_TEST_COUNTS,
} from '../data/judgeSuiteHashes.generated';
import { isStrictVerifiedCompilerAc } from '../utils/judgeVerification';
import { InlineMathText, MarkdownRenderer } from './MarkdownRenderer';
import {
  isTypingSoundEnabled,
  playSoftTap,
  playSuccessChime,
  playTypingKeySound,
  setTypingSoundEnabled,
  subscribeAudioPrefs,
} from '../utils/audio';
import { addTreePoints } from '../utils/companionStorage';
import { triggerCelebration } from '../utils/celebration';
import { createId } from '../utils/helpers';
import { getTodayDateStr } from '../utils/sm2';
import { CppCodeEditor, CppCodeHighlightPreview } from './CppCodeEditor';
import { buildTrapPrompt } from './learning/AskTrapButton';
import { HintLadder } from './cpp/HintLadder';
import {
  loadProgressV3State,
  recordStudyDayInStreak,
  saveProgressV3State,
} from '../utils/progressV3Storage';
import {
  CppSubmissionHistory,
  CppSubmissionRecord,
  MAX_SUBMISSIONS_PER_PROBLEM,
} from './CppSubmissionHistory';
import {
  ActiveContestBar,
  ActiveContestSession,
  CONTEST_FORMATS,
  ContestFormatId,
  ContestHistoryRecord,
  ContestLobby,
  ContestSummaryView,
  formatCountdown,
  pickContestProblems,
} from './CppContestPanel';

const ARENA_STORAGE_KEY = 'scholaros_cpp_arena_v1';

type TopicFilterValue = 'all' | CppArenaTopicId | 'ai';
type DifficultyFilterValue = 'all' | CppArenaDifficulty;
type StatusFilterValue = 'all' | 'unsolved' | 'solved';

import {
  ACTIVITY_UPDATED_EVENT,
  CPP_ARENA_UPDATED_EVENT,
} from '../utils/learningEvents';

export { ACTIVITY_UPDATED_EVENT, CPP_ARENA_UPDATED_EVENT };

interface ArenaPersistedState {
  solvedIds: string[];
  solvedDates: Record<string, string>;
  aiProblems: CppArenaProblem[];
  drafts: Record<string, string>;
  submissionsByProblem: Record<string, CppSubmissionRecord[]>;
  contestHistory: ContestHistoryRecord[];
  lastSelectedId?: string;
}

interface TraceStep {
  line: number;
  explanation: string;
  variables: Record<string, string>;
  outputSoFar: string;
  arraySnapshot?: {
    name: string;
    values: string[];
    highlightIndex?: number;
  };
}

type ExtendedRunResponse = CodeRunResponse & {
  engine?: string;
  engineLabel?: string;
};

export interface CppArenaJumpTarget {
  topicId?: CppArenaTopicId;
  problemId?: string;
  requestKey: number;
}

export interface CppPracticeArenaProps {
  userName?: string;
  companionName?: string;
  initialTarget?: CppArenaJumpTarget | null;
  onConsumeInitialTarget?: () => void;
  onAskTutorAboutProblem?: (prompt: string) => void;
  onSaveMistake?: (item: MistakeItem) => void;
  onOpenMistakes?: () => void;
}

const DEFAULT_ARENA_STATE: ArenaPersistedState = {
  solvedIds: [],
  solvedDates: {},
  aiProblems: [],
  drafts: {},
  submissionsByProblem: {},
  contestHistory: [],
};

function formatStopwatch(totalSeconds: number): string {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function loadArenaState(): ArenaPersistedState {
  if (typeof window === 'undefined') return DEFAULT_ARENA_STATE;
  try {
    const raw = window.localStorage.getItem(ARENA_STORAGE_KEY);
    if (!raw) return DEFAULT_ARENA_STATE;
    const parsed = JSON.parse(raw) as Partial<ArenaPersistedState> | null;
    if (!parsed || typeof parsed !== 'object') return DEFAULT_ARENA_STATE;
    const solvedIds = Array.isArray(parsed.solvedIds)
      ? Array.from(new Set(parsed.solvedIds.filter((x): x is string => typeof x === 'string')))
      : [];
    const solvedDates: Record<string, string> = {};
    if (parsed.solvedDates && typeof parsed.solvedDates === 'object') {
      for (const [k, v] of Object.entries(parsed.solvedDates)) {
        if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)) {
          solvedDates[k] = v;
        }
      }
    }
    // Backfill today's local date for any solved problem missing a recorded date so Heatmap syncs cleanly
    const todayKey = getTodayDateStr();
    let backfilled = false;
    for (const id of solvedIds) {
      if (!solvedDates[id]) {
        solvedDates[id] = todayKey;
        backfilled = true;
      }
    }
    const nextState: ArenaPersistedState = {
      solvedIds,
      solvedDates,
      aiProblems: Array.isArray(parsed.aiProblems)
        ? parsed.aiProblems.filter(
            (p): p is CppArenaProblem =>
              Boolean(p && typeof p === 'object' && typeof p.id === 'string' && typeof p.title === 'string')
          )
        : [],
      drafts:
        parsed.drafts && typeof parsed.drafts === 'object'
          ? (parsed.drafts as Record<string, string>)
          : {},
      submissionsByProblem:
        parsed.submissionsByProblem && typeof parsed.submissionsByProblem === 'object'
          ? Object.fromEntries(
              Object.entries(parsed.submissionsByProblem as Record<string, unknown>).map(
                ([pid, list]) => [
                  pid,
                  Array.isArray(list)
                    ? list
                        .filter(
                          (item): item is CppSubmissionRecord =>
                            Boolean(
                              item &&
                                typeof item === 'object' &&
                                typeof (item as CppSubmissionRecord).id === 'string' &&
                                typeof (item as CppSubmissionRecord).code === 'string'
                            )
                        )
                        .slice(0, MAX_SUBMISSIONS_PER_PROBLEM)
                    : [],
                ]
              )
            )
          : {},
      contestHistory: Array.isArray(parsed.contestHistory)
        ? parsed.contestHistory.filter(
            (rec): rec is ContestHistoryRecord =>
              Boolean(
                rec &&
                  typeof rec === 'object' &&
                  typeof (rec as ContestHistoryRecord).id === 'string' &&
                  Array.isArray((rec as ContestHistoryRecord).slots)
              )
          )
        : [],
      lastSelectedId:
        typeof parsed.lastSelectedId === 'string' ? parsed.lastSelectedId : undefined,
    };
    if (backfilled) {
      try {
        window.localStorage.setItem(ARENA_STORAGE_KEY, JSON.stringify(nextState));
        window.dispatchEvent(new CustomEvent(CPP_ARENA_UPDATED_EVENT));
        window.dispatchEvent(new CustomEvent(ACTIVITY_UPDATED_EVENT));
      } catch {
        // ignore storage quota errors
      }
    }
    return nextState;
  } catch {
    return DEFAULT_ARENA_STATE;
  }
}

function saveArenaState(state: ArenaPersistedState, emitActivity = false): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ARENA_STORAGE_KEY, JSON.stringify(state));
    window.dispatchEvent(new CustomEvent(CPP_ARENA_UPDATED_EVENT));
    if (emitActivity) {
      window.dispatchEvent(new CustomEvent(ACTIVITY_UPDATED_EVENT));
    }
  } catch {
    // Ignore localStorage quota errors
  }
}

function readStoredCustomApiKey(): string | undefined {
  if (typeof window === 'undefined') return undefined;
  try {
    const keysToTry = ['scholaros_app_data_v1', 'scholaros_data_v1', 'scholaros_state_v1'];
    for (const k of keysToTry) {
      const raw = window.localStorage.getItem(k);
      if (!raw) continue;
      const parsed = JSON.parse(raw) as { settings?: { geminiApiKey?: string } };
      const apiKey = parsed?.settings?.geminiApiKey?.trim();
      if (apiKey) return apiKey;
    }
  } catch {
    // ignore
  }
  return undefined;
}

function difficultyMeta(diff: CppArenaDifficulty): {
  label: string;
  textCls: string;
  activeBtnCls: string;
} {
  if (diff === 'easy') {
    return {
      label: 'Dễ',
      textCls: 'text-emerald-700 dark:text-emerald-300',
      activeBtnCls: 'bg-emerald-700 text-white dark:bg-emerald-500 dark:text-[#141312]',
    };
  }
  if (diff === 'hard') {
    return {
      label: 'Khó',
      textCls: 'text-rose-700 dark:text-rose-300',
      activeBtnCls: 'bg-rose-700 text-white dark:bg-rose-500 dark:text-[#141312]',
    };
  }
  return {
    label: 'Vừa',
    textCls: 'text-amber-800 dark:text-amber-300',
    activeBtnCls: 'bg-amber-700 text-white dark:bg-amber-400 dark:text-[#141312]',
  };
}

function verdictStyle(status: CodeVerdict): { label: string; cls: string } {
  switch (status) {
    case 'AC':
      return {
        label: 'AC · Chính xác',
        cls: 'text-emerald-800 dark:text-emerald-300 bg-emerald-50/90 dark:bg-emerald-950/40 border-emerald-300/80 dark:border-emerald-800/60',
      };
    case 'WA':
      return {
        label: 'WA · Sai kết quả',
        cls: 'text-rose-800 dark:text-rose-300 bg-rose-50/90 dark:bg-rose-950/40 border-rose-300/80 dark:border-rose-800/60',
      };
    case 'CE':
      return {
        label: 'CE · Lỗi biên dịch',
        cls: 'text-amber-900 dark:text-amber-300 bg-amber-50/90 dark:bg-amber-950/40 border-amber-300/80 dark:border-amber-800/60',
      };
    case 'TLE':
      return {
        label: 'TLE · Quá thời gian',
        cls: 'text-amber-900 dark:text-amber-300 bg-amber-50/90 dark:bg-amber-950/40 border-amber-300/80 dark:border-amber-800/60',
      };
    case 'RE':
      return {
        label: 'RE · Lỗi khi chạy',
        cls: 'text-rose-800 dark:text-rose-300 bg-rose-50/90 dark:bg-rose-950/40 border-rose-300/80 dark:border-rose-800/60',
      };
  }
}

export const CppPracticeArena: React.FC<CppPracticeArenaProps> = ({
  userName = 'Anh',
  companionName = 'Em',
  initialTarget,
  onConsumeInitialTarget,
  onAskTutorAboutProblem,
  onSaveMistake,
  onOpenMistakes,
}) => {
  const [arenaState, setArenaState] = useState<ArenaPersistedState>(() => loadArenaState());
  const [topicFilter, setTopicFilter] = useState<TopicFilterValue>(() =>
    initialTarget?.topicId ? initialTarget.topicId : 'all'
  );
  const [difficultyFilter, setDifficultyFilter] = useState<DifficultyFilterValue>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilterValue>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedProblemId, setSelectedProblemId] = useState<string>(() => {
    const initial = loadArenaState();
    if (initialTarget?.problemId) {
      return initialTarget.problemId;
    }
    if (initialTarget?.topicId) {
      const all = [...CPP_ARENA_PROBLEMS, ...initial.aiProblems];
      const stageProblems = all.filter((p) => p.topic === initialTarget.topicId);
      const solved = new Set(initial.solvedIds);
      const firstUnsolved = stageProblems.find((p) => !solved.has(p.id));
      if (firstUnsolved) return firstUnsolved.id;
      if (stageProblems[0]) return stageProblems[0].id;
    }
    return initial.lastSelectedId || CPP_ARENA_PROBLEMS[0].id;
  });

  // Left-panel disclosure states
  const [revealedHintsCount, setRevealedHintsCount] = useState<number>(0);
  const [showSolution, setShowSolution] = useState<boolean>(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Code editor & runner states
  const [customStdin, setCustomStdin] = useState<string>('');
  const [showCustomStdin, setShowCustomStdin] = useState<boolean>(false);
  const [runningMode, setRunningMode] = useState<'tests' | 'custom' | null>(null);
  const [runError, setRunError] = useState<string | null>(null);
  const [runResult, setRunResult] = useState<ExtendedRunResponse | null>(null);
  const [justSolvedBanner, setJustSolvedBanner] = useState<string | null>(null);
  const [savedMistakeForRun, setSavedMistakeForRun] = useState<boolean>(false);
  const [typingSoundOn, setTypingSoundOn] = useState<boolean>(() => isTypingSoundEnabled());

  // Practice stopwatch state
  const [timerSeconds, setTimerSeconds] = useState<number>(0);
  const [timerRunning, setTimerRunning] = useState<boolean>(false);

  // AI Problem Generator panel
  const [generatorOpen, setGeneratorOpen] = useState<boolean>(false);
  const [genTopic, setGenTopic] = useState<CppArenaTopicId>('array-prefix');
  const [genDifficulty, setGenDifficulty] = useState<CppArenaDifficulty>('medium');
  const [genFocus, setGenFocus] = useState<string>('');
  const [genLoading, setGenLoading] = useState<boolean>(false);
  const [genError, setGenError] = useState<string | null>(null);
  const [genNotice, setGenNotice] = useState<string | null>(null);

  // Code Trace interactive debugger states
  const [traceOpen, setTraceOpen] = useState<boolean>(false);
  const [traceLoading, setTraceLoading] = useState<boolean>(false);
  const [traceError, setTraceError] = useState<string | null>(null);
  const [traceSteps, setTraceSteps] = useState<TraceStep[]>([]);
  const [traceIndex, setTraceIndex] = useState<number>(0);
  const [tracePlaying, setTracePlaying] = useState<boolean>(false);
  const [traceSpeedMs, setTraceSpeedMs] = useState<number>(1200);
  const [traceCodeSnapshot, setTraceCodeSnapshot] = useState<string>('');
  const [traceModelUsed, setTraceModelUsed] = useState<string | null>(null);

  // Arena Ultra modes: Free Practice vs Mock Contest + Editor/History tabs
  const [arenaMode, setArenaMode] = useState<'practice' | 'contest'>('practice');
  const [editorTab, setEditorTab] = useState<'editor' | 'history'>('editor');
  const [activeContest, setActiveContest] = useState<ActiveContestSession | null>(null);
  const [contestRemainingSec, setContestRemainingSec] = useState<number>(0);
  const [viewedContestSummary, setViewedContestSummary] = useState<ContestHistoryRecord | null>(null);

  const tracePanelRef = useRef<HTMLDivElement | null>(null);
  const activeContestRef = useRef<ActiveContestSession | null>(null);
  activeContestRef.current = activeContest;

  useEffect(() => {
    return subscribeAudioPrefs(() => {
      setTypingSoundOn(isTypingSoundEnabled());
    });
  }, []);

  const allProblems = useMemo<CppArenaProblem[]>(
    () => [...CPP_ARENA_PROBLEMS, ...arenaState.aiProblems],
    [arenaState.aiProblems]
  );

  const solvedSet = useMemo(() => new Set(arenaState.solvedIds), [arenaState.solvedIds]);

  useEffect(() => {
    if (!initialTarget) return;
    setArenaMode('practice');
    setDifficultyFilter('all');
    setStatusFilter('all');
    setSearchQuery('');
    setRevealedHintsCount(0);
    setShowSolution(false);
    setRunResult(null);
    setRunError(null);
    setJustSolvedBanner(null);
    setSavedMistakeForRun(false);

    if (initialTarget.problemId) {
      const found = allProblems.find((p) => p.id === initialTarget.problemId);
      if (found) {
        setTopicFilter(initialTarget.topicId || 'all');
        setSelectedProblemId(found.id);
      }
    } else if (initialTarget.topicId) {
      setTopicFilter(initialTarget.topicId);
      const stageProblems = allProblems.filter((p) => p.topic === initialTarget.topicId);
      const firstUnsolved = stageProblems.find((p) => !solvedSet.has(p.id));
      const picked = firstUnsolved || stageProblems[0];
      if (picked) {
        setSelectedProblemId(picked.id);
      }
    }

    onConsumeInitialTarget?.();
  }, [initialTarget, allProblems, solvedSet, onConsumeInitialTarget]);

  const standardSolvedCount = useMemo(
    () => CPP_ARENA_PROBLEMS.filter((p) => solvedSet.has(p.id)).length,
    [solvedSet]
  );

  const aiSolvedCount = useMemo(
    () => arenaState.aiProblems.filter((p) => solvedSet.has(p.id)).length,
    [arenaState.aiProblems, solvedSet]
  );

  const filteredProblems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allProblems.filter((p, idx) => {
      if (topicFilter === 'ai') {
        if (!p.isAiGenerated) return false;
      } else if (topicFilter !== 'all') {
        if (p.topic !== topicFilter) return false;
      }
      if (difficultyFilter !== 'all' && p.difficulty !== difficultyFilter) {
        return false;
      }
      if (statusFilter === 'solved' && !solvedSet.has(p.id)) {
        return false;
      }
      if (statusFilter === 'unsolved' && solvedSet.has(p.id)) {
        return false;
      }
      if (q) {
        const orderNum = p.order ?? idx + 1;
        const padded = String(orderNum).padStart(2, '0');
        const topicMeta = CPP_ARENA_TOPIC_MAP[p.topic];
        const haystack = [
          p.title,
          String(orderNum),
          padded,
          `bài ${orderNum}`,
          `bai ${orderNum}`,
          `#${orderNum}`,
          topicMeta?.stageLabel || '',
          topicMeta?.shortLabel || '',
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [allProblems, topicFilter, difficultyFilter, statusFilter, searchQuery, solvedSet]);

  const problemMap = useMemo(() => {
    const map = new Map<string, CppArenaProblem>();
    for (const p of allProblems) map.set(p.id, p);
    return map;
  }, [allProblems]);

  const isContestRunning = arenaMode === 'contest' && activeContest !== null;
  const activeContestSlot =
    isContestRunning && activeContest
      ? activeContest.slots[activeContest.activeSlotIndex] || activeContest.slots[0]
      : null;

  const activeProblem = useMemo<CppArenaProblem>(() => {
    if (activeContestSlot) {
      const contestProb = problemMap.get(activeContestSlot.problemId);
      if (contestProb) return contestProb;
    }
    const found = allProblems.find((p) => p.id === selectedProblemId);
    if (found) return found;
    return filteredProblems[0] || CPP_ARENA_PROBLEMS[0];
  }, [activeContestSlot, problemMap, allProblems, selectedProblemId, filteredProblems]);

  const activeProblemIdRef = useRef(activeProblem.id);
  activeProblemIdRef.current = activeProblem.id;

  const currentCode = arenaState.drafts[activeProblem.id] ?? activeProblem.starterCode;
  const activeSubmissions = arenaState.submissionsByProblem[activeProblem.id] ?? [];

  // Reset transient panels when switching problems
  useEffect(() => {
    setRevealedHintsCount(0);
    setShowSolution(false);
    setEditorTab('editor');
    setRunResult(null);
    setRunError(null);
    setJustSolvedBanner(null);
    setSavedMistakeForRun(false);
    setCustomStdin(activeProblem.sampleInput);
    setTraceOpen(false);
    setTraceSteps([]);
    setTraceIndex(0);
    setTracePlaying(false);
    setTraceError(null);
  }, [activeProblem.id, activeProblem.sampleInput]);

  // Persist arena state
  useEffect(() => {
    saveArenaState(arenaState);
  }, [arenaState]);

  // Exam practice stopwatch interval
  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setTimerSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  // Auto-play timer for Code Trace
  useEffect(() => {
    if (!tracePlaying || traceSteps.length === 0) return;
    if (traceIndex >= traceSteps.length - 1) {
      setTracePlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setTraceIndex((prev) => Math.min(traceSteps.length - 1, prev + 1));
    }, traceSpeedMs);
    return () => window.clearTimeout(timer);
  }, [tracePlaying, traceIndex, traceSteps.length, traceSpeedMs]);

  const finishActiveContest = () => {
    const session = activeContestRef.current;
    if (!session) return;
    activeContestRef.current = null;
    setActiveContest(null);
    setContestRemainingSec(0);

    const elapsedSeconds = Math.max(
      1,
      Math.min(session.durationSeconds, Math.round((Date.now() - session.startedAt) / 1000))
    );
    const totalScore = session.slots.reduce((acc, s) => acc + s.bestScore, 0);
    const acCount = session.slots.filter((s) => s.bestScore === 100).length;
    const partialCount = session.slots.filter((s) => s.bestScore > 0 && s.bestScore < 100).length;

    const record: ContestHistoryRecord = {
      id: session.id,
      dateStr: getTodayDateStr(),
      finishedAt: new Date().toISOString(),
      format: session.format,
      durationSeconds: session.durationSeconds,
      elapsedSeconds,
      totalScore,
      maxScore: session.maxScore,
      acCount,
      partialCount,
      slots: session.slots,
    };

    setArenaState((prev) => {
      const nextState: ArenaPersistedState = {
        ...prev,
        contestHistory: [record, ...prev.contestHistory].slice(0, 30),
      };
      saveArenaState(nextState, true);
      return nextState;
    });

    if (totalScore > 0) {
      addTreePoints(2);
    }
    playSuccessChime();
    triggerCelebration({
      title: 'Hoàn thành kỳ thi C++',
      subtitle: `${CONTEST_FORMATS[session.format]?.title || 'Mock Contest C++'} · ${totalScore}/${session.maxScore} điểm (${acCount} bài AC)`,
      xpNote: '+ánh nắng rực rỡ cho Cây Sồi Cổ Thụ 🌱',
    });
    setViewedContestSummary(record);
    setArenaMode('contest');
  };

  // Live countdown ticker for Mock Contest (keeps running even if user temporarily peeks at practice)
  useEffect(() => {
    if (!activeContest) return;
    const tick = () => {
      const left = Math.max(0, Math.ceil((activeContest.endsAt - Date.now()) / 1000));
      setContestRemainingSec(left);
      if (left <= 0) {
        finishActiveContest();
      }
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [activeContest?.id, activeContest?.endsAt]);

  const handleStartContest = (format: ContestFormatId) => {
    playSoftTap();
    const slots = pickContestProblems(allProblems, solvedSet, format);
    if (slots.length === 0) return;
    const cfg = CONTEST_FORMATS[format];
    const durationSeconds = cfg.durationMinutes * 60;
    const now = Date.now();
    const session: ActiveContestSession = {
      id: createId('contest'),
      format,
      startedAt: now,
      endsAt: now + durationSeconds * 1000,
      durationSeconds,
      maxScore: cfg.maxScore,
      slots,
      activeSlotIndex: 0,
    };
    setViewedContestSummary(null);
    setActiveContest(session);
    setContestRemainingSec(durationSeconds);
    setArenaMode('contest');
    setRevealedHintsCount(0);
    setShowSolution(false);
    setRunResult(null);
    setRunError(null);
    setJustSolvedBanner(null);
  };

  const handleSelectContestSlot = (slotIdx: number) => {
    playSoftTap();
    setActiveContest((prev) =>
      prev
        ? {
            ...prev,
            activeSlotIndex: Math.max(0, Math.min(prev.slots.length - 1, slotIdx)),
          }
        : null
    );
  };

  const handleDeleteContestRecord = (recordId: string) => {
    playSoftTap();
    setArenaState((prev) => {
      const nextState: ArenaPersistedState = {
        ...prev,
        contestHistory: prev.contestHistory.filter((r) => r.id !== recordId),
      };
      saveArenaState(nextState, true);
      return nextState;
    });
    if (viewedContestSummary?.id === recordId) {
      setViewedContestSummary(null);
    }
  };

  const handleSelectProblem = (id: string) => {
    playSoftTap();
    setSelectedProblemId(id);
    setArenaState((prev) => ({
      ...prev,
      lastSelectedId: id,
    }));
  };

  const handleCodeChange = (nextCode: string) => {
    setArenaState((prev) => ({
      ...prev,
      drafts: {
        ...prev.drafts,
        [activeProblem.id]: nextCode,
      },
    }));
  };

  const handleResetStarterCode = () => {
    playSoftTap();
    handleCodeChange(activeProblem.starterCode);
    setRunResult(null);
    setRunError(null);
  };

  const handleCopyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((cur) => (cur === key ? null : cur));
      }, 1500);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleRunAndJudge = async (mode: 'tests' | 'custom') => {
    if (runningMode || !currentCode.trim()) return;
    const runProblemId = activeProblem.id;
    setRunningMode(mode);
    setRunError(null);
    setJustSolvedBanner(null);
    setSavedMistakeForRun(false);

    try {
      const res = (await runCodeRemote({
        language: 'cpp',
        code: currentCode,
        stdin: mode === 'custom' ? customStdin : undefined,
        testCases: mode === 'tests' ? activeProblem.testCases : undefined,
        problemId: mode === 'tests' ? activeProblem.id : undefined,
        mode,
      })) as ExtendedRunResponse;

      if (activeProblemIdRef.current !== runProblemId) {
        return;
      }

      setRunResult(res);

      if (mode === 'tests') {
        const totalTests =
          typeof res.total === 'number' && res.total > 0
            ? res.total
            : activeProblem.testCases.length;
        const passedTests =
          typeof res.passed === 'number'
            ? Math.max(0, Math.min(totalTests, res.passed))
            : 0;
        const isOfficialSuite = Boolean(JUDGE_SUITE_HASHES[activeProblem.id]);
        const isVerifiedCompilerAc = isStrictVerifiedCompilerAc({
          problemId: isOfficialSuite ? activeProblem.id : undefined,
          result: res,
          expectedHashMap: isOfficialSuite ? JUDGE_SUITE_HASHES : undefined,
          expectedCountMap: isOfficialSuite ? JUDGE_SUITE_TEST_COUNTS : undefined,
        });
        const isFullAc = isVerifiedCompilerAc;
        const inContestNow = Boolean(activeContestRef.current && arenaMode === 'contest');

        const newSub: CppSubmissionRecord = {
          id: createId('sub'),
          submittedAt: new Date().toISOString(),
          verdict: res.status,
          passed: passedTests,
          total: totalTests,
          timeMs: typeof res.timeMs === 'number' ? res.timeMs : 0,
          code: currentCode,
          fromContest: inContestNow,
        };

        // Update active Contest slot score (proportional out of 100, keeping highest)
        if (inContestNow) {
          const runScore = totalTests > 0 ? Math.round((passedTests / totalTests) * 100) : 0;
          setActiveContest((prev) => {
            if (!prev) return null;
            return {
              ...prev,
              slots: prev.slots.map((slot) => {
                if (slot.problemId !== activeProblem.id) return slot;
                const improved = runScore >= slot.bestScore;
                return {
                  ...slot,
                  attempts: slot.attempts + 1,
                  lastVerdict: res.status,
                  bestScore: improved ? runScore : slot.bestScore,
                  bestPassed: improved ? passedTests : slot.bestPassed,
                  totalTests,
                };
              }),
            };
          });
        }

        const isFirstTimeSolved = !solvedSet.has(activeProblem.id);
        const todayKey = getTodayDateStr();

        setArenaState((prev) => {
          const prevList = prev.submissionsByProblem[activeProblem.id] || [];
          const nextSubs = [newSub, ...prevList].slice(0, MAX_SUBMISSIONS_PER_PROBLEM);
          const nextState: ArenaPersistedState = {
            ...prev,
            submissionsByProblem: {
              ...prev.submissionsByProblem,
              [activeProblem.id]: nextSubs,
            },
            ...(isFullAc
              ? {
                  solvedIds: Array.from(new Set([...prev.solvedIds, activeProblem.id])),
                  solvedDates: {
                    ...(prev.solvedDates || {}),
                    [activeProblem.id]: prev.solvedDates?.[activeProblem.id] || todayKey,
                  },
                }
              : {}),
          };
          saveArenaState(nextState, isFullAc);
          return nextState;
        });

        if (isFullAc) {
          playSuccessChime();
          const curV3 = loadProgressV3State();
          const arenaMastery = curV3.mastery['cpp-arena'] || {
            independentSolvedIds: [],
            hintUsedIds: [],
            solutionViewedIds: [],
          };
          const indSet = new Set(arenaMastery.independentSolvedIds);
          const hintSet = new Set(arenaMastery.hintUsedIds);
          const solSet = new Set(arenaMastery.solutionViewedIds);
          if (showSolution) {
            solSet.add(activeProblem.id);
          } else if (revealedHintsCount > 0) {
            hintSet.add(activeProblem.id);
          } else if (!hintSet.has(activeProblem.id) && !solSet.has(activeProblem.id)) {
            indSet.add(activeProblem.id);
          }
          saveProgressV3State({
            ...curV3,
            streak: recordStudyDayInStreak(curV3.streak),
            mastery: {
              ...curV3.mastery,
              'cpp-arena': {
                independentSolvedIds: Array.from(indSet),
                hintUsedIds: Array.from(hintSet),
                solutionViewedIds: Array.from(solSet),
                lastVerifiedAt:
                  revealedHintsCount === 0 && !showSolution
                    ? new Date().toISOString()
                    : arenaMastery.lastVerifiedAt,
              },
            },
          });

          if (isFirstTimeSolved) {
            addTreePoints(2);
            setJustSolvedBanner(
              `Xuất sắc! Đã AC toàn bộ ${passedTests}/${totalTests} test case — ghi nhận hoàn thành bài, cập nhật Bản đồ nhiệt 365 & cộng +2 điểm chăm Cây Tri Thức 🌱`
            );
          } else {
            setJustSolvedBanner(
              `Chính xác tuyệt đối! AC ${passedTests}/${totalTests} test case (${res.timeMs} ms) — đã đồng bộ lịch sử luyện hôm nay.`
            );
          }
          triggerCelebration({
            title: isFirstTimeSolved ? 'Dòng code xanh · AC!' : 'Chính xác tuyệt đối · AC!',
            subtitle: `${activeProblem.title} — qua trọn ${passedTests}/${totalTests} test (${res.timeMs} ms)`,
            xpNote: isFirstTimeSolved
              ? '+ánh nắng & +nước mát cho Cây Sồi Cổ Thụ 🌱'
              : '+ánh nắng giữ nhịp cho Cây Sồi Cổ Thụ 🌱',
          });
        }
      }
    } catch (err) {
      setRunError(err instanceof Error ? err.message : 'Không thể biên dịch và chạy C++ lúc này.');
    } finally {
      setRunningMode(null);
    }
  };

  const buildAskTutorPrompt = (): string => {
    const topicLabel = activeTopicMeta
      ? `${activeTopicMeta.stageLabel}: ${activeTopicMeta.shortLabel}`
      : 'C++17';
    const parts: string[] = [
      `Chào ${companionName.toLowerCase()}, ${userName.toLowerCase()} đang luyện bài C++ **"${activeProblem.title}"** (${topicLabel} · mức ${activeDiffStyle.label}). Nhờ ${companionName.toLowerCase()} soi lỗi (nếu có), phân tích độ phức tạp Big-O và gợi ý tối ưu đoạn code C++17 này giúp ${userName.toLowerCase()} nhé:`,
      `**Tóm tắt đề bài:**\n${activeProblem.statement.slice(0, 650)}\n- Ràng buộc: ${activeProblem.constraints}`,
      `**Mã nguồn C++ hiện tại:**\n\`\`\`cpp\n${currentCode}\n\`\`\``,
    ];

    if (runResult) {
      const verdictLine = `**Kết quả chấm g++ gần nhất:** ${verdictStyle(runResult.status).label}${
        typeof runResult.passed === 'number' && typeof runResult.total === 'number' && runResult.total > 0
          ? ` (${runResult.passed}/${runResult.total} test đạt · ${runResult.timeMs} ms)`
          : ` (${runResult.timeMs} ms)`
      }`;
      const details: string[] = [verdictLine];
      if (runResult.compileError) {
        details.push(`Lỗi biên dịch:\n\`\`\`\n${runResult.compileError.slice(0, 500)}\n\`\`\``);
      } else if (runResult.testResults && runResult.testResults.length > 0) {
        const failed = runResult.testResults.find((tc) => tc.status !== 'AC');
        if (failed) {
          details.push(
            `Test sai đầu tiên (Test #${failed.index + 1} · ${failed.label || failed.status}):\n- Input: \`${failed.input.replace(/\n/g, ' | ').slice(0, 180)}\`\n- Output chuẩn: \`${failed.expectedOutput.replace(/\n/g, ' | ').slice(0, 180)}\`\n- Code in ra: \`${(failed.actualOutput || failed.stderr || '(trống)').replace(/\n/g, ' | ').slice(0, 180)}\``
          );
        }
      } else if (runResult.stdout || runResult.stderr) {
        details.push(
          `Chạy thử Input riêng → stdout: \`${(runResult.stdout || '(trống)').slice(0, 180)}\`${
            runResult.stderr ? ` · stderr: \`${runResult.stderr.slice(0, 180)}\`` : ''
          }`
        );
      }
      parts.push(details.join('\n'));
    }

    return parts.join('\n\n');
  };

  const handleSaveWaToMistakeNotebook = () => {
    if (!onSaveMistake || !runResult || runResult.status !== 'WA') return;
    playSoftTap();
    const failed = runResult.testResults?.find((tc) => tc.status !== 'AC');
    const topicLabel = activeTopicMeta
      ? `${activeTopicMeta.stageLabel}: ${activeTopicMeta.shortLabel}`
      : 'C++17';
    const passedInfo =
      typeof runResult.passed === 'number' && typeof runResult.total === 'number' && runResult.total > 0
        ? `(${runResult.passed}/${runResult.total} test đạt)`
        : '';

    const mistakeItem: MistakeItem = {
      id: createId('mistake'),
      source: 'quiz',
      sourceId: `cpp-arena:${activeProblem.id}`,
      sourceTitle: `Phòng luyện C++ · ${topicLabel}: ${activeProblem.title}`,
      domain: 'it',
      prompt: `[C++17 · ${activeProblem.title}] ${activeProblem.statement.slice(0, 220)}${
        failed
          ? `\nTest WA (${failed.label || `Test #${failed.index + 1}`}): Input = ${failed.input.slice(0, 120)}`
          : ''
      }`,
      userWrongAnswer: failed
        ? `WA ${passedInfo} · Code in ra: "${(failed.actualOutput || failed.stderr || '(trống)').slice(0, 140)}"`
        : `WA ${passedInfo}`,
      correctAnswer: failed
        ? `Output chuẩn: "${failed.expectedOutput.slice(0, 140)}" · Big-O: ${activeProblem.complexity}`
        : `Độ phức tạp chuẩn: ${activeProblem.complexity}`,
      explanation: [
        activeProblem.hints[0] ? `Gợi ý tư duy: ${activeProblem.hints[0]}` : '',
        `Ràng buộc cần chú ý: ${activeProblem.constraints}`,
        `Code chuẩn tham khảo:\n${activeProblem.solutionCode.slice(0, 420)}`,
      ]
        .filter(Boolean)
        .join('\n'),
      lapseCount: 1,
      createdAt: getTodayDateStr(),
      resolved: false,
    };

    onSaveMistake(mistakeItem);
    setSavedMistakeForRun(true);
    playSuccessChime();
  };

  const handleGenerateAiProblem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (genLoading) return;
    setGenLoading(true);
    setGenError(null);
    setGenNotice(null);

    try {
      const customApiKey = readStoredCustomApiKey();
      const res = await fetch(resolveAiUrl('/api/ai/cpp-problem'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getScholarAuthHeaders(),
          ...(customApiKey ? { 'x-gemini-api-key': customApiKey } : {}),
        },
        body: JSON.stringify({
          topic: genTopic,
          difficulty: genDifficulty,
          weakFocus: genFocus.trim() || undefined,
          customApiKey,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        problem?: CppArenaProblem;
        verifiedByGpp?: boolean;
        usedModel?: string;
        error?: string;
      };

      if (!res.ok || !data.problem) {
        throw new Error(data.error || `Không thể sinh bài tập mới (mã ${res.status}).`);
      }

      const newProb = data.problem;
      setArenaState((prev) => ({
        ...prev,
        aiProblems: [newProb, ...prev.aiProblems],
        lastSelectedId: newProb.id,
      }));
      setSelectedProblemId(newProb.id);
      setTopicFilter('all');
      setDifficultyFilter('all');
      setGenFocus('');
      setGeneratorOpen(false);
      setGenNotice(
        data.verifiedByGpp
          ? `Đã sinh bài mới "${newProb.title}" và kiểm chứng ${newProb.testCases.length} test case bằng g++ chuẩn xác.`
          : `Đã sinh bài mới "${newProb.title}" với ${newProb.testCases.length} test case tự động.`
      );
      playSuccessChime();
    } catch (err) {
      setGenError(err instanceof Error ? err.message : 'Chưa thể tạo bài mới lúc này.');
    } finally {
      setGenLoading(false);
    }
  };

  const handleDeleteAiProblem = (problemId: string) => {
    playSoftTap();
    setArenaState((prev) => {
      const nextAi = prev.aiProblems.filter((p) => p.id !== problemId);
      const nextDrafts = { ...prev.drafts };
      delete nextDrafts[problemId];
      const nextSubs = { ...prev.submissionsByProblem };
      delete nextSubs[problemId];
      return {
        ...prev,
        aiProblems: nextAi,
        solvedIds: prev.solvedIds.filter((id) => id !== problemId),
        drafts: nextDrafts,
        submissionsByProblem: nextSubs,
      };
    });
    if (selectedProblemId === problemId) {
      setSelectedProblemId(CPP_ARENA_PROBLEMS[0].id);
    }
  };

  const handleRunCodeTrace = async () => {
    if (traceLoading || !currentCode.trim()) return;
    setTraceOpen(true);
    setTraceLoading(true);
    setTraceError(null);
    setTracePlaying(false);
    setTraceSteps([]);
    setTraceIndex(0);
    setTraceCodeSnapshot(currentCode);

    requestAnimationFrame(() => {
      tracePanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });

    try {
      const customApiKey = readStoredCustomApiKey();
      const inputForTrace = (showCustomStdin ? customStdin : activeProblem.sampleInput) || '';
      const res = await fetch(resolveAiUrl('/api/ai/cpp-trace'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getScholarAuthHeaders(),
          ...(customApiKey ? { 'x-gemini-api-key': customApiKey } : {}),
        },
        body: JSON.stringify({
          code: currentCode,
          sampleInput: inputForTrace,
          customApiKey,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        steps?: TraceStep[];
        usedModel?: string;
        error?: string;
      };

      if (!res.ok || !Array.isArray(data.steps) || data.steps.length === 0) {
        throw new Error(data.error || `Không thể mô phỏng đoạn mã (mã ${res.status}).`);
      }

      setTraceSteps(data.steps);
      setTraceIndex(0);
      setTraceModelUsed(data.usedModel || null);
    } catch (err) {
      setTraceError(err instanceof Error ? err.message : 'Chưa thể mô phỏng từng bước lúc này.');
    } finally {
      setTraceLoading(false);
    }
  };

  const traceCodeLines = useMemo(
    () => (traceCodeSnapshot || currentCode).replace(/\r\n/g, '\n').split('\n'),
    [traceCodeSnapshot, currentCode]
  );
  const currentTraceStep = traceSteps[traceIndex] || null;
  const prevTraceStep = traceIndex > 0 ? traceSteps[traceIndex - 1] : null;

  const activeProblemIndex = filteredProblems.findIndex((p) => p.id === activeProblem.id);
  const prevFilteredProblem = activeProblemIndex > 0 ? filteredProblems[activeProblemIndex - 1] : null;
  const nextFilteredProblem =
    activeProblemIndex >= 0 && activeProblemIndex < filteredProblems.length - 1
      ? filteredProblems[activeProblemIndex + 1]
      : null;

  const standardProgressPercent = Math.round((standardSolvedCount / CPP_ARENA_PROBLEMS.length) * 100);
  const activeDiffStyle = difficultyMeta(activeProblem.difficulty);
  const activeTopicMeta = CPP_ARENA_TOPIC_MAP[activeProblem.topic];

  return (
    <div className="space-y-5">
      {/* 1. Header & Real Progress Overview + AI Generator Trigger */}
      <section className="rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <p className="text-xs text-[#6B655E] dark:text-[#9B958C] tabular-nums">
              Phòng luyện C++17 Thực chiến · Chấm thật g++ · {CPP_ARENA_TOPICS.length} chặng chuẩn hóa ({CPP_ARENA_PROBLEMS.length} bài)
            </p>
            <h2 className="text-lg sm:text-xl font-editorial font-semibold tracking-tight text-[#1C1917] dark:text-[#F2EFE9]">
              Luyện giải thuật &amp; tư duy C++ từng bước
            </h2>
            <p className="text-xs sm:text-[13px] text-[#57534E] dark:text-[#A8A29E] leading-relaxed">
              Chấm tự động đa test case biên, mở gợi ý từng nấc và quan sát biến số chạy từng dòng trực quan.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-3 shrink-0">
            {/* Real Progress Counter */}
            <div className="rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#161513] px-3.5 py-2.5 min-w-[180px] space-y-1.5">
              <div className="flex items-baseline justify-between gap-3 text-xs">
                <span className="text-[#6B655E] dark:text-[#9B958C]">Tiến độ thực</span>
                <span className="font-mono font-semibold tabular-nums text-[#1C1917] dark:text-[#F2EFE9]">
                  {standardSolvedCount}/{CPP_ARENA_PROBLEMS.length} bài AC
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-[#E8E4DC] dark:bg-[#2A2825] overflow-hidden">
                <div
                  className="h-full rounded-full bg-emerald-600 dark:bg-emerald-500 transition-all duration-300"
                  style={{ width: `${standardProgressPercent}%` }}
                />
              </div>
              <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C] tabular-nums">
                {standardSolvedCount >= CPP_ARENA_PROBLEMS.length
                  ? `Tuyệt vời! Đã chinh phục trọn bộ ${CPP_ARENA_PROBLEMS.length} bài chuẩn${
                      aiSolvedCount > 0 ? ` · +${aiSolvedCount} bài AI AC` : ''
                    }`
                  : standardSolvedCount >= 1
                    ? `Đạt ${standardProgressPercent}% lộ trình · Còn ${
                        CPP_ARENA_PROBLEMS.length - standardSolvedCount
                      } bài để về đích${aiSolvedCount > 0 ? ` (+${aiSolvedCount} AI AC)` : ''}`
                    : aiSolvedCount > 0
                      ? `+${aiSolvedCount} bài AI đã AC · ${arenaState.aiProblems.length} bài AI đã lưu`
                      : arenaState.aiProblems.length > 0
                        ? `${arenaState.aiProblems.length} bài AI cá nhân đã lưu`
                        : 'Bắt đầu từ bài 1 để mở chuỗi AC đầu tiên'}
              </p>
            </div>

            {/* Primary CTA: AI Infinite Problem Generator */}
            <button
              type="button"
              onClick={() => {
                playSoftTap();
                setArenaMode('practice');
                setGeneratorOpen((v) => !v);
                setGenError(null);
              }}
              className="min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-semibold hover:opacity-92 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-amber-400 dark:text-amber-600 shrink-0" />
              <span className="sm:hidden">AI Sinh bài C++ mới</span>
              <span className="hidden sm:inline">AI Sinh bài C++ mới + Test Case (Gemini 4)</span>
            </button>
          </div>
        </div>

        {/* Mode Switcher: Free Practice vs Mock Contest */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#EFECE6] dark:border-[#282623]">
          <div
            role="tablist"
            aria-label="Chế độ Phòng luyện C++"
            className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#F5F2EC] dark:bg-[#23211E] border border-[#EAE4D9] dark:border-[#2F2C28]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={arenaMode === 'practice'}
              onClick={() => {
                playSoftTap();
                setArenaMode('practice');
              }}
              className={`min-h-[34px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                arenaMode === 'practice'
                  ? 'bg-[#FFFFFF] dark:bg-[#161513] text-[#1C1917] dark:text-[#F2EFE9] shadow-xs'
                  : 'text-[#57534E] dark:text-[#A8A29E] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
              }`}
            >
              <Code2 className="w-3.5 h-3.5" />
              <span>Luyện tự do ({allProblems.length} bài)</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={arenaMode === 'contest'}
              onClick={() => {
                playSoftTap();
                setArenaMode('contest');
              }}
              className={`min-h-[34px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                arenaMode === 'contest'
                  ? 'bg-[#FFFFFF] dark:bg-[#161513] text-[#1C1917] dark:text-[#F2EFE9] shadow-xs'
                  : 'text-[#57534E] dark:text-[#A8A29E] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
              }`}
            >
              <Trophy className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              <span>🏆 Thi thử Contest</span>
              {activeContest ? (
                <span className="ml-1 font-mono text-[11px] font-bold tabular-nums text-rose-700 dark:text-rose-300">
                  {formatCountdown(contestRemainingSec)}
                </span>
              ) : arenaState.contestHistory.length > 0 ? (
                <span className="font-mono text-[11px] tabular-nums text-[#6B655E] dark:text-[#9B958C]">
                  ({arenaState.contestHistory.length})
                </span>
              ) : null}
            </button>
          </div>

          {activeContest && arenaMode === 'practice' && (
            <button
              type="button"
              onClick={() => setArenaMode('contest')}
              className="min-h-[32px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border border-amber-300/90 dark:border-amber-800/70 bg-amber-50/85 dark:bg-amber-950/40 text-xs font-semibold text-amber-900 dark:text-amber-200 hover:bg-amber-100/90 cursor-pointer whitespace-nowrap tabular-nums"
            >
              <Timer className="w-3.5 h-3.5" />
              <span>Quay lại Contest đang chạy · {formatCountdown(contestRemainingSec)}</span>
            </button>
          )}
        </div>

        {/* Inline AI Problem Generator Form */}
        {generatorOpen && (
          <form
            onSubmit={handleGenerateAiProblem}
            className="rounded-lg border border-[#D8D3C8] dark:border-[#35322D] bg-[#FAF9F6] dark:bg-[#161513] p-4 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="space-y-0.5">
                <h3 className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                  Sinh bài tập C++17 mới hoàn toàn kèm 5 test case chấm thật
                </h3>
                <p className="text-[11.5px] text-[#6B655E] dark:text-[#9B958C]">
                  Bài mới sẽ tự lưu vào danh sách cá nhân để giải, chấm g++ và theo dõi tiến độ.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setGeneratorOpen(false)}
                aria-label="Đóng khung sinh bài AI"
                className="p-1.5 rounded-md text-[#6B655E] hover:bg-[#ECE8E0] dark:hover:bg-[#262421] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-4 space-y-1">
                <label className="block text-[11px] font-medium text-[#57534E] dark:text-[#A8A29E]">
                  Chặng chủ đề
                </label>
                <select
                  value={genTopic}
                  onChange={(e) => setGenTopic(e.target.value as CppArenaTopicId)}
                  className="w-full min-h-[38px] px-3 py-1.5 rounded-lg border border-[#DCD7CD] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] text-xs text-[#1C1917] dark:text-[#F2EFE9]"
                >
                  {CPP_ARENA_TOPICS.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.stageLabel}: {t.shortLabel}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-3 space-y-1">
                <label className="block text-[11px] font-medium text-[#57534E] dark:text-[#A8A29E]">
                  Độ khó
                </label>
                <div className="grid grid-cols-3 gap-1 p-1 rounded-lg border border-[#DCD7CD] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19]">
                  {(['easy', 'medium', 'hard'] as CppArenaDifficulty[]).map((d) => {
                    const meta = difficultyMeta(d);
                    const active = genDifficulty === d;
                    return (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setGenDifficulty(d)}
                        className={`min-h-[30px] rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                          active
                            ? meta.activeBtnCls
                            : 'text-[#57534E] dark:text-[#A8A29E] hover:bg-[#F3F1EC] dark:hover:bg-[#252320]'
                        }`}
                      >
                        {meta.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="sm:col-span-5 space-y-1">
                <label className="block text-[11px] font-medium text-[#57534E] dark:text-[#A8A29E]">
                  Trọng tâm muốn luyện thêm (tùy chọn)
                </label>
                <input
                  type="text"
                  value={genFocus}
                  onChange={(e) => setGenFocus(e.target.value)}
                  placeholder="VD: luyện hai con trỏ, xử lý số âm, bẫy tràn long long..."
                  className="w-full min-h-[38px] px-3 py-1.5 rounded-lg border border-[#DCD7CD] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] text-xs text-[#1C1917] dark:text-[#F2EFE9]"
                />
              </div>
            </div>

            {genError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50/90 dark:bg-rose-950/35 px-3 py-2 text-xs text-rose-800 dark:text-rose-200"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{genError}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setGeneratorOpen(false)}
                className="min-h-[36px] px-3.5 py-1.5 rounded-lg border border-[#DCD7CD] dark:border-[#34322E] text-xs font-medium text-[#57534E] dark:text-[#A8A29E] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F] cursor-pointer whitespace-nowrap"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={genLoading}
                className="min-h-[36px] inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-semibold hover:opacity-90 disabled:opacity-60 cursor-pointer whitespace-nowrap"
              >
                {genLoading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Gemini 4 Neon đang sáng tác &amp; kiểm chứng test...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5 text-amber-400 dark:text-amber-600" />
                    <span>Tạo bài tập ngay</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}

        {genNotice && (
          <div className="flex items-center justify-between gap-2 rounded-lg border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/85 dark:bg-emerald-950/30 px-3 py-2 text-xs text-emerald-900 dark:text-emerald-200">
            <div className="flex items-center gap-2 min-w-0">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span className="truncate sm:whitespace-normal">{genNotice}</span>
            </div>
            <button
              type="button"
              onClick={() => setGenNotice(null)}
              aria-label="Đóng thông báo"
              className="p-0.5 rounded hover:bg-emerald-200/50 dark:hover:bg-emerald-900/50 cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* 2. Topic Filter & Difficulty Filter Row (Free Practice Mode Only) */}
        {arenaMode === 'practice' && (
        <>
        <div className="pt-2 border-t border-[#EFECE6] dark:border-[#282623] flex flex-col lg:flex-row lg:items-start justify-between gap-3">
          <div
            role="tablist"
            aria-label="Lọc theo 11 chặng chủ đề C++"
            className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#F5F2EC] dark:bg-[#23211E] border border-[#EAE4D9] dark:border-[#2F2C28]"
          >
            {(
              [
                { id: 'all', label: `Tất cả (${allProblems.length})`, tooltip: 'Hiển thị toàn bộ bài tập C++17' },
                ...CPP_ARENA_TOPICS.map((t) => ({
                  id: t.id,
                  label: `${t.stageLabel} · ${t.shortLabel}`,
                  tooltip: `${t.stageLabel}: ${t.title} — ${t.description}`,
                })),
                {
                  id: 'ai',
                  label: `Bài AI tự tạo (${arenaState.aiProblems.length})`,
                  tooltip: 'Các bài tập cá nhân do AI sinh kèm test case chấm thật',
                },
              ] as Array<{ id: TopicFilterValue; label: string; tooltip: string }>
            ).map((tab) => {
              const active = topicFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  title={tab.tooltip}
                  aria-selected={active}
                  onClick={() => setTopicFilter(tab.id)}
                  className={`min-h-[32px] px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#FFFFFF] dark:bg-[#161513] text-[#1C1917] dark:text-[#F2EFE9] shadow-xs'
                      : 'text-[#57534E] dark:text-[#A8A29E] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div
              role="group"
              aria-label="Lọc theo trạng thái hoàn thành"
              className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#F5F2EC] dark:bg-[#23211E] border border-[#EAE4D9] dark:border-[#2F2C28]"
            >
              {(
                [
                  { id: 'all', label: 'Tất cả' },
                  { id: 'unsolved', label: 'Chưa làm' },
                  { id: 'solved', label: 'Đã AC' },
                ] as Array<{ id: StatusFilterValue; label: string }>
              ).map((st) => {
                const active = statusFilter === st.id;
                return (
                  <button
                    key={st.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setStatusFilter(st.id)}
                    className={`min-h-[30px] px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[#FFFFFF] dark:bg-[#161513] text-[#1C1917] dark:text-[#F2EFE9] shadow-xs'
                        : 'text-[#57534E] dark:text-[#A8A29E] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
                    }`}
                  >
                    {st.label}
                  </button>
                );
              })}
            </div>

            <div
              role="group"
              aria-label="Lọc theo độ khó"
              className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#F5F2EC] dark:bg-[#23211E] border border-[#EAE4D9] dark:border-[#2F2C28]"
            >
              {(
                [
                  { id: 'all', label: 'Mọi mức' },
                  { id: 'easy', label: 'Dễ' },
                  { id: 'medium', label: 'Vừa' },
                  { id: 'hard', label: 'Khó' },
                ] as Array<{ id: DifficultyFilterValue; label: string }>
              ).map((d) => {
                const active = difficultyFilter === d.id;
                return (
                  <button
                    key={d.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setDifficultyFilter(d.id)}
                    className={`min-h-[30px] px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[#FFFFFF] dark:bg-[#161513] text-[#1C1917] dark:text-[#F2EFE9] shadow-xs'
                        : 'text-[#57534E] dark:text-[#A8A29E] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
                    }`}
                  >
                    {d.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Quick Search Bar for 45+ Problems */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="w-3.5 h-3.5 text-[#8A837A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm nhanh theo tên bài hoặc số (VD: 05, mảng, prefix, đệ quy)..."
              aria-label="Tìm nhanh bài tập C++"
              className="w-full min-h-[34px] pl-8.5 pr-8 py-1.5 rounded-lg border border-[#DCD7CD] dark:border-[#34322E] bg-[#FAF9F6] dark:bg-[#161513] text-xs text-[#1C1917] dark:text-[#F2EFE9] placeholder:text-[#8A837A] focus:outline-none focus:border-[#1C1917] dark:focus:border-[#F2EFE9]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Xóa từ khóa tìm kiếm"
                className="p-1 rounded text-[#8A837A] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <p className="text-[11px] font-mono tabular-nums text-[#6B655E] dark:text-[#9B958C]">
            Hiển thị {filteredProblems.length}/{allProblems.length} bài
            {(statusFilter !== 'all' || difficultyFilter !== 'all' || topicFilter !== 'all' || searchQuery.trim()) && (
              <button
                type="button"
                onClick={() => {
                  setTopicFilter('all');
                  setDifficultyFilter('all');
                  setStatusFilter('all');
                  setSearchQuery('');
                }}
                className="ml-2 font-sans font-medium text-indigo-700 dark:text-indigo-300 hover:underline cursor-pointer"
              >
                Đặt lại lọc
              </button>
            )}
          </p>
        </div>

        {/* 3. Problem Selector Strip (Compact Scannable Cards) */}
        <div className="space-y-2">
          {filteredProblems.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[#DCD7CD] dark:border-[#34322E] px-4 py-6 text-center space-y-2">
              <p className="text-xs text-[#6B655E] dark:text-[#9B958C]">
                {topicFilter === 'ai'
                  ? 'Chưa có bài tập AI nào được lưu. Bấm nút "AI Sinh bài C++ mới" ở trên để tạo đề thi riêng cho bạn.'
                  : 'Không có bài tập nào khớp bộ lọc hoặc từ khóa tìm kiếm hiện tại.'}
              </p>
              {topicFilter === 'ai' && (
                <button
                  type="button"
                  onClick={() => setGeneratorOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-400 dark:text-amber-600" />
                  <span>Sinh bài AI đầu tiên</span>
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-2 max-h-[210px] overflow-y-auto pr-1">
              {filteredProblems.map((prob, idx) => {
                const isSelected = prob.id === activeProblem.id;
                const isSolved = solvedSet.has(prob.id);
                const diff = difficultyMeta(prob.difficulty);
                const numLabel = prob.isAiGenerated
                  ? 'AI'
                  : String(prob.order ?? idx + 1).padStart(2, '0');
                return (
                  <button
                    key={prob.id}
                    type="button"
                    title={prob.title}
                    onClick={() => handleSelectProblem(prob.id)}
                    className={`group text-left rounded-lg border px-3 py-2 transition-colors cursor-pointer min-w-0 ${
                      isSelected
                        ? 'border-[#1C1917] dark:border-[#F2EFE9] bg-[#FAF8F4] dark:bg-[#262420]'
                        : isSolved
                          ? 'border-emerald-300/75 dark:border-emerald-900/60 bg-emerald-50/40 dark:bg-emerald-950/15 hover:bg-emerald-50/75 dark:hover:bg-emerald-950/30'
                          : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#191816] hover:bg-[#FAF9F6] dark:hover:bg-[#22201D]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5 text-[11px] tabular-nums">
                      <span className="font-mono font-semibold text-[#6B655E] dark:text-[#9B958C]">
                        {numLabel}
                      </span>
                      <span className="flex items-center gap-1.5">
                        <span className={`font-medium ${diff.textCls}`}>{diff.label}</span>
                        {isSolved && (
                          <CheckCircle2
                            aria-label="Đã AC"
                            className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0"
                          />
                        )}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] line-clamp-1">
                      {prob.title}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </div>
        </>
        )}
      </section>

      {/* Contest Lobby or Summary (when in Contest Mode and no exam currently running) */}
      {arenaMode === 'contest' && !activeContest && (
        viewedContestSummary ? (
          <ContestSummaryView
            record={viewedContestSummary}
            problemMap={problemMap}
            onBackToLobby={() => {
              playSoftTap();
              setViewedContestSummary(null);
            }}
            onStartNewContest={handleStartContest}
            onOpenProblemInPractice={(problemId) => {
              playSoftTap();
              setViewedContestSummary(null);
              setArenaMode('practice');
              setTopicFilter('all');
              setDifficultyFilter('all');
              setStatusFilter('all');
              setSearchQuery('');
              handleSelectProblem(problemId);
            }}
          />
        ) : (
          <ContestLobby
            allProblems={allProblems}
            solvedSet={solvedSet}
            history={arenaState.contestHistory}
            onStartContest={handleStartContest}
            onViewSummary={(rec) => {
              playSoftTap();
              setViewedContestSummary(rec);
            }}
            onDeleteHistoryRecord={handleDeleteContestRecord}
          />
        )
      )}

      {/* Active Contest Bar (shown pinned above workspace during live exam) */}
      {isContestRunning && activeContest && (
        <ActiveContestBar
          session={activeContest}
          remainingSeconds={contestRemainingSec}
          onSelectSlot={handleSelectContestSlot}
          onFinishContest={finishActiveContest}
        />
      )}

      {/* 4. Main 2-Column Workspace: Left (Problem Statement & Hints) | Right (C++17 Editor, g++ Judge & Code Trace) */}
      {(arenaMode === 'practice' || isContestRunning) && (
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN: Problem Description, Sample I/O, Progressive Hints & Solution */}
        <section className="xl:col-span-5 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] p-4 sm:p-5 space-y-4 min-w-0">
          {/* Problem Meta & Prev/Next Controls */}
          <div className="space-y-2 border-b border-[#EFECE6] dark:border-[#282623] pb-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-[#6B655E] dark:text-[#9B958C] tabular-nums">
                <span>
                  {activeContestSlot
                    ? `Bài ${activeContestSlot.label} · Contest`
                    : activeProblem.isAiGenerated
                      ? 'Bài AI cá nhân'
                      : `Bài ${String(activeProblem.order ?? 1).padStart(2, '0')}`}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {activeTopicMeta
                    ? `${activeTopicMeta.stageLabel}: ${activeTopicMeta.shortLabel}`
                    : 'C++17'}
                </span>
                <span aria-hidden="true">·</span>
                <span className={`font-medium ${activeDiffStyle.textCls}`}>
                  {activeDiffStyle.label}
                </span>
                {activeContestSlot ? (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                      {activeContestSlot.bestScore}/100 điểm
                    </span>
                  </>
                ) : (
                  solvedSet.has(activeProblem.id) && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-300">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Đã AC
                      </span>
                    </>
                  )
                )}
              </div>

              {!isContestRunning && (
                <div className="inline-flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={!prevFilteredProblem}
                    onClick={() => prevFilteredProblem && handleSelectProblem(prevFilteredProblem.id)}
                    title="Bài trước"
                    aria-label="Chuyển sang bài trước"
                    className="w-8 h-8 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] inline-flex items-center justify-center text-[#57534E] dark:text-[#A8A29E] hover:bg-[#F5F2EC] dark:hover:bg-[#252320] disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={!nextFilteredProblem}
                    onClick={() => nextFilteredProblem && handleSelectProblem(nextFilteredProblem.id)}
                    title="Bài tiếp theo"
                    aria-label="Chuyển sang bài tiếp theo"
                    className="w-8 h-8 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] inline-flex items-center justify-center text-[#57534E] dark:text-[#A8A29E] hover:bg-[#F5F2EC] dark:hover:bg-[#252320] disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  {activeProblem.isAiGenerated && (
                    <button
                      type="button"
                      onClick={() => handleDeleteAiProblem(activeProblem.id)}
                      title="Xóa bài AI này"
                      aria-label="Xóa bài AI này"
                      className="w-8 h-8 rounded-lg border border-rose-200 dark:border-rose-900/60 inline-flex items-center justify-center text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              )}
            </div>

            <h3 className="text-lg font-editorial font-semibold text-[#1C1917] dark:text-[#F2EFE9] leading-snug">
              {activeProblem.title}
            </h3>
          </div>

          {/* Statement (with full KaTeX support) */}
          <div className="text-[13.5px] leading-relaxed text-[#292524] dark:text-[#E7E3DC]">
            <MarkdownRenderer content={activeProblem.statement} />
          </div>

          {/* Input / Output / Constraints */}
          <div className="space-y-2.5 pt-1 text-xs leading-relaxed">
            <div className="rounded-lg bg-[#FAF9F6] dark:bg-[#161513] border border-[#EFECE6] dark:border-[#2A2825] p-3 space-y-1">
              <p className="font-semibold text-[#1C1917] dark:text-[#F2EFE9]">Dữ liệu vào (Input)</p>
              <div className="text-[#44403C] dark:text-[#C8C2B8]">
                <InlineMathText text={activeProblem.inputFormat} />
              </div>
            </div>

            <div className="rounded-lg bg-[#FAF9F6] dark:bg-[#161513] border border-[#EFECE6] dark:border-[#2A2825] p-3 space-y-1">
              <p className="font-semibold text-[#1C1917] dark:text-[#F2EFE9]">Kết quả ra (Output)</p>
              <div className="text-[#44403C] dark:text-[#C8C2B8]">
                <InlineMathText text={activeProblem.outputFormat} />
              </div>
            </div>

            <div className="rounded-lg bg-[#FAF9F6] dark:bg-[#161513] border border-[#EFECE6] dark:border-[#2A2825] p-3 space-y-1">
              <p className="font-semibold text-[#1C1917] dark:text-[#F2EFE9]">Ràng buộc &amp; Lưu ý</p>
              <div className="text-[#44403C] dark:text-[#C8C2B8]">
                <InlineMathText text={activeProblem.constraints} />
              </div>
            </div>
          </div>

          {/* Sample Input & Sample Output */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] overflow-hidden">
              <div className="flex items-center justify-between px-3 py-1.5 bg-[#F5F2EC] dark:bg-[#23211E] border-b border-[#E6E2DA] dark:border-[#2D2B28]">
                <span className="text-[11px] font-semibold text-[#57534E] dark:text-[#B5AFA6]">
                  Input mẫu
                </span>
                <button
                  type="button"
                  onClick={() => void handleCopyText('sample-in', activeProblem.sampleInput)}
                  className="inline-flex items-center gap-1 text-[11px] text-[#57534E] dark:text-[#A8A29E] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
                >
                  {copiedKey === 'sample-in' ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-600" />
                      <span>Đã chép</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>Chép</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="p-3 text-xs font-mono text-[#1C1917] dark:text-[#F2EFE9] bg-[#FAF9F6] dark:bg-[#141312] overflow-x-auto whitespace-pre-wrap break-words">
                {activeProblem.sampleInput}
              </pre>
            </div>

            <div className="rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] overflow-hidden">
              <div className="flex items-center justify-between px-3 py-1.5 bg-[#F5F2EC] dark:bg-[#23211E] border-b border-[#E6E2DA] dark:border-[#2D2B28]">
                <span className="text-[11px] font-semibold text-[#57534E] dark:text-[#B5AFA6]">
                  Output mẫu
                </span>
                <button
                  type="button"
                  onClick={() => void handleCopyText('sample-out', activeProblem.sampleOutput)}
                  className="inline-flex items-center gap-1 text-[11px] text-[#57534E] dark:text-[#A8A29E] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
                >
                  {copiedKey === 'sample-out' ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-600" />
                      <span>Đã chép</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>Chép</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="p-3 text-xs font-mono text-[#1C1917] dark:text-[#F2EFE9] bg-[#FAF9F6] dark:bg-[#141312] overflow-x-auto whitespace-pre-wrap break-words">
                {activeProblem.sampleOutput}
              </pre>
            </div>
          </div>

          {/* Progressive Hints & Solution (Locked during active Mock Contest) */}
          {isContestRunning ? (
            <div className="pt-2 border-t border-[#EFECE6] dark:border-[#282623]">
              <div className="flex items-start gap-2.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#161513] px-3.5 py-3 text-xs text-[#57534E] dark:text-[#A8A29E]">
                <Lock className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <p className="font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                    Gợi ý &amp; Lời giải chuẩn đang tạm khóa trong giờ thi
                  </p>
                  <p className="leading-relaxed">
                    Hoàn thành và bấm <span className="font-medium text-[#1C1917] dark:text-[#F2EFE9]">Nộp bài thi</span> (hoặc khi hết giờ) để mở toàn bộ lời giải chuẩn và độ phức tạp Big-O của đề này.
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <>
              {/* 3-Tier HintLadder & Ask Tutor */}
              <div className="pt-2 border-t border-[#EFECE6] dark:border-[#282623] space-y-3">
                <HintLadder
                  onAskTutor={onAskTutorAboutProblem && (() => {
                    setRevealedHintsCount((count) => Math.max(1, count));
                    onAskTutorAboutProblem(buildTrapPrompt({
                      questionId: activeProblem.id,
                      skillId: activeProblem.topic,
                      trapType: runResult?.status ?? 'edge-case',
                      prompt: activeProblem.statement,
                      code: currentCode,
                      explanation: runResult?.compileError || runResult?.stderr,
                    }));
                  })}
                  tiers={[
                    activeProblem.hints[0] ||
                      'Đọc kỹ input/output mẫu và thử trace tay một vài trường hợp nhỏ.',
                    activeProblem.hints[1] ||
                      'Phác khung giả mã (pseudocode) bằng comment // trước khi viết code C++.',
                    activeProblem.hints[2] ||
                      'Kiểm tra kỹ test biên: N = 0, số âm, tràn số int (dùng long long), và dấu cách thừa.',
                  ]}
                  revealedCount={revealedHintsCount}
                  onRevealNext={() =>
                    setRevealedHintsCount((cur) => Math.min(3, cur + 1))
                  }
                  solutionVisible={showSolution}
                  onToggleSolution={() => setShowSolution((v) => !v)}
                />

                {showSolution && (
                  <div className="rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] overflow-hidden">
                    <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-[#F5F2EC] dark:bg-[#23211E] border-b border-[#E6E2DA] dark:border-[#2D2B28] text-xs">
                      <div className="text-[#44403C] dark:text-[#D6D0C6]">
                        <span className="font-semibold text-[#1C1917] dark:text-[#F2EFE9] mr-1">
                          Độ phức tạp:
                        </span>
                        <InlineMathText text={activeProblem.complexity} />
                      </div>
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void handleCopyText('solution', activeProblem.solutionCode)}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-[#57534E] dark:text-[#B5AFA6] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
                        >
                          {copiedKey === 'solution' ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-600" />
                              <span>Đã chép</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              <span>Chép</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            playSoftTap();
                            handleCodeChange(activeProblem.solutionCode);
                            setEditorTab('editor');
                          }}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300 hover:underline cursor-pointer"
                        >
                          <Code2 className="w-3 h-3" />
                          <span>Nạp vào trình soạn</span>
                        </button>
                      </div>
                    </div>
                    <div className="p-3">
                      <CppCodeHighlightPreview code={activeProblem.solutionCode} />
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </section>

        {/* RIGHT COLUMN: C++17 Editor, Judge Results & Interactive Step-by-Step Code Trace */}
        <section className="xl:col-span-7 space-y-4 min-w-0">
          {/* Code Editor Card */}
          <div className="rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] overflow-hidden">
            {/* Editor Toolbar with Soạn code / Lịch sử nộp (N) Tabs */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 bg-[#F5F2EC] dark:bg-[#23211E] border-b border-[#E6E2DA] dark:border-[#2D2B28]">
              <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#57534E] dark:text-[#B5AFA6]">
                <div
                  role="tablist"
                  aria-label="Khung soạn thảo và lịch sử nộp bài"
                  className="inline-flex items-center gap-0.5 p-0.5 rounded-md bg-[#EAE5DC] dark:bg-[#191816] border border-[#DDD7CB] dark:border-[#2F2C28]"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={editorTab === 'editor'}
                    onClick={() => setEditorTab('editor')}
                    className={`min-h-[28px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[11.5px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      editorTab === 'editor'
                        ? 'bg-[#FFFFFF] dark:bg-[#2A2825] text-[#1C1917] dark:text-[#F2EFE9]'
                        : 'text-[#57534E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
                    }`}
                  >
                    <Terminal className="w-3.5 h-3.5 shrink-0" />
                    <span className="font-mono">main.cpp</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={editorTab === 'history'}
                    onClick={() => {
                      playSoftTap();
                      setEditorTab('history');
                    }}
                    className={`min-h-[28px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[11.5px] font-semibold transition-colors whitespace-nowrap tabular-nums cursor-pointer ${
                      editorTab === 'history'
                        ? 'bg-[#FFFFFF] dark:bg-[#2A2825] text-[#1C1917] dark:text-[#F2EFE9]'
                        : 'text-[#57534E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
                    }`}
                  >
                    <History className="w-3.5 h-3.5 shrink-0" />
                    <span>Lịch sử nộp ({activeSubmissions.length})</span>
                  </button>
                </div>

                <span className="hidden sm:inline text-[#6B655E] dark:text-[#9B958C] tabular-nums">
                  C++17 (g++ -O2) · {activeProblem.testCases.length} test case
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {/* Compact Exam Practice Stopwatch (hidden when live Contest countdown is active) */}
                {!isContestRunning && (
                  <div className="inline-flex items-center rounded-md border border-[#DCD7CD] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#191816] overflow-hidden">
                    <button
                      type="button"
                      onClick={() => {
                        playSoftTap();
                        setTimerRunning((r) => !r);
                      }}
                      title={timerRunning ? 'Tạm dừng đồng hồ luyện thi' : 'Bắt đầu bấm giờ luyện thi'}
                      className={`min-h-[28px] inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                        timerRunning
                          ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300'
                          : 'text-[#57534E] dark:text-[#B5AFA6] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
                      }`}
                    >
                      <Timer className="w-3 h-3 shrink-0" />
                      <span className="font-mono tabular-nums">
                        {timerSeconds === 0 && !timerRunning ? '⏱️ Bấm giờ' : formatStopwatch(timerSeconds)}
                      </span>
                      {timerRunning ? (
                        <Pause className="w-2.5 h-2.5 ml-0.5" />
                      ) : (
                        <Play className="w-2.5 h-2.5 ml-0.5" />
                      )}
                    </button>
                    {timerSeconds > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          playSoftTap();
                          setTimerRunning(false);
                          setTimerSeconds(0);
                        }}
                        title="Đặt lại đồng hồ về 00:00"
                        aria-label="Đặt lại đồng hồ bấm giờ"
                        className="min-h-[28px] px-1.5 border-l border-[#E6E2DA] dark:border-[#2D2B28] text-[#8A837A] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setTypingSoundEnabled(!typingSoundOn)}
                  title={typingSoundOn ? 'Tắt tiếng gõ phím nhẹ' : 'Bật tiếng gõ phím nhẹ'}
                  className={`min-h-[28px] inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    typingSoundOn
                      ? 'border-[#1C1917]/25 bg-[#FFFFFF] dark:bg-[#161513] text-[#1C1917] dark:text-[#F2EFE9]'
                      : 'border-transparent text-[#6B655E] dark:text-[#9B958C] hover:bg-[#EAE5DC] dark:hover:bg-[#2C2925]'
                  }`}
                >
                  {typingSoundOn ? (
                    <Volume2 className="w-3.5 h-3.5" />
                  ) : (
                    <VolumeX className="w-3.5 h-3.5" />
                  )}
                  <span className="hidden sm:inline">Tiếng phím</span>
                </button>

                <button
                  type="button"
                  onClick={handleResetStarterCode}
                  title="Khôi phục khung code mặc định"
                  className="min-h-[28px] inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#DCD7CD] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#191816] text-[11px] font-medium text-[#57534E] dark:text-[#B5AFA6] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] whitespace-nowrap cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Khung mẫu</span>
                </button>
              </div>
            </div>

            {/* IDE Code Editor OR Submission History Tab */}
            {editorTab === 'editor' ? (
              <CppCodeEditor
                value={currentCode}
                onChange={handleCodeChange}
                onRunShortcut={() => void handleRunAndJudge('tests')}
                onTypingKey={typingSoundOn ? playTypingKeySound : undefined}
                minHeightClass="h-[360px]"
                maxHeightClass="max-h-[460px]"
              />
            ) : (
              <CppSubmissionHistory
                submissions={activeSubmissions}
                currentCode={currentCode}
                onLoadCode={(code) => {
                  playSoftTap();
                  handleCodeChange(code);
                  setEditorTab('editor');
                }}
              />
            )}

            {/* Action Bar */}
            <div className="p-3.5 bg-[#FFFFFF] dark:bg-[#1C1B19] border-t border-[#E6E2DA] dark:border-[#2D2B28] space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={runningMode !== null || !currentCode.trim()}
                  onClick={() => void handleRunAndJudge('tests')}
                  className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-semibold transition-colors disabled:opacity-60 whitespace-nowrap cursor-pointer"
                >
                  {runningMode === 'tests' ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Đang biên dịch &amp; chấm g++...</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Chạy &amp; Chấm Test Case (g++)</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  disabled={traceLoading || !currentCode.trim()}
                  onClick={() => void handleRunCodeTrace()}
                  className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-indigo-300/90 dark:border-indigo-800/70 bg-indigo-50/75 dark:bg-indigo-950/35 text-indigo-900 dark:text-indigo-200 hover:bg-indigo-100/80 dark:hover:bg-indigo-950/60 text-xs font-semibold transition-colors disabled:opacity-60 whitespace-nowrap cursor-pointer"
                >
                  {traceLoading ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Đang tạo mô phỏng...</span>
                    </>
                  ) : (
                    <>
                      <Search className="w-3.5 h-3.5" />
                      <span>Mô phỏng từng bước (Code Trace)</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    playSoftTap();
                    setShowCustomStdin((v) => !v);
                  }}
                  className={`min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    showCustomStdin
                      ? 'border-[#1C1917] dark:border-[#F2EFE9] bg-[#F5F2EC] dark:bg-[#262420] text-[#1C1917] dark:text-[#F2EFE9]'
                      : 'border-[#DCD7CD] dark:border-[#34322E] text-[#57534E] dark:text-[#B5AFA6] hover:bg-[#F5F2EC] dark:hover:bg-[#24221F]'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>{showCustomStdin ? 'Ẩn Input riêng' : 'Chạy thử Input riêng'}</span>
                </button>

                {onAskTutorAboutProblem && !isContestRunning && (
                  <button
                    type="button"
                    onClick={() => {
                      playSoftTap();
                      onAskTutorAboutProblem(buildAskTutorPrompt());
                    }}
                    className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-[#DCD7CD] dark:border-[#34322E] bg-[#FAF9F6] dark:bg-[#23211E] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#EFECE6] dark:hover:bg-[#2C2925] transition-colors whitespace-nowrap cursor-pointer ml-auto"
                  >
                    <MessageSquare className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                    <span>💬 Nhờ {companionName} soi &amp; tối ưu code</span>
                  </button>
                )}
              </div>

              {/* Optional Custom Stdin Box */}
              {showCustomStdin && (
                <div className="rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] p-3 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="text-[11px] font-semibold text-[#57534E] dark:text-[#A8A29E]">
                      Chạy thử Input riêng (stdin) với g++ để kiểm tra stdout trước khi nộp chấm
                    </label>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setCustomStdin(activeProblem.sampleInput)}
                        className="min-h-[28px] px-2 py-1 rounded-md border border-[#DCD7CD] dark:border-[#34322E] text-[11px] text-[#57534E] dark:text-[#A8A29E] hover:bg-[#EFECE6] dark:hover:bg-[#24221F] cursor-pointer whitespace-nowrap"
                      >
                        Nạp Input mẫu
                      </button>
                      <button
                        type="button"
                        disabled={runningMode !== null || !currentCode.trim()}
                        onClick={() => void handleRunAndJudge('custom')}
                        className="min-h-[28px] inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-[11.5px] font-medium hover:opacity-90 disabled:opacity-60 cursor-pointer whitespace-nowrap"
                      >
                        {runningMode === 'custom' ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <Play className="w-3 h-3" />
                        )}
                        <span>Chạy thử g++ ngay</span>
                      </button>
                    </div>
                  </div>
                  <textarea
                    value={customStdin}
                    onChange={(e) => setCustomStdin(e.target.value)}
                    rows={3}
                    placeholder="Nhập dữ liệu test tùy ý (stdin)..."
                    className="w-full p-2.5 rounded-md border border-[#DCD7CD] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] font-mono text-xs text-[#1C1917] dark:text-[#F2EFE9] focus:outline-none"
                  />
                </div>
              )}

              {/* Run Error */}
              {runError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50/90 dark:bg-rose-950/35 px-3 py-2 text-xs text-rose-800 dark:text-rose-200"
                >
                  <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{runError}</span>
                </div>
              )}

              {/* Just Solved Celebration Notice */}
              {justSolvedBanner && (
                <div className="flex items-start gap-2 rounded-lg border border-emerald-300/80 dark:border-emerald-800/70 bg-emerald-50/90 dark:bg-emerald-950/35 px-3.5 py-2.5 text-xs font-medium text-emerald-900 dark:text-emerald-200">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
                  <span>{justSolvedBanner}</span>
                </div>
              )}
            </div>
          </div>

          {/* 5. g++ Judge / Execution Output Panel */}
          {runResult && (
            <div className="rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-semibold tabular-nums ${verdictStyle(runResult.status).cls}`}
                  >
                    {runResult.status === 'AC' ? (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    ) : (
                      <XCircle className="w-3.5 h-3.5" />
                    )}
                    <span>{verdictStyle(runResult.status).label}</span>
                  </span>

                  {typeof runResult.passed === 'number' && typeof runResult.total === 'number' && runResult.total > 0 && (
                    <span className="text-xs font-mono font-semibold tabular-nums text-[#1C1917] dark:text-[#F2EFE9]">
                      {runResult.passed}/{runResult.total} test đạt
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B655E] dark:text-[#9B958C] font-mono tabular-nums">
                  {runResult.status === 'WA' && onSaveMistake && (
                    savedMistakeForRun ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-emerald-300/80 dark:border-emerald-800/60 bg-emerald-50 dark:bg-emerald-950/40 font-sans text-[11.5px] font-medium text-emerald-800 dark:text-emerald-300">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Đã lưu Sổ lỗi sai &amp; thẻ SM-2</span>
                        {onOpenMistakes && (
                          <button
                            type="button"
                            onClick={onOpenMistakes}
                            className="ml-1 underline font-semibold cursor-pointer"
                          >
                            Mở sổ
                          </button>
                        )}
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={handleSaveWaToMistakeNotebook}
                        className="min-h-[30px] inline-flex items-center gap-1.5 px-3 py-1 rounded-md border border-rose-300/90 dark:border-rose-800/70 bg-rose-50 hover:bg-rose-100/90 dark:bg-rose-950/40 dark:hover:bg-rose-950/65 font-sans text-[11.5px] font-semibold text-rose-800 dark:text-rose-200 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <BookmarkPlus className="w-3.5 h-3.5" />
                        <span>📌 Lưu vào Sổ lỗi sai</span>
                      </button>
                    )
                  )}
                  <span>{runResult.timeMs} ms</span>
                  {runResult.engineLabel && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{runResult.engineLabel}</span>
                    </>
                  )}
                </div>
              </div>

              {runResult.status === 'AC' &&
                /ai|mock|simulat/i.test(`${runResult.engine || ''} ${runResult.engineLabel || ''}`) && (
                  <div className="rounded-lg border border-amber-300/80 dark:border-amber-800/60 bg-amber-50/80 dark:bg-amber-950/30 px-3 py-2 text-xs text-amber-950 dark:text-amber-200 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    <span>
                      Mô phỏng AI chỉ mang tính tham khảo — chưa tính vào AC xác thực từ trình biên dịch g++ thật.
                    </span>
                  </div>
                )}

              {/* Compile Error Detail */}
              {runResult.compileError && (
                <div className="rounded-lg border border-amber-300/80 dark:border-amber-800/60 bg-amber-50/75 dark:bg-amber-950/30 p-3 space-y-1">
                  <p className="text-xs font-semibold text-amber-900 dark:text-amber-300">
                    Chi tiết lỗi biên dịch (g++)
                  </p>
                  <pre className="text-[11.5px] font-mono text-amber-950 dark:text-amber-200 whitespace-pre-wrap break-words overflow-x-auto">
                    {runResult.compileError}
                  </pre>
                </div>
              )}

              {/* Custom Run stdout/stderr */}
              {(!runResult.testResults || runResult.testResults.length === 0) && !runResult.compileError && (
                <div className="space-y-2">
                  <div className="rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] p-3">
                    <p className="text-[11px] font-semibold text-[#6B655E] dark:text-[#9B958C] mb-1">
                      Kết quả in ra (stdout)
                    </p>
                    <pre className="text-xs font-mono text-[#1C1917] dark:text-[#F2EFE9] whitespace-pre-wrap break-words">
                      {runResult.stdout || '(trống)'}
                    </pre>
                  </div>
                  {runResult.stderr && (
                    <div className="rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/25 p-3">
                      <p className="text-[11px] font-semibold text-rose-800 dark:text-rose-300 mb-1">
                        stderr
                      </p>
                      <pre className="text-xs font-mono text-rose-900 dark:text-rose-200 whitespace-pre-wrap break-words">
                        {runResult.stderr}
                      </pre>
                    </div>
                  )}
                </div>
              )}

              {/* Per-Test-Case Result List */}
              {runResult.testResults && runResult.testResults.length > 0 && !runResult.compileError && (
                <div className="space-y-2">
                  {runResult.testResults.map((tc) => {
                    const passed = tc.status === 'AC';
                    return (
                      <div
                        key={tc.index}
                        className={`rounded-lg border p-3 space-y-2 ${
                          passed
                            ? 'border-emerald-200/85 dark:border-emerald-900/50 bg-emerald-50/35 dark:bg-emerald-950/15'
                            : 'border-rose-200/85 dark:border-rose-900/55 bg-rose-50/40 dark:bg-rose-950/20'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div className="flex items-center gap-2 min-w-0">
                            {passed ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                            ) : (
                              <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                            )}
                            <span className="font-semibold text-[#1C1917] dark:text-[#F2EFE9] truncate">
                              Test #{tc.index + 1}: {tc.label || 'Kiểm thử'}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 font-mono tabular-nums text-[11.5px] shrink-0">
                            <span
                              className={
                                passed
                                  ? 'font-semibold text-emerald-700 dark:text-emerald-300'
                                  : 'font-semibold text-rose-700 dark:text-rose-300'
                              }
                            >
                              {tc.status}
                            </span>
                            <span aria-hidden="true" className="text-[#9B958C]">·</span>
                            <span className="text-[#6B655E] dark:text-[#9B958C]">{tc.timeMs} ms</span>
                          </div>
                        </div>

                        {!passed && (
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 text-[11.5px]">
                            <div className="rounded-md bg-[#FFFFFF] dark:bg-[#141312] border border-[#E6E2DA] dark:border-[#2D2B28] p-2">
                              <p className="font-semibold text-[#6B655E] dark:text-[#9B958C] mb-1">
                                Input
                              </p>
                              <pre className="font-mono text-[#1C1917] dark:text-[#F2EFE9] whitespace-pre-wrap break-words">
                                {tc.input}
                              </pre>
                            </div>
                            <div className="rounded-md bg-[#FFFFFF] dark:bg-[#141312] border border-emerald-200/80 dark:border-emerald-900/50 p-2">
                              <p className="font-semibold text-emerald-800 dark:text-emerald-300 mb-1">
                                Kết quả đúng
                              </p>
                              <pre className="font-mono text-[#1C1917] dark:text-[#F2EFE9] whitespace-pre-wrap break-words">
                                {tc.expectedOutput}
                              </pre>
                            </div>
                            <div className="rounded-md bg-[#FFFFFF] dark:bg-[#141312] border border-rose-200/80 dark:border-rose-900/50 p-2">
                              <p className="font-semibold text-rose-800 dark:text-rose-300 mb-1">
                                Code bạn in ra
                              </p>
                              <pre className="font-mono text-[#1C1917] dark:text-[#F2EFE9] whitespace-pre-wrap break-words">
                                {tc.actualOutput || tc.stderr || '(trống)'}
                              </pre>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* 6. Interactive Visual Step-by-Step Code Trace Panel */}
          {traceOpen && (
            <div
              ref={tracePanelRef}
              className="rounded-xl border border-indigo-200/90 dark:border-indigo-900/60 bg-[#FFFFFF] dark:bg-[#1C1B19] overflow-hidden"
            >
              {/* Trace Header & Playback Controls */}
              <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 bg-indigo-50/70 dark:bg-indigo-950/30 border-b border-indigo-200/75 dark:border-indigo-900/50">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-indigo-950 dark:text-indigo-200">
                    <Search className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                    <span>Mô phỏng từng bước chạy (Code Trace)</span>
                    {traceModelUsed && (
                      <span className="font-normal text-[11px] text-indigo-700/80 dark:text-indigo-300/80">
                        · {traceModelUsed}
                      </span>
                    )}
                  </div>
                  {traceSteps.length > 0 && (
                    <p className="text-[11px] text-indigo-800/80 dark:text-indigo-300/80 tabular-nums">
                      Bước {traceIndex + 1} / {traceSteps.length} · Dòng đang chạy: #{currentTraceStep?.line}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {traceSteps.length > 0 && (
                    <>
                      <button
                        type="button"
                        disabled={traceIndex <= 0}
                        onClick={() => {
                          setTracePlaying(false);
                          setTraceIndex((i) => Math.max(0, i - 1));
                        }}
                        className="min-h-[32px] inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-indigo-200 dark:border-indigo-800 bg-[#FFFFFF] dark:bg-[#191816] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] disabled:opacity-40 cursor-pointer whitespace-nowrap"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                        <span>Lùi</span>
                      </button>

                      <button
                        type="button"
                        disabled={traceIndex >= traceSteps.length - 1}
                        onClick={() => {
                          setTracePlaying(false);
                          setTraceIndex((i) => Math.min(traceSteps.length - 1, i + 1));
                        }}
                        className="min-h-[32px] inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-indigo-200 dark:border-indigo-800 bg-[#FFFFFF] dark:bg-[#191816] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] disabled:opacity-40 cursor-pointer whitespace-nowrap"
                      >
                        <span>Tiến</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          if (traceIndex >= traceSteps.length - 1) {
                            setTraceIndex(0);
                            setTracePlaying(true);
                          } else {
                            setTracePlaying((p) => !p);
                          }
                        }}
                        className="min-h-[32px] inline-flex items-center gap-1 px-3 py-1 rounded-md bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        {tracePlaying ? (
                          <>
                            <Pause className="w-3.5 h-3.5" />
                            <span>Tạm dừng</span>
                          </>
                        ) : (
                          <>
                            <FastForward className="w-3.5 h-3.5" />
                            <span>Tự chạy</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setTraceSpeedMs((ms) => (ms === 1200 ? 750 : 1200))
                        }
                        title="Đổi tốc độ tự chạy"
                        className="min-h-[32px] px-2 py-1 rounded-md border border-indigo-200 dark:border-indigo-800 bg-[#FFFFFF] dark:bg-[#191816] font-mono text-[11px] tabular-nums text-indigo-800 dark:text-indigo-200 cursor-pointer whitespace-nowrap"
                      >
                        {traceSpeedMs === 750 ? '1.5×' : '1×'}
                      </button>
                    </>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setTracePlaying(false);
                      setTraceOpen(false);
                    }}
                    aria-label="Đóng mô phỏng Code Trace"
                    className="w-8 h-8 rounded-md inline-flex items-center justify-center text-[#57534E] dark:text-[#A8A29E] hover:bg-indigo-100/70 dark:hover:bg-indigo-900/40 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Trace Body */}
              <div className="p-4 space-y-4">
                {traceLoading && (
                  <div className="py-8 flex flex-col items-center justify-center gap-2 text-xs text-[#6B655E] dark:text-[#9B958C]">
                    <Loader2 className="w-5 h-5 animate-spin text-indigo-600 dark:text-indigo-400" />
                    <span>Đang phân tích từng dòng lệnh, giá trị biến và trạng thái mảng...</span>
                  </div>
                )}

                {traceError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50/90 dark:bg-rose-950/35 px-3 py-2.5 text-xs text-rose-800 dark:text-rose-200"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{traceError}</span>
                  </div>
                )}

                {!traceLoading && currentTraceStep && (
                  <>
                    {/* Step Timeline Scrubber */}
                    <div className="flex items-center gap-2">
                      <input
                        type="range"
                        min={0}
                        max={Math.max(0, traceSteps.length - 1)}
                        value={traceIndex}
                        aria-label="Chọn bước mô phỏng"
                        onChange={(e) => {
                          setTracePlaying(false);
                          setTraceIndex(Number(e.target.value));
                        }}
                        className="w-full accent-indigo-600 cursor-pointer"
                      />
                    </div>

                    {/* Step Explanation Callout */}
                    <div className="rounded-lg border border-indigo-200/80 dark:border-indigo-900/50 bg-indigo-50/55 dark:bg-indigo-950/25 px-3.5 py-2.5 text-xs text-[#1C1917] dark:text-[#F2EFE9] leading-relaxed">
                      <span className="font-mono font-semibold text-indigo-700 dark:text-indigo-300 mr-2">
                        Dòng {currentTraceStep.line}:
                      </span>
                      <span>{currentTraceStep.explanation}</span>
                    </div>

                    {/* Visual Array Snapshot (when present) */}
                    {currentTraceStep.arraySnapshot &&
                      currentTraceStep.arraySnapshot.values.length > 0 && (
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between text-[11.5px]">
                            <span className="font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                              Mảng / Vector:{' '}
                              <code className="font-mono text-indigo-700 dark:text-indigo-300">
                                {currentTraceStep.arraySnapshot.name}
                              </code>
                            </span>
                            {typeof currentTraceStep.arraySnapshot.highlightIndex === 'number' && (
                              <span className="font-mono tabular-nums text-indigo-700 dark:text-indigo-300">
                                Đang duyệt chỉ số [{currentTraceStep.arraySnapshot.highlightIndex}]
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap items-stretch gap-1.5">
                            {currentTraceStep.arraySnapshot.values.map((val, cellIdx) => {
                              const isHighlighted =
                                currentTraceStep.arraySnapshot?.highlightIndex === cellIdx;
                              return (
                                <div
                                  key={cellIdx}
                                  className={`min-w-[46px] rounded-lg border px-2.5 py-1.5 text-center transition-all ${
                                    isHighlighted
                                      ? 'border-indigo-600 dark:border-indigo-400 bg-indigo-600 text-white dark:bg-indigo-500 shadow-xs -translate-y-0.5'
                                      : 'border-[#DCD7CD] dark:border-[#34322E] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9]'
                                  }`}
                                >
                                  <div className="font-mono text-xs font-semibold tabular-nums">
                                    {val}
                                  </div>
                                  <div
                                    className={`font-mono text-[10px] tabular-nums mt-0.5 ${
                                      isHighlighted
                                        ? 'text-indigo-100'
                                        : 'text-[#8A837A] dark:text-[#7A746B]'
                                    }`}
                                  >
                                    [{cellIdx}]
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                    {/* Split View: Highlighted Code Lines | Variables Table + stdout */}
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
                      {/* Highlighted Code Listing */}
                      <div className="lg:col-span-7 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] overflow-auto max-h-[260px] py-1.5">
                        {traceCodeLines.map((lineText, idx) => {
                          const lineNumber = idx + 1;
                          const isActiveLine = currentTraceStep.line === lineNumber;
                          return (
                            <div
                              key={lineNumber}
                              className={`flex items-start px-2.5 py-0.5 font-mono text-[12px] leading-5 ${
                                isActiveLine
                                  ? 'bg-indigo-100/90 dark:bg-indigo-900/55 text-indigo-950 dark:text-white font-semibold'
                                  : 'text-[#44403C] dark:text-[#B5AFA6]'
                              }`}
                            >
                              <span className="w-7 shrink-0 text-right pr-2 select-none tabular-nums text-[#8A837A]">
                                {isActiveLine ? '▶' : lineNumber}
                              </span>
                              <span className="whitespace-pre">{lineText || ' '}</span>
                            </div>
                          );
                        })}
                      </div>

                      {/* Real-Time Variables & stdout */}
                      <div className="lg:col-span-5 space-y-3">
                        <div className="rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] overflow-hidden">
                          <div className="px-3 py-1.5 bg-[#F5F2EC] dark:bg-[#23211E] border-b border-[#E6E2DA] dark:border-[#2D2B28] text-[11px] font-semibold text-[#57534E] dark:text-[#B5AFA6]">
                            Bảng giá trị biến
                          </div>
                          {Object.keys(currentTraceStep.variables).length === 0 ? (
                            <p className="p-3 text-xs text-[#6B655E] dark:text-[#9B958C]">
                              Chưa có biến cục bộ nào được khởi tạo.
                            </p>
                          ) : (
                            <div className="divide-y divide-[#EFECE6] dark:divide-[#282623] bg-[#FFFFFF] dark:bg-[#161513] max-h-[160px] overflow-y-auto">
                              {Object.entries(currentTraceStep.variables).map(([varName, varVal]) => {
                                const prevVal = prevTraceStep?.variables?.[varName];
                                const changed = prevTraceStep !== null && prevVal !== varVal;
                                return (
                                  <div
                                    key={varName}
                                    className={`flex items-center justify-between gap-2 px-3 py-1.5 text-xs font-mono tabular-nums ${
                                      changed
                                        ? 'bg-amber-50/80 dark:bg-amber-950/30'
                                        : ''
                                    }`}
                                  >
                                    <span className="font-semibold text-[#1C1917] dark:text-[#F2EFE9] truncate">
                                      {varName}
                                    </span>
                                    <span className="flex items-center gap-1.5 text-right">
                                      <span className="text-indigo-800 dark:text-indigo-300 break-all">
                                        {varVal}
                                      </span>
                                      {changed && (
                                        <span className="text-[10px] font-sans font-semibold text-amber-800 dark:text-amber-300 shrink-0">
                                          mới
                                        </span>
                                      )}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>

                        <div className="rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] overflow-hidden">
                          <div className="px-3 py-1.5 bg-[#F5F2EC] dark:bg-[#23211E] border-b border-[#E6E2DA] dark:border-[#2D2B28] text-[11px] font-semibold text-[#57534E] dark:text-[#B5AFA6]">
                            Luồng stdout đến bước này
                          </div>
                          <pre className="p-2.5 text-xs font-mono text-[#1C1917] dark:text-[#F2EFE9] bg-[#FAF9F6] dark:bg-[#141312] min-h-[44px] whitespace-pre-wrap break-words">
                            {currentTraceStep.outputSoFar || '(chưa in gì)'}
                          </pre>
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}
        </section>
      </div>
      )}
    </div>
  );
};

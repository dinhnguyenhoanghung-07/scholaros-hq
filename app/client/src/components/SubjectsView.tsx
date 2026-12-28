import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookMarked,
  BookOpen,
  Box,
  Brain,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Code2,
  Copy,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  FilePlus2,
  FileUp,
  FlaskConical,
  GitBranch,
  GraduationCap,
  HelpCircle,
  History,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  LayoutList,
  Lightbulb,
  ListChecks,
  ListTodo,
  Loader2,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  PenLine,
  Pin,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Rows3,
  Save,
  Search,
  ShieldAlert,
  Sigma,
  SlidersHorizontal,
  Sparkles,
  Table2,
  Target,
  Terminal,
  Trash2,
  Wand2,
  X,
  XCircle,
  Zap,
} from 'lucide-react';
import {
  CURRICULUM_LESSONS,
  CurriculumExercise,
  ExerciseDifficulty,
  WorkedExample,
} from '../data/curriculumData';
import {
  CodeLanguage,
  CodeRunResponse,
  CodeTestCase,
  CodeVerdict,
  DOMAIN_MAP,
  DOMAINS,
  DomainId,
  ExamCountdown,
  Flashcard,
  FlashcardDeck,
  LibraryResource,
  LibraryResourceType,
  MistakeItem,
  Note,
  Quiz,
  StudyTask,
  SubjectColorToken,
  SubjectCustomLesson,
  SubjectItem,
  TaskPriority,
  TutorContextInfo,
} from '../types';
import {
  filterDecksForSubject,
  filterExamsForSubject,
  filterLibraryForSubject,
  filterMistakesForSubject,
  filterNotesForSubject,
  filterQuizzesForSubject,
  filterTasksForSubject,
  getSubjectLessonProgress,
} from '../utils/subjectsStorage';
import { createId, formatShortDateVi } from '../utils/helpers';
import { addDaysToDateStr, getTodayDateStr, isCardDue } from '../utils/sm2';
import { getDaysUntilDate as getDaysRemaining } from '../utils/plannerToolsStorage';
import {
  getOriginalOptionIndex,
  normalizeLegacyQuestion,
  shuffleAssessmentQuestion,
} from '../utils/assessmentCore';
import {
  JUDGE_SUITE_HASHES,
  JUDGE_SUITE_TEST_COUNTS,
} from '../data/judgeSuiteHashes.generated';
import { isStrictVerifiedCompilerAc } from '../utils/judgeVerification';
import {
  askAITutor,
  CodeCapabilities,
  fetchCodeCapabilities,
  generateAIIllustration,
  IllustrateOptions,
  ImageEditMode,
  runCodeRemote,
} from '../services/aiClient';
import { MarkdownRenderer, InlineMathText } from './MarkdownRenderer';
import { InlineRichText } from './RichText';
import { AlgorithmVisualizer } from './AlgorithmVisualizer';
import { LessonDiagram } from './LessonDiagram';
import {
  CustomImagePromptModal,
  GeneratedImageVersion,
  InteractiveGeneratedImage,
  isSvgAsset,
} from './ImageStudioModals';
import {
  getLessonIllustration,
  listIllustrations,
  saveIllustrationRecord,
  subscribeIllustrationHistory,
} from '../utils/illustrationHistoryStorage';
import {
  isTypingSoundEnabled,
  playSoftTap,
  playSuccessChime,
  playTypingKeySound,
  setTypingSoundEnabled,
  subscribeAudioPrefs,
} from '../utils/audio';
import { addBreakthrough, addTreePoints } from '../utils/companionStorage';
import { CppArenaJumpTarget, CppPracticeArena } from './CppPracticeArena';
import type { CppArenaTopicId } from '../data/cppPracticeArenaData';
import { CPP_ARENA_PROBLEMS } from '../data/cppPracticeArenaData';
import {
  CUSTOM_LESSONS_UPDATED_EVENT,
  CustomImportedLesson,
  CustomStudyFormulaItem,
  CustomStudyMindmapNode,
  CustomStudyPracticeExercise,
  CustomStudyWorkedExample,
  PENDING_STUDY_PACK_NOTE_EVENT,
  buildNoteFromImportedLesson,
  consumePendingStudyPackNotes,
  deleteCustomLesson,
  loadCustomLessons,
  toggleCustomLessonCompleted,
  updateCustomLesson,
} from '../utils/customStudyPackStorage';
import { triggerCelebration } from '../utils/celebration';
import {
  SubjectGoalSnapshot,
  SubjectNextStep,
  computeSemesterGoalSummary,
  computeSubjectGoalSnapshot,
  emitLearningProgressSynced,
  readCppArenaSolvedSnapshot,
  subscribeGoalProgressEvents,
} from '../utils/subjectGoalProgress';
import { SubjectGoalRoadmapCard } from './SubjectGoalRoadmapCard';
import { LearningProgressHubCard } from './learning/LearningProgressHubCard';
import { LessonMicroStepper } from './learning/LessonMicroStepper';
import { InteractiveTraceBox } from './cpp/InteractiveTraceBox';
import { buildTrapPrompt } from './learning/AskTrapButton';
import type { StudioTab } from './toeic/ToeicListeningStudio';
import type { MathStudioTab } from './math/MathCalculusStudio';
import type { DiscreteTab } from './math/DiscreteMathStudio';
import {
  getSubjectExamChapter,
  type SubjectExamChapterItem,
} from '../data/subjectExamChapters';
import { HintLadder } from './cpp/HintLadder';
import { CPP_TRACE_SAMPLES } from '../data/cppV3FoundationData';
import { ToeicVocabFoundationItem } from '../data/toeicV3FoundationData';
import {
  CppRoadmapMode,
  loadCppRoadmapMode,
  saveCppRoadmapMode,
} from '../utils/mathStudioStorage';
import {
  LastActiveLessonPointer,
  MistakeRecordV3,
  PROGRESS_V3_UPDATED_EVENT,
  computeMasteryRatioForIds,
  loadProgressV3State,
  recordStudyDayInStreak,
  saveProgressV3State,
  upsertMistakeRecordV3,
} from '../utils/progressV3Storage';
import { partitionSubjectsByCurriculum } from '../features/subjects/subjectGrouping';

const STUDIO_LINKS: Record<string, { tab: StudioTab; label: string }> = {
  'toeic-00-01-ipa-svo-greetings': { tab: 'learn', label: 'Learn' },
  'toeic-00-02-present-past-nouns': { tab: 'dictation', label: 'Dictation' },
  'toeic-00-03-numbers-time-listening': { tab: 'exam', label: 'Mini-Test' },
};

const ToeicListeningStudio = React.lazy(() =>
  import('./toeic/ToeicListeningStudio').then((m) => ({
    default: m.ToeicListeningStudio,
  }))
);

const MathCalculusStudio = React.lazy(() =>
  import('./math/MathCalculusStudio').then((m) => ({
    default: m.MathCalculusStudio,
  }))
);

const DiscreteMathStudio = React.lazy(() =>
  import('./math/DiscreteMathStudio').then((m) => ({
    default: m.DiscreteMathStudio,
  }))
);

import type { CppLessonLinkMeta } from '../data/cppLessonGraphData';
import type { MathLessonLinkMeta } from '../data/mathLessonGraphData';

const CppSemesterBridgePanel = React.lazy(() =>
  import('./cpp/CppSemesterBridgePanel').then((m) => ({
    default: m.CppSemesterBridgePanel,
  }))
);

const CppLessonGraphPanel = React.lazy(() =>
  import('./cpp/CppLessonGraphPanel').then((m) => ({
    default: m.CppLessonGraphPanel,
  }))
);

const MathLessonGraphPanel = React.lazy(() =>
  import('./math/MathLessonGraphPanel').then((m) => ({
    default: m.MathLessonGraphPanel,
  }))
);

const CPP_SEMESTER_REVIEW_ORDER: string[] = [
  'cpp-0-01-setup-errors',
  'cpp-0-02-dry-run-trace',
  'cpp-0-03-cli-mini-project',
  'cpp-1',
  'cpp-2',
  'cpp-b1-02-overflow-long-long',
  'cpp-3',
  'cpp-4',
  'cpp-5',
  'cpp-6',
  'cpp-bridge-func-ref',
  'cpp-bridge-loop-array',
  'cpp-7',
  'cpp-8',
  'cpp-9',
  'cpp-b1-03-getline-eof-whitespace',
  'cpp-b1-01-big-o-practical',
  'cpp-10',
  'cpp-b1-04-struct-basics',
  'cpp-b1-05-struct-mini-project',
  'cpp-11',
  'cpp-12',
];

type SubjectDetailSubTab =
  | 'lessons'
  | 'cpp_arena'
  | 'toeic_studio'
  | 'math_studio'
  | 'discrete_studio'
  | 'notes'
  | 'library'
  | 'practice'
  | 'tasks'
  | 'cheatsheet';

function buildExerciseHintTiers(ex: CurriculumExercise): [string, string, string] {
  const tier1 =
    ex.hint && ex.hint.trim().length > 0
      ? ex.hint.trim()
      : 'Đọc kỹ dữ liệu vào/ra và thử chạy nháp bằng tay trước khi viết code.';
  const tier2 = ex.codeExercise
    ? 'Khung tư duy code: Đọc đủ biến input đúng kiểu (chú ý long long nếu số lớn) -> xử lý logic chính theo từng bước -> in đúng định dạng output (tránh dư khoảng trắng/xuống dòng).'
    : 'Khung loại trừ: Tìm từ khóa mấu chốt trong đề -> gạch trước 2 đáp án sai về thì/loại từ hoặc điều kiện biên.';
  const tier3 =
    ex.codeExercise && ex.codeExercise.testCases.length > 0
      ? `Soi bẫy test biên (${ex.codeExercise.testCases.length} test): Kiểm tra trường hợp 0, số âm, N = 1 hoặc tràn int. Input test #1: "${ex.codeExercise.testCases[0].input
          .replace(/\n/g, ' ')
          .slice(0, 60)}"`
      : 'Soi bẫy thường gặp: Kiểm tra lại dấu < với <=, khởi tạo biến tích lũy (= 0 hoặc = 1), hoặc paraphrase câu hỏi.';
  return [tier1, tier2, tier3];
}
type ChapterAccentKey = 'indigo' | 'teal' | 'violet' | 'amber' | 'rose';
type LessonFilterMode = 'all' | 'todo' | 'done';
type ExerciseTierFilter = 'all' | ExerciseDifficulty;
type MindMapBranchKey = 'concepts' | 'examples' | 'pitfalls' | 'practice';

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
  notice?: string;
};

interface LessonProgressEntry {
  theoryRead: boolean;
  examplesDone: boolean;
  mindmapDone: boolean;
  passedExerciseIds: string[];
  mcqBestScore?: number;
  mcqTotal?: number;
}

type LessonProgressMap = Record<string, LessonProgressEntry>;

const LESSON_PROGRESS_STORAGE_KEY = 'scholaros_lesson_progress_v1';
const LEARN_ROADMAP_COLLAPSED_KEY = 'scholaros_learn_roadmap_collapsed_v1';
const LEARN_CHAPTER_OPEN_KEY = 'scholaros_learn_chapter_open_v1';
const LEARN_OVERVIEW_PREFS_KEY = 'scholaros_learn_overview_prefs_v1';

function loadChapterOpenMap(): Record<string, boolean> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(LEARN_CHAPTER_OPEN_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const out: Record<string, boolean> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v === 'boolean') out[k] = v;
    }
    return out;
  } catch {
    return {};
  }
}

function saveChapterOpenMap(map: Record<string, boolean>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LEARN_CHAPTER_OPEN_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

type SubjectSortMode =
  | 'default'
  | 'exam_soon'
  | 'due_cards'
  | 'progress_asc'
  | 'progress_desc'
  | 'name_asc';
type SubjectStatusFilter =
  | 'all'
  | 'pinned'
  | 'due_cards'
  | 'has_exam'
  | 'in_progress'
  | 'awaiting';
type SubjectViewMode = 'cards' | 'compact' | 'list';

interface LearnOverviewPrefs {
  resumeHubCollapsed: boolean;
  journeyCollapsed: boolean;
  advancedOpen: boolean;
  pinnedIds: string[];
  sortMode: SubjectSortMode;
  statusFilter: SubjectStatusFilter;
  viewMode: SubjectViewMode;
}

const DEFAULT_LEARN_OVERVIEW_PREFS: LearnOverviewPrefs = {
  resumeHubCollapsed: false,
  journeyCollapsed: false,
  advancedOpen: false,
  pinnedIds: [],
  sortMode: 'default',
  statusFilter: 'all',
  viewMode: 'cards',
};

function loadLearnOverviewPrefs(): LearnOverviewPrefs {
  if (typeof window === 'undefined') return DEFAULT_LEARN_OVERVIEW_PREFS;
  try {
    const raw = window.localStorage.getItem(LEARN_OVERVIEW_PREFS_KEY);
    if (!raw) return DEFAULT_LEARN_OVERVIEW_PREFS;
    const parsed = JSON.parse(raw) as Partial<LearnOverviewPrefs>;
    return {
      resumeHubCollapsed: Boolean(parsed.resumeHubCollapsed),
      journeyCollapsed: Boolean(parsed.journeyCollapsed),
      advancedOpen: Boolean(parsed.advancedOpen),
      pinnedIds: Array.isArray(parsed.pinnedIds)
        ? parsed.pinnedIds.filter((id): id is string => typeof id === 'string')
        : [],
      sortMode:
        parsed.sortMode &&
        ['default', 'exam_soon', 'due_cards', 'progress_asc', 'progress_desc', 'name_asc'].includes(
          parsed.sortMode
        )
          ? parsed.sortMode
          : 'default',
      statusFilter:
        parsed.statusFilter &&
        ['all', 'pinned', 'due_cards', 'has_exam', 'in_progress', 'awaiting'].includes(
          parsed.statusFilter
        )
          ? parsed.statusFilter
          : 'all',
      viewMode:
        parsed.viewMode && ['cards', 'compact', 'list'].includes(parsed.viewMode)
          ? parsed.viewMode
          : 'cards',
    };
  } catch {
    return DEFAULT_LEARN_OVERVIEW_PREFS;
  }
}

function saveLearnOverviewPrefs(prefs: LearnOverviewPrefs): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LEARN_OVERVIEW_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage errors
  }
}

function loadLearnRoadmapCollapsed(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(LEARN_ROADMAP_COLLAPSED_KEY) === 'true';
  } catch {
    return false;
  }
}

function saveLearnRoadmapCollapsed(collapsed: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LEARN_ROADMAP_COLLAPSED_KEY, String(collapsed));
  } catch {
    // ignore storage errors
  }
}

const EMPTY_LESSON_PROGRESS: LessonProgressEntry = {
  theoryRead: false,
  examplesDone: false,
  mindmapDone: false,
  passedExerciseIds: [],
};

function loadLessonProgressMap(): LessonProgressMap {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(LESSON_PROGRESS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return {};
    const result: LessonProgressMap = {};
    for (const [lessonId, val] of Object.entries(parsed as Record<string, unknown>)) {
      if (!val || typeof val !== 'object') continue;
      const obj = val as Record<string, unknown>;
      result[lessonId] = {
        theoryRead: Boolean(obj.theoryRead),
        examplesDone: Boolean(obj.examplesDone),
        mindmapDone: Boolean(obj.mindmapDone),
        passedExerciseIds: Array.isArray(obj.passedExerciseIds)
          ? Array.from(new Set(obj.passedExerciseIds.filter((x): x is string => typeof x === 'string')))
          : [],
        mcqBestScore:
          typeof obj.mcqBestScore === 'number' && Number.isFinite(obj.mcqBestScore)
            ? Math.max(0, Math.round(obj.mcqBestScore))
            : undefined,
        mcqTotal:
          typeof obj.mcqTotal === 'number' && Number.isFinite(obj.mcqTotal) && obj.mcqTotal > 0
            ? Math.round(obj.mcqTotal)
            : undefined,
      };
    }
    return result;
  } catch {
    return {};
  }
}

function saveLessonProgressMap(map: LessonProgressMap): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LESSON_PROGRESS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

function getInlineEngineBadge(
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

  return {
    label:
      language === 'cpp'
        ? 'Judge chưa kết nối'
        : language === 'python'
          ? 'Python chưa kết nối'
          : 'Node.js chưa kết nối',
    cls: 'border-amber-300/80 bg-amber-50/90 text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-300',
  };
}

interface ActiveCodeExercisePayload {
  id: string;
  lessonId: string;
  title: string;
  prompt: string;
  language: CodeLanguage;
  starterCode: string;
  sampleSolution?: string;
  testCases: CodeTestCase[];
  sourceKind: 'example' | 'exercise';
  sourceAnchorId?: string;
}

interface ReaderLessonItem {
  id: string;
  kind: 'curriculum' | 'custom' | 'imported';
  order: number;
  title: string;
  shortTitle: string;
  summary: string;
  quickSummary: string;
  estimatedMinutes: number;
  chapterId: string;
  chapterTitle: string;
  chapterLabel?: string;
  chapterAccent: ChapterAccentKey;
  difficulty: 'Cơ bản' | 'Trung bình' | 'Nâng cao';
  completed: boolean;
  theoryMarkdown: string;
  comparisonTable?: { title: string; headers: string[]; rows: string[][] };
  diagramId?: string;
  visualCaption?: string;
  illustrationPrompt?: string;
  workedExamples?: WorkedExample[];
  keyConcepts?: string[];
  importedWorkedExamples?: CustomStudyWorkedExample[];
  importedMindmapNodes?: CustomStudyMindmapNode[];
  formulaSheet?: CustomStudyFormulaItem[];
  practiceExercises?: CustomStudyPracticeExercise[];
  noteSummaryMarkdown?: string;
  sourceFileName?: string;
  sourceFiles?: string[];
  sourceUrl?: string;
  generatedModel?: string;
  treePointsRewarded?: boolean;
  commonPitfalls?: string[];
  exercises: CurriculumExercise[];
  isSelfStudy?: boolean;
}

function isSafeHttpUrl(url?: string): boolean {
  if (!url) return false;
  return /^https?:\/\/[^\s<>"']+$/i.test(url.trim());
}

function buildFullImportedTutorContext(
  lesson: ReaderLessonItem,
  subject: SubjectItem
): string {
  const parts: string[] = [
    `Môn học: ${subject.name} (${subject.code})`,
    lesson.chapterLabel
      ? `Chương/Phần: ${lesson.chapterLabel}`
      : lesson.chapterTitle
        ? `Chương: ${lesson.chapterTitle}`
        : '',
    `Bài học (nhập từ tài liệu AI): ${lesson.title}`,
    lesson.summary ? `Tóm tắt trọng tâm:\n${lesson.summary}` : '',
  ];

  if (lesson.keyConcepts && lesson.keyConcepts.length > 0) {
    parts.push(
      `Khái niệm cốt lõi:\n${lesson.keyConcepts.map((k, i) => `${i + 1}. ${k}`).join('\n')}`
    );
  }

  if (lesson.formulaSheet && lesson.formulaSheet.length > 0) {
    parts.push(
      `Bảng công thức trọng tâm:\n${lesson.formulaSheet
        .map((f) => `- ${f.name}: ${f.formula}${f.usage ? ` (${f.usage})` : ''}`)
        .join('\n')}`
    );
  }

  if (lesson.theoryMarkdown) {
    parts.push(`Nội dung lý thuyết chi tiết:\n${lesson.theoryMarkdown}`);
  }

  if (lesson.importedWorkedExamples && lesson.importedWorkedExamples.length > 0) {
    parts.push(
      `Ví dụ giải mẫu:\n${lesson.importedWorkedExamples
        .slice(0, 3)
        .map(
          (ex, idx) =>
            `VD ${idx + 1}: ${ex.title}\nĐề: ${ex.problem}\nĐáp số: ${ex.answer}`
        )
        .join('\n\n')}`
    );
  }

  if (lesson.commonPitfalls && lesson.commonPitfalls.length > 0) {
    parts.push(
      `Lỗi sai hay gặp:\n${lesson.commonPitfalls.map((p) => `- ${p}`).join('\n')}`
    );
  }

  if (lesson.exercises && lesson.exercises.length > 0) {
    parts.push(
      `Bài tập thực hành trong bài:\n${lesson.exercises
        .slice(0, 5)
        .map((ex, idx) => `${idx + 1}. [${ex.difficulty}] ${ex.title}: ${ex.prompt.slice(0, 220)}`)
        .join('\n')}`
    );
  }

  return parts.filter(Boolean).join('\n\n');
}

const CHAPTER_ACCENT_STYLES: Record<
  ChapterAccentKey,
  {
    headerBg: string;
    headerText: string;
    activeCard: string;
    orderActive: string;
    orderIdle: string;
    labelText: string;
    barFill: string;
  }
> = {
  indigo: {
    headerBg: 'bg-indigo-50/90 dark:bg-indigo-950/35 border-indigo-200/75 dark:border-indigo-800/50',
    headerText: 'text-indigo-800 dark:text-indigo-300',
    activeCard:
      'border-indigo-500/80 dark:border-indigo-400/75 bg-indigo-50/75 dark:bg-indigo-950/40 ring-1 ring-indigo-500/20',
    orderActive: 'bg-indigo-600 text-white dark:bg-indigo-400 dark:text-[#141312]',
    orderIdle: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300',
    labelText: 'text-indigo-700 dark:text-indigo-300',
    barFill: 'bg-indigo-600 dark:bg-indigo-400',
  },
  teal: {
    headerBg: 'bg-teal-50/90 dark:bg-teal-950/35 border-teal-200/75 dark:border-teal-800/50',
    headerText: 'text-teal-800 dark:text-teal-300',
    activeCard:
      'border-teal-500/80 dark:border-teal-400/75 bg-teal-50/75 dark:bg-teal-950/40 ring-1 ring-teal-500/20',
    orderActive: 'bg-teal-600 text-white dark:bg-teal-400 dark:text-[#141312]',
    orderIdle: 'bg-teal-50 text-teal-700 dark:bg-teal-950/50 dark:text-teal-300',
    labelText: 'text-teal-700 dark:text-teal-300',
    barFill: 'bg-teal-600 dark:bg-teal-400',
  },
  violet: {
    headerBg: 'bg-violet-50/90 dark:bg-violet-950/35 border-violet-200/75 dark:border-violet-800/50',
    headerText: 'text-violet-800 dark:text-violet-300',
    activeCard:
      'border-violet-500/80 dark:border-violet-400/75 bg-violet-50/75 dark:bg-violet-950/40 ring-1 ring-violet-500/20',
    orderActive: 'bg-violet-600 text-white dark:bg-violet-400 dark:text-[#141312]',
    orderIdle: 'bg-violet-50 text-violet-700 dark:bg-violet-950/50 dark:text-violet-300',
    labelText: 'text-violet-700 dark:text-violet-300',
    barFill: 'bg-violet-600 dark:bg-violet-400',
  },
  amber: {
    headerBg: 'bg-amber-50/90 dark:bg-amber-950/35 border-amber-200/75 dark:border-amber-800/50',
    headerText: 'text-amber-800 dark:text-amber-300',
    activeCard:
      'border-amber-500/80 dark:border-amber-400/75 bg-amber-50/75 dark:bg-amber-950/40 ring-1 ring-amber-500/20',
    orderActive: 'bg-amber-600 text-white dark:bg-amber-400 dark:text-[#141312]',
    orderIdle: 'bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300',
    labelText: 'text-amber-800 dark:text-amber-300',
    barFill: 'bg-amber-600 dark:bg-amber-400',
  },
  rose: {
    headerBg: 'bg-rose-50/90 dark:bg-rose-950/35 border-rose-200/75 dark:border-rose-800/50',
    headerText: 'text-rose-800 dark:text-rose-300',
    activeCard:
      'border-rose-500/80 dark:border-rose-400/75 bg-rose-50/75 dark:bg-rose-950/40 ring-1 ring-rose-500/20',
    orderActive: 'bg-rose-600 text-white dark:bg-rose-400 dark:text-[#141312]',
    orderIdle: 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300',
    labelText: 'text-rose-700 dark:text-rose-300',
    barFill: 'bg-rose-600 dark:bg-rose-400',
  },
};

const EXERCISE_TIER_STYLES: Record<
  ExerciseDifficulty,
  { label: string; textCls: string; surfaceCls: string; activeBtnCls: string }
> = {
  easy: {
    label: 'Dễ',
    textCls: 'text-emerald-700 dark:text-emerald-300',
    surfaceCls:
      'border-emerald-200/85 bg-emerald-50/60 dark:border-emerald-800/60 dark:bg-emerald-950/25',
    activeBtnCls:
      'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-[#141312]',
  },
  medium: {
    label: 'Vừa',
    textCls: 'text-amber-800 dark:text-amber-300',
    surfaceCls:
      'border-amber-200/85 bg-amber-50/60 dark:border-amber-800/60 dark:bg-amber-950/25',
    activeBtnCls:
      'bg-amber-600 text-white dark:bg-amber-400 dark:text-[#141312]',
  },
  hard: {
    label: 'Khó',
    textCls: 'text-rose-700 dark:text-rose-300',
    surfaceCls:
      'border-rose-200/85 bg-rose-50/60 dark:border-rose-800/60 dark:bg-rose-950/25',
    activeBtnCls:
      'bg-rose-600 text-white dark:bg-rose-500 dark:text-[#141312]',
  },
};

function formatShortLessonTitle(title: string): string {
  const cleaned = title.replace(/^(Bài|Chương)\s+\d+\s*[:·.-]\s*/i, '').trim();
  return cleaned || title;
}

function getLessonDifficultyTone(difficulty: 'Cơ bản' | 'Trung bình' | 'Nâng cao'): string {
  if (difficulty === 'Cơ bản') return 'text-emerald-700 dark:text-emerald-300';
  if (difficulty === 'Trung bình') return 'text-amber-700 dark:text-amber-300';
  return 'text-rose-700 dark:text-rose-300';
}

function normalizePredictedOutput(raw: string): string {
  return raw
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((line) => line.trim())
    .join('\n')
    .trim();
}

interface ComputedLessonProgress {
  theoryRead: boolean;
  examplesDone: boolean;
  mindmapDone: boolean;
  passedExerciseIds: string[];
  passedCount: number;
  totalExercises: number;
  percent: number;
}

function computeLessonProgress(
  lesson: ReaderLessonItem,
  entry?: LessonProgressEntry
): ComputedLessonProgress {
  const theoryRead = Boolean(entry?.theoryRead);
  const examplesDone = Boolean(entry?.examplesDone);
  const mindmapDone = Boolean(entry?.mindmapDone);
  const rawPassed = Array.isArray(entry?.passedExerciseIds) ? entry!.passedExerciseIds : [];
  const validExerciseIds = new Set(lesson.exercises.map((e) => e.id));
  const passedExerciseIds = rawPassed.filter((id) => validExerciseIds.has(id));
  const passedCount = passedExerciseIds.length;
  const totalExercises = lesson.exercises.length;

  let percent = 0;
  if (totalExercises > 0) {
    const score =
      (theoryRead ? 25 : 0) +
      (examplesDone ? 25 : 0) +
      (mindmapDone ? 25 : 0) +
      (passedCount / totalExercises) * 25;
    percent = Math.min(100, Math.max(0, Math.round(score)));
  } else {
    const score =
      (theoryRead ? 25 : 0) +
      (examplesDone ? 25 : 0) +
      (mindmapDone ? 25 : 0) +
      (lesson.completed ? 25 : 0);
    percent = Math.min(100, Math.max(0, Math.round(score)));
  }

  return {
    theoryRead,
    examplesDone,
    mindmapDone,
    passedExerciseIds,
    passedCount,
    totalExercises,
    percent,
  };
}

interface LessonMindMapExampleNode {
  title: string;
  subtitle: string;
  targetElementId: string;
  isWorkedExample: boolean;
}

interface LessonMindMapData {
  concepts: string[];
  examples: LessonMindMapExampleNode[];
  pitfalls: string[];
  exercises: CurriculumExercise[];
}

function cleanMarkdownSnippet(raw: string): string {
  return raw
    .replace(/^#{1,6}\s*/, '')
    .replace(/^\d+[.)]\s+/, '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/__(.*?)__/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractLessonMindMapData(lesson: ReaderLessonItem): LessonMindMapData {
  const lines = lesson.theoryMarkdown.split('\n');

  // 1) Khái niệm cốt lõi: prefer explicit keyConcepts (from imported AI lessons), then extract ## / ### headings
  const headingConcepts: string[] = [];
  const seenConcepts = new Set<string>();
  if (lesson.keyConcepts && lesson.keyConcepts.length > 0) {
    for (const kc of lesson.keyConcepts) {
      const cleaned = kc.trim();
      if (!cleaned || seenConcepts.has(cleaned.toLowerCase())) continue;
      seenConcepts.add(cleaned.toLowerCase());
      headingConcepts.push(cleaned);
      if (headingConcepts.length >= 6) break;
    }
  }
  if (headingConcepts.length < 3) {
    for (const line of lines) {
      const m = line.match(/^#{2,3}\s+(.+)$/);
      if (!m) continue;
      const cleaned = cleanMarkdownSnippet(m[1]);
      if (!cleaned || seenConcepts.has(cleaned.toLowerCase())) continue;
      seenConcepts.add(cleaned.toLowerCase());
      headingConcepts.push(cleaned);
      if (headingConcepts.length >= 5) break;
    }
  }

  if (headingConcepts.length < 3 && lesson.comparisonTable?.title) {
    const t = cleanMarkdownSnippet(lesson.comparisonTable.title);
    if (t && !seenConcepts.has(t.toLowerCase())) {
      seenConcepts.add(t.toLowerCase());
      headingConcepts.push(t);
    }
  }

  if (headingConcepts.length < 3) {
    for (const line of lines) {
      const m = line.match(/^[-*]\s+\*\*([^*]+)\*\*/);
      if (!m) continue;
      const cleaned = cleanMarkdownSnippet(m[1]);
      if (!cleaned || seenConcepts.has(cleaned.toLowerCase())) continue;
      seenConcepts.add(cleaned.toLowerCase());
      headingConcepts.push(cleaned);
      if (headingConcepts.length >= 4) break;
    }
  }

  if (headingConcepts.length === 0 && lesson.quickSummary) {
    headingConcepts.push(cleanMarkdownSnippet(lesson.quickSummary).slice(0, 90));
  }

  // 2) Ví dụ tiêu biểu: workedExamples, importedWorkedExamples, or derived illustrative anchors
  const examples: LessonMindMapExampleNode[] =
    lesson.workedExamples && lesson.workedExamples.length > 0
      ? lesson.workedExamples.map((ex, idx) => ({
          title: cleanMarkdownSnippet(ex.title),
          subtitle: cleanMarkdownSnippet(ex.scenario).slice(0, 82),
          targetElementId: `worked-example-${lesson.id}-${idx}`,
          isWorkedExample: true,
        }))
      : lesson.importedWorkedExamples && lesson.importedWorkedExamples.length > 0
        ? lesson.importedWorkedExamples.map((ex, idx) => ({
            title: cleanMarkdownSnippet(ex.title),
            subtitle: cleanMarkdownSnippet(ex.problem).slice(0, 82),
            targetElementId: `imported-example-${lesson.id}-${idx}`,
            isWorkedExample: true,
          }))
        : (() => {
          const derived: LessonMindMapExampleNode[] = [];
          if (lesson.comparisonTable?.title) {
            derived.push({
              title: cleanMarkdownSnippet(lesson.comparisonTable.title),
              subtitle: 'Bảng đối chiếu nhanh trong bài',
              targetElementId: `lesson-theory-${lesson.id}`,
              isWorkedExample: false,
            });
          }
          for (const ex of lesson.exercises) {
            if (derived.length >= 3) break;
            derived.push({
              title: cleanMarkdownSnippet(ex.title),
              subtitle: ex.codeExercise
                ? `Ví dụ thực hành ${ex.codeExercise.language.toUpperCase()} (${ex.codeExercise.testCases.length} test)`
                : cleanMarkdownSnippet(ex.prompt).slice(0, 76),
              targetElementId: `lesson-exercise-${ex.id}`,
              isWorkedExample: false,
            });
          }
          if (derived.length === 0) {
            derived.push({
              title: `Tóm tắt ứng dụng: ${lesson.shortTitle}`,
              subtitle: 'Xem minh họa trực tiếp trong phần lý thuyết',
              targetElementId: `lesson-theory-${lesson.id}`,
              isWorkedExample: false,
            });
          }
          return derived;
        })();

  // 3) Lỗi cần tránh: commonPitfalls (or derived cautions/hints for Math/custom lessons)
  const pitfalls: string[] =
    lesson.commonPitfalls && lesson.commonPitfalls.length > 0
      ? lesson.commonPitfalls.slice(0, 5)
      : (() => {
          const derived: string[] = [];
          for (const line of lines) {
            if (/(⚠️|lưu ý|chú ý|hay nhầm|cẩn thận|tránh|bẫy)/i.test(line)) {
              const cleaned = cleanMarkdownSnippet(line.replace(/^[-*>]\s*/, ''));
              if (cleaned.length >= 12 && !derived.includes(cleaned)) {
                derived.push(cleaned);
                if (derived.length >= 3) break;
              }
            }
          }
          if (derived.length < 2) {
            for (const ex of lesson.exercises) {
              if (!ex.hint) continue;
              const cleanedHint = cleanMarkdownSnippet(ex.hint);
              if (cleanedHint && !derived.includes(cleanedHint)) {
                derived.push(cleanedHint);
                if (derived.length >= 3) break;
              }
            }
          }
          return derived;
        })();

  return {
    concepts: headingConcepts,
    examples,
    pitfalls,
    exercises: lesson.exercises,
  };
}

export interface LessonTutorContextPayload {
  lessonId?: string;
  lessonTitle: string;
  lessonSummary: string;
  lessonContent?: string;
  chapterTitle?: string;
}

export interface SubjectLessonJumpTarget {
  subjectId?: string;
  subjectCode?: string;
  lessonId?: string;
  subTab?: SubjectDetailSubTab;
  cppTopicId?: CppArenaTopicId;
  cppProblemId?: string;
  requestKey: number;
}

function resolveJumpTargetSubject(
  subjects: SubjectItem[],
  target?: SubjectLessonJumpTarget | null
): SubjectItem | null {
  if (!target) return null;
  if (target.subjectId) {
    const byId = subjects.find((s) => s.id === target.subjectId);
    if (byId) return byId;
  }
  if (target.subjectCode) {
    const normalizedCode = target.subjectCode.trim().toUpperCase();
    const byCode = subjects.find((s) => s.code.trim().toUpperCase() === normalizedCode);
    if (byCode) return byCode;
  }
  if (target.lessonId) {
    const curriculumLesson = CURRICULUM_LESSONS.find((l) => l.id === target.lessonId);
    if (curriculumLesson) {
      const byTrack = subjects.find((s) => s.curriculumTrackId === curriculumLesson.trackId);
      if (byTrack) return byTrack;
    }
    const byCustomLesson = subjects.find((s) =>
      (s.customLessons || []).some((cl) => cl.id === target.lessonId)
    );
    if (byCustomLesson) return byCustomLesson;
    const importedMatch = loadCustomLessons().find((il) => il.id === target.lessonId);
    if (importedMatch) {
      const byImported = subjects.find((s) => s.id === importedMatch.subjectId);
      if (byImported) return byImported;
    }
  }
  return null;
}

interface SubjectsViewProps {
  subjects: SubjectItem[];
  completedCurriculumIds: string[];
  notes: Note[];
  library: LibraryResource[];
  decks: FlashcardDeck[];
  cards: Flashcard[];
  quizzes: Quiz[];
  mistakes: MistakeItem[];
  tasks: StudyTask[];
  exams: ExamCountdown[];
  userName: string;
  companionName: string;
  initialLessonTarget?: SubjectLessonJumpTarget | null;
  onClearInitialLessonTarget?: () => void;
  onUpsertSubject: (subject: SubjectItem) => void;
  onDeleteSubject: (subjectId: string) => void;
  onToggleCurriculumLesson: (lessonId: string) => void;
  onOpenNote: (noteId: string) => void;
  onCreateNoteForSubject: (note: Note, openAfter: boolean) => void;
  onOpenLibraryResource: (resourceId: string) => void;
  onAddLibraryResource: (res: LibraryResource) => void;
  onStartDeck: (deckId: string) => void;
  onStartQuiz: (quizId: string) => void;
  onOpenMistakes: () => void;
  onAddTask: (task: StudyTask) => void;
  onToggleTaskDone: (taskId: string) => void;
  onAddExam: (exam: ExamCountdown) => void;
  onDeleteExam: (examId: string) => void;
  onAskTutorAboutSubject: (
    subject: SubjectItem,
    prompt: string,
    lessonContext?: LessonTutorContextPayload
  ) => void;
  onActiveContextChange?: (ctx: TutorContextInfo | null) => void;
  onOpenStudyPackImporter?: (subjectId?: string) => void;
  onSaveMistakesAndCreateFlashcards?: (
    items: MistakeItem[]
  ) => { mistakesSaved: number; cardsCreated: number };
  onAddFlashcardsDirect?: (input: {
    deckId: string;
    deckTitle: string;
    deckDescription: string;
    domain: DomainId;
    isLanguageDeck?: boolean;
    speechLang?: string;
    cards: Array<{
      front: string;
      back: string;
      ipa?: string;
      example?: string;
      tags?: string[];
    }>;
  }) => { added: number; skippedDuplicates: number };
  onOpenMath3DStudio?: (initialPrompt?: string) => void;
}

const COLOR_STYLES: Record<
  SubjectColorToken,
  { label: string; topBar: string; iconBox: string }
> = {
  indigo: {
    label: 'Chàm',
    topBar: 'bg-indigo-600 dark:bg-indigo-400',
    iconBox: 'bg-indigo-50 text-indigo-700 border-indigo-200/80 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800/60',
  },
  amber: {
    label: 'Hổ phách',
    topBar: 'bg-amber-600 dark:bg-amber-400',
    iconBox: 'bg-amber-50 text-amber-800 border-amber-200/80 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60',
  },
  violet: {
    label: 'Tím đá',
    topBar: 'bg-violet-600 dark:bg-violet-400',
    iconBox: 'bg-violet-50 text-violet-700 border-violet-200/80 dark:bg-violet-950/40 dark:text-violet-300 dark:border-violet-800/60',
  },
  emerald: {
    label: 'Ngọc lục',
    topBar: 'bg-emerald-600 dark:bg-emerald-400',
    iconBox: 'bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60',
  },
  rose: {
    label: 'Hồng đất',
    topBar: 'bg-rose-600 dark:bg-rose-400',
    iconBox: 'bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/60',
  },
  slate: {
    label: 'Xám đá',
    topBar: 'bg-[#1C1917] dark:bg-[#F2EFE9]',
    iconBox: 'bg-[#F3F1EC] text-[#1C1917] border-[#E6E2DA] dark:bg-[#24221F] dark:text-[#F2EFE9] dark:border-[#34322E]',
  },
};

const ICON_PRESETS = ['💻', '📐', '🕸️', '🌐', '🌿', '☕', '📖', '⚡', '🧪', '🎯'];

function verdictLabel(status: CodeVerdict): { text: string; cls: string } {
  switch (status) {
    case 'AC':
      return {
        text: 'AC · Chính xác',
        cls: 'text-[#15803D] dark:text-[#4ADE80] border-[#15803D]/40 bg-[#F0FDF4] dark:bg-[#12261A]',
      };
    case 'WA':
      return {
        text: 'WA · Sai kết quả',
        cls: 'text-[#B91C1C] dark:text-[#FCA5A5] border-[#B91C1C]/40 bg-[#FEF2F2] dark:bg-[#2A1515]',
      };
    case 'CE':
      return {
        text: 'CE · Lỗi biên dịch',
        cls: 'text-[#B45309] dark:text-[#FBBF24] border-[#B45309]/40 bg-[#FFFBEB] dark:bg-[#261E10]',
      };
    case 'TLE':
      return {
        text: 'TLE · Quá thời gian',
        cls: 'text-[#B45309] dark:text-[#FBBF24] border-[#B45309]/40 bg-[#FFFBEB] dark:bg-[#261E10]',
      };
    case 'RE':
      return {
        text: 'RE · Lỗi khi chạy',
        cls: 'text-[#B91C1C] dark:text-[#FCA5A5] border-[#B91C1C]/40 bg-[#FEF2F2] dark:bg-[#2A1515]',
      };
  }
}

export const SubjectsView: React.FC<SubjectsViewProps> = ({
  subjects,
  completedCurriculumIds,
  notes,
  library,
  decks,
  cards,
  quizzes,
  mistakes,
  tasks,
  exams,
  userName,
  companionName,
  initialLessonTarget,
  onClearInitialLessonTarget,
  onUpsertSubject,
  onDeleteSubject,
  onToggleCurriculumLesson,
  onOpenNote,
  onCreateNoteForSubject,
  onOpenLibraryResource,
  onAddLibraryResource,
  onStartDeck,
  onStartQuiz,
  onOpenMistakes,
  onAddTask,
  onToggleTaskDone,
  onAddExam,
  onDeleteExam,
  onAskTutorAboutSubject,
  onActiveContextChange,
  onOpenStudyPackImporter,
  onSaveMistakesAndCreateFlashcards,
  onAddFlashcardsDirect,
  onOpenMath3DStudio,
}) => {
  const todayStr = getTodayDateStr();
  const anh = userName || 'Anh';
  const em = companionName || 'Em';
  const anhLower = anh.toLowerCase();
  const emLower = em.toLowerCase();

  const [importedLessons, setImportedLessons] = useState<CustomImportedLesson[]>(() =>
    loadCustomLessons()
  );

  // Interactive state for Pro imported lessons (Formula Sheet, Interactive Mindmap, Notebook sync, Post-save editing)
  const [copiedFormulaKey, setCopiedFormulaKey] = useState<string | null>(null);
  const [importedSyncBanner, setImportedSyncBanner] = useState<{
    lessonId: string;
    message: string;
  } | null>(null);
  const [savedImportedNoteMap, setSavedImportedNoteMap] = useState<Record<string, string>>({});
  const [collapsedImportedNodes, setCollapsedImportedNodes] = useState<Record<string, boolean>>({});
  const [checkedImportedNodes, setCheckedImportedNodes] = useState<Record<string, boolean>>({});

  // Post-save inline edit modal for imported lessons
  const [editingImportedLessonId, setEditingImportedLessonId] = useState<string | null>(null);
  const [impEditTitle, setImpEditTitle] = useState('');
  const [impEditChapterLabel, setImpEditChapterLabel] = useState('');
  const [impEditSummary, setImpEditSummary] = useState('');
  const [impEditMinutes, setImpEditMinutes] = useState(25);
  const [impEditCoreMarkdown, setImpEditCoreMarkdown] = useState('');
  const [impEditFormulaSheet, setImpEditFormulaSheet] = useState<CustomStudyFormulaItem[]>([]);
  const [impEditPitfallsText, setImpEditPitfallsText] = useState('');
  const [impEditNoteSummary, setImpEditNoteSummary] = useState('');

  useEffect(() => {
    const syncImported = () => {
      setImportedLessons(loadCustomLessons());
    };
    window.addEventListener(CUSTOM_LESSONS_UPDATED_EVENT, syncImported);
    window.addEventListener('storage', syncImported);
    return () => {
      window.removeEventListener(CUSTOM_LESSONS_UPDATED_EVENT, syncImported);
      window.removeEventListener('storage', syncImported);
    };
  }, []);

  // Auto-consume summary notes queued from StudyPackImporterModal ("Lưu bản tóm tắt sang Sổ tay")
  useEffect(() => {
    const flushPendingNotes = () => {
      const pending = consumePendingStudyPackNotes();
      if (pending.length === 0) return;
      const today = getTodayDateStr();
      pending.forEach((p) => {
        const targetSubj = subjects.find((s) => s.id === p.subjectId);
        const note: Note = {
          id: p.id,
          title: p.title,
          domain: p.domain || targetSubj?.domain || 'it',
          tags: p.tags && p.tags.length > 0 ? p.tags : ['tu-tai-lieu'],
          content: p.content,
          pinned: false,
          subjectId: p.subjectId,
          createdAt: today,
          updatedAt: today,
        };
        onCreateNoteForSubject(note, false);
      });
    };
    flushPendingNotes();
    window.addEventListener(PENDING_STUDY_PACK_NOTE_EVENT, flushPendingNotes);
    return () => {
      window.removeEventListener(PENDING_STUDY_PACK_NOTE_EVENT, flushPendingNotes);
    };
  }, [subjects, onCreateNoteForSubject]);

  const [activeSubjectId, setActiveSubjectId] = useState<string | null>(
    () => resolveJumpTargetSubject(subjects, initialLessonTarget)?.id ?? null
  );
  const [subTab, setSubTab] = useState<SubjectDetailSubTab>(
    () => initialLessonTarget?.subTab || 'lessons'
  );
  const [studioEntry, setStudioEntry] = useState<StudioTab>('learn');
  const [studioTabRequestKey, setStudioTabRequestKey] = useState<number>(0);
  const [pendingToeicTestId, setPendingToeicTestId] = useState<string | null>(null);
  const [cppRoadmapMode, setCppRoadmapMode] = useState<CppRoadmapMode>(() => loadCppRoadmapMode());
  const [cppArenaMode, setCppArenaMode] = useState<'arena' | 'bridge'>('arena');
  const [pendingBridgeProblemId, setPendingBridgeProblemId] = useState<string | null>(null);
  const [pendingCppExamMode, setPendingCppExamMode] = useState<'curated_exams' | 'bridge' | null>(null);
  const [pendingCppExamSetId, setPendingCppExamSetId] = useState<string | null>(null);
  const [pendingMathTab, setPendingMathTab] = useState<MathStudioTab | null>(null);
  const [pendingMathExamId, setPendingMathExamId] = useState<string | null>(null);
  const [pendingDiscreteTab, setPendingDiscreteTab] = useState<DiscreteTab | null>(null);
  const [pendingDiscreteExamId, setPendingDiscreteExamId] = useState<string | null>(null);
  const [cppGraph, setCppGraph] = useState<Record<string, CppLessonLinkMeta> | null>(null);
  const [cppGraphFailed, setCppGraphFailed] = useState(false);
  const [cppGraphRetry, setCppGraphRetry] = useState(0);
  const [cppMapOpen, setCppMapOpen] = useState(false);
  const [mathGraphs, setMathGraphs] = useState<{
    calculus: Record<string, MathLessonLinkMeta>;
    discrete: Record<string, MathLessonLinkMeta>;
  } | null>(null);
  const [mathGraphFailed, setMathGraphFailed] = useState(false);
  const [mathGraphRetry, setMathGraphRetry] = useState(0);
  const [mathMapOpen, setMathMapOpen] = useState(false);
  const [pendingCppTarget, setPendingCppTarget] = useState<CppArenaJumpTarget | null>(() =>
    initialLessonTarget && (initialLessonTarget.cppTopicId || initialLessonTarget.cppProblemId)
      ? {
          topicId: initialLessonTarget.cppTopicId,
          problemId: initialLessonTarget.cppProblemId,
          requestKey: initialLessonTarget.requestKey,
        }
      : null
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [domainFilter, setDomainFilter] = useState<DomainId | 'all'>('all');
  const [algoVisualizerOpen, setAlgoVisualizerOpen] = useState(false);
  const [learnPrefs, setLearnPrefs] = useState<LearnOverviewPrefs>(() => loadLearnOverviewPrefs());

  const updateLearnPrefs = (patch: Partial<LearnOverviewPrefs> | ((prev: LearnOverviewPrefs) => LearnOverviewPrefs)) => {
    setLearnPrefs((prev) => {
      const next = typeof patch === 'function' ? patch(prev) : { ...prev, ...patch };
      saveLearnOverviewPrefs(next);
      return next;
    });
  };

  const togglePinSubject = (subjectId: string) => {
    updateLearnPrefs((prev) => {
      const exists = prev.pinnedIds.includes(subjectId);
      return {
        ...prev,
        pinnedIds: exists
          ? prev.pinnedIds.filter((id) => id !== subjectId)
          : [...prev.pinnedIds, subjectId],
      };
    });
  };

  // Create / Edit Subject modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSubjectId, setEditingSubjectId] = useState<string | null>(null);
  const [formName, setFormName] = useState('');
  const [formCode, setFormCode] = useState('');
  const [formCredits, setFormCredits] = useState(3);
  const [formTarget, setFormTarget] = useState('A (8.5+)');
  const [formDesc, setFormDesc] = useState('');
  const [formDomain, setFormDomain] = useState<DomainId>('it');
  const [formColor, setFormColor] = useState<SubjectColorToken>('indigo');
  const [formIcon, setFormIcon] = useState('💻');
  const [formKeywords, setFormKeywords] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Interactive Course Reader state inside Subject Detail ("Giáo trình" tab)
  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(
    () => initialLessonTarget?.lessonId ?? null
  );
  const [lessonFilter, setLessonFilter] = useState<LessonFilterMode>('all');
  const [roadmapSearchQuery, setRoadmapSearchQuery] = useState('');
  const [chapterOpenMap, setChapterOpenMap] = useState<Record<string, boolean>>(() =>
    loadChapterOpenMap()
  );
  const [exerciseDifficultyFilter, setExerciseDifficultyFilter] =
    useState<ExerciseTierFilter>('all');
  const [mobileRoadmapOpen, setMobileRoadmapOpen] = useState(false);
  const [desktopRoadmapCollapsed, setDesktopRoadmapCollapsed] = useState<boolean>(() =>
    loadLearnRoadmapCollapsed()
  );
  const toggleDesktopRoadmapCollapsed = () => {
    playSoftTap();
    setDesktopRoadmapCollapsed((prev) => {
      const next = !prev;
      saveLearnRoadmapCollapsed(next);
      return next;
    });
  };

  useEffect(() => {
    if (subTab !== 'lessons') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (!e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (e.key.toLowerCase() !== 'b') return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      e.preventDefault();
      setDesktopRoadmapCollapsed((prev) => {
        const next = !prev;
        saveLearnRoadmapCollapsed(next);
        return next;
      });
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [subTab]);
  const [expandedHints, setExpandedHints] = useState<Record<string, boolean>>({});
  const [expandedSolutions, setExpandedSolutions] = useState<Record<string, boolean>>({});
  const [customLessonFormOpen, setCustomLessonFormOpen] = useState(false);
  const [clTitle, setClTitle] = useState('');
  const [clSummary, setClSummary] = useState('');
  const [clMinutes, setClMinutes] = useState(25);
  const [clContent, setClContent] = useState('');
  const [copiedExampleKey, setCopiedExampleKey] = useState<string | null>(null);

  // Interactive "⚡ Đoán nhanh Output 30 giây" challenge state per worked example
  const [predictChallengeEnabled, setPredictChallengeEnabled] = useState<Record<string, boolean>>(
    {}
  );
  const [predictRevealed, setPredictRevealed] = useState<Record<string, boolean>>({});
  const [predictInputs, setPredictInputs] = useState<Record<string, string>>({});
  const [predictResults, setPredictResults] = useState<
    Record<string, { status: 'correct' | 'close'; submitted: string }>
  >({});
  const [predictRewardedKeys, setPredictRewardedKeys] = useState<Record<string, boolean>>({});

  // 1-line post-lesson breakthrough note saved directly into companionStorage
  const [lessonBreakthroughInput, setLessonBreakthroughInput] = useState('');
  const [lessonBreakthroughSavedMap, setLessonBreakthroughSavedMap] = useState<
    Record<string, string[]>
  >({});
  const [lessonBreakthroughNotice, setLessonBreakthroughNotice] = useState<string | null>(null);
  const lessonBreakthroughTimerRef = useRef<number | null>(null);

  // Nano Banana 3 AI Illustration state (versioned history per lesson, persisted in IndexedDB)
  const [aiIllustrations, setAiIllustrations] = useState<
    Record<
      string,
      {
        versions: GeneratedImageVersion[];
        activeIndex: number;
        createdAt?: string;
      }
    >
  >({});
  const aiIllustrationsRef = useRef(aiIllustrations);
  aiIllustrationsRef.current = aiIllustrations;
  const [illustratingLessonId, setIllustratingLessonId] = useState<string | null>(null);
  const [revisingLessonId, setRevisingLessonId] = useState<string | null>(null);
  const [illustrationErrors, setIllustrationErrors] = useState<Record<string, string>>({});
  const [imagePromptLesson, setImagePromptLesson] = useState<ReaderLessonItem | null>(null);
  const [imagePromptInitialTab, setImagePromptInitialTab] = useState<'create' | 'history'>('create');
  const [illustrationHistoryCount, setIllustrationHistoryCount] = useState<number>(0);

  useEffect(() => {
    let active = true;
    const syncCount = async () => {
      const items = await listIllustrations();
      if (active) setIllustrationHistoryCount(items.length);
    };
    void syncCount();
    const unsubscribe = subscribeIllustrationHistory(() => {
      void syncCount();
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  // Per-lesson detailed progress persisted in localStorage
  const [lessonProgressMap, setLessonProgressMap] = useState<LessonProgressMap>(() =>
    loadLessonProgressMap()
  );
  const [cppSolvedIds, setCppSolvedIds] = useState<string[]>(
    () => readCppArenaSolvedSnapshot().solvedIds
  );

  useEffect(() => {
    const syncGoalSignals = () => {
      setCppSolvedIds(readCppArenaSolvedSnapshot().solvedIds);
    };
    return subscribeGoalProgressEvents(syncGoalSignals);
  }, []);

  const subjectGoalMap = useMemo<Record<string, SubjectGoalSnapshot>>(() => {
    const map: Record<string, SubjectGoalSnapshot> = {};
    for (const subj of subjects) {
      map[subj.id] = computeSubjectGoalSnapshot(subj, {
        completedCurriculumIds,
        lessonProgressMap,
        importedLessons,
        cppSolvedIds,
      });
    }
    return map;
  }, [subjects, completedCurriculumIds, lessonProgressMap, importedLessons, cppSolvedIds]);

  const semesterGoalSummary = useMemo(
    () => computeSemesterGoalSummary(Object.values(subjectGoalMap)),
    [subjectGoalMap]
  );

  const [mindMapBranches, setMindMapBranches] = useState<Record<MindMapBranchKey, boolean>>({
    concepts: true,
    examples: true,
    pitfalls: true,
    practice: true,
  });

  // Inline Self-Graded MCQ Quiz state (for C++, TOEIC, WEB202, SELF01 lessons)
  const [quickReview, setQuickReview] = useState<Record<string, string[]>>({});
  const [mcqSelections, setMcqSelections] = useState<Record<string, number>>({});
  const [mcqGradedLessons, setMcqGradedLessons] = useState<Record<string, boolean>>({});
  const [mcqAttemptNonceByLesson, setMcqAttemptNonceByLesson] = useState<Record<string, number>>({});
  const [mcqMistakesSavedMap, setMcqMistakesSavedMap] = useState<
    Record<string, { mistakesSaved: number; cardsCreated: number }>
  >({});
  const [progressV3, setProgressV3] = useState(() => loadProgressV3State());
  const [revealedHintTiers, setRevealedHintTiers] = useState<Record<string, number>>({});

  useEffect(() => {
    const syncV3 = () => {
      setProgressV3(loadProgressV3State());
    };
    window.addEventListener(PROGRESS_V3_UPDATED_EVENT, syncV3);
    window.addEventListener('storage', syncV3);
    return () => {
      window.removeEventListener(PROGRESS_V3_UPDATED_EVENT, syncV3);
      window.removeEventListener('storage', syncV3);
    };
  }, []);

  // Inline CurriculumCodeLab panel state & refs
  const codeLabRef = useRef<HTMLDivElement | null>(null);
  const readerTopRef = useRef<HTMLDivElement | null>(null);
  const [codeCapabilities, setCodeCapabilities] = useState<ExtendedCodeCapabilities | null>(null);
  const [activeCodeExercise, setActiveCodeExercise] =
    useState<ActiveCodeExercisePayload | null>(null);
  const [runnerLang, setRunnerLang] = useState<CodeLanguage>('cpp');
  const [runnerCode, setRunnerCode] = useState('');
  const [runnerStdin, setRunnerStdin] = useState('');
  const [runnerTests, setRunnerTests] = useState<CodeTestCase[]>([]);
  const [runnerBusy, setRunnerBusy] = useState(false);
  const [runnerErr, setRunnerErr] = useState<string | null>(null);
  const [runnerResult, setRunnerResult] = useState<ExtendedCodeRunResponse | null>(null);
  const [typingSoundOn, setTypingSoundOn] = useState<boolean>(() => isTypingSoundEnabled());

  useEffect(() => {
    return subscribeAudioPrefs(() => {
      setTypingSoundOn(isTypingSoundEnabled());
    });
  }, []);

  useEffect(() => {
    let mounted = true;
    void fetchCodeCapabilities().then((caps) => {
      if (mounted) setCodeCapabilities(caps as ExtendedCodeCapabilities);
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    setLessonBreakthroughInput('');
    setLessonBreakthroughNotice(null);
  }, [selectedLessonId]);

  useEffect(() => {
    return () => {
      if (lessonBreakthroughTimerRef.current) {
        window.clearTimeout(lessonBreakthroughTimerRef.current);
      }
    };
  }, []);

  const handleTogglePredictMode = (exampleKey: string, currentlyHidden: boolean) => {
    playSoftTap();
    if (currentlyHidden) {
      setPredictRevealed((prev) => ({ ...prev, [exampleKey]: true }));
    } else {
      setPredictChallengeEnabled((prev) => ({ ...prev, [exampleKey]: true }));
      setPredictRevealed((prev) => ({ ...prev, [exampleKey]: false }));
      setPredictResults((prev) => {
        if (!prev[exampleKey]) return prev;
        const next = { ...prev };
        delete next[exampleKey];
        return next;
      });
    }
  };

  const handleCheckOutputPrediction = (
    exampleKey: string,
    expectedOutput: string,
    lessonId: string
  ) => {
    const rawGuess = predictInputs[exampleKey] ?? '';
    if (!rawGuess.trim()) return;

    const isCorrect =
      normalizePredictedOutput(rawGuess) === normalizePredictedOutput(expectedOutput);

    setPredictResults((prev) => ({
      ...prev,
      [exampleKey]: {
        status: isCorrect ? 'correct' : 'close',
        submitted: rawGuess.trim(),
      },
    }));
    setPredictRevealed((prev) => ({ ...prev, [exampleKey]: true }));

    if (isCorrect) {
      playSuccessChime();
      markLessonMilestone(lessonId, 'examplesDone');
      if (!predictRewardedKeys[exampleKey]) {
        addTreePoints(1);
        setPredictRewardedKeys((prev) => ({ ...prev, [exampleKey]: true }));
      }
    } else {
      playSoftTap();
    }
  };

  const handleSaveLessonBreakthrough = (
    e: React.FormEvent,
    lesson: ReaderLessonItem,
    subject: SubjectItem
  ) => {
    e.preventDefault();
    const trimmed = lessonBreakthroughInput.trim();
    if (!trimmed) return;
    const tag = `${subject.code} · ${lesson.shortTitle}`;
    addBreakthrough(trimmed, tag, todayStr);
    playSuccessChime();
    setLessonBreakthroughInput('');
    setLessonBreakthroughSavedMap((prev) => ({
      ...prev,
      [lesson.id]: [trimmed, ...(prev[lesson.id] || [])],
    }));
    setLessonBreakthroughNotice(
      'Đã lưu vào Dòng thời gian trên trang Hôm nay & chăm thêm cho Cây Tri Thức 🌱'
    );
    if (lessonBreakthroughTimerRef.current) {
      window.clearTimeout(lessonBreakthroughTimerRef.current);
    }
    lessonBreakthroughTimerRef.current = window.setTimeout(() => {
      setLessonBreakthroughNotice(null);
    }, 4200);
  };

  const updateLessonProgress = (
    lessonId: string,
    updater: (prev: LessonProgressEntry) => LessonProgressEntry
  ) => {
    setLessonProgressMap((prevMap) => {
      const current = prevMap[lessonId] || EMPTY_LESSON_PROGRESS;
      const updated = updater(current);
      const nextMap: LessonProgressMap = {
        ...prevMap,
        [lessonId]: updated,
      };
      saveLessonProgressMap(nextMap);
      return nextMap;
    });
    window.setTimeout(() => emitLearningProgressSynced(), 0);
  };

  const triggerGoalCompletionCelebration = (params: {
    subject: SubjectItem;
    completedLessonTitle: string;
    nextCompletedCurriculumIds?: string[];
    nextImportedLessons?: CustomImportedLesson[];
    nextSubjectOverride?: SubjectItem;
    skipTreeBoost?: boolean;
  }) => {
    const beforeSnap = computeSubjectGoalSnapshot(params.subject, {
      completedCurriculumIds,
      lessonProgressMap,
      importedLessons,
      cppSolvedIds,
    });
    const afterSnap = computeSubjectGoalSnapshot(params.nextSubjectOverride ?? params.subject, {
      completedCurriculumIds: params.nextCompletedCurriculumIds ?? completedCurriculumIds,
      lessonProgressMap,
      importedLessons: params.nextImportedLessons ?? importedLessons,
      cppSolvedIds,
    });

    const newlyConqueredStage = afterSnap.stages.find((st) => {
      if (st.status !== 'completed') return false;
      const prevSt = beforeSnap.stages.find((p) => p.id === st.id);
      return !prevSt || prevSt.status !== 'completed';
    });

    if (newlyConqueredStage) {
      const extraScoreNote =
        afterSnap.isToeic && afterSnap.toeicScoreLabel
          ? ` · Mốc hiện tại: ${afterSnap.toeicScoreLabel}`
          : ` · Tiến độ mục tiêu: ${afterSnap.overallPercent}%`;
      triggerCelebration({
        intensity: 'milestone',
        title: `Chinh phục trọn Chặng ${newlyConqueredStage.order} · ${newlyConqueredStage.label}!`,
        subtitle: `Chúc mừng ${anhLower} vừa vượt qua toàn bộ chặng này của môn ${params.subject.code}${extraScoreNote}.`,
        xpNote: params.skipTreeBoost
          ? 'Cây Sồi Cổ Thụ & Nhiệt học 365 đã đồng bộ ngay lập tức 🌱'
          : 'Cây Sồi Cổ Thụ nhận +5 sinh khí & đồng bộ toàn bộ tiến độ 🌱',
        treeBoost: params.skipTreeBoost ? 0 : 5,
      });
    } else {
      const progressHint =
        afterSnap.isToeic && afterSnap.toeicScoreLabel
          ? `${afterSnap.toeicScoreLabel} (${afterSnap.overallPercent}%)`
          : `${afterSnap.overallPercent}% mục tiêu ${params.subject.code}`;
      triggerCelebration({
        intensity: 'subtle',
        title: 'Hoàn thành trọn 1 bài học!',
        subtitle: `${params.completedLessonTitle} · Đã cập nhật lên ${progressHint}.`,
        xpNote: params.skipTreeBoost
          ? 'Đã đồng bộ sang Cây Tri Thức & Nhiệt học 365 🌱'
          : 'Cây Sồi Cổ Thụ +2 sinh khí · Đồng bộ Nhiệt học 365 🌱',
        treeBoost: params.skipTreeBoost ? 0 : 2,
      });
    }
    window.setTimeout(() => emitLearningProgressSynced(), 0);
  };

  const toggleLessonMilestone = (
    lessonId: string,
    key: 'theoryRead' | 'examplesDone' | 'mindmapDone'
  ) => {
    updateLessonProgress(lessonId, (cur) => ({
      ...cur,
      [key]: !cur[key],
    }));
  };

  const markLessonMilestone = (
    lessonId: string,
    key: 'theoryRead' | 'examplesDone' | 'mindmapDone'
  ) => {
    updateLessonProgress(lessonId, (cur) => (cur[key] ? cur : { ...cur, [key]: true }));
  };

  const toggleLessonExercisePassed = (lessonId: string, exerciseId: string) => {
    updateLessonProgress(lessonId, (cur) => {
      const exists = cur.passedExerciseIds.includes(exerciseId);
      return {
        ...cur,
        passedExerciseIds: exists
          ? cur.passedExerciseIds.filter((id) => id !== exerciseId)
          : [...cur.passedExerciseIds, exerciseId],
      };
    });
  };

  const recordV3Mastery = (
    lessonId: string,
    exerciseId: string,
    kind: 'independent' | 'hint' | 'solution'
  ) => {
    const cur = loadProgressV3State();
    const prevRec = cur.mastery[lessonId] || {
      independentSolvedIds: [],
      hintUsedIds: [],
      solutionViewedIds: [],
    };
    const nextIndependent = new Set(prevRec.independentSolvedIds);
    const nextHint = new Set(prevRec.hintUsedIds);
    const nextSol = new Set(prevRec.solutionViewedIds);
    if (kind === 'independent') {
      if (!nextHint.has(exerciseId) && !nextSol.has(exerciseId)) {
        nextIndependent.add(exerciseId);
      }
    } else if (kind === 'hint') {
      nextHint.add(exerciseId);
    } else {
      nextSol.add(exerciseId);
    }
    const nextStreak =
      kind === 'independent' || kind === 'hint'
        ? recordStudyDayInStreak(cur.streak)
        : cur.streak;
    saveProgressV3State({
      ...cur,
      streak: nextStreak,
      mastery: {
        ...cur.mastery,
        [lessonId]: {
          independentSolvedIds: Array.from(nextIndependent),
          hintUsedIds: Array.from(nextHint),
          solutionViewedIds: Array.from(nextSol),
          lastVerifiedAt:
            kind === 'independent'
              ? new Date().toISOString()
              : prevRec.lastVerifiedAt,
        },
      },
    });
  };

  const syncLessonMicroStep = (
    lessonId: string,
    stepIndex: 0 | 1 | 2 | 3,
    nextDone: boolean,
    existing: [boolean, boolean, boolean, boolean],
    subjectOverride?: SubjectItem,
    lessonTitleOverride?: string
  ) => {
    const cur = loadProgressV3State();
    const nextSteps: [boolean, boolean, boolean, boolean] = [...existing];
    nextSteps[stepIndex] = nextDone;
    saveProgressV3State({
      ...cur,
      microSteps: {
        ...cur.microSteps,
        [lessonId]: nextSteps,
      },
      streak: nextDone ? recordStudyDayInStreak(cur.streak) : cur.streak,
      lastActive: subjectOverride
        ? {
            subjectId: subjectOverride.id,
            subjectCode: subjectOverride.code,
            subjectName: subjectOverride.name,
            lessonId,
            lessonTitle: lessonTitleOverride || cur.lastActive?.lessonTitle || lessonId,
            microStepIndex: stepIndex,
            updatedAt: new Date().toISOString(),
          }
        : cur.lastActive,
    });
  };

  const markLessonExercisePassed = (lessonId: string, exerciseId: string) => {
    updateLessonProgress(lessonId, (cur) =>
      cur.passedExerciseIds.includes(exerciseId)
        ? cur
        : {
            ...cur,
            passedExerciseIds: [...cur.passedExerciseIds, exerciseId],
          }
    );
  };

  const handleSelectMcqOption = (lessonId: string, exerciseId: string, optionIdx: number) => {
    if (mcqGradedLessons[lessonId]) return;
    playSoftTap();
    setMcqSelections((prev) => ({
      ...prev,
      [exerciseId]: optionIdx,
    }));
  };

  const handleGradeLessonMcq = (lesson: ReaderLessonItem) => {
    const mcqItems = lesson.exercises.filter((e) => Boolean(e.mcqExercise));
    if (mcqItems.length === 0) return;

    let correctCount = 0;
    const correctIds: string[] = [];

    for (const ex of mcqItems) {
      const selected = mcqSelections[ex.id];
      if (typeof selected === 'number') {
        if (selected === ex.mcqExercise!.correctIndex) {
          correctCount += 1;
          correctIds.push(ex.id);
        }
      }
    }

    const totalCount = mcqItems.length;
    const ratio = totalCount > 0 ? correctCount / totalCount : 0;
    const completedPracticeMilestone = totalCount > 0 && ratio >= 0.6;

    // Sync V3 Mastery (independent vs hint-used) & Mistake Bank for wrong answers
    {
      const curV3 = loadProgressV3State();
      const subjTag: 'cpp' | 'toeic' | 'other' =
        activeSubject?.curriculumTrackId === 'toeic'
          ? 'toeic'
          : activeSubject?.curriculumTrackId === 'cpp'
            ? 'cpp'
            : 'other';
      let nextBank = curV3.mistakeBank;
      const optionLetters = ['A', 'B', 'C', 'D'] as const;

      for (const ex of mcqItems) {
        if (quickReview[lesson.id] && !quickReview[lesson.id].includes(ex.id)) continue;
        const mcq = ex.mcqExercise!;
        const selected = mcqSelections[ex.id];
        if (selected === mcq.correctIndex) {
          const usedHint =
            (revealedHintTiers[ex.id] || 0) > 0 ||
            Boolean(expandedHints[ex.id]) ||
            Boolean(expandedSolutions[ex.id]);
          recordV3Mastery(lesson.id, ex.id, usedHint ? 'hint' : 'independent');
        } else {
          const selectedText =
            typeof selected === 'number'
              ? mcq.options[selected]
              : '(Chưa chọn)';
          const correctText = mcq.options[mcq.correctIndex];
          nextBank = upsertMistakeRecordV3(nextBank, {
            subject: subjTag,
            subjectId: activeSubject?.id,
            questionId: ex.id,
            skillId: mcq.partLabel || lesson.shortTitle,
            trapType: mcq.takeaway ? 'concept-trap' : 'mcq-distractor',
            prompt: ex.prompt,
            wrongAnswer: selectedText,
            correctAnswer: correctText,
            explanation: mcq.optionExplanations[mcq.correctIndex] || mcq.takeaway || '',
          });
        }
      }

      const refreshed = loadProgressV3State();
      saveProgressV3State({
        ...refreshed,
        streak: recordStudyDayInStreak(refreshed.streak),
        mistakeBank: nextBank,
      });
    }

    if (quickReview[lesson.id]) {
      setQuickReview((prev) => {
        const next = { ...prev };
        delete next[lesson.id];
        return next;
      });
    }
    setMcqGradedLessons((prev) => ({ ...prev, [lesson.id]: true }));
    if (ratio >= 0.6) {
      playSuccessChime();
    } else {
      playSoftTap();
    }

    const idsToMarkPassed = correctIds;

    const prevEntry = lessonProgressMap[lesson.id] || EMPTY_LESSON_PROGRESS;
    const mergedPassedNext = Array.from(new Set([...prevEntry.passedExerciseIds, ...idsToMarkPassed]));

    updateLessonProgress(lesson.id, (cur) => {
      const mergedPassed = Array.from(new Set([...cur.passedExerciseIds, ...idsToMarkPassed]));
      const prevBest = typeof cur.mcqBestScore === 'number' ? cur.mcqBestScore : 0;
      const nextBest = Math.max(prevBest, correctCount);
      return {
        ...cur,
        passedExerciseIds: mergedPassed,
        mcqBestScore: nextBest,
        mcqTotal: totalCount,
      };
    });

    const hasNonMcqExercises = lesson.exercises.some((e) => !e.mcqExercise);
    const allDoneNow = hasNonMcqExercises
      ? mergedPassedNext.length >= lesson.exercises.length
      : completedPracticeMilestone;

    if (allDoneNow && lesson.kind === 'curriculum' && !lesson.completed) {
      if (prevEntry.theoryRead && prevEntry.examplesDone && prevEntry.mindmapDone) {
        onToggleCurriculumLesson(lesson.id);
        if (activeSubject) {
          triggerGoalCompletionCelebration({
            subject: activeSubject,
            completedLessonTitle: lesson.title,
            nextCompletedCurriculumIds: Array.from(new Set([...completedCurriculumIds, lesson.id])),
          });
        }
      }
    }
  };

  const handleSaveWrongMcqToMistakes = (lesson: ReaderLessonItem, mcqExercises: CurriculumExercise[]) => {
    if (!onSaveMistakesAndCreateFlashcards || !activeSubject) return;
    const wrongItems: MistakeItem[] = [];
    for (const ex of mcqExercises) {
      const mcq = ex.mcqExercise;
      if (!mcq) continue;
      const selected = mcqSelections[ex.id];
      if (selected === mcq.correctIndex) continue;
      const selectedText =
        typeof selected === 'number' ? mcq.options[selected] : '(Bỏ trống)';
      const correctText = mcq.options[mcq.correctIndex];
      const explainParts = [
        mcq.optionExplanations[mcq.correctIndex],
        mcq.takeaway ? `Mẹo nhớ: ${mcq.takeaway}` : '',
      ].filter(Boolean);
      wrongItems.push({
        id: createId('mst'),
        source: 'quiz',
        sourceId: ex.id,
        domain: activeSubject.domain,
        sourceTitle: `${activeSubject.code} · ${lesson.shortTitle} · ${ex.title}`,
        prompt: mcq.passage ? `${mcq.passage}\n\n${ex.prompt}` : ex.prompt,
        userWrongAnswer: selectedText,
        correctAnswer: correctText,
        explanation: explainParts.join(' · '),
        lapseCount: 1,
        resolved: false,
        createdAt: getTodayDateStr(),
      });
    }
    if (wrongItems.length === 0) return;
    const res = onSaveMistakesAndCreateFlashcards(wrongItems);
    playSuccessChime();
    setMcqMistakesSavedMap((prev) => ({
      ...prev,
      [lesson.id]: res,
    }));
  };

  const handleRetryLessonMcq = (lesson: ReaderLessonItem, wrongOnly = false) => {
    playSoftTap();
    const exerciseIds = lesson.exercises
      .filter((ex) => ex.mcqExercise && (!wrongOnly || mcqSelections[ex.id] !== ex.mcqExercise.correctIndex))
      .map((ex) => ex.id);
    setQuickReview((prev) => {
      const next = { ...prev };
      if (wrongOnly) next[lesson.id] = exerciseIds;
      else delete next[lesson.id];
      return next;
    });
    setMcqMistakesSavedMap((prev) => {
      const next = { ...prev };
      delete next[lesson.id];
      return next;
    });
    scrollToElementId(`lesson-exercises-${lesson.id}`);
    setMcqSelections((prev) => {
      const next = { ...prev };
      for (const id of exerciseIds) {
        delete next[id];
      }
      return next;
    });
    setMcqGradedLessons((prev) => ({ ...prev, [lesson.id]: false }));
    setMcqAttemptNonceByLesson((prev) => ({ ...prev, [lesson.id]: (prev[lesson.id] ?? 0) + 1 }));
  };

  const scrollToElementId = (elementId: string) => {
    if (typeof document === 'undefined') return;
    requestAnimationFrame(() => {
      const el = document.getElementById(elementId);
      el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const allMindMapExpanded = Object.values(mindMapBranches).every(Boolean);

  const handleToggleMindMapBranch = (lessonId: string, branch: MindMapBranchKey) => {
    setMindMapBranches((prev) => ({ ...prev, [branch]: !prev[branch] }));
    markLessonMilestone(lessonId, 'mindmapDone');
  };

  const handleToggleAllMindMapBranches = (lessonId: string) => {
    const nextVal = !allMindMapExpanded;
    setMindMapBranches({
      concepts: nextVal,
      examples: nextVal,
      pitfalls: nextVal,
      practice: nextVal,
    });
    markLessonMilestone(lessonId, 'mindmapDone');
  };

  // Quick-add forms inside Subject Detail
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskPriority, setNewTaskPriority] = useState<TaskPriority>('high');
  const [examFormOpen, setExamFormOpen] = useState(false);
  const [examTitle, setExamTitle] = useState('');
  const [examDate, setExamDate] = useState(addDaysToDateStr(todayStr, 14));
  const [examTarget, setExamTarget] = useState('');

  const [libFormOpen, setLibFormOpen] = useState(false);
  const [libTitle, setLibTitle] = useState('');
  const [libAuthor, setLibAuthor] = useState('');
  const [libType, setLibType] = useState<LibraryResourceType>('book');
  const [libUrl, setLibUrl] = useState('');
  const [libTotal, setLibTotal] = useState(120);
  const [libUnit, setLibUnit] = useState('trang');

  // Cheat sheet editor + AI generator
  const [cheatMode, setCheatMode] = useState<'preview' | 'edit'>('preview');
  const [cheatAiLoading, setCheatAiLoading] = useState(false);
  const [cheatAiError, setCheatAiError] = useState<string | null>(null);

  const activeSubject = useMemo(
    () => subjects.find((s) => s.id === activeSubjectId) || null,
    [subjects, activeSubjectId]
  );

  const needCppGraph = activeSubject?.curriculumTrackId === 'cpp' && subTab === 'lessons';
  const mathGraphTrack: 'calculus' | 'discrete' | null =
    subTab === 'lessons' &&
    (activeSubject?.curriculumTrackId === 'calculus' ||
      activeSubject?.curriculumTrackId === 'discrete')
      ? activeSubject.curriculumTrackId
      : null;

  useEffect(() => {
    if (!needCppGraph || cppGraph) return;
    let disposed = false;
    setCppGraphFailed(false);
    void import('../data/cppLessonGraphData').then(
      (mod) => {
        if (!disposed) setCppGraph(mod.CPP_LESSON_GRAPH);
      },
      () => {
        if (!disposed) setCppGraphFailed(true);
      }
    );
    return () => {
      disposed = true;
    };
  }, [needCppGraph, cppGraph, cppGraphRetry]);

  useEffect(() => {
    if (!mathGraphTrack || mathGraphs) return;
    let disposed = false;
    setMathGraphFailed(false);
    void import('../data/mathLessonGraphData').then(
      (mod) => {
        if (!disposed) {
          setMathGraphs({
            calculus: mod.CALCULUS_LESSON_GRAPH,
            discrete: mod.DISCRETE_LESSON_GRAPH,
          });
        }
      },
      () => {
        if (!disposed) setMathGraphFailed(true);
      }
    );
    return () => {
      disposed = true;
    };
  }, [mathGraphTrack, mathGraphs, mathGraphRetry]);

  useEffect(() => {
    setCppMapOpen(false);
    setMathMapOpen(false);
  }, [activeSubject?.id, subTab]);

  const askAboutMistake = (mistake: MistakeRecordV3) => {
    const track = mistake.subject === 'other'
      ? CURRICULUM_LESSONS.find((l) => l.exercises.some((ex) => ex.id === mistake.questionId))?.trackId
      : mistake.subject;
    const subject = subjects.find((s) => s.id === mistake.subjectId)
      ?? subjects.find((s) => track && s.curriculumTrackId === track);
    if (!subject) {
      window.alert('Không tìm thấy môn học của câu này. Hãy khôi phục môn để hỏi gia sư.');
      return;
    }
    onAskTutorAboutSubject(subject, buildTrapPrompt(mistake));
  };

  const pushV3MistakesToSm2 = (items: MistakeRecordV3[]) => {
    if (!onSaveMistakesAndCreateFlashcards || items.length === 0) return;
    const unsynced = items.filter((m) => !m.syncedToSm2CardId);
    if (unsynced.length === 0) return;
    const mapped: MistakeItem[] = unsynced.map((m) => ({
      id: createId('mst'),
      source: 'quiz',
      sourceId: m.questionId,
      domain: m.subject === 'toeic' ? 'language' : 'it',
      sourceTitle: `${m.subject.toUpperCase()} · ${m.skillId}`,
      prompt: m.prompt,
      userWrongAnswer: m.wrongAnswer,
      correctAnswer: m.correctAnswer,
      explanation: m.explanation,
      lapseCount: Math.max(1, m.repeatCount),
      resolved: false,
      createdAt: todayStr,
    }));
    onSaveMistakesAndCreateFlashcards(mapped);
    const cur = loadProgressV3State();
    const syncedKeys = new Set(unsynced.map((u) => u.dedupKey));
    saveProgressV3State({
      ...cur,
      mistakeBank: cur.mistakeBank.map((m) =>
        syncedKeys.has(m.dedupKey)
          ? { ...m, syncedToSm2CardId: m.syncedToSm2CardId || `sm2_${m.questionId}` }
          : m
      ),
    });
    playSuccessChime();
  };

  const pushMathFormulaToSm2 = (card: { front: string; back: string; tags: string[] }) => {
    if (!onAddFlashcardsDirect) return;
    onAddFlashcardsDirect({
      deckId: 'deck-math101-formulas-r28',
      deckTitle: 'Công thức Toán Cao Cấp (C01–C06 + 6.8)',
      deckDescription: 'Sổ tay công thức trọng tâm Toán Cao Cấp đồng bộ sang lịch ôn SM-2 riêng.',
      domain: activeSubject?.domain || 'exam',
      isLanguageDeck: false,
      cards: [
        {
          front: card.front,
          back: card.back,
          tags: card.tags,
        },
      ],
    });
    playSuccessChime();
  };

  const pushToeicVocabToSm2 = (item: ToeicVocabFoundationItem) => {
    if (onAddFlashcardsDirect) {
      onAddFlashcardsDirect({
        deckId: 'deck-toeic-foundation-v3',
        deckTitle: 'TOEIC Nền tảng & Công sở (V3)',
        deckDescription: 'Từ vựng cốt lõi Chặng 0 → 800+ đồng bộ trực tiếp sang lịch ôn SM-2.',
        domain: activeSubject?.domain || 'language',
        isLanguageDeck: true,
        speechLang: 'en-US',
        cards: [
          {
            front: item.word,
            back: item.meaningVi,
            ipa: item.ipa,
            example: item.example,
            tags: ['toeic-v3', item.topic],
          },
        ],
      });
      playSuccessChime();
      return;
    }
    if (!onSaveMistakesAndCreateFlashcards) return;
    onSaveMistakesAndCreateFlashcards([
      {
        id: createId('mst'),
        source: 'quiz',
        sourceId: item.id,
        domain: activeSubject?.domain || 'language',
        sourceTitle: `TOEIC Sinh tồn · ${item.topic}`,
        prompt: `${item.word} ${item.ipa}`,
        userWrongAnswer: '(Cần ôn phản xạ từ vựng)',
        correctAnswer: item.meaningVi,
        explanation: `Ví dụ: ${item.example}`,
        lapseCount: 1,
        resolved: false,
        createdAt: todayStr,
      },
    ]);
    playSuccessChime();
  };

  const pushToeicVocabPackToSm2 = (items: ToeicVocabFoundationItem[], packTitle: string) => {
    if (!onAddFlashcardsDirect || items.length === 0) return;
    const result = onAddFlashcardsDirect({
      deckId: 'deck-toeic-foundation-v3',
      deckTitle: 'TOEIC Nền tảng & Công sở (V3)',
      deckDescription: 'Từ vựng cốt lõi Chặng 0 → 800+ đồng bộ trực tiếp sang lịch ôn SM-2.',
      domain: activeSubject?.domain || 'language',
      isLanguageDeck: true,
      speechLang: 'en-US',
      cards: items.map((item) => ({
        front: item.word,
        back: item.meaningVi,
        ipa: item.ipa,
        example: item.example,
        tags: ['toeic-v3', packTitle, item.topic],
      })),
    });
    playSuccessChime();
    return result;
  };

  const handleResumeV3Lesson = (pointer: LastActiveLessonPointer) => {
    const targetSubj =
      subjects.find((s) => s.id === pointer.subjectId) ||
      subjects.find((s) => s.code.toLowerCase() === pointer.subjectCode.toLowerCase());
    if (!targetSubj) return;
    setActiveSubjectId(targetSubj.id);
    setSubTab('lessons');
    setLessonFilter('all');
    setSelectedLessonId(pointer.lessonId);
    scrollToElementId('subject-lesson-reader');
    setMobileRoadmapOpen(false);
  };

  const overviewMasteryPercent = useMemo(() => {
    const allExIds = CURRICULUM_LESSONS.flatMap((l) => l.exercises.map((e) => e.id));
    if (allExIds.length === 0) return 0;
    const validSet = new Set(allExIds);
    let independent = 0;
    for (const lesson of CURRICULUM_LESSONS) {
      const rec = progressV3.mastery[lesson.id];
      if (!rec) continue;
      for (const id of rec.independentSolvedIds) {
        if (validSet.has(id)) independent += 1;
      }
    }
    return Math.round((independent / allExIds.length) * 100);
  }, [progressV3.mastery]);

  useEffect(() => {
    if (!activeSubject || subTab !== 'lessons') return;
    const trackLessons = activeSubject.curriculumTrackId
      ? CURRICULUM_LESSONS.filter((l) => l.trackId === activeSubject.curriculumTrackId).sort(
          (a, b) => a.order - b.order
        )
      : [];
    const customForSubj = importedLessons.filter((l) => l.subjectId === activeSubject.id);
    const chosenId = selectedLessonId || trackLessons[0]?.id || customForSubj[0]?.id;
    if (!chosenId) return;
    const chosenTitle =
      trackLessons.find((l) => l.id === chosenId)?.title ||
      customForSubj.find((l) => l.id === chosenId)?.title ||
      activeSubject.name;
    const cur = loadProgressV3State();
    if (cur.lastActive?.subjectId === activeSubject.id && cur.lastActive?.lessonId === chosenId) {
      return;
    }
    const steps = cur.microSteps[chosenId] || [false, false, false, false];
    const firstPending = steps.findIndex((d) => !d);
    const microStepIndex = (firstPending >= 0 && firstPending <= 3 ? firstPending : 0) as
      | 0
      | 1
      | 2
      | 3;
    saveProgressV3State({
      ...cur,
      lastActive: {
        subjectId: activeSubject.id,
        subjectCode: activeSubject.code,
        subjectName: activeSubject.name,
        lessonId: chosenId,
        lessonTitle: chosenTitle,
        microStepIndex,
        updatedAt: new Date().toISOString(),
      },
    });
  }, [activeSubject, subTab, selectedLessonId, importedLessons]);

  const filteredSubjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return subjects.filter((s) => {
      if (domainFilter !== 'all' && s.domain !== domainFilter) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.code.toLowerCase().includes(q) ||
        s.instructorOrDesc.toLowerCase().includes(q)
      );
    });
  }, [subjects, searchQuery, domainFilter]);

  const openCreateModal = () => {
    setEditingSubjectId(null);
    setFormName('');
    setFormCode('');
    setFormCredits(3);
    setFormTarget('A (8.5+)');
    setFormDesc('');
    setFormDomain('it');
    setFormColor('indigo');
    setFormIcon('💻');
    setFormKeywords('');
    setModalOpen(true);
  };

  const openEditModal = (subj: SubjectItem) => {
    setEditingSubjectId(subj.id);
    setFormName(subj.name);
    setFormCode(subj.code);
    setFormCredits(subj.credits);
    setFormTarget(subj.targetGrade);
    setFormDesc(subj.instructorOrDesc);
    setFormDomain(subj.domain);
    setFormColor(subj.colorToken);
    setFormIcon(subj.icon);
    setFormKeywords(subj.matchKeywords.join(', '));
    setModalOpen(true);
  };

  const handleSaveSubjectModal = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = formName.trim();
    if (!cleanName) return;
    const cleanCode = formCode.trim().toUpperCase() || 'SUBJ';
    const existing = editingSubjectId
      ? subjects.find((s) => s.id === editingSubjectId)
      : undefined;

    const kwList = formKeywords
      .split(',')
      .map((k) => k.trim().toLowerCase())
      .filter(Boolean);
    if (kwList.length === 0) {
      kwList.push(cleanName.toLowerCase(), cleanCode.toLowerCase());
    }

    const nextSubject: SubjectItem = existing
      ? {
          ...existing,
          name: cleanName,
          code: cleanCode,
          credits: Math.max(1, Number(formCredits) || 3),
          targetGrade: formTarget.trim() || 'A',
          instructorOrDesc: formDesc.trim(),
          domain: formDomain,
          colorToken: formColor,
          icon: formIcon,
          matchKeywords: kwList,
        }
      : {
          id: createId('subj'),
          name: cleanName,
          code: cleanCode,
          credits: Math.max(1, Number(formCredits) || 3),
          targetGrade: formTarget.trim() || 'A',
          instructorOrDesc: formDesc.trim() || 'Môn học & lộ trình tự ôn tập cá nhân',
          domain: formDomain,
          colorToken: formColor,
          icon: formIcon,
          matchKeywords: kwList,
          customLessons: [],
          cheatSheetMarkdown: `# Đề cương & Công thức: ${cleanName} (${cleanCode})\n\n## Trọng tâm cần nắm\n- Ghi lại định nghĩa cốt lõi, công thức hoặc lỗi hay gặp tại đây.\n`,
          createdAt: todayStr,
        };

    onUpsertSubject(nextSubject);
    setModalOpen(false);
    if (!existing) {
      setActiveSubjectId(nextSubject.id);
      setSubTab('lessons');
    }
  };

  const scrollToCodeLab = () => {
    requestAnimationFrame(() => {
      window.setTimeout(() => {
        codeLabRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 45);
    });
  };

  const openExerciseInCodeLab = (ex: CurriculumExercise, lessonId: string) => {
    if (!ex.codeExercise) return;
    setActiveCodeExercise({
      id: ex.id,
      lessonId,
      title: ex.title,
      prompt: ex.prompt,
      language: ex.codeExercise.language,
      starterCode: ex.codeExercise.starterCode,
      sampleSolution: ex.codeExercise.sampleSolution,
      testCases: ex.codeExercise.testCases,
      sourceKind: 'exercise',
      sourceAnchorId: `lesson-exercise-${ex.id}`,
    });
    setRunnerLang(ex.codeExercise.language);
    setRunnerCode(ex.codeExercise.starterCode);
    setRunnerStdin(ex.codeExercise.testCases[0]?.input || '');
    setRunnerTests(ex.codeExercise.testCases);
    setRunnerResult(null);
    setRunnerErr(null);
    scrollToCodeLab();
  };

  const openWorkedExampleInCodeLab = (
    example: WorkedExample,
    index: number,
    lessonId: string
  ) => {
    markLessonMilestone(lessonId, 'examplesDone');
    const sampleTests: CodeTestCase[] = example.output
      ? [
          {
            label: 'Kết quả ví dụ',
            input: example.input || '',
            expectedOutput: example.output,
          },
        ]
      : [];
    setActiveCodeExercise({
      id: `${lessonId}-example-${index}`,
      lessonId,
      title: example.title,
      prompt: example.scenario,
      language: 'cpp',
      starterCode: example.code,
      sampleSolution: example.code,
      testCases: sampleTests,
      sourceKind: 'example',
      sourceAnchorId: `worked-example-${lessonId}-${index}`,
    });
    setRunnerLang('cpp');
    setRunnerCode(example.code);
    setRunnerStdin(example.input || '');
    setRunnerTests(sampleTests);
    setRunnerResult(null);
    setRunnerErr(null);
    scrollToCodeLab();
  };

  const handleRunExerciseCode = async (withTests: boolean) => {
    if (runnerBusy || !runnerCode.trim()) return;
    setRunnerBusy(true);
    setRunnerErr(null);
    try {
      const res = (await runCodeRemote({
        language: runnerLang,
        code: runnerCode,
        stdin: withTests ? undefined : runnerStdin,
        testCases: withTests ? runnerTests : undefined,
        problemId:
          withTests && activeCodeExercise?.sourceKind === 'exercise'
            ? activeCodeExercise.id
            : undefined,
        mode: withTests ? 'tests' : 'custom',
      })) as ExtendedCodeRunResponse;
      setRunnerResult(res);

      if (activeCodeExercise) {
        if (
          withTests &&
          activeCodeExercise.sourceKind === 'exercise' &&
          isStrictVerifiedCompilerAc({
            problemId: activeCodeExercise.id,
            result: res,
            expectedHashMap: JUDGE_SUITE_HASHES,
            expectedCountMap: JUDGE_SUITE_TEST_COUNTS,
          })
        ) {
          markLessonExercisePassed(activeCodeExercise.lessonId, activeCodeExercise.id);
          const usedHint =
            (revealedHintTiers[activeCodeExercise.id] || 0) > 0 ||
            Boolean(expandedHints[activeCodeExercise.id]);
          const viewedSol = Boolean(expandedSolutions[activeCodeExercise.id]);
          recordV3Mastery(
            activeCodeExercise.lessonId,
            activeCodeExercise.id,
            viewedSol ? 'solution' : usedHint ? 'hint' : 'independent'
          );
        } else if (activeCodeExercise.sourceKind === 'example' && res.status === 'AC') {
          markLessonMilestone(activeCodeExercise.lessonId, 'examplesDone');
        }
      }
    } catch (err) {
      setRunnerErr(err instanceof Error ? err.message : 'Không thể thực thi mã nguồn lúc này.');
    } finally {
      setRunnerBusy(false);
    }
  };

  const buildDefaultLessonIllustrationPrompt = (lesson: ReaderLessonItem): string => {
    if (lesson.illustrationPrompt && lesson.illustrationPrompt.trim()) {
      return lesson.illustrationPrompt.trim();
    }
    return `Vẽ sơ đồ minh họa trực quan bài học "${lesson.shortTitle}" (${lesson.quickSummary}) với các khối kiến thức và mũi tên rõ ràng.`;
  };

  const handleGenerateLessonIllustration = async (
    lesson: ReaderLessonItem,
    customPrompt?: string,
    options?: IllustrateOptions & { userPrompt?: string }
  ) => {
    if (!activeSubject || illustratingLessonId || revisingLessonId) return;
    setIllustratingLessonId(lesson.id);
    setIllustrationErrors((prev) => {
      const next = { ...prev };
      delete next[lesson.id];
      return next;
    });
    try {
      const promptText =
        (customPrompt || '').trim() || buildDefaultLessonIllustrationPrompt(lesson);
      const res = await generateAIIllustration({
        prompt: promptText,
        topic: lesson.title,
        contextTitle: `${activeSubject.name} — ${lesson.title}`,
        aspectRatio: options?.aspectRatio,
        tone: options?.tone,
        resolution: options?.resolution,
        outputFormat: options?.outputFormat,
        transparentBg: options?.transparentBg,
        editMode: options?.editMode,
        hexPalette: options?.hexPalette,
        referenceImageBase64: options?.referenceImageBase64,
        referenceMimeType: options?.referenceMimeType,
        userName: anh,
        companionName: em,
      });
      const now = new Date().toISOString();
      const newVersion: GeneratedImageVersion = {
        id: createId('imgv'),
        imageUrl: res.imageUrl,
        caption: res.caption,
        model: res.model || 'gemini-nano-banana-3',
        modelUsed: res.modelUsed || res.model || 'gemini-nano-banana-3',
        prompt: promptText,
        userPrompt: options?.userPrompt || promptText,
        aspectRatio: res.aspectRatio || options?.aspectRatio || '16:9',
        tone: res.tone || options?.tone || 'light',
        resolution: res.resolution || options?.resolution || '1K',
        outputFormat: res.outputFormat || options?.outputFormat || 'png',
        transparentBg: res.transparentBg ?? options?.transparentBg,
        editMode: res.editMode || options?.editMode,
        hexPalette: res.hexPalette || options?.hexPalette,
        svgContent: res.svgContent,
        layers: res.layers,
        createdAt: now,
      };
      const existingEntry = aiIllustrationsRef.current[lesson.id];
      const nextVersions = [...(existingEntry?.versions || []), newVersion];
      const nextActiveIndex = nextVersions.length - 1;
      const recordCreatedAt = existingEntry?.createdAt || now;
      setAiIllustrations((prev) => ({
        ...prev,
        [lesson.id]: {
          versions: nextVersions,
          activeIndex: nextActiveIndex,
          createdAt: recordCreatedAt,
        },
      }));
      void saveIllustrationRecord({
        id: `lesson-${lesson.id}`,
        title: lesson.shortTitle || lesson.title,
        source: 'lesson',
        sourceLabel: `Giáo trình · ${lesson.title}`,
        lessonId: lesson.id,
        activeVersionIndex: nextActiveIndex,
        versions: nextVersions,
        createdAt: recordCreatedAt,
        updatedAt: now,
      });
    } catch (err) {
      setIllustrationErrors((prev) => ({
        ...prev,
        [lesson.id]:
          err instanceof Error
            ? err.message
            : `${em} chưa vẽ được tranh minh họa lúc này, ${anhLower} thử bấm lại nhé 💛`,
      }));
    } finally {
      setIllustratingLessonId(null);
    }
  };

  const handleReviseLessonIllustration = async (
    lesson: ReaderLessonItem,
    feedback: string,
    baseVersion: GeneratedImageVersion,
    reviseOptions?: { editMode?: ImageEditMode }
  ) => {
    if (!activeSubject || revisingLessonId || illustratingLessonId) return;
    setRevisingLessonId(lesson.id);
    setIllustrationErrors((prev) => {
      const next = { ...prev };
      delete next[lesson.id];
      return next;
    });
    try {
      const editMode = reviseOptions?.editMode;
      const canSendBaseRaster =
        Boolean(baseVersion.imageUrl?.startsWith('data:image/')) && !isSvgAsset(baseVersion);
      const effectiveOutputFormat =
        editMode === 'cutout' ? 'png' : baseVersion.outputFormat || 'png';
      const res = await generateAIIllustration({
        prompt: baseVersion.prompt,
        previousPrompt: baseVersion.prompt,
        feedback,
        topic: lesson.title,
        contextTitle: `${activeSubject.name} — ${lesson.title}`,
        aspectRatio: baseVersion.aspectRatio || '16:9',
        tone: baseVersion.tone || 'light',
        resolution: baseVersion.resolution || '1K',
        outputFormat: effectiveOutputFormat,
        transparentBg: editMode === 'cutout' ? true : baseVersion.transparentBg,
        editMode,
        hexPalette: baseVersion.hexPalette,
        baseImageBase64: canSendBaseRaster ? baseVersion.imageUrl : undefined,
        userName: anh,
        companionName: em,
      });
      const now = new Date().toISOString();
      const newVersion: GeneratedImageVersion = {
        id: createId('imgv'),
        imageUrl: res.imageUrl,
        caption: res.caption,
        model: res.model || 'gemini-nano-banana-3',
        modelUsed: res.modelUsed || res.model || 'gemini-nano-banana-3',
        prompt: baseVersion.prompt,
        userPrompt: baseVersion.userPrompt,
        aspectRatio: res.aspectRatio || baseVersion.aspectRatio || '16:9',
        tone: res.tone || baseVersion.tone || 'light',
        resolution: res.resolution || baseVersion.resolution || '1K',
        outputFormat: res.outputFormat || effectiveOutputFormat,
        transparentBg:
          res.transparentBg ?? (editMode === 'cutout' ? true : baseVersion.transparentBg),
        editMode: res.editMode || editMode,
        hexPalette: res.hexPalette || baseVersion.hexPalette,
        svgContent: res.svgContent,
        layers: res.layers,
        feedback,
        createdAt: now,
      };
      const existingEntry = aiIllustrationsRef.current[lesson.id];
      const nextVersions =
        existingEntry && existingEntry.versions.length > 0
          ? [...existingEntry.versions, newVersion]
          : [baseVersion, newVersion];
      const nextActiveIndex = nextVersions.length - 1;
      const recordCreatedAt = existingEntry?.createdAt || now;
      setAiIllustrations((prev) => ({
        ...prev,
        [lesson.id]: {
          versions: nextVersions,
          activeIndex: nextActiveIndex,
          createdAt: recordCreatedAt,
        },
      }));
      void saveIllustrationRecord({
        id: `lesson-${lesson.id}`,
        title: lesson.shortTitle || lesson.title,
        source: 'lesson',
        sourceLabel: `Giáo trình · ${lesson.title}`,
        lessonId: lesson.id,
        activeVersionIndex: nextActiveIndex,
        versions: nextVersions,
        createdAt: recordCreatedAt,
        updatedAt: now,
      });
    } catch (err) {
      setIllustrationErrors((prev) => ({
        ...prev,
        [lesson.id]:
          err instanceof Error
            ? err.message
            : `${em} chưa vẽ lại được theo góp ý lúc này, ${anhLower} thử lại nhé 💛`,
      }));
    } finally {
      setRevisingLessonId(null);
    }
  };

  const handleCopyExampleCode = (key: string, codeText: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(codeText).then(() => {
        setCopiedExampleKey(key);
        window.setTimeout(() => {
          setCopiedExampleKey((cur) => (cur === key ? null : cur));
        }, 1800);
      });
    }
  };

  // Detail View Data when activeSubject is selected
  const subjectDetailData = useMemo(() => {
    if (!activeSubject) return null;
    const curriculumLessonsRaw = activeSubject.curriculumTrackId
      ? CURRICULUM_LESSONS.filter((l) => l.trackId === activeSubject.curriculumTrackId)
      : [];
    const curriculumLessons =
      activeSubject.curriculumTrackId === 'cpp' && cppRoadmapMode === 'semester'
        ? [...curriculumLessonsRaw].sort((a, b) => {
            const ia = CPP_SEMESTER_REVIEW_ORDER.indexOf(a.id);
            const ib = CPP_SEMESTER_REVIEW_ORDER.indexOf(b.id);
            return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
          })
        : curriculumLessonsRaw;
    const subjNotes = filterNotesForSubject(notes, activeSubject, subjects);
    const subjLib = filterLibraryForSubject(library, activeSubject, subjects);
    const subjDecks = filterDecksForSubject(decks, activeSubject, subjects);
    const subjQuizzes = filterQuizzesForSubject(quizzes, activeSubject, subjects);
    const subjMistakes = filterMistakesForSubject(mistakes, activeSubject, subjects);
    const subjTasks = filterTasksForSubject(tasks, activeSubject, subjects);
    const subjExams = filterExamsForSubject(exams, activeSubject, subjects).sort((a, b) =>
      a.date.localeCompare(b.date)
    );
    const baseProgress = getSubjectLessonProgress(activeSubject, completedCurriculumIds);
    const importedForSubject = importedLessons.filter((l) => l.subjectId === activeSubject.id);
    const importedDoneCount = importedForSubject.filter((l) => l.completed).length;
    const totalProgressLessons = baseProgress.total + importedForSubject.length;
    const doneProgressLessons = baseProgress.done + importedDoneCount;
    const progress = {
      done: doneProgressLessons,
      total: totalProgressLessons,
      percent:
        totalProgressLessons > 0
          ? Math.round((doneProgressLessons / totalProgressLessons) * 100)
          : 0,
    };

    const readerLessons: ReaderLessonItem[] = [
      ...curriculumLessons.map((lesson, idx): ReaderLessonItem => ({
        id: lesson.id,
        kind: 'curriculum',
        order: lesson.order || idx + 1,
        title: lesson.title,
        shortTitle: formatShortLessonTitle(lesson.title),
        summary: lesson.summary,
        quickSummary: lesson.quickSummary || lesson.summary,
        estimatedMinutes: lesson.estimatedMinutes,
        chapterId: lesson.chapterId || 'ch-default',
        chapterTitle: lesson.chapterTitle || 'Nội dung Giáo trình',
        chapterLabel: lesson.chapterLabel,
        chapterAccent: lesson.chapterAccent || 'indigo',
        difficulty: lesson.difficulty || 'Cơ bản',
        completed: completedCurriculumIds.includes(lesson.id),
        isSelfStudy: Boolean(lesson.isSelfStudy),
        theoryMarkdown: lesson.theoryMarkdown,
        comparisonTable: lesson.comparisonTable,
        diagramId: lesson.diagramId,
        visualCaption: lesson.visualCaption,
        illustrationPrompt: lesson.illustrationPrompt,
        workedExamples: lesson.workedExamples,
        importedMindmapNodes: lesson.mindmapNodes,
        commonPitfalls: lesson.commonPitfalls,
        exercises: lesson.exercises,
      })),
      ...importedForSubject.map((lesson, idx): ReaderLessonItem => ({
        id: lesson.id,
        kind: 'imported',
        order: curriculumLessons.length + idx + 1,
        title: lesson.title,
        shortTitle: formatShortLessonTitle(lesson.title),
        summary: lesson.summary,
        quickSummary: lesson.summary,
        estimatedMinutes: lesson.estimatedMinutes || 25,
        chapterId: 'ch-imported',
        chapterTitle: 'Bài học đã nhập từ tài liệu AI ✨',
        chapterLabel: lesson.chapterLabel,
        chapterAccent: 'teal',
        difficulty: 'Trung bình',
        completed: lesson.completed,
        theoryMarkdown: lesson.coreMarkdown,
        keyConcepts: lesson.keyConcepts,
        importedWorkedExamples: lesson.workedExamples,
        importedMindmapNodes: lesson.mindmapNodes,
        formulaSheet: lesson.formulaSheet,
        practiceExercises: lesson.practiceExercises,
        noteSummaryMarkdown: lesson.noteSummaryMarkdown,
        sourceFileName: lesson.sourceFileName,
        sourceFiles: lesson.sourceFiles,
        sourceUrl: lesson.sourceUrl,
        generatedModel: lesson.generatedModel,
        treePointsRewarded: lesson.treePointsRewarded,
        commonPitfalls: lesson.commonPitfalls,
        exercises: (lesson.practiceExercises || []).map(
          (ex, exIdx): CurriculumExercise => ({
            id: ex.id || `${lesson.id}-ex-${exIdx + 1}`,
            difficulty: ex.difficulty || 'medium',
            title: ex.title || `Bài tập thực hành ${exIdx + 1}`,
            prompt: ex.prompt,
            hint:
              ex.hint ||
              'Đối chiếu lại phần lý thuyết KaTeX và bảng công thức trọng tâm của bài học.',
            solutionMarkdown: ex.detailedSolution,
          })
        ),
      })),
      ...activeSubject.customLessons.map((lesson, idx): ReaderLessonItem => ({
        id: lesson.id,
        kind: 'custom',
        order: curriculumLessons.length + importedForSubject.length + idx + 1,
        title: lesson.title,
        shortTitle: formatShortLessonTitle(lesson.title),
        summary: lesson.summary,
        quickSummary: lesson.summary,
        estimatedMinutes: lesson.estimatedMinutes,
        chapterId: 'ch-custom',
        chapterTitle: 'Chặng riêng: Bài học tự thêm',
        chapterAccent: 'amber',
        difficulty: 'Cơ bản',
        completed: lesson.completed,
        theoryMarkdown: lesson.theoryMarkdown,
        exercises: [],
      })),
    ];

    return {
      curriculumLessons,
      importedForSubject,
      readerLessons,
      subjNotes,
      subjLib,
      subjDecks,
      subjQuizzes,
      subjMistakes,
      subjTasks,
      subjExams,
      progress,
    };
  }, [
    activeSubject,
    subjects,
    completedCurriculumIds,
    importedLessons,
    notes,
    library,
    decks,
    quizzes,
    mistakes,
    tasks,
    exams,
    cppRoadmapMode,
  ]);

  // Jump directly to a targeted subject + Giáo trình / C++ Arena + activeLessonId / C++ stage or problem
  useEffect(() => {
    if (!initialLessonTarget) return;
    const targetSubject = resolveJumpTargetSubject(subjects, initialLessonTarget);
    if (targetSubject) {
      setActiveSubjectId(targetSubject.id);
      setSubTab(initialLessonTarget.subTab || 'lessons');
      setLessonFilter('all');
      if (initialLessonTarget.lessonId) {
        setSelectedLessonId(initialLessonTarget.lessonId);
      }
      if (initialLessonTarget.cppTopicId || initialLessonTarget.cppProblemId) {
        setPendingCppTarget({
          topicId: initialLessonTarget.cppTopicId,
          problemId: initialLessonTarget.cppProblemId,
          requestKey: initialLessonTarget.requestKey,
        });
      }
      setMobileRoadmapOpen(false);
    }
    onClearInitialLessonTarget?.();
  }, [initialLessonTarget, subjects, onClearInitialLessonTarget]);

  // Keep selectedLessonId synced with the active subject's lesson list
  useEffect(() => {
    if (!subjectDetailData || subjectDetailData.readerLessons.length === 0) {
      setSelectedLessonId(null);
      return;
    }
    setSelectedLessonId((prev) => {
      if (prev && subjectDetailData.readerLessons.some((l) => l.id === prev)) {
        return prev;
      }
      const firstTodo = subjectDetailData.readerLessons.find((l) => !l.completed);
      return (firstTodo || subjectDetailData.readerLessons[0]).id;
    });
  }, [activeSubjectId, subjectDetailData?.readerLessons.length]);

  const activeReaderLesson = useMemo<ReaderLessonItem | null>(() => {
    if (!subjectDetailData || subjectDetailData.readerLessons.length === 0) return null;
    const matched = subjectDetailData.readerLessons.find((l) => l.id === selectedLessonId);
    return matched || subjectDetailData.readerLessons[0] || null;
  }, [subjectDetailData, selectedLessonId]);

  const activeReaderLessonId = activeReaderLesson?.id || null;

  // Sync context for Global Tutor Drawer whenever viewing a subject or specific lesson
  useEffect(() => {
    if (!onActiveContextChange) return;
    if (!activeSubject) {
      onActiveContextChange({
        id: 'subjects-overview',
        kind: 'subject',
        label: 'Tổng quan Giáo trình',
        title: `Danh sách ${subjects.length} giáo trình của ${anhLower}`,
        content: subjects
          .map((s) => {
            const p = getSubjectLessonProgress(s, completedCurriculumIds);
            const imp = importedLessons.filter((l) => l.subjectId === s.id);
            const doneAll = p.done + imp.filter((l) => l.completed).length;
            const totalAll = p.total + imp.length;
            const pctAll = totalAll > 0 ? Math.round((doneAll / totalAll) * 100) : 0;
            return `- ${s.name} (${s.code}, ${s.credits} TC, mục tiêu ${s.targetGrade}): hoàn thành ${doneAll}/${totalAll} bài (${pctAll}%)`;
          })
          .join('\n'),
        domain: 'it',
      });
      return;
    }

    if (subTab === 'lessons' && activeReaderLesson) {
      const lessonSummary = (activeReaderLesson.quickSummary || activeReaderLesson.summary || '').trim();
      const richContent =
        activeReaderLesson.kind === 'imported'
          ? buildFullImportedTutorContext(activeReaderLesson, activeSubject).slice(0, 6000)
          : [
              `Môn học: ${activeSubject.name} (${activeSubject.code})`,
              activeReaderLesson.chapterTitle ? `Chương: ${activeReaderLesson.chapterTitle}` : '',
              `Bài học đang mở: ${activeReaderLesson.title}`,
              lessonSummary ? `Tóm tắt trọng tâm:\n${lessonSummary}` : '',
              activeReaderLesson.theoryMarkdown
                ? `Nội dung lý thuyết bài học:\n${activeReaderLesson.theoryMarkdown.slice(0, 2600)}`
                : '',
            ]
              .filter(Boolean)
              .join('\n\n');

      onActiveContextChange({
        id: `lesson-${activeSubject.id}-${activeReaderLesson.id}`,
        kind: 'subject',
        label: `${activeSubject.code} · ${activeReaderLesson.title}`,
        title: `${activeSubject.code} · ${activeReaderLesson.title}`,
        content: richContent,
        domain: activeSubject.domain,
      });
      return;
    }

    const baseProg = getSubjectLessonProgress(activeSubject, completedCurriculumIds);
    const impSubj = importedLessons.filter((l) => l.subjectId === activeSubject.id);
    const doneAll = baseProg.done + impSubj.filter((l) => l.completed).length;
    const totalAll = baseProg.total + impSubj.length;
    const pctAll = totalAll > 0 ? Math.round((doneAll / totalAll) * 100) : 0;
    const subjTasks = filterTasksForSubject(tasks, activeSubject, subjects).filter(
      (t) => t.status !== 'done'
    );
    onActiveContextChange({
      id: `subject-${activeSubject.id}`,
      kind: 'subject',
      label: `Môn ${activeSubject.code} · ${activeSubject.name}`,
      title: `${activeSubject.name} (${activeSubject.code})`,
      content: `Môn học: ${activeSubject.name} (${activeSubject.code}, ${activeSubject.credits} tín chỉ, mục tiêu ${activeSubject.targetGrade})
Mô tả: ${activeSubject.instructorOrDesc}
Tiến độ bài học: ${doneAll}/${totalAll} bài (${pctAll}%)
Nhiệm vụ còn mở:\n${subjTasks.slice(0, 5).map((t) => `- ${t.title}`).join('\n') || '- Không có'}

Công thức / Đề cương tóm tắt:\n${activeSubject.cheatSheetMarkdown.slice(0, 1800)}`,
      domain: activeSubject.domain,
    });
  }, [
    activeSubject,
    subTab,
    activeReaderLesson,
    subjects,
    completedCurriculumIds,
    importedLessons,
    tasks,
    anhLower,
    onActiveContextChange,
  ]);

  // Auto-restore saved lesson illustration & all versions (Bản 1, Bản 2...) from IndexedDB
  useEffect(() => {
    if (!activeReaderLessonId) return;
    let cancelled = false;

    const restoreLessonIllustration = async () => {
      const saved = await getLessonIllustration(activeReaderLessonId);
      if (cancelled) return;
      if (saved && saved.versions.length > 0) {
        const clampedActive = Math.max(
          0,
          Math.min(saved.activeVersionIndex || 0, saved.versions.length - 1)
        );
        setAiIllustrations((prev) => {
          const cur = prev[activeReaderLessonId];
          if (
            cur &&
            cur.versions.length === saved.versions.length &&
            cur.activeIndex === clampedActive &&
            cur.versions[cur.versions.length - 1]?.id ===
              saved.versions[saved.versions.length - 1]?.id
          ) {
            return prev;
          }
          return {
            ...prev,
            [activeReaderLessonId]: {
              versions: saved.versions,
              activeIndex: clampedActive,
              createdAt: saved.createdAt,
            },
          };
        });
      } else {
        setAiIllustrations((prev) => {
          if (!prev[activeReaderLessonId]) return prev;
          const next = { ...prev };
          delete next[activeReaderLessonId];
          return next;
        });
      }
    };

    void restoreLessonIllustration();
    const unsubscribe = subscribeIllustrationHistory(() => {
      void restoreLessonIllustration();
    });
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [activeReaderLessonId]);

  const handleSelectLesson = (lessonId: string, scrollToTop = false) => {
    setSelectedLessonId(lessonId);
    setExerciseDifficultyFilter('all');
    setMobileRoadmapOpen(false);
    if (scrollToTop) {
      requestAnimationFrame(() => {
        readerTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  };

  const handleAddCustomLesson = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSubject || !clTitle.trim()) return;
    const newLesson: SubjectCustomLesson = {
      id: createId('lesson'),
      title: clTitle.trim(),
      summary: clSummary.trim() || 'Bài học tự thêm vào lộ trình môn học',
      theoryMarkdown:
        clContent.trim() ||
        `# ${clTitle.trim()}\n\n${clSummary.trim() || 'Tóm tắt các ý trọng tâm của chương này.'}`,
      estimatedMinutes: Math.max(5, Number(clMinutes) || 25),
      completed: false,
      createdAt: todayStr,
    };
    onUpsertSubject({
      ...activeSubject,
      customLessons: [...activeSubject.customLessons, newLesson],
    });
    setClTitle('');
    setClSummary('');
    setClContent('');
    setCustomLessonFormOpen(false);
    setSelectedLessonId(newLesson.id);
    setExerciseDifficultyFilter('all');
  };

  const handleToggleCustomLesson = (lessonId: string) => {
    if (!activeSubject) return;
    onUpsertSubject({
      ...activeSubject,
      customLessons: activeSubject.customLessons.map((l) =>
        l.id === lessonId ? { ...l, completed: !l.completed } : l
      ),
    });
  };

  const syncExamReadinessForSubject = (
    targetSubject: SubjectItem,
    updatedImportedList: CustomImportedLesson[]
  ) => {
    const subjExams = filterExamsForSubject(exams, targetSubject, subjects);
    if (subjExams.length === 0) return;

    const baseProg = getSubjectLessonProgress(targetSubject, completedCurriculumIds);
    const subjImp = updatedImportedList.filter((l) => l.subjectId === targetSubject.id);
    const totalLessons = baseProg.total + subjImp.length;
    const doneLessons = baseProg.done + subjImp.filter((l) => l.completed).length;
    const lessonPct = totalLessons > 0 ? Math.round((doneLessons / totalLessons) * 100) : 0;

    const subjDecks = filterDecksForSubject(decks, targetSubject, subjects);
    const deckIds = new Set(subjDecks.map((d) => d.id));
    const subjCards = cards.filter((c) => deckIds.has(c.deckId));
    const masteredCards = subjCards.filter(
      (c) => c.repetitions >= 2 || c.interval >= 6
    ).length;
    const cardPct =
      subjCards.length > 0 ? Math.round((masteredCards / subjCards.length) * 100) : lessonPct;

    const unresolvedMistakes = filterMistakesForSubject(mistakes, targetSubject, subjects).filter(
      (m) => !m.resolved
    ).length;
    const penalty = Math.min(25, unresolvedMistakes * 4);
    const baseReadiness =
      subjCards.length > 0 ? lessonPct * 0.7 + cardPct * 0.3 : lessonPct;
    const nextReadiness = Math.max(5, Math.min(100, Math.round(baseReadiness - penalty)));

    subjExams.forEach((ex) => {
      if (ex.readiness !== nextReadiness) {
        onDeleteExam(ex.id);
        onAddExam({ ...ex, readiness: nextReadiness });
      }
    });
  };

  const handleToggleReaderLessonComplete = (lesson: ReaderLessonItem) => {
    if (lesson.kind === 'curriculum') {
      const willComplete = !lesson.completed;
      onToggleCurriculumLesson(lesson.id);
      if (willComplete) {
        playSuccessChime();
        if (activeSubject) {
          triggerGoalCompletionCelebration({
            subject: activeSubject,
            completedLessonTitle: lesson.title,
            nextCompletedCurriculumIds: Array.from(new Set([...completedCurriculumIds, lesson.id])),
          });
        }
      } else {
        window.setTimeout(() => emitLearningProgressSynced(), 0);
      }
    } else if (lesson.kind === 'imported') {
      const prevRecord = importedLessons.find((l) => l.id === lesson.id);
      const wasCompleted = Boolean(prevRecord?.completed);
      const wasTreeRewarded = Boolean(prevRecord?.treePointsRewarded);

      let updated = toggleCustomLessonCompleted(lesson.id);
      const nowCompleted = !wasCompleted;

      if (nowCompleted) {
        playSuccessChime();
        if (!wasTreeRewarded) {
          addTreePoints(3);
          updated = updateCustomLesson(lesson.id, { treePointsRewarded: true });
        }
        setImportedSyncBanner({
          lessonId: lesson.id,
          message: wasTreeRewarded
            ? 'Đã đồng bộ tiến độ môn, độ sẵn sàng thi (Kế hoạch) & Bản đồ nhiệt 365 ngày ✓'
            : 'Đã đồng bộ tiến độ môn, độ sẵn sàng thi (Kế hoạch), Bản đồ nhiệt 365 ngày & +3 điểm Cây Tri Thức 🌱',
        });
        if (activeSubject) {
          triggerGoalCompletionCelebration({
            subject: activeSubject,
            completedLessonTitle: lesson.title,
            nextImportedLessons: updated,
            skipTreeBoost: !wasTreeRewarded,
          });
        }
      } else {
        setImportedSyncBanner(null);
        window.setTimeout(() => emitLearningProgressSynced(), 0);
      }

      setImportedLessons(updated);
      if (activeSubject) {
        syncExamReadinessForSubject(activeSubject, updated);
      }
    } else {
      const willComplete = !lesson.completed;
      handleToggleCustomLesson(lesson.id);
      if (willComplete && activeSubject) {
        playSuccessChime();
        const nextSubj: SubjectItem = {
          ...activeSubject,
          customLessons: activeSubject.customLessons.map((l) =>
            l.id === lesson.id ? { ...l, completed: true } : l
          ),
        };
        triggerGoalCompletionCelebration({
          subject: activeSubject,
          completedLessonTitle: lesson.title,
          nextSubjectOverride: nextSubj,
        });
      } else {
        window.setTimeout(() => emitLearningProgressSynced(), 0);
      }
    }
  };

  const handleJumpToGoalNextStep = (step: SubjectNextStep) => {
    if (step.kind === 'cpp_arena') {
      setPendingCppTarget({
        topicId: step.cppTopicId,
        problemId: step.targetId,
        requestKey: Date.now(),
      });
      setSubTab('cpp_arena');
      return;
    }

    setSubTab('lessons');
    setLessonFilter('all');
    setSelectedLessonId(step.targetId);
    setMobileRoadmapOpen(false);

    window.setTimeout(() => {
      const sectionAnchor =
        step.firstMissingPart === 'examples'
          ? `lesson-examples-${step.targetId}`
          : step.firstMissingPart === 'mindmap'
            ? `lesson-mindmap-${step.targetId}`
            : step.firstMissingPart === 'practice'
              ? `lesson-exercises-${step.targetId}`
              : `lesson-theory-${step.targetId}`;
      const el = document.getElementById(sectionAnchor);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else {
        readerTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 120);
  };

  const handleSaveImportedLessonToNotebook = (lesson: ReaderLessonItem) => {
    if (!activeSubject || lesson.kind !== 'imported') return;
    const raw = importedLessons.find((l) => l.id === lesson.id);
    if (!raw) return;
    const note = buildNoteFromImportedLesson(raw, activeSubject.domain, activeSubject.code);
    onCreateNoteForSubject(note, false);
    setSavedImportedNoteMap((prev) => ({ ...prev, [lesson.id]: note.id }));
    playSoftTap();
  };

  const openEditImportedLessonModal = (lessonId: string) => {
    const raw = importedLessons.find((l) => l.id === lessonId);
    if (!raw) return;
    setEditingImportedLessonId(raw.id);
    setImpEditTitle(raw.title);
    setImpEditChapterLabel(raw.chapterLabel || '');
    setImpEditSummary(raw.summary);
    setImpEditMinutes(raw.estimatedMinutes || 25);
    setImpEditCoreMarkdown(raw.coreMarkdown);
    setImpEditFormulaSheet(
      raw.formulaSheet && raw.formulaSheet.length > 0
        ? raw.formulaSheet.map((f) => ({ ...f }))
        : []
    );
    setImpEditPitfallsText((raw.commonPitfalls || []).join('\n'));
    setImpEditNoteSummary(raw.noteSummaryMarkdown || '');
  };

  const handleSaveImportedLessonEdits = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingImportedLessonId || !impEditTitle.trim()) return;
    const cleanedFormulas = impEditFormulaSheet
      .map((f) => ({
        name: f.name.trim(),
        formula: f.formula.trim(),
        usage: f.usage.trim(),
      }))
      .filter((f) => f.name && f.formula);
    const cleanedPitfalls = impEditPitfallsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    const updated = updateCustomLesson(editingImportedLessonId, {
      title: impEditTitle.trim(),
      chapterLabel: impEditChapterLabel.trim() || undefined,
      summary: impEditSummary.trim() || 'Tóm tắt trọng tâm bài học.',
      estimatedMinutes: Math.max(5, Math.min(240, Number(impEditMinutes) || 25)),
      coreMarkdown: impEditCoreMarkdown.trim() || `## ${impEditTitle.trim()}`,
      formulaSheet: cleanedFormulas,
      commonPitfalls: cleanedPitfalls,
      noteSummaryMarkdown: impEditNoteSummary.trim() || undefined,
    });
    setImportedLessons(updated);
    setEditingImportedLessonId(null);
    playSoftTap();
  };

  const handleDeleteCustomLesson = (lessonId: string) => {
    if (!activeSubject) return;
    onUpsertSubject({
      ...activeSubject,
      customLessons: activeSubject.customLessons.filter((l) => l.id !== lessonId),
    });
    if (selectedLessonId === lessonId) {
      setSelectedLessonId(null);
    }
  };

  const handleDeleteImportedLesson = (lessonId: string) => {
    const remaining = deleteCustomLesson(lessonId);
    setImportedLessons(remaining);
    if (activeSubject) {
      syncExamReadinessForSubject(activeSubject, remaining);
    }
    if (selectedLessonId === lessonId) {
      setSelectedLessonId(null);
    }
  };

  const handleGenerateCheatSheetAI = async () => {
    if (!activeSubject || cheatAiLoading || !subjectDetailData) return;
    setCheatAiLoading(true);
    setCheatAiError(null);
    try {
      const lessonTitles = [
        ...subjectDetailData.curriculumLessons.map((l) => l.title),
        ...activeSubject.customLessons.map((l) => l.title),
      ].join('\n- ');
      const noteSnippets = subjectDetailData.subjNotes
        .slice(0, 3)
        .map((n) => `### ${n.title}\n${n.content.slice(0, 500)}`)
        .join('\n\n');

      const res = await askAITutor({
        action: 'chat',
        noteTitle: `Đề cương môn ${activeSubject.name} (${activeSubject.code})`,
        noteContent: `Môn: ${activeSubject.name}\nMô tả: ${activeSubject.instructorOrDesc}\nCác bài học:\n- ${lessonTitles || 'Chưa có'}\n\nGhi chú hiện có:\n${noteSnippets || 'Chưa có'}`,
        message: `Hãy tổng hợp cho ${anhLower} một bản **Công thức & Đề cương ôn thi (Cheat Sheet)** thật sắc nét bằng Markdown cho môn **${activeSubject.name} (${activeSubject.code})**: gồm 1) Các khái niệm/công thức cốt lõi nhất (dùng bảng Markdown gọn gàng), 2) Những lỗi bẫy hay mất điểm khi làm bài, và 3) Checklist ôn nhanh trước giờ thi.`,
        userName: anh,
        companionName: em,
      });

      const updatedContent = activeSubject.cheatSheetMarkdown.trim()
        ? `${activeSubject.cheatSheetMarkdown.trim()}\n\n---\n\n${res.reply.trim()}`
        : res.reply.trim();

      onUpsertSubject({
        ...activeSubject,
        cheatSheetMarkdown: updatedContent,
      });
      setCheatMode('preview');
    } catch (err) {
      setCheatAiError(
        err instanceof Error
          ? err.message
          : `${em} chưa tạo được đề cương lúc này, ${anhLower} thử lại nhé 💛`
      );
    } finally {
      setCheatAiLoading(false);
    }
  };

  const subjectModal = modalOpen ? (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={() => setModalOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label={editingSubjectId ? 'Chỉnh sửa giáo trình' : 'Thêm giáo trình mới'}
    >
      <form
        onSubmit={handleSaveSubjectModal}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-[#E6E2DA] dark:border-[#2D2B28] flex items-center justify-between">
          <h2 className="text-base font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9]">
            {editingSubjectId ? 'Cập nhật giáo trình' : 'Thêm giáo trình mới ✨'}
          </h2>
          <button
            type="button"
            onClick={() => setModalOpen(false)}
            className="p-1 text-[#6B655E] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-3.5 max-h-[75vh] overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs text-[#6B655E] dark:text-[#9B958C] mb-1">
                Tên giáo trình
              </label>
              <input
                type="text"
                required
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                placeholder="VD: Cấu trúc dữ liệu & Giải thuật"
                className="w-full px-3 py-2 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#6B655E] dark:text-[#9B958C] mb-1">
                Mã môn
              </label>
              <input
                type="text"
                value={formCode}
                onChange={(e) => setFormCode(e.target.value)}
                placeholder="CS201"
                className="w-full px-3 py-2 text-xs font-mono uppercase rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19]"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs text-[#6B655E] dark:text-[#9B958C] mb-1">
                Số tín chỉ
              </label>
              <input
                type="number"
                min={1}
                max={12}
                value={formCredits}
                onChange={(e) => setFormCredits(Number(e.target.value) || 3)}
                className="w-full px-3 py-2 text-xs font-mono tabular-nums rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#6B655E] dark:text-[#9B958C] mb-1">
                Mục tiêu điểm
              </label>
              <input
                type="text"
                value={formTarget}
                onChange={(e) => setFormTarget(e.target.value)}
                placeholder="A / 9.0"
                className="w-full px-3 py-2 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#6B655E] dark:text-[#9B958C] mb-1">
                Lĩnh vực
              </label>
              <select
                value={formDomain}
                onChange={(e) => setFormDomain(e.target.value as DomainId)}
                className="w-full px-2.5 py-2 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19]"
              >
                {DOMAINS.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.shortLabel}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#6B655E] dark:text-[#9B958C] mb-1">
              Giảng viên / Mô tả ngắn
            </label>
            <input
              type="text"
              value={formDesc}
              onChange={(e) => setFormDesc(e.target.value)}
              placeholder="Tên giảng viên hoặc nội dung trọng tâm của môn..."
              className="w-full px-3 py-2 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19]"
            />
          </div>

          <div>
            <label className="block text-xs text-[#6B655E] dark:text-[#9B958C] mb-1">
              Từ khóa tự động gom Ghi chú / Thẻ / Quiz (ngăn cách bằng dấu phẩy)
            </label>
            <input
              type="text"
              value={formKeywords}
              onChange={(e) => setFormKeywords(e.target.value)}
              placeholder="VD: dsa, cây nhị phân, sắp xếp, quicksort"
              className="w-full px-3 py-2 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#6B655E] dark:text-[#9B958C] mb-1.5">
                Biểu tượng
              </label>
              <div className="flex flex-wrap gap-1.5">
                {ICON_PRESETS.map((ic) => (
                  <button
                    key={ic}
                    type="button"
                    onClick={() => setFormIcon(ic)}
                    className={`w-8 h-8 rounded-lg border text-sm cursor-pointer ${
                      formIcon === ic
                        ? 'border-[#1C1917] bg-[#1C1917] text-white dark:border-[#F2EFE9] dark:bg-[#F2EFE9]'
                        : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19]'
                    }`}
                  >
                    {ic}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs text-[#6B655E] dark:text-[#9B958C] mb-1.5">
                Màu nhận diện
              </label>
              <div className="flex flex-wrap gap-1.5">
                {(Object.keys(COLOR_STYLES) as SubjectColorToken[]).map((tok) => (
                  <button
                    key={tok}
                    type="button"
                    onClick={() => setFormColor(tok)}
                    className={`px-2.5 py-1.5 rounded-lg border text-[11px] cursor-pointer ${
                      formColor === tok
                        ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF9F6] dark:border-[#F2EFE9] dark:bg-[#F2EFE9] dark:text-[#141312]'
                        : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#6B655E]'
                    }`}
                  >
                    {COLOR_STYLES[tok].label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-[#E6E2DA] dark:border-[#2D2B28] flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => setModalOpen(false)}
            className="px-3.5 py-2 text-xs text-[#6B655E] cursor-pointer"
          >
            Hủy
          </button>
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium cursor-pointer"
          >
            {editingSubjectId ? 'Lưu thay đổi' : 'Tạo giáo trình'}
          </button>
        </div>
      </form>
    </div>
  ) : null;

  // RENDER: Unified Subject Detail Hub
  if (activeSubject && subjectDetailData) {
    const color = COLOR_STYLES[activeSubject.colorToken] || COLOR_STYLES.slate;
    const {
      curriculumLessons,
      readerLessons,
      subjNotes,
      subjLib,
      subjDecks,
      subjQuizzes,
      subjMistakes,
      subjTasks,
      subjExams,
      progress,
    } = subjectDetailData;

    const totalLessonsCount = readerLessons.length;
    const dueCardsInSubject = subjDecks.reduce(
      (sum, d) =>
        sum + cards.filter((c) => c.deckId === d.id && isCardDue(c, todayStr)).length,
      0
    );
    const openTasksCount = subjTasks.filter((t) => t.status !== 'done').length;
    const unresolvedMistakesInSubj = subjMistakes.filter((m) => !m.resolved);

    // Course Reader derived values for the "Giáo trình" tab
    const activeLessonIndex = Math.max(
      0,
      readerLessons.findIndex((l) => l.id === selectedLessonId)
    );
    const activeLesson: ReaderLessonItem | null =
      readerLessons[activeLessonIndex] || readerLessons[0] || null;
    const prevLesson = activeLessonIndex > 0 ? readerLessons[activeLessonIndex - 1] : null;
    const nextLesson =
      activeLessonIndex >= 0 && activeLessonIndex < readerLessons.length - 1
        ? readerLessons[activeLessonIndex + 1]
        : null;

    const todoLessonsCount = readerLessons.filter((l) => !l.completed).length;
    const doneLessonsCount = readerLessons.filter((l) => l.completed).length;

    const normalizedRoadmapSearch = roadmapSearchQuery.trim().toLowerCase();
    const filteredRoadmapLessons = readerLessons.filter((lesson) => {
      if (lessonFilter === 'done' && !lesson.completed) return false;
      if (lessonFilter === 'todo' && lesson.completed) return false;
      if (normalizedRoadmapSearch) {
        const hay = `${lesson.shortTitle} ${lesson.title} ${lesson.chapterTitle} ${lesson.chapterLabel || ''}`.toLowerCase();
        if (!hay.includes(normalizedRoadmapSearch)) return false;
      }
      return true;
    });

    const chapterGroups = (() => {
      const totalsByChapter = new Map<string, { total: number; done: number }>();
      for (const l of readerLessons) {
        const cur = totalsByChapter.get(l.chapterId) || { total: 0, done: 0 };
        cur.total += 1;
        if (l.completed) cur.done += 1;
        totalsByChapter.set(l.chapterId, cur);
      }

      const groups: Array<{
        chapterId: string;
        chapterTitle: string;
        chapterAccent: ChapterAccentKey;
        lessons: ReaderLessonItem[];
        totalInChapter: number;
        doneInChapter: number;
      }> = [];
      const groupMap = new Map<string, (typeof groups)[number]>();

      for (const lesson of filteredRoadmapLessons) {
        let g = groupMap.get(lesson.chapterId);
        if (!g) {
          const stats = totalsByChapter.get(lesson.chapterId) || { total: 0, done: 0 };
          g = {
            chapterId: lesson.chapterId,
            chapterTitle: lesson.chapterTitle,
            chapterAccent: lesson.chapterAccent,
            lessons: [],
            totalInChapter: stats.total,
            doneInChapter: stats.done,
          };
          groupMap.set(lesson.chapterId, g);
          groups.push(g);
        }
        g.lessons.push(lesson);
      }
      return groups;
    })();

    const isChapterExpanded = (chapterId: string): boolean => {
      if (normalizedRoadmapSearch || lessonFilter !== 'all') return true;
      const key = `${activeSubject.id}::${chapterId}`;
      if (Object.prototype.hasOwnProperty.call(chapterOpenMap, key)) {
        return chapterOpenMap[key];
      }
      // Smart default: when there are 3+ chapters, auto-open only the active lesson's chapter
      // so all chapter names fit comfortably without endless scrolling!
      if (chapterGroups.length >= 3 && activeLesson) {
        return activeLesson.chapterId === chapterId;
      }
      return true;
    };

    const toggleChapterOpen = (chapterId: string) => {
      const key = `${activeSubject.id}::${chapterId}`;
      const currentlyOpen = isChapterExpanded(chapterId);
      setChapterOpenMap((prev) => {
        const next = { ...prev, [key]: !currentlyOpen };
        saveChapterOpenMap(next);
        return next;
      });
    };

    const allChaptersExpanded =
      chapterGroups.length > 0 && chapterGroups.every((g) => isChapterExpanded(g.chapterId));

    const setAllChaptersExpanded = (open: boolean) => {
      setChapterOpenMap((prev) => {
        const next = { ...prev };
        for (const g of chapterGroups) {
          next[`${activeSubject.id}::${g.chapterId}`] = open;
        }
        saveChapterOpenMap(next);
        return next;
      });
    };

    const activeCppMeta =
      needCppGraph && activeLesson?.kind === 'curriculum' && cppGraph
        ? cppGraph[activeLesson.id]
        : undefined;
    const nextCppLessonId = activeCppMeta?.unlocks[0]?.id ?? null;

    const activeMathGraph = mathGraphTrack && mathGraphs ? mathGraphs[mathGraphTrack] : null;
    const activeMathMeta =
      mathGraphTrack && activeLesson?.kind === 'curriculum' && activeMathGraph
        ? activeMathGraph[activeLesson.id]
        : undefined;
    const nextMathLessonId = activeMathMeta?.unlocks[0]?.id ?? null;

    const examChapter = getSubjectExamChapter(
      activeSubject.curriculumTrackId,
      activeSubject.code,
      activeSubject.name
    );
    const examChapterKey = `${activeSubject.id}::__exam_synthesis__`;
    const isExamChapterOpen = normalizedRoadmapSearch
      ? true
      : Object.prototype.hasOwnProperty.call(chapterOpenMap, examChapterKey)
        ? chapterOpenMap[examChapterKey]
        : true;
    const toggleExamChapterOpen = () => {
      setChapterOpenMap((prev) => {
        const next = { ...prev, [examChapterKey]: !isExamChapterOpen };
        saveChapterOpenMap(next);
        return next;
      });
    };
    const filteredExamItems = examChapter.items.filter((item) => {
      if (!normalizedRoadmapSearch) return true;
      return `${examChapter.chapterTitle} ${item.title} ${item.subtitle}`
        .toLowerCase()
        .includes(normalizedRoadmapSearch);
    });
    const showExamChapter =
      lessonFilter !== 'done' &&
      (normalizedRoadmapSearch ? filteredExamItems.length > 0 : true);

    const handleOpenExamChapterItem = (
      item: SubjectExamChapterItem,
      isMobileDrawer = false
    ) => {
      playSoftTap();
      if (isMobileDrawer) setMobileRoadmapOpen(false);
      if (item.action === 'cpp_curated_exam') {
        setCppArenaMode('bridge');
        setPendingCppExamMode('curated_exams');
        setPendingCppExamSetId(item.targetId || null);
        setSubTab('cpp_arena');
      } else if (item.action === 'cpp_bridge_mode') {
        setCppArenaMode('bridge');
        setPendingCppExamMode('bridge');
        setPendingCppExamSetId(null);
        setSubTab('cpp_arena');
      } else if (item.action === 'cpp_arena') {
        setCppArenaMode('arena');
        setSubTab('cpp_arena');
      } else if (item.action === 'math_studio') {
        setPendingMathTab((item.targetTab as MathStudioTab) || 'k26_exam');
        setPendingMathExamId(item.targetId || null);
        setSubTab('math_studio');
      } else if (item.action === 'discrete_studio') {
        setPendingDiscreteTab((item.targetTab as DiscreteTab) || 'k26_exam');
        setPendingDiscreteExamId(item.targetId || null);
        setSubTab('discrete_studio');
      } else if (item.action === 'toeic_studio') {
        const nextTab = (item.targetTab as StudioTab) || 'exam';
        setStudioEntry(nextTab);
        setStudioTabRequestKey((k) => k + 1);
        setPendingToeicTestId(item.targetId || null);
        setSubTab('toeic_studio');
      } else if (item.action === 'subtab' && item.targetTab) {
        setSubTab(item.targetTab as SubjectDetailSubTab);
      }
      window.setTimeout(() => {
        const el = document.getElementById('subject-practice-start');
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    };

    const jumpCppLesson = (targetId: string) => {
      const target = readerLessons.find(
        (l) => l.kind === 'curriculum' && l.id === targetId
      );
      if (!target || !needCppGraph || !cppGraph?.[targetId]) return;
      if (!filteredRoadmapLessons.some((l) => l.id === targetId)) {
        setRoadmapSearchQuery('');
        setLessonFilter('all');
      }
      const key = `${activeSubject.id}::${target.chapterId}`;
      setChapterOpenMap((prev) => {
        const next = { ...prev, [key]: true };
        saveChapterOpenMap(next);
        return next;
      });
      setCppMapOpen(false);
      handleSelectLesson(targetId, true);
    };

    const jumpMathLesson = (targetId: string) => {
      const target = readerLessons.find(
        (l) => l.kind === 'curriculum' && l.id === targetId
      );
      if (!target || !mathGraphTrack || !activeMathGraph?.[targetId]) return;
      if (!filteredRoadmapLessons.some((l) => l.id === targetId)) {
        setRoadmapSearchQuery('');
        setLessonFilter('all');
      }
      const key = `${activeSubject.id}::${target.chapterId}`;
      setChapterOpenMap((prev) => {
        const next = { ...prev, [key]: true };
        saveChapterOpenMap(next);
        return next;
      });
      setMathMapOpen(false);
      handleSelectLesson(targetId, true);
    };

    const getWarmEncouragement = (lesson: ReaderLessonItem): string => {
      if (progress.total > 0 && progress.done >= progress.total) {
        return `Chúc mừng ${anhLower} đã chinh phục trọn vẹn 100% giáo trình môn ${activeSubject.code}! ${em} tự hào về sự bền bỉ của ${anhLower} lắm lắm 🎉`;
      }
      const messages = [
        `Tuyệt vời ${anhLower} ơi! ${em} rất tự hào vì ${anhLower} đã nắm chắc "${lesson.shortTitle}" — tiến độ môn ${activeSubject.code} đạt ${progress.percent}% rồi đó 💛`,
        `Quá đỉnh luôn ${anhLower}! Từng bài một như thế này là nền tảng vững vàng nhất — nghỉ nhẹ vài giây rồi mình đi tiếp cùng ${emLower} nhé ✨`,
        `Xuất sắc ${anhLower} ơi! Đã hoàn thành ${progress.done}/${progress.total} bài rồi, ${em} luôn ở ngay đây đồng hành nếu ${anhLower} cần ôn lại bất kỳ ý nào 💛`,
      ];
      return messages[(lesson.order - 1) % messages.length];
    };

    const renderRoadmapPanel = (isMobileDrawer: boolean) => (
      <div
        className={
          isMobileDrawer
            ? 'rounded-2xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] overflow-hidden shadow-[0_1px_3px_rgba(28,25,23,0.04)]'
            : 'bg-[#FAF9F6]/70 dark:bg-[#171614] overflow-hidden lg:flex lg:flex-col lg:max-h-[calc(100dvh-7rem)]'
        }
      >
        {/* Progress & 3-Button Filter Header */}
        <div className="shrink-0 p-4 sm:p-5 border-b border-[#EFECE6] dark:border-[#262422] space-y-3.5 bg-[#FAF9F6]/80 dark:bg-[#181715]">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-semibold tracking-tight text-[#1C1917] dark:text-[#F2EFE9]">
                Lộ trình giáo trình
              </span>
              <div className="flex items-center gap-2">
                <span className="text-xs font-sans tabular-nums font-semibold text-[#1C1917] dark:text-[#F2EFE9] whitespace-nowrap">
                  Đã xong {progress.done}/{progress.total} bài · {progress.percent}%
                </span>
                {!isMobileDrawer && (
                  <button
                    type="button"
                    onClick={toggleDesktopRoadmapCollapsed}
                    title="Đóng danh sách bài học để phần lý thuyết & bài tập rộng hơn (Alt+B)"
                    aria-label="Đóng danh sách bài học để đọc rộng hơn"
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[11px] font-medium text-[#57534E] dark:text-[#C7C2BA] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] hover:border-[#BDB6AA] dark:hover:border-[#44403B] transition-colors cursor-pointer"
                  >
                    <PanelLeftClose className="w-3.5 h-3.5" />
                    <span>Đóng</span>
                  </button>
                )}
              </div>
            </div>
            <div className="h-2 w-full rounded-full bg-[#EAE6DE] dark:bg-[#2A2825] overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${color.topBar}`}
                style={{ width: `${progress.percent}%` }}
              />
            </div>
          </div>

          <div
            role="group"
            aria-label="Lọc bài học theo trạng thái"
            className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#EFECE6] dark:bg-[#24221F]"
          >
            {(
              [
                { id: 'all', label: 'Tất cả', count: readerLessons.length },
                { id: 'todo', label: 'Chưa học', count: todoLessonsCount },
                { id: 'done', label: 'Đã xong', count: doneLessonsCount },
              ] as const
            ).map((opt) => {
              const active = lessonFilter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setLessonFilter(opt.id)}
                  className={`px-2 py-1.5 rounded-lg text-[11.5px] font-medium transition-colors whitespace-nowrap flex items-center justify-center gap-1 cursor-pointer ${
                    active
                      ? 'bg-[#FFFFFF] dark:bg-[#2F2D29] text-[#1C1917] dark:text-[#F2EFE9] shadow-[0_1px_2px_rgba(28,25,23,0.08)]'
                      : 'text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
                  }`}
                >
                  <span>{opt.label}</span>
                  <span className="font-sans tabular-nums opacity-75">({opt.count})</span>
                </button>
              );
            })}
          </div>

          {/* Quick Search + Expand/Collapse All Chapters */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1 min-w-0">
              <Search className="w-3.5 h-3.5 text-[#8A837A] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={roadmapSearchQuery}
                onChange={(e) => setRoadmapSearchQuery(e.target.value)}
                placeholder="Tìm nhanh bài (vd: hàm, mảng)..."
                className="w-full pl-8 pr-7 py-1.5 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9] placeholder:text-[#8A837A] focus:outline-none focus:border-[#A8A29E]"
              />
              {roadmapSearchQuery && (
                <button
                  type="button"
                  onClick={() => setRoadmapSearchQuery('')}
                  aria-label="Xóa tìm bài"
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 text-[#8A837A] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
            {chapterGroups.length > 1 && !normalizedRoadmapSearch && lessonFilter === 'all' && (
              <button
                type="button"
                onClick={() => setAllChaptersExpanded(!allChaptersExpanded)}
                className="px-2.5 py-1.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[11px] font-medium text-[#57534E] dark:text-[#D6D3CD] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] hover:border-[#BDB6AA] whitespace-nowrap shrink-0 cursor-pointer"
              >
                {allChaptersExpanded ? 'Thu gọn' : 'Mở hết'}
              </button>
            )}
          </div>
        </div>

        {/* Collapsible Chapter-Grouped Lesson List (Scannable & Compact) */}
        <div
          className={`p-3 space-y-2 overflow-y-auto ${
            isMobileDrawer ? 'max-h-[68dvh]' : 'lg:flex-1 lg:min-h-0'
          }`}
        >
          {chapterGroups.length === 0 && !showExamChapter ? (
            <div className="py-8 px-4 text-center space-y-2.5">
              <p className="text-xs text-[#6B655E] dark:text-[#9B958C] leading-relaxed">
                {normalizedRoadmapSearch
                  ? `Không thấy bài nào khớp "${roadmapSearchQuery.trim()}".`
                  : lessonFilter === 'done'
                    ? `Chưa có bài nào được đánh dấu hoàn thành. ${anh} chọn bài đầu tiên và bấm "Đánh dấu đã hiểu" sau khi học nhé ✨`
                    : `Tuyệt vời! ${anh} đã hoàn thành tất cả các bài học trong danh sách rồi 🎉`}
              </p>
              <button
                type="button"
                onClick={() => {
                  setLessonFilter('all');
                  setRoadmapSearchQuery('');
                }}
                className="inline-flex items-center px-3 py-1.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F5F3EE] dark:hover:bg-[#24221F] cursor-pointer"
              >
                Xem tất cả bài học
              </button>
            </div>
          ) : (
            chapterGroups.map((group) => {
              const accent = CHAPTER_ACCENT_STYLES[group.chapterAccent] || CHAPTER_ACCENT_STYLES.indigo;
              const isOpen = isChapterExpanded(group.chapterId);
              const chapterDone =
                group.totalInChapter > 0 && group.doneInChapter >= group.totalInChapter;
              const hasActiveLesson = Boolean(
                activeLesson && group.lessons.some((l) => l.id === activeLesson.id)
              );
              const chapterPct =
                group.totalInChapter > 0
                  ? Math.round((group.doneInChapter / group.totalInChapter) * 100)
                  : 0;

              return (
                <div
                  key={group.chapterId}
                  className={`rounded-xl border overflow-hidden transition-colors ${
                    hasActiveLesson && !isOpen
                      ? 'border-amber-400/90 dark:border-amber-600/80'
                      : 'border-[#E9E5DC] dark:border-[#2A2825]'
                  }`}
                >
                  {/* Collapsible Chapter Header */}
                  <button
                    type="button"
                    onClick={() => toggleChapterOpen(group.chapterId)}
                    aria-expanded={isOpen}
                    className={`w-full px-3 py-2.5 text-left flex items-center gap-2 transition-colors cursor-pointer ${
                      isOpen
                        ? `${accent.headerBg} border-b border-[#E6E2DA]/70 dark:border-[#2D2B28]/70`
                        : 'bg-[#FAF9F6] dark:bg-[#181715] hover:bg-[#F3F0EA] dark:hover:bg-[#22201D]'
                    }`}
                  >
                    <ChevronRight
                      className={`w-3.5 h-3.5 shrink-0 transition-transform duration-200 ease-out ${
                        isOpen ? `rotate-90 ${accent.headerText}` : 'text-[#8A837A]'
                      }`}
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-[12.5px] font-semibold leading-snug truncate ${
                            isOpen ? accent.headerText : 'text-[#1C1917] dark:text-[#F2EFE9]'
                          }`}
                        >
                          {group.chapterTitle}
                        </span>
                        <span
                          className={`text-[11px] font-sans tabular-nums font-semibold shrink-0 ${
                            chapterDone
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : isOpen
                                ? accent.headerText
                                : 'text-[#6B655E] dark:text-[#9B958C]'
                          }`}
                        >
                          {chapterDone ? '✓ ' : ''}
                          {group.doneInChapter}/{group.totalInChapter}
                        </span>
                      </div>
                      <div className="h-1 w-full rounded-full bg-[#E5E0D6] dark:bg-[#2C2A26] overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            chapterDone ? 'bg-emerald-600 dark:bg-emerald-400' : accent.barFill
                          }`}
                          style={{ width: `${chapterPct}%` }}
                        />
                      </div>
                    </div>
                  </button>

                  {/* Compact, Easy-to-Scan Lessons inside Chapter (Smooth CSS Accordion) */}
                  <div
                    aria-hidden={!isOpen}
                    className={`grid transition-[grid-template-rows,opacity] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0 pointer-events-none'
                    }`}
                  >
                    <div className="overflow-hidden">
                    <div className="divide-y divide-[#F0ECE4] dark:divide-[#24221F] bg-[#FFFFFF] dark:bg-[#1C1B19]">
                      {group.lessons.map((lesson) => {
                        const isSelected = activeLesson?.id === lesson.id;
                        const orderLabel = String(lesson.order).padStart(2, '0');
                        const lp = computeLessonProgress(lesson, lessonProgressMap[lesson.id]);
                        return (
                          <div
                            key={lesson.id}
                            role="button"
                            tabIndex={isOpen ? 0 : -1}
                            onClick={() => handleSelectLesson(lesson.id, isMobileDrawer)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                handleSelectLesson(lesson.id, isMobileDrawer);
                              }
                            }}
                            className={`group w-full px-3 py-2.5 text-left transition-colors flex items-center gap-2.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1C1917]/25 dark:focus-visible:ring-[#F2EFE9]/25 ${
                              isSelected
                                ? `border-l-[3px] border-l-amber-600 dark:border-l-amber-400 bg-amber-50/75 dark:bg-amber-950/25 pl-[9px]`
                                : 'hover:bg-[#FAF9F6] dark:hover:bg-[#23211E]'
                            }`}
                          >
                            {/* Compact Order Number Badge */}
                            <span
                              className={`w-6 h-6 rounded-md font-sans tabular-nums text-[11px] font-semibold flex items-center justify-center shrink-0 transition-colors ${
                                isSelected
                                  ? accent.orderActive
                                  : lesson.completed
                                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                                    : accent.orderIdle
                              }`}
                            >
                              {orderLabel}
                            </span>

                            {/* Crisp Title + Single Calm Meta Line */}
                            <div className="min-w-0 flex-1">
                              <p
                                className={`text-[13px] leading-snug line-clamp-2 ${
                                  isSelected
                                    ? 'font-semibold text-[#1C1917] dark:text-[#F2EFE9]'
                                    : lesson.completed
                                      ? 'font-medium text-stone-500 dark:text-stone-400'
                                      : 'font-medium text-[#1C1917] dark:text-[#F2EFE9]'
                                }`}
                              >
                                {lesson.shortTitle}
                              </p>
                              <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C] tabular-nums flex flex-wrap items-center gap-x-1 gap-y-0.5 mt-0.5">
                                <span>{lesson.estimatedMinutes}p</span>
                                {lesson.kind === 'curriculum' &&
                                  (lesson.id === nextCppLessonId || lesson.id === nextMathLessonId) && (
                                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200 text-[10px] font-semibold">
                                    Nối tiếp →
                                  </span>
                                )}
                                {lp.totalExercises > 0 && (
                                  <>
                                    <span aria-hidden="true"> · </span>
                                    <span
                                      className={
                                        lp.passedCount >= lp.totalExercises
                                          ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                                          : lp.passedCount > 0
                                            ? accent.labelText
                                            : ''
                                      }
                                    >
                                      {lp.passedCount}/{lp.totalExercises} BT
                                    </span>
                                  </>
                                )}
                                {lp.percent > 0 && lp.percent < 100 && (
                                  <>
                                    <span aria-hidden="true"> · </span>
                                    <span className="font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                                      {lp.percent}%
                                    </span>
                                  </>
                                )}
                                {lesson.kind === 'imported' && lesson.chapterLabel && (
                                  <>
                                    <span aria-hidden="true"> · </span>
                                    <span className="text-teal-700 dark:text-teal-300">
                                      {lesson.chapterLabel}
                                    </span>
                                  </>
                                )}
                              </p>
                            </div>

                            {/* 1-Tap Completion Tick Button */}
                            <button
                              type="button"
                              tabIndex={isOpen ? 0 : -1}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleToggleReaderLessonComplete(lesson);
                              }}
                              aria-label={
                                lesson.completed
                                  ? `Bỏ đánh dấu hoàn thành ${lesson.title}`
                                  : `Đánh dấu hoàn thành ${lesson.title}`
                              }
                              title={lesson.completed ? 'Đã hoàn thành' : 'Đánh dấu hoàn thành'}
                              className={`w-6 h-6 rounded-md border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                                lesson.completed
                                  ? 'border-emerald-600 bg-emerald-600 text-white dark:border-emerald-500 dark:bg-emerald-500 dark:text-[#141312]'
                                  : 'border-[#D4CFC5] dark:border-[#44403B] bg-[#FAF9F6] dark:bg-[#141312] text-transparent hover:border-emerald-500 hover:text-emerald-600/60'
                              }`}
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}

          {/* Dedicated Pinned Chapter: Tổng hợp & Thi thử (Visible directly inside every subject's lessons list!) */}
          {showExamChapter && (
            <div className="rounded-xl border border-amber-300/90 dark:border-amber-700/70 overflow-hidden shadow-[0_1px_4px_rgba(180,83,9,0.06)]">
              <button
                type="button"
                onClick={toggleExamChapterOpen}
                aria-expanded={isExamChapterOpen}
                className={`w-full px-3 py-2.5 text-left flex items-center gap-2 transition-colors cursor-pointer ${
                  isExamChapterOpen
                    ? 'bg-amber-50/95 dark:bg-amber-950/40 border-b border-amber-200/80 dark:border-amber-800/60'
                    : 'bg-amber-50/55 dark:bg-amber-950/20 hover:bg-amber-50 dark:hover:bg-amber-950/35'
                }`}
              >
                <ChevronRight
                  className={`w-3.5 h-3.5 shrink-0 transition-transform duration-200 ease-out text-amber-800 dark:text-amber-300 ${
                    isExamChapterOpen ? 'rotate-90' : ''
                  }`}
                />
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12.5px] font-semibold leading-snug text-amber-950 dark:text-amber-200 truncate">
                      {examChapter.chapterTitle}
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-amber-200/75 dark:bg-amber-900/60 text-amber-950 dark:text-amber-100 text-[10px] font-semibold tabular-nums shrink-0 whitespace-nowrap">
                      {examChapter.chapterBadge}
                    </span>
                  </div>
                  <p className="text-[11px] text-amber-900/80 dark:text-amber-300/85 line-clamp-1">
                    {examChapter.helperText}
                  </p>
                </div>
              </button>

              <div
                aria-hidden={!isExamChapterOpen}
                className={`grid transition-[grid-template-rows,opacity] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  isExamChapterOpen
                    ? 'grid-rows-[1fr] opacity-100'
                    : 'grid-rows-[0fr] opacity-0 pointer-events-none'
                }`}
              >
                <div className="overflow-hidden">
                  <div className="divide-y divide-amber-100/80 dark:divide-amber-950/60 bg-[#FFFFFF] dark:bg-[#1C1B19]">
                    {filteredExamItems.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        tabIndex={isExamChapterOpen ? 0 : -1}
                        onClick={() => handleOpenExamChapterItem(item, isMobileDrawer)}
                        className="group w-full px-3 py-2.5 text-left flex items-center gap-2.5 hover:bg-amber-50/75 dark:hover:bg-amber-950/25 transition-colors cursor-pointer"
                      >
                        <span
                          className={`w-6 h-6 rounded-md text-[10px] font-bold flex items-center justify-center shrink-0 tabular-nums ${
                            item.kind === 'exam'
                              ? 'bg-amber-500 text-white dark:bg-amber-400 dark:text-[#141312]'
                              : item.kind === 'synthesis'
                                ? 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/70 dark:text-indigo-200'
                                : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-200'
                          }`}
                        >
                          {item.badge}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-[12.5px] font-semibold leading-snug text-[#1C1917] dark:text-[#F2EFE9] line-clamp-2 group-hover:text-amber-900 dark:group-hover:text-amber-200">
                            {item.title}
                          </p>
                          <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C] line-clamp-1 mt-0.5">
                            {item.subtitle}
                          </p>
                        </div>
                        <ArrowRight className="w-3.5 h-3.5 text-amber-700/70 dark:text-amber-300/70 shrink-0 group-hover:translate-x-0.5 transition-transform" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    );

    const isCppSubject =
      activeSubject.curriculumTrackId === 'cpp' ||
      activeSubject.code.trim().toUpperCase() === 'CS101';

    const isToeicSubject =
      activeSubject.curriculumTrackId === 'toeic' ||
      activeSubject.code.trim().toUpperCase().includes('TOEIC');

    const isCalculusSubject =
      activeSubject.curriculumTrackId === 'calculus' ||
      activeSubject.code.trim().toUpperCase() === 'MATH101';

    const isDiscreteSubject =
      activeSubject.curriculumTrackId === 'discrete' ||
      activeSubject.code.trim().toUpperCase() === 'MATH201';

    const detailGoalSnapshot =
      subjectGoalMap[activeSubject.id] ??
      computeSubjectGoalSnapshot(activeSubject, {
        completedCurriculumIds,
        lessonProgressMap,
        importedLessons,
        cppSolvedIds,
      });

    const detailMasteryPercent = (() => {
      if (curriculumLessons.length === 0) return progress.percent;
      let independent = 0;
      let total = 0;
      for (const lesson of curriculumLessons) {
        const exIds = lesson.exercises.map((e) => e.id);
        total += exIds.length;
        independent += computeMasteryRatioForIds(lesson.id, exIds, progressV3.mastery).independentCount;
      }
      return total > 0 ? Math.round((independent / total) * 100) : progress.percent;
    })();

    const lessonInlineCodeStyle: 'auto' | 'prose' =
      activeSubject.curriculumTrackId === 'toeic' ||
      activeSubject.domain === 'language' ||
      activeSubject.domain === 'reading'
        ? 'prose'
        : 'auto';

    const SUB_TABS: Array<{ id: SubjectDetailSubTab; label: string; count?: number; highlight?: boolean }> = [
      { id: 'lessons', label: 'Giáo trình', count: totalLessonsCount },
      ...(isCppSubject
        ? [
            {
              id: 'cpp_arena' as const,
              label: '💻 4 Đề C++ & Arena',
              count: CPP_ARENA_PROBLEMS.length,
              highlight: true,
            },
          ]
        : []),
      ...(isToeicSubject
        ? [
            {
              id: 'toeic_studio' as const,
              label: '🎧 4 Đề TOEIC & Studio',
              count: 4,
              highlight: true,
            },
          ]
        : []),
      ...(isCalculusSubject
        ? [
            {
              id: 'math_studio' as const,
              label: '📐 Đề thi K26 (4 đề) & Math Lab',
              highlight: true,
            },
          ]
        : []),
      ...(isDiscreteSubject
        ? [
            {
              id: 'discrete_studio' as const,
              label: '🕸️ Đề thi K26 (4 đề) & Phòng Lab',
              highlight: true,
            },
          ]
        : []),
      { id: 'notes', label: 'Ghi chú', count: subjNotes.length },
      { id: 'library', label: 'Tài liệu', count: subjLib.length },
      { id: 'practice', label: 'Thẻ & Quiz', count: subjDecks.length + subjQuizzes.length },
      { id: 'tasks', label: 'Nhiệm vụ & Thi', count: openTasksCount + subjExams.length },
      { id: 'cheatsheet', label: 'Công thức' },
    ];

    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-6 sm:py-9 space-y-6">
        {/* Top Breadcrumb + Primary Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setActiveSubjectId(null);
              setActiveCodeExercise(null);
            }}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Tất cả giáo trình</span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            {onOpenStudyPackImporter && (
              <button
                type="button"
                onClick={() => onOpenStudyPackImporter(activeSubject.id)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-indigo-400/80 dark:border-indigo-700/70 bg-indigo-50/90 dark:bg-indigo-950/40 text-xs font-semibold text-indigo-900 dark:text-indigo-200 hover:bg-indigo-100/90 dark:hover:bg-indigo-950/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FileUp className="w-3.5 h-3.5" />
                <span className="sm:hidden">📄 Nhập PDF → Bài học AI</span>
                <span className="hidden sm:inline">📄 Nhập PDF / Đề cương → Tạo bài học AI</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => openEditModal(activeSubject)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Sửa môn</span>
            </button>

            <button
              type="button"
              onClick={() =>
                onAskTutorAboutSubject(
                  activeSubject,
                  `Chào ${emLower}, ${anhLower} đang ôn môn **${activeSubject.name} (${activeSubject.code})** (tiến độ ${progress.done}/${progress.total} bài). ${em} gợi ý giúp ${anhLower} trọng tâm cần ưu tiên và kiểm tra nhanh 2 câu hỏi cốt lõi nhé ✨`
                )
              }
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-400 dark:text-amber-600" />
              <span>Hỏi {em} về môn này</span>
            </button>
          </div>
        </div>

        {/* Subject Identity & Progress Header */}
        <section className="rounded-2xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] overflow-hidden">
          <div className={`h-1 w-full ${color.topBar}`} />
          <div className="p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="flex items-start gap-4 min-w-0">
              <div
                className={`w-12 h-12 rounded-xl border flex items-center justify-center text-xl shrink-0 ${color.iconBox}`}
              >
                {activeSubject.icon}
              </div>
              <div className="min-w-0 space-y-1.5">
                <p className="text-xs font-sans tabular-nums text-stone-600 dark:text-stone-300">
                  {activeSubject.code} · {activeSubject.credits} tín chỉ · Mục tiêu {activeSubject.targetGrade} · {DOMAIN_MAP[activeSubject.domain].shortLabel}
                </p>
                <h1 className="text-lg sm:text-xl font-editorial font-semibold tracking-tight text-[#1C1917] dark:text-[#F2EFE9] leading-snug">
                  {activeSubject.name}
                </h1>
                <p className="text-xs sm:text-sm leading-relaxed text-stone-600 dark:text-stone-300 max-w-2xl">
                  {activeSubject.instructorOrDesc}
                </p>
              </div>
            </div>

            <div className="lg:w-72 shrink-0 space-y-2.5 lg:pl-6 lg:border-l lg:border-[#EFECE6] dark:lg:border-[#262422]">
              {(() => {
                const detailGoal =
                  subjectGoalMap[activeSubject.id] ??
                  computeSubjectGoalSnapshot(activeSubject, {
                    completedCurriculumIds,
                    lessonProgressMap,
                    importedLessons,
                    cppSolvedIds,
                  });
                return (
                  <>
                    <div className="flex items-center justify-between text-xs gap-2">
                      <span className="text-stone-600 dark:text-stone-300 truncate">
                        {detailGoal.isAwaitingCurriculum ? 'Trạng thái lộ trình' : detailGoal.shortGoalLabel}
                      </span>
                      <span className="font-sans tabular-nums font-semibold text-[#1C1917] dark:text-[#F2EFE9] shrink-0">
                        {detailGoal.isAwaitingCurriculum
                          ? 'Chờ cập nhật'
                          : detailGoal.isToeic && detailGoal.toeicScoreLabel
                            ? `${detailGoal.toeicScoreLabel} · ${detailGoal.overallPercent}%`
                            : `${detailGoal.overallPercent}%`}
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[#EFECE6] dark:bg-[#2A2825] overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${color.topBar}`}
                        style={{ width: `${detailGoal.overallPercent}%` }}
                      />
                    </div>
                  </>
                );
              })()}
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 pt-0.5 text-[11px] font-medium tabular-nums text-[#6B655E] dark:text-[#9B958C]">
                <span>{subjNotes.length} ghi chú</span>
                <span aria-hidden="true">·</span>
                <span
                  className={
                    dueCardsInSubject > 0 ? 'text-amber-700 dark:text-amber-400 font-semibold' : ''
                  }
                >
                  {dueCardsInSubject} thẻ ôn
                </span>
                <span aria-hidden="true">·</span>
                <span>{openTasksCount} việc mở</span>
              </div>
            </div>
          </div>
        </section>

        {/* Final Goal Mastery Progress Roadmap Card (100% Real Data) */}
        <SubjectGoalRoadmapCard
          snapshot={
            subjectGoalMap[activeSubject.id] ??
            computeSubjectGoalSnapshot(activeSubject, {
              completedCurriculumIds,
              lessonProgressMap,
              importedLessons,
              cppSolvedIds,
            })
          }
          userName={anh}
          onJumpToNextStep={handleJumpToGoalNextStep}
          onOpenStudyPackImporter={
            onOpenStudyPackImporter ? () => onOpenStudyPackImporter(activeSubject.id) : undefined
          }
          onOpenCppArena={isCppSubject ? () => setSubTab('cpp_arena') : undefined}
          onOpenMathStudio={isCalculusSubject ? () => setSubTab('math_studio') : undefined}
          onOpenDiscreteStudio={isDiscreteSubject ? () => setSubTab('discrete_studio') : undefined}
        />

        <LearningProgressHubCard
          onAskMistake={askAboutMistake}
          compact
          completionPercent={detailGoalSnapshot.overallPercent}
          masteryPercent={detailMasteryPercent}
          subjectLabel={activeSubject.code}
          onResumeLesson={handleResumeV3Lesson}
          onPushMistakesToSm2={pushV3MistakesToSm2}
        />

        {/* 6 Crisp Segmented Pill Sub-Tabs (Balanced Single Row at 1280x800) */}
        <div
          role="tablist"
          aria-label="Phân mục môn học"
          className="w-full p-1.5 rounded-2xl lg:rounded-full bg-[#F2EFE9] dark:bg-[#1E1C19] border border-[#E6E2DA] dark:border-[#2D2B28] grid grid-cols-2 sm:grid-cols-3 lg:flex lg:items-center gap-1"
        >
          {SUB_TABS.map((t) => {
            const active = subTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  if (t.id === 'toeic_studio') setStudioEntry('learn');
                  setSubTab(t.id);
                }}
                className={`${t.highlight ? 'col-span-2 sm:col-span-1 ' : ''}min-w-0 max-w-full lg:flex-auto inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl lg:rounded-full text-xs font-medium text-center leading-tight transition-all duration-150 lg:whitespace-nowrap lg:shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1C1917]/30 dark:focus-visible:ring-[#F2EFE9]/30 ${
                  active
                    ? 'bg-[#FFFFFF] dark:bg-[#2C2A26] text-[#1C1917] dark:text-[#F2EFE9] shadow-[0_1px_2px_rgba(28,25,23,0.08)] ring-1 ring-[#E6E2DA]/80 dark:ring-[#3A3732]'
                    : t.highlight
                      ? 'text-emerald-800 dark:text-emerald-300 bg-emerald-50/70 dark:bg-emerald-950/30 hover:bg-emerald-100/80 dark:hover:bg-emerald-950/50'
                      : 'text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] hover:bg-[#FAF9F6]/60 dark:hover:bg-[#262420]/60'
                }`}
              >
                <span>{t.label}</span>
                {typeof t.count === 'number' && (
                  <span
                    className={`inline-flex items-center justify-center min-w-[1.25rem] h-[18px] px-1.5 rounded-full font-sans tabular-nums text-[10px] font-semibold leading-none transition-colors ${
                      active
                        ? 'bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312]'
                        : t.highlight
                          ? 'bg-emerald-700 text-white dark:bg-emerald-400 dark:text-[#141312]'
                          : 'bg-[#E5E1D8] dark:bg-[#2A2824] text-[#6B655E] dark:text-[#A8A29E]'
                    }`}
                  >
                    {t.highlight ? `${t.count}+` : t.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {(subTab === 'cpp_arena' || subTab === 'toeic_studio' || subTab === 'math_studio' || subTab === 'discrete_studio') && (
          <div id="subject-practice-start" className="scroll-mt-6" />
        )}
        {/* SUB-TAB EXTRA FOR CS101: Phòng luyện Code C++ Chuyên Sâu */}
        {subTab === 'cpp_arena' && isCppSubject && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setCppArenaMode('arena')}
                className={`px-3.5 py-2 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${
                  cppArenaMode === 'arena'
                    ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200'
                    : 'border-[#E6E2DA] dark:border-[#2D2B28] text-[#6B655E] dark:text-[#9B958C]'
                }`}
              >
                💻 Phòng luyện 70 bài gốc (Arena)
              </button>
              <button
                type="button"
                onClick={() => setCppArenaMode('bridge')}
                className={`px-3.5 py-2 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${
                  cppArenaMode === 'bridge'
                    ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-900 dark:text-indigo-200'
                    : 'border-[#E6E2DA] dark:border-[#2D2B28] text-[#6B655E] dark:text-[#9B958C]'
                }`}
              >
                🎯 Đề thi C++ (4 đề Mảng) &amp; Cầu nối N01–N20
              </button>
            </div>
            {cppArenaMode === 'bridge' ? (
              <React.Suspense
                fallback={
                  <div className="p-6 rounded-2xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-xs text-[#6B655E]">
                    Đang mở bộ cầu nối N01–N20 &amp; đề luyện 60p...
                  </div>
                }
              >
                <CppSemesterBridgePanel
                  initialProblemId={pendingBridgeProblemId}
                  onConsumeInitialProblemId={() => setPendingBridgeProblemId(null)}
                  initialMode={pendingCppExamMode}
                  initialExamSetId={pendingCppExamSetId}
                  onConsumeInitialExam={() => {
                    setPendingCppExamMode(null);
                    setPendingCppExamSetId(null);
                  }}
                  onAskTutor={(prompt) => onAskTutorAboutSubject(activeSubject, prompt)}
                  onSaveMistake={
                    onSaveMistakesAndCreateFlashcards
                      ? (item) => {
                          onSaveMistakesAndCreateFlashcards([item]);
                        }
                      : undefined
                  }
                />
              </React.Suspense>
            ) : (
              <CppPracticeArena
                userName={anh}
                companionName={em}
                initialTarget={pendingCppTarget}
                onConsumeInitialTarget={() => setPendingCppTarget(null)}
                onAskTutorAboutProblem={(prompt) => onAskTutorAboutSubject(activeSubject, prompt)}
                onSaveMistake={
                  onSaveMistakesAndCreateFlashcards
                    ? (item) => {
                        onSaveMistakesAndCreateFlashcards([item]);
                      }
                    : undefined
                }
                onOpenMistakes={onOpenMistakes}
              />
            )}
          </div>
        )}

        {/* SUB-TAB EXTRA FOR TOEIC: Listening Studio, Dictation & Mini-Test 25 phút */}
        {subTab === 'toeic_studio' && isToeicSubject && (
          <React.Suspense
            fallback={
              <div className="p-6 rounded-2xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-xs text-[#6B655E] dark:text-[#9B958C]">
                Đang mở TOEIC Listening Studio &amp; Mini-Test...
              </div>
            }
          >
            <ToeicListeningStudio
              initialTab={studioEntry}
              initialTabRequestKey={studioTabRequestKey}
              initialTestId={pendingToeicTestId}
              onConsumeInitialTestId={() => setPendingToeicTestId(null)}
              onAskTutor={(prompt) => onAskTutorAboutSubject(activeSubject, prompt)}
              onPushVocabToSm2={pushToeicVocabToSm2}
              onPushVocabPackToSm2={pushToeicVocabPackToSm2}
            />
          </React.Suspense>
        )}

        {/* SUB-TAB EXTRA FOR MATH101: Math Lab 2D & Đề mẫu K26-001 */}
        {subTab === 'math_studio' && isCalculusSubject && (
          <React.Suspense
            fallback={
              <div className="p-6 rounded-2xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-xs text-[#6B655E]">
                Đang mở Math Lab 2D &amp; Đề mẫu K26-001...
              </div>
            }
          >
            <MathCalculusStudio
              initialTab={pendingMathTab}
              initialExamPackId={pendingMathExamId}
              onConsumeInitialTarget={() => {
                setPendingMathTab(null);
                setPendingMathExamId(null);
              }}
              onAskTutor={(prompt) => onAskTutorAboutSubject(activeSubject, prompt)}
              onPushFormulaToSm2={onAddFlashcardsDirect ? pushMathFormulaToSm2 : undefined}
              onSaveMistake={
                onSaveMistakesAndCreateFlashcards
                  ? (item) => {
                      onSaveMistakesAndCreateFlashcards([item]);
                    }
                  : undefined
              }
            />
          </React.Suspense>
        )}

        {/* SUB-TAB EXTRA FOR MATH201: Logic, Đếm & Graph Lab */}
        {subTab === 'discrete_studio' && isDiscreteSubject && (
          <React.Suspense
            fallback={
              <div className="p-6 rounded-2xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-xs text-[#6B655E]">
                Đang mở Logic, Đếm &amp; Graph Lab...
              </div>
            }
          >
            <DiscreteMathStudio
              initialTab={pendingDiscreteTab}
              initialExamId={pendingDiscreteExamId}
              onConsumeInitialTarget={() => {
                setPendingDiscreteTab(null);
                setPendingDiscreteExamId(null);
              }}
              onAskTutor={(prompt) => onAskTutorAboutSubject(activeSubject, prompt)}
              onSaveMistake={
                onSaveMistakesAndCreateFlashcards
                  ? (item) => {
                      onSaveMistakesAndCreateFlashcards([item]);
                    }
                  : undefined
              }
            />
          </React.Suspense>
        )}

        {/* SUB-TAB 1: Giáo trình — Interactive 2-Column Course Reader */}
        {subTab === 'lessons' && (
          <div className="space-y-5">
            {/* Top Utility Strip */}
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <p className="text-xs text-[#6B655E] dark:text-[#9B958C]">
                Trình đọc giáo trình tương tác · Chọn bài bên trái để học từng khối lý thuyết, sơ đồ, ví dụ & bài tập.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const firstExamItem =
                      examChapter.items.find((i) => i.kind === 'exam') ||
                      examChapter.items[0];
                    if (firstExamItem) handleOpenExamChapterItem(firstExamItem, false);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-amber-400/90 dark:border-amber-700/80 bg-amber-50 dark:bg-amber-950/40 text-xs font-semibold text-amber-950 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-950/60 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                >
                  <Target className="w-3.5 h-3.5" />
                  <span>
                    {examChapter.examCount > 0
                      ? `Tổng hợp & Thi thử (${examChapter.examCount} đề)`
                      : 'Tổng hợp & Ôn tập'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={toggleDesktopRoadmapCollapsed}
                  aria-pressed={desktopRoadmapCollapsed}
                  title="Đóng/mở danh sách bài học để phần lý thuyết và bài tập rộng tối đa (Alt+B)"
                  className={`hidden lg:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    desktopRoadmapCollapsed
                      ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF9F6] dark:border-[#F2EFE9] dark:bg-[#F2EFE9] dark:text-[#141312]'
                      : 'border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F5F3EE] dark:hover:bg-[#24221F]'
                  }`}
                >
                  {desktopRoadmapCollapsed ? (
                    <>
                      <PanelLeftOpen className="w-3.5 h-3.5" />
                      <span>Mở danh sách bài</span>
                    </>
                  ) : (
                    <>
                      <PanelLeftClose className="w-3.5 h-3.5" />
                      <span>Đóng bài học (Đọc rộng)</span>
                    </>
                  )}
                </button>
                {isCppSubject && (
                  <>
                    <div className="inline-flex rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#F2EFE9] dark:bg-[#141312] p-0.5 text-[11px] font-medium">
                      <button
                        type="button"
                        onClick={() => {
                          setCppRoadmapMode('semester');
                          saveCppRoadmapMode('semester');
                        }}
                        className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors ${
                          cppRoadmapMode === 'semester'
                            ? 'bg-[#FFFFFF] dark:bg-[#2C2A26] text-[#1C1917] dark:text-[#F2EFE9] shadow-sm font-semibold'
                            : 'text-[#6B655E] dark:text-[#9B958C]'
                        }`}
                      >
                        🎯 Ôn học kỳ
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setCppRoadmapMode('all');
                          saveCppRoadmapMode('all');
                        }}
                        className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors ${
                          cppRoadmapMode === 'all'
                            ? 'bg-[#FFFFFF] dark:bg-[#2C2A26] text-[#1C1917] dark:text-[#F2EFE9] shadow-sm font-semibold'
                            : 'text-[#6B655E] dark:text-[#9B958C]'
                        }`}
                      >
                        Toàn bộ CS101
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => setCppMapOpen((v) => !v)}
                      aria-pressed={cppMapOpen}
                      className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                        cppMapOpen
                          ? 'border-indigo-600 bg-indigo-600 text-white dark:border-indigo-500 dark:bg-indigo-500'
                          : 'border-indigo-300/80 dark:border-indigo-800/70 bg-indigo-50/75 dark:bg-indigo-950/30 text-indigo-900 dark:text-indigo-200 hover:bg-indigo-100/80 dark:hover:bg-indigo-950/50'
                      }`}
                    >
                      <GitBranch className="w-3.5 h-3.5" />
                      <span className="sm:hidden">Bản đồ 22 bài</span>
                      <span className="hidden sm:inline">Bản đồ liên kết 22 bài</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSubTab('cpp_arena')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-emerald-400/80 dark:border-emerald-700/70 bg-emerald-50/85 dark:bg-emerald-950/35 text-emerald-900 dark:text-emerald-200 hover:bg-emerald-100/90 dark:hover:bg-emerald-950/55 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                    >
                      <Code2 className="w-3.5 h-3.5" />
                      <span className="sm:hidden">Phòng luyện C++ ({CPP_ARENA_PROBLEMS.length})</span>
                      <span className="hidden sm:inline">
                        Phòng luyện C++ ({CPP_ARENA_PROBLEMS.length} bài &amp; AI vô hạn)
                      </span>
                    </button>
                  </>
                )}
                {(isCalculusSubject || isDiscreteSubject) && (
                  <button
                    type="button"
                    onClick={() => setMathMapOpen((v) => !v)}
                    aria-pressed={mathMapOpen}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      mathMapOpen
                        ? 'border-violet-600 bg-violet-600 text-white dark:border-violet-500 dark:bg-violet-500'
                        : 'border-violet-300/80 dark:border-violet-800/70 bg-violet-50/75 dark:bg-violet-950/30 text-violet-900 dark:text-violet-200 hover:bg-violet-100/80 dark:hover:bg-violet-950/50'
                    }`}
                  >
                    <GitBranch className="w-3.5 h-3.5" />
                    <span className="sm:hidden">
                      {isDiscreteSubject ? 'Bản đồ 12 bài' : 'Bản đồ 17 bài'}
                    </span>
                    <span className="hidden sm:inline">
                      {isDiscreteSubject ? 'Bản đồ liên kết 12 bài' : 'Bản đồ liên kết 17 bài'}
                    </span>
                  </button>
                )}
                {activeSubject.domain === 'it' && (
                  <button
                    type="button"
                    onClick={() => setAlgoVisualizerOpen((v) => !v)}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      algoVisualizerOpen
                        ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF9F6] dark:border-[#F2EFE9] dark:bg-[#F2EFE9] dark:text-[#141312]'
                        : 'border-amber-300/80 dark:border-amber-800/60 bg-amber-50/70 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200 hover:bg-amber-100/80 dark:hover:bg-amber-900/40'
                    }`}
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>{algoVisualizerOpen ? 'Ẩn mô phỏng thuật toán' : 'Mô phỏng Thuật toán'}</span>
                  </button>
                )}
                {onOpenStudyPackImporter && (
                  <button
                    type="button"
                    onClick={() => onOpenStudyPackImporter(activeSubject.id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-indigo-400/80 dark:border-indigo-700/70 bg-indigo-50/90 dark:bg-indigo-950/35 text-indigo-900 dark:text-indigo-200 hover:bg-indigo-100/90 dark:hover:bg-indigo-950/55 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                  >
                    <FileUp className="w-3.5 h-3.5" />
                    <span>Nhập PDF / Đề cương AI</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setCustomLessonFormOpen((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F5F3EE] dark:hover:bg-[#24221F] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Thêm bài học / chương</span>
                </button>
              </div>
            </div>

            {algoVisualizerOpen && (
              <AlgorithmVisualizer
                initialAlgo={
                  activeSubject.curriculumTrackId === 'discrete'
                    ? 'bfs'
                    : activeSubject.curriculumTrackId === 'cpp'
                      ? 'quick-sort'
                      : 'binary-search'
                }
              />
            )}

            {customLessonFormOpen && (
              <form
                onSubmit={handleAddCustomLesson}
                className="p-4 sm:p-5 rounded-2xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] space-y-3"
              >
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <input
                    type="text"
                    required
                    value={clTitle}
                    onChange={(e) => setClTitle(e.target.value)}
                    placeholder="Tên bài học / chương (VD: Chương 3 · Cây nhị phân)"
                    className="sm:col-span-3 px-3 py-2 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9]"
                  />
                  <input
                    type="number"
                    min={5}
                    max={240}
                    value={clMinutes}
                    onChange={(e) => setClMinutes(Number(e.target.value) || 25)}
                    placeholder="Phút"
                    className="px-3 py-2 text-xs font-sans tabular-nums rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9]"
                  />
                </div>
                <input
                  type="text"
                  value={clSummary}
                  onChange={(e) => setClSummary(e.target.value)}
                  placeholder="Tóm tắt ngắn mục tiêu bài học..."
                  className="w-full px-3 py-2 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9]"
                />
                <textarea
                  rows={4}
                  value={clContent}
                  onChange={(e) => setClContent(e.target.value)}
                  placeholder="Nội dung lý thuyết Markdown & KaTeX (tùy chọn)..."
                  className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9]"
                />
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    className="px-3.5 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium cursor-pointer"
                  >
                    Lưu bài học
                  </button>
                  <button
                    type="button"
                    onClick={() => setCustomLessonFormOpen(false)}
                    className="px-3 py-2 text-xs text-[#6B655E] cursor-pointer"
                  >
                    Hủy
                  </button>
                </div>
              </form>
            )}

            {totalLessonsCount === 0 || !activeLesson ? (
              (() => {
                const isOpenMathSubject = false;
                return (
                  <div className="p-8 sm:p-10 rounded-2xl border border-dashed border-[#D8D3C8] dark:border-[#34322E] bg-[#FAF9F6]/60 dark:bg-[#181715]/60 text-center space-y-4">
                    <div className="w-11 h-11 mx-auto rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/60 flex items-center justify-center text-lg">
                      {activeSubject.icon}
                    </div>
                    <div className="space-y-1.5 max-w-xl mx-auto">
                      <h3 className="text-base font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                        {isOpenMathSubject
                          ? `${activeSubject.code} · Sẵn sàng nạp tài liệu Toán của ${anhLower}`
                          : `${activeSubject.name} chưa có bài học nào`}
                      </h3>
                      <p className="text-sm text-[#6B655E] dark:text-[#9B958C] leading-relaxed">
                        {isOpenMathSubject ? (
                          <>
                            Môn{' '}
                            <span className="font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                              {activeSubject.name}
                            </span>{' '}
                            đang được để mở 0 bài mặc định để {anhLower} chủ động nạp đúng slide,
                            giáo trình hoặc đề cương trên lớp. Khi sẵn sàng, bấm{' '}
                            <span className="font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                              📄 Nhập PDF / Đề cương AI
                            </span>{' '}
                            để tự động dựng trọn bộ Bài học KaTeX + Sơ đồ tư duy + Flashcard SM-2 +
                            Quiz.
                          </>
                        ) : (
                          <>
                            Môn{' '}
                            <span className="font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                              {activeSubject.name}
                            </span>{' '}
                            chưa có bài học nào trong giáo trình. {anh} có thể nhập trực tiếp PDF /
                            Slide / Ảnh chụp / Đề cương để AI tự tạo trọn bộ Bài học KaTeX + Sơ đồ
                            tư duy + Thẻ nhớ SM-2 + Quiz trong 1 bước.
                          </>
                        )}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                      {onOpenStudyPackImporter && (
                        <button
                          type="button"
                          onClick={() => onOpenStudyPackImporter(activeSubject.id)}
                          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 dark:bg-indigo-500 dark:text-white dark:hover:bg-indigo-400 text-xs font-semibold cursor-pointer transition-colors"
                        >
                          <FileUp className="w-3.5 h-3.5" />
                          <span>📄 Nhập PDF / Đề cương AI</span>
                        </button>
                      )}
                      {isOpenMathSubject && onOpenMath3DStudio && (
                        <button
                          type="button"
                          onClick={() =>
                            onOpenMath3DStudio(
                              `Minh họa 3D cho môn ${activeSubject.name} (${activeSubject.code})`
                            )
                          }
                          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-indigo-400/80 dark:border-indigo-700/70 bg-indigo-50/90 dark:bg-indigo-950/35 text-indigo-900 dark:text-indigo-200 hover:bg-indigo-100 text-xs font-semibold cursor-pointer transition-colors"
                        >
                          <Box className="w-3.5 h-3.5" />
                          <span>🧊 Mở Xưởng AI 3D Toán</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setCustomLessonFormOpen(true)}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F5F3EE] dark:hover:bg-[#24221F] text-xs font-medium cursor-pointer transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Tự soạn bài học thủ công</span>
                      </button>
                    </div>
                  </div>
                );
              })()
            ) : needCppGraph && cppMapOpen ? (
              <React.Suspense
                fallback={
                  <div className="p-6 rounded-2xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-xs text-[#6B655E] dark:text-[#9B958C]">
                    Đang mở bản đồ liên kết 22 bài C++ (ScholarRank)...
                  </div>
                }
              >
                {cppGraph ? (
                  <CppLessonGraphPanel
                    lessons={readerLessons
                      .filter((l) => l.kind === 'curriculum')
                      .map((l) => ({
                        id: l.id,
                        order: l.order,
                        title: l.title,
                        shortTitle: l.shortTitle,
                        chapterId: l.chapterId,
                        chapterTitle: l.chapterTitle,
                        completed: l.completed,
                      }))}
                    activeLessonId={activeLesson?.id ?? null}
                    onJumpToLesson={jumpCppLesson}
                    onClose={() => setCppMapOpen(false)}
                  />
                ) : cppGraphFailed ? (
                  <div className="p-6 rounded-2xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] flex flex-wrap items-center justify-between gap-3 text-xs text-[#6B655E] dark:text-[#9B958C]">
                    <span>Chưa tải được bản đồ liên kết C++. {anh} thử tải lại nhé.</span>
                    <button
                      type="button"
                      onClick={() => setCppGraphRetry((v) => v + 1)}
                      className="px-3 py-1.5 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] font-semibold cursor-pointer"
                    >
                      Thử lại
                    </button>
                  </div>
                ) : (
                  <div className="p-6 rounded-2xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-xs text-[#6B655E] dark:text-[#9B958C]">
                    Đang tải dữ liệu liên kết 22 bài C++...
                  </div>
                )}
              </React.Suspense>
            ) : mathGraphTrack && mathMapOpen ? (
              <React.Suspense
                fallback={
                  <div className="p-6 rounded-2xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-xs text-[#6B655E] dark:text-[#9B958C]">
                    Đang mở bản đồ liên kết môn Toán...
                  </div>
                }
              >
                {activeMathGraph ? (
                  <MathLessonGraphPanel
                    trackId={mathGraphTrack}
                    lessons={readerLessons
                      .filter((l) => l.kind === 'curriculum')
                      .map((l) => ({
                        id: l.id,
                        order: l.order,
                        title: l.title,
                        shortTitle: l.shortTitle,
                        chapterId: l.chapterId,
                        chapterTitle: l.chapterTitle,
                        completed: l.completed,
                        isSelfStudy: l.isSelfStudy,
                      }))}
                    activeLessonId={activeLesson?.id ?? null}
                    onJumpToLesson={jumpMathLesson}
                    onClose={() => setMathMapOpen(false)}
                  />
                ) : mathGraphFailed ? (
                  <div className="p-6 rounded-2xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] flex flex-wrap items-center justify-between gap-3 text-xs text-[#6B655E] dark:text-[#9B958C]">
                    <span>Chưa tải được bản đồ liên kết. {anh} thử tải lại nhé.</span>
                    <button
                      type="button"
                      onClick={() => setMathGraphRetry((v) => v + 1)}
                      className="px-3 py-1.5 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] font-semibold cursor-pointer"
                    >
                      Thử lại
                    </button>
                  </div>
                ) : (
                  <div className="p-6 rounded-2xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-xs text-[#6B655E] dark:text-[#9B958C]">
                    Đang tải dữ liệu liên kết môn Toán...
                  </div>
                )}
              </React.Suspense>
            ) : (
              <div className="space-y-4">
                {/* MOBILE / TABLET COMPACT LESSON SELECTOR BAR (< lg) */}
                <div className="lg:hidden space-y-3">
                  <div className="p-3.5 rounded-2xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] flex items-center justify-between gap-2.5">
                    <button
                      type="button"
                      onClick={() => setMobileRoadmapOpen((v) => !v)}
                      className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
                    >
                      <span
                        className={`w-9 h-9 rounded-xl font-sans tabular-nums text-xs font-semibold flex items-center justify-center shrink-0 ${
                          (CHAPTER_ACCENT_STYLES[activeLesson.chapterAccent] || CHAPTER_ACCENT_STYLES.indigo).orderActive
                        }`}
                      >
                        {String(activeLesson.order).padStart(2, '0')}
                      </span>
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <p className="text-xs font-medium text-[#6B655E] dark:text-[#9B958C] truncate">
                          {activeLesson.chapterTitle} · {progress.done}/{progress.total} ({progress.percent}%)
                        </p>
                        <p className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9] truncate">
                          {activeLesson.shortTitle}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] shrink-0">
                        <span>Mục lục</span>
                        {mobileRoadmapOpen ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                      </span>
                    </button>

                    <div className="flex items-center gap-1.5 shrink-0 pl-2 border-l border-[#EFECE6] dark:border-[#262422]">
                      <button
                        type="button"
                        disabled={!prevLesson}
                        onClick={() => prevLesson && handleSelectLesson(prevLesson.id, false)}
                        aria-label="Bài trước"
                        className="p-2.5 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] text-[#1C1917] dark:text-[#F2EFE9] disabled:opacity-35 cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        disabled={!nextLesson}
                        onClick={() => nextLesson && handleSelectLesson(nextLesson.id, false)}
                        aria-label="Bài tiếp theo"
                        className="p-2.5 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] text-[#1C1917] dark:text-[#F2EFE9] disabled:opacity-35 cursor-pointer"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div
                    aria-hidden={!mobileRoadmapOpen}
                    className={`grid transition-[grid-template-rows,opacity] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      mobileRoadmapOpen
                        ? 'grid-rows-[1fr] opacity-100'
                        : 'grid-rows-[0fr] opacity-0 pointer-events-none'
                    }`}
                  >
                    <div className="overflow-hidden">{renderRoadmapPanel(true)}</div>
                  </div>
                </div>

                {/* DESKTOP COLLAPSED FOCUS BAR (when lesson roadmap is closed — balanced reading width) */}
                {desktopRoadmapCollapsed && (
                  <div className="hidden lg:flex items-center justify-between gap-3 px-4 py-2.5 rounded-2xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF]/95 dark:bg-[#1C1B19]/95 backdrop-blur-sm shadow-[0_1px_3px_rgba(28,25,23,0.04)] sticky top-3 z-20 lg:max-w-[880px] lg:mx-auto">
                    <div className="flex items-center gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={toggleDesktopRoadmapCollapsed}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-semibold hover:opacity-90 shrink-0 cursor-pointer transition-opacity"
                        title="Mở lại danh sách bài học (Alt+B)"
                      >
                        <PanelLeftOpen className="w-3.5 h-3.5" />
                        <span>Mở danh sách bài</span>
                      </button>
                      <span
                        className={`w-7 h-7 rounded-lg font-sans tabular-nums text-[11px] font-semibold flex items-center justify-center shrink-0 ${
                          (CHAPTER_ACCENT_STYLES[activeLesson.chapterAccent] || CHAPTER_ACCENT_STYLES.indigo).orderActive
                        }`}
                      >
                        {String(activeLesson.order).padStart(2, '0')}
                      </span>
                      <div className="min-w-0">
                        <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C] truncate">
                          Chế độ đọc tập trung rộng · {activeLesson.chapterTitle} ({progress.done}/{progress.total} bài · {progress.percent}%)
                        </p>
                        <p className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9] truncate">
                          {activeLesson.shortTitle}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => scrollToElementId(`lesson-theory-${activeLesson.id}`)}
                        className="px-2.5 py-1.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F0EDE6] dark:hover:bg-[#24221F] cursor-pointer"
                      >
                        Lý thuyết
                      </button>
                      {activeLesson.workedExamples && activeLesson.workedExamples.length > 0 && (
                        <button
                          type="button"
                          onClick={() => scrollToElementId(`lesson-examples-${activeLesson.id}`)}
                          className="px-2.5 py-1.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F0EDE6] dark:hover:bg-[#24221F] cursor-pointer"
                        >
                          Ví dụ
                        </button>
                      )}
                      {activeLesson.exercises && activeLesson.exercises.length > 0 && (
                        <button
                          type="button"
                          onClick={() => scrollToElementId(`lesson-exercises-${activeLesson.id}`)}
                          className="px-2.5 py-1.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F0EDE6] dark:hover:bg-[#24221F] cursor-pointer"
                        >
                          Bài tập
                        </button>
                      )}
                      <div className="flex items-center gap-1 pl-2 ml-1 border-l border-[#EFECE6] dark:border-[#262422]">
                        <button
                          type="button"
                          disabled={!prevLesson}
                          onClick={() => prevLesson && handleSelectLesson(prevLesson.id, false)}
                          aria-label="Bài trước"
                          title="Bài trước"
                          className="p-1.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F5F3EE] dark:hover:bg-[#24221F] disabled:opacity-35 cursor-pointer"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          disabled={!nextLesson}
                          onClick={() => nextLesson && handleSelectLesson(nextLesson.id, false)}
                          aria-label="Bài tiếp theo"
                          title="Bài tiếp theo"
                          className="p-1.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F5F3EE] dark:hover:bg-[#24221F] disabled:opacity-35 cursor-pointer"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* UNIFIED CONNECTED COURSE READER (Roadmap + CodeLab + Theory + Examples + Exercises fused in one workspace) */}
                <div
                  className={`grid grid-cols-[minmax(0,1fr)] items-stretch rounded-2xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] shadow-[0_2px_12px_rgba(28,25,23,0.04)] overflow-x-clip transition-[grid-template-columns,max-width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    desktopRoadmapCollapsed
                      ? 'lg:grid-cols-[0px_minmax(0,1fr)] lg:max-w-[900px] lg:mx-auto'
                      : 'lg:grid-cols-[316px_minmax(0,1fr)] xl:grid-cols-[348px_minmax(0,1fr)]'
                  }`}
                >
                  {/* LEFT COLUMN — Sticky Color-Coded Roadmap (smooth curtain glide, zero text reflow) */}
                  <aside
                    aria-label="Lộ trình bài học theo chặng"
                    aria-hidden={desktopRoadmapCollapsed}
                    inert={desktopRoadmapCollapsed}
                    className={`hidden lg:block lg:sticky lg:top-4 lg:self-start min-w-0 overflow-hidden transition-[opacity,border-color] duration-250 ease-out ${
                      desktopRoadmapCollapsed
                        ? 'opacity-0 pointer-events-none lg:border-r-0'
                        : 'opacity-100 lg:border-r lg:border-[#E6E2DA] dark:lg:border-[#2D2B28]'
                    }`}
                  >
                    <div
                      className={`lg:w-[316px] xl:w-[348px] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        desktopRoadmapCollapsed ? '-translate-x-3' : 'translate-x-0'
                      }`}
                    >
                      {renderRoadmapPanel(false)}
                    </div>
                  </aside>

                  {/* RIGHT COLUMN — Connected Lesson Flow (Quick links + CodeLab + Theory + Exercises) */}
                  <div ref={readerTopRef} className="min-w-0 p-3.5 sm:p-5 space-y-5 scroll-mt-6">
                    {/* INLINE CURRICULUM CODE LAB PANEL (Smooth-Scrolled Target, Linked back to Source) */}
                    {activeCodeExercise && (
                      <section
                        ref={codeLabRef}
                        className="scroll-mt-6 rounded-2xl border border-[#1C1917]/80 dark:border-[#F2EFE9]/80 bg-[#F7F4ED]/65 dark:bg-[#1A1816] overflow-hidden shadow-[0_4px_16px_rgba(28,25,23,0.06)]"
                      >
                        <div className="px-4 sm:px-5 py-3.5 border-b border-[#E6E2DA] dark:border-[#2D2B28] bg-[#F5F3EE] dark:bg-[#181715] flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="w-8 h-8 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] flex items-center justify-center shrink-0">
                              <Terminal className="w-4 h-4" />
                            </span>
                            <div className="min-w-0">
                              <p className="text-[11px] font-medium text-stone-600 dark:text-stone-300">
                                CurriculumCodeLab ·{' '}
                                {activeCodeExercise.sourceKind === 'example'
                                  ? 'Chạy thử ví dụ minh họa'
                                  : 'Thực hành bài tập chấm Test Case'}
                              </p>
                              <h3 className="text-xs sm:text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9] truncate">
                                {activeCodeExercise.title}
                              </h3>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {activeCodeExercise.sourceAnchorId && (
                              <button
                                type="button"
                                onClick={() =>
                                  scrollToElementId(activeCodeExercise.sourceAnchorId!)
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:border-[#A8A29E] cursor-pointer whitespace-nowrap"
                              >
                                <ArrowLeft className="w-3.5 h-3.5" />
                                <span>
                                  {activeCodeExercise.sourceKind === 'example'
                                    ? 'Về ví dụ'
                                    : 'Về đề bài'}
                                </span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setActiveCodeExercise(null)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] text-xs text-stone-600 dark:text-stone-300 hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
                              aria-label="Đóng trình biên dịch"
                            >
                              <X className="w-3.5 h-3.5" />
                              <span>Đóng</span>
                            </button>
                          </div>
                        </div>

                        <div className="p-4 sm:p-5 space-y-3.5">
                          <div className="p-3 rounded-xl border border-[#EFECE6] dark:border-[#262422] bg-[#FAF9F6] dark:bg-[#141312] [&>div>p]:my-0 [&>div>p]:text-xs">
                            <MarkdownRenderer content={activeCodeExercise.prompt} compact />
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              {(() => {
                                const engKey =
                                  (runnerResult && runnerResult.language === runnerLang
                                    ? runnerResult.engine
                                    : undefined) || codeCapabilities?.engines?.[runnerLang];
                                const engLabel =
                                  (runnerResult && runnerResult.language === runnerLang
                                    ? runnerResult.engineLabel
                                    : undefined) || codeCapabilities?.versions?.[runnerLang];
                                const badge = getInlineEngineBadge(runnerLang, engKey, engLabel);
                                return (
                                  <span
                                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-mono font-medium ${badge.cls}`}
                                  >
                                    {badge.label}
                                  </span>
                                );
                              })()}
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
                                className={`inline-flex items-center justify-center px-2 py-1 rounded-lg border text-xs transition-colors cursor-pointer ${
                                  typingSoundOn
                                    ? 'border-[#1C1917]/35 dark:border-[#F2EFE9]/35 bg-[#F5F3EE] dark:bg-[#262420] text-[#1C1917] dark:text-[#F2EFE9]'
                                    : 'border-[#E6E2DA] dark:border-[#2D2B28] text-stone-400 dark:text-stone-500 opacity-65 hover:opacity-100'
                                }`}
                              >
                                <span aria-hidden="true" className={typingSoundOn ? '' : 'grayscale'}>
                                  ⌨️
                                </span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setRunnerCode(activeCodeExercise.starterCode);
                                  setRunnerResult(null);
                                  setRunnerErr(null);
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] text-[11px] font-medium text-stone-600 dark:text-stone-300 hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
                              >
                                <RotateCcw className="w-3 h-3" />
                                <span>Khung gốc</span>
                              </button>
                              {activeCodeExercise.sampleSolution &&
                                activeCodeExercise.sourceKind === 'exercise' && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setRunnerCode(activeCodeExercise.sampleSolution || '');
                                      setRunnerResult(null);
                                      setRunnerErr(null);
                                    }}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] text-[11px] font-medium text-[#6B655E] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
                                  >
                                    <Eye className="w-3 h-3" />
                                    <span>Code mẫu</span>
                                  </button>
                                )}
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                disabled={runnerBusy || !runnerCode.trim()}
                                onClick={() => void handleRunExerciseCode(false)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F5F3EE] dark:hover:bg-[#24221F] disabled:opacity-45 cursor-pointer"
                              >
                                {runnerBusy ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <Play className="w-3.5 h-3.5 fill-current" />
                                )}
                                <span>Chạy thử</span>
                              </button>
                              {runnerTests.length > 0 && (
                                <button
                                  type="button"
                                  disabled={runnerBusy || !runnerCode.trim()}
                                  onClick={() => void handleRunExerciseCode(true)}
                                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium hover:opacity-90 disabled:opacity-45 cursor-pointer"
                                >
                                  {runnerBusy ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  ) : (
                                    <FlaskConical className="w-3.5 h-3.5" />
                                  )}
                                  <span>Chấm Test Case ({runnerTests.length})</span>
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() =>
                                  onAskTutorAboutSubject(
                                    activeSubject,
                                    `Chào ${emLower}, giúp ${anhLower} review đoạn code ${runnerLang.toUpperCase()} cho bài **${activeCodeExercise.title}** nhé:\n\n\`\`\`${runnerLang}\n${runnerCode.slice(0, 2200)}\n\`\`\`${
                                      runnerResult
                                        ? `\n\nKết quả chạy gần nhất: **${runnerResult.status}**${
                                            runnerResult.compileError
                                              ? `\nLỗi biên dịch:\n\`\`\`\n${runnerResult.compileError.slice(0, 400)}\n\`\`\``
                                              : ''
                                          }`
                                        : ''
                                    }`,
                                    activeLesson
                                      ? {
                                          lessonId: activeLesson.id,
                                          lessonTitle: activeLesson.title,
                                          lessonSummary:
                                            activeLesson.quickSummary || activeLesson.summary,
                                          lessonContent: activeLesson.theoryMarkdown.slice(0, 1800),
                                          chapterTitle: activeLesson.chapterTitle,
                                        }
                                      : undefined
                                  )
                                }
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-300/80 dark:border-amber-700/60 bg-amber-50/80 dark:bg-amber-950/35 text-xs font-medium text-amber-900 dark:text-amber-200 hover:bg-amber-100/80 cursor-pointer"
                              >
                                <Sparkles className="w-3.5 h-3.5" />
                                <span>Nhờ {emLower} review</span>
                              </button>
                            </div>
                          </div>

                          <textarea
                            rows={11}
                            spellCheck={false}
                            value={runnerCode}
                            onChange={(e) => setRunnerCode(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Tab') {
                                e.preventDefault();
                                const el = e.currentTarget;
                                const start = el.selectionStart;
                                const end = el.selectionEnd;
                                const next =
                                  runnerCode.slice(0, start) + '    ' + runnerCode.slice(end);
                                setRunnerCode(next);
                                requestAnimationFrame(() => {
                                  el.setSelectionRange(start + 4, start + 4);
                                });
                                return;
                              }
                              if (!e.ctrlKey && !e.metaKey && !e.altKey) {
                                playTypingKeySound(e.key);
                              }
                            }}
                            aria-label="Trình soạn thảo mã nguồn"
                            className="w-full p-3.5 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] font-mono text-xs leading-relaxed text-[#1C1917] dark:text-[#F2EFE9] focus:outline-none focus:border-[#1C1917] dark:focus:border-[#F2EFE9]"
                          />

                          <div>
                            <label className="block text-[11px] font-medium text-[#6B655E] dark:text-[#9B958C] mb-1">
                              Dữ liệu đầu vào thử nghiệm (stdin):
                            </label>
                            <textarea
                              rows={2}
                              spellCheck={false}
                              value={runnerStdin}
                              onChange={(e) => setRunnerStdin(e.target.value)}
                              onKeyDown={(e) => {
                                if (!e.ctrlKey && !e.metaKey && !e.altKey) {
                                  playTypingKeySound(e.key);
                                }
                              }}
                              placeholder="Nhập dữ liệu test (stdin)..."
                              className="w-full px-3 py-2 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] font-mono text-xs text-[#1C1917] dark:text-[#F2EFE9]"
                            />
                          </div>

                          {runnerBusy && (
                            <div className="p-2.5 rounded-xl border border-indigo-200 dark:border-indigo-800/60 bg-indigo-50/70 dark:bg-indigo-950/30 text-[11.5px] text-indigo-900 dark:text-indigo-200 flex items-center gap-2">
                              <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                              <span>
                                Đang biên dịch &amp; chạy thử mã nguồn… (trên web nếu máy chủ Cloud bận sẽ tự chuyển sang AI Sandbox sau ~4s; trên App Desktop chạy g++ thật &lt; 0.5s).
                              </span>
                            </div>
                          )}

                          {runnerErr && (
                            <div className="p-3 rounded-xl border border-[#FCA5A5] bg-[#FEF2F2] dark:bg-[#2A1515] text-xs text-[#B91C1C] dark:text-[#FCA5A5]">
                              {runnerErr}
                            </div>
                          )}

                          {runnerResult && (
                            <div className="p-3.5 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] space-y-2.5">
                              {runnerResult.notice && (
                                <p className="text-[11px] text-amber-800 dark:text-amber-200 bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/60 rounded-lg px-2.5 py-1.5">
                                  {runnerResult.notice}
                                </p>
                              )}
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span
                                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-medium ${verdictLabel(runnerResult.status).cls}`}
                                  >
                                    {runnerResult.status === 'AC' ? (
                                      <CheckCircle2 className="w-3.5 h-3.5" />
                                    ) : (
                                      <XCircle className="w-3.5 h-3.5" />
                                    )}
                                    <span>{verdictLabel(runnerResult.status).text}</span>
                                  </span>
                                  {(runnerResult.engine || runnerResult.engineLabel) && (() => {
                                    const runBadge = getInlineEngineBadge(
                                      runnerResult.language,
                                      runnerResult.engine,
                                      runnerResult.engineLabel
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
                                  {typeof runnerResult.passed === 'number'
                                    ? `Đạt ${runnerResult.passed}/${runnerResult.total} test · `
                                    : ''}
                                  {runnerResult.timeMs}ms
                                </span>
                              </div>
                              {!runnerResult.compiled && runnerResult.compileError && (
                                <pre className="p-2.5 rounded-lg bg-[#FFFBEB] dark:bg-[#261E10] border border-[#B45309]/30 text-[11px] font-mono text-[#B45309] dark:text-[#FBBF24] whitespace-pre-wrap overflow-x-auto">
                                  {runnerResult.compileError}
                                </pre>
                              )}
                              {runnerResult.compiled && !runnerResult.testResults && (
                                <pre className="p-2.5 rounded-lg bg-[#FFFFFF] dark:bg-[#1C1B19] border border-[#E6E2DA] dark:border-[#2D2B28] text-xs font-mono text-[#1C1917] dark:text-[#F2EFE9] whitespace-pre-wrap overflow-x-auto">
                                  {runnerResult.stdout || runnerResult.stderr || '(Không có đầu ra)'}
                                </pre>
                              )}
                              {runnerResult.testResults && runnerResult.testResults.length > 0 && (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                  {runnerResult.testResults.map((tc) => (
                                    <div
                                      key={tc.index}
                                      className="p-3 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[11px] font-mono space-y-1.5"
                                    >
                                      <div className="flex items-center justify-between gap-2">
                                        <span className="font-sans font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                                          {tc.label}
                                        </span>
                                        <span
                                          className={`font-semibold ${
                                            tc.status === 'AC'
                                              ? 'text-[#15803D] dark:text-[#4ADE80]'
                                              : 'text-[#B91C1C] dark:text-[#FCA5A5]'
                                          }`}
                                        >
                                          {tc.status} · {tc.timeMs}ms
                                        </span>
                                      </div>
                                      <div className="text-[#6B655E] dark:text-[#9B958C] space-y-0.5">
                                        <p className="break-all">
                                          <strong className="font-sans">Kỳ vọng:</strong>{' '}
                                          {tc.expectedOutput}
                                        </p>
                                        <p className="break-all">
                                          <strong className="font-sans">Thực tế:</strong>{' '}
                                          {tc.actualOutput || tc.stderr || '(trống)'}
                                        </p>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </section>
                    )}

                    {/* LESSON HEADER CARD */}
                    {(() => {
                      const activeAccent =
                        CHAPTER_ACCENT_STYLES[activeLesson.chapterAccent] ||
                        CHAPTER_ACCENT_STYLES.indigo;
                      const generatedIllust = aiIllustrations[activeLesson.id];
                      const illustError = illustrationErrors[activeLesson.id];
                      const isIllustrating = illustratingLessonId === activeLesson.id;
                      const isRevisingIllust = revisingLessonId === activeLesson.id;

                      const practiceExercisesAll = activeLesson.exercises.filter(
                        (e) => !e.mcqExercise
                      );
                      const easyCount = practiceExercisesAll.filter(
                        (e) => e.difficulty === 'easy'
                      ).length;
                      const mediumCount = practiceExercisesAll.filter(
                        (e) => e.difficulty === 'medium'
                      ).length;
                      const hardCount = practiceExercisesAll.filter(
                        (e) => e.difficulty === 'hard'
                      ).length;
                      const filteredExercises = practiceExercisesAll.filter((ex) =>
                        exerciseDifficultyFilter === 'all'
                          ? true
                          : ex.difficulty === exerciseDifficultyFilter
                      );

                      const activeLessonProg = computeLessonProgress(
                        activeLesson,
                        lessonProgressMap[activeLesson.id]
                      );
                      const practicePassedCount = practiceExercisesAll.filter((ex) =>
                        activeLessonProg.passedExerciseIds.includes(ex.id)
                      ).length;
                      const mindMapData = extractLessonMindMapData(activeLesson);
                      const studioLink = STUDIO_LINKS[activeLesson.id];
                      const trace = CPP_TRACE_SAMPLES[activeLesson.id];
                      const openArenaPractice = (problemId: string) => {
                        const problem = CPP_ARENA_PROBLEMS.find((p) => p.id === problemId);
                        if (!problem) return;
                        setCppArenaMode('arena');
                        setPendingCppTarget({ problemId, topicId: problem.topic, requestKey: Date.now() });
                        setSubTab('cpp_arena');
                        scrollToElementId('subject-practice-start');
                      };
                      const openBridgePractice = (problemId: string) => {
                        setPendingBridgeProblemId(problemId);
                        setCppArenaMode('bridge');
                        setSubTab('cpp_arena');
                        scrollToElementId('subject-practice-start');
                      };
                      const exercisesDoneAll =
                        activeLessonProg.totalExercises > 0 &&
                        activeLessonProg.passedCount >= activeLessonProg.totalExercises;
                      const microSteps: [boolean, boolean, boolean, boolean] = [
                        activeLessonProg.theoryRead,
                        activeLessonProg.examplesDone,
                        progressV3.microSteps[activeLesson.id]?.[2] ?? (exercisesDoneAll || activeLesson.completed),
                        activeLessonProg.mindmapDone,
                      ];

                      return (
                        <>
                          <article id="subject-lesson-reader" className="scroll-mt-6 min-w-0 max-w-full rounded-2xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] overflow-hidden">
                            <div className={`h-1.5 w-full ${activeAccent.barFill}`} />
                            <div className="p-5 sm:p-7 space-y-5">
                              {/* Metadata Row (Clean Unboxed Editorial Typography) */}
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-stone-600 dark:text-stone-300">
                                  <span className={`font-semibold ${activeAccent.labelText}`}>
                                    {activeLesson.chapterTitle}
                                  </span>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-sans tabular-nums font-medium">
                                    Bài {String(activeLesson.order).padStart(2, '0')}
                                  </span>
                                  <span aria-hidden="true">·</span>
                                  <span
                                    className={`font-semibold ${getLessonDifficultyTone(activeLesson.difficulty)}`}
                                  >
                                    {activeLesson.difficulty}
                                  </span>
                                  <span aria-hidden="true">·</span>
                                  <span className="inline-flex items-center gap-1 font-sans tabular-nums">
                                    <Clock className="w-3.5 h-3.5" />
                                    {activeLesson.estimatedMinutes} phút
                                  </span>
                                </div>

                                {(activeLesson.kind === 'custom' || activeLesson.kind === 'imported') && (
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    {activeMathMeta && activeMathGraph && mathGraphTrack && (
                                  <nav
                                    aria-label={
                                      mathGraphTrack === 'discrete'
                                        ? 'Mạch liên kết bài học Toán Rời Rạc'
                                        : 'Mạch liên kết bài học Toán Cao Cấp'
                                    }
                                    className="mt-3 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6]/85 dark:bg-[#161513] p-3 space-y-2.5"
                                  >
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-violet-700 dark:text-violet-400">
                                        <GitBranch className="w-3.5 h-3.5 shrink-0" />
                                        <span>
                                          {mathGraphTrack === 'discrete'
                                            ? 'Mạch liên kết Toán Rời Rạc · 4 Chương K26'
                                            : 'Mạch liên kết Toán Cao Cấp · 6 Chương K26'}
                                        </span>
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => setMathMapOpen(true)}
                                        className="text-[11px] font-semibold text-violet-700 dark:text-violet-300 hover:underline cursor-pointer"
                                      >
                                        {mathGraphTrack === 'discrete'
                                          ? 'Xem bản đồ 12 bài →'
                                          : 'Xem bản đồ 17 bài →'}
                                      </button>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                      <div className="rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] p-2.5 min-w-0">
                                        <p className="text-[10px] font-semibold uppercase tracking-wide text-[#6B655E] dark:text-[#9B958C]">
                                          Nền cần nắm
                                        </p>
                                        {activeMathMeta.prerequisites[0] ? (
                                          <button
                                            type="button"
                                            onClick={() => jumpMathLesson(activeMathMeta.prerequisites[0].id)}
                                            className="mt-1 min-h-[36px] w-full text-left text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9] hover:text-violet-700 dark:hover:text-violet-300 transition-colors cursor-pointer"
                                          >
                                            ← {activeMathGraph[activeMathMeta.prerequisites[0].id]?.shortLabel ?? activeMathMeta.prerequisites[0].id}
                                          </button>
                                        ) : (
                                          <p className="mt-1 text-xs text-[#6B655E] dark:text-[#9B958C]">
                                            Khởi đầu môn học
                                          </p>
                                        )}
                                      </div>

                                      <div
                                        aria-current="step"
                                        className="rounded-lg border border-violet-400/70 dark:border-violet-700/70 bg-violet-50/70 dark:bg-violet-950/30 p-2.5 min-w-0"
                                      >
                                        <p className="text-[10px] font-semibold uppercase tracking-wide text-violet-700 dark:text-violet-300">
                                          Bài hiện tại
                                        </p>
                                        <p className="mt-1 text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                                          {activeMathMeta.shortLabel}
                                        </p>
                                      </div>

                                      <div className="rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] p-2.5 min-w-0">
                                        <p className="text-[10px] font-semibold uppercase tracking-wide text-amber-800 dark:text-amber-300">
                                          Mở đường sang
                                        </p>
                                        {activeMathMeta.unlocks[0] ? (
                                          <button
                                            type="button"
                                            onClick={() => jumpMathLesson(activeMathMeta.unlocks[0].id)}
                                            className="mt-1 min-h-[36px] w-full text-left text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9] hover:text-amber-700 dark:hover:text-amber-300 transition-colors cursor-pointer"
                                          >
                                            {activeMathGraph[activeMathMeta.unlocks[0].id]?.shortLabel ?? activeMathMeta.unlocks[0].id} →
                                          </button>
                                        ) : (
                                          <p className="mt-1 text-xs text-emerald-700 dark:text-emerald-300 font-medium">
                                            Hoàn tất lộ trình 🎉
                                          </p>
                                        )}
                                      </div>
                                    </div>

                                    <p className="text-xs text-[#44403C] dark:text-[#D6D3CD] leading-relaxed">
                                      <span className="font-semibold text-amber-800 dark:text-amber-300">Mẹo nối tiếp:</span>{' '}
                                      {activeMathMeta.carryForwardTip}
                                    </p>

                                    <details className="group rounded-lg border border-[#EFECE6] dark:border-[#262422] bg-[#FFFFFF] dark:bg-[#1C1B19]">
                                      <summary className="px-3 py-2 text-[11px] font-semibold text-[#1C1917] dark:text-[#F2EFE9] cursor-pointer select-none flex items-center justify-between gap-2 list-none">
                                        <span>Trọng tâm thi K26, bẫy chuyển tiếp &amp; liên kết bài</span>
                                        <ChevronRight className="w-3.5 h-3.5 text-[#6B655E] transition-transform duration-200 group-open:rotate-90 shrink-0" />
                                      </summary>
                                      <div className="px-3 pb-3 pt-1 space-y-2.5 border-t border-[#EFECE6] dark:border-[#262422] text-xs">
                                        <p className="text-[#44403C] dark:text-[#D6D3CD] leading-relaxed">
                                          <strong className="text-violet-700 dark:text-violet-300">Trọng tâm thi:</strong>{' '}
                                          {activeMathMeta.examFocus}
                                        </p>
                                        <p className="text-[#44403C] dark:text-[#D6D3CD] leading-relaxed">
                                          <strong className="text-rose-700 dark:text-rose-300">Bẫy dễ nhầm:</strong>{' '}
                                          {activeMathMeta.commonLinkPitfall}
                                        </p>

                                        {(activeMathMeta.prerequisites.length > 0 || activeMathMeta.unlocks.length > 0) && (
                                          <div className="space-y-1">
                                            <p className="text-[11px] font-semibold text-[#6B655E] dark:text-[#9B958C]">
                                              Vì sao các bài liên kết với nhau
                                            </p>
                                            <div className="space-y-1">
                                              {activeMathMeta.prerequisites.map((edge) => (
                                                <div key={`mpre-${edge.id}`} className="flex flex-wrap items-baseline gap-1.5 text-[11px]">
                                                  <button
                                                    type="button"
                                                    onClick={() => jumpMathLesson(edge.id)}
                                                    className="font-semibold text-emerald-700 dark:text-emerald-300 hover:underline cursor-pointer"
                                                  >
                                                    ← {activeMathGraph[edge.id]?.shortLabel ?? edge.id}
                                                  </button>
                                                  <span className="text-[#6B655E] dark:text-[#9B958C]">· {edge.reason}</span>
                                                </div>
                                              ))}
                                              {activeMathMeta.unlocks.map((edge) => (
                                                <div key={`munl-${edge.id}`} className="flex flex-wrap items-baseline gap-1.5 text-[11px]">
                                                  <button
                                                    type="button"
                                                    onClick={() => jumpMathLesson(edge.id)}
                                                    className="font-semibold text-amber-800 dark:text-amber-300 hover:underline cursor-pointer"
                                                  >
                                                    {activeMathGraph[edge.id]?.shortLabel ?? edge.id} →
                                                  </button>
                                                  <span className="text-[#6B655E] dark:text-[#9B958C]">· {edge.reason}</span>
                                                </div>
                                              ))}
                                            </div>
                                          </div>
                                        )}

                                        <div className="flex flex-wrap items-center gap-2 pt-0.5">
                                          {activeMathMeta.relatedIds.length > 0 && (
                                            <>
                                              <span className="text-[11px] font-semibold text-[#6B655E] dark:text-[#9B958C]">
                                                Ôn chéo:
                                              </span>
                                              {activeMathMeta.relatedIds.map((rid) => (
                                                <button
                                                  key={`mrel-${rid}`}
                                                  type="button"
                                                  onClick={() => jumpMathLesson(rid)}
                                                  className="px-2 py-1 rounded-md border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[11px] font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:border-violet-400 cursor-pointer"
                                                >
                                                  {activeMathGraph[rid]?.shortLabel ?? rid}
                                                </button>
                                              ))}
                                            </>
                                          )}
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setSubTab(
                                                mathGraphTrack === 'discrete'
                                                  ? 'discrete_studio'
                                                  : 'math_studio'
                                              );
                                              scrollToElementId('subject-practice-start');
                                            }}
                                            className="px-2.5 py-1 rounded-md border border-violet-300/80 dark:border-violet-800 bg-violet-50/75 dark:bg-violet-950/35 text-[11px] font-semibold text-violet-900 dark:text-violet-200 hover:bg-violet-100 cursor-pointer"
                                          >
                                            {mathGraphTrack === 'discrete'
                                              ? '🎯 Mở Đề mẫu K26 & Phòng Lab →'
                                              : '🧮 Mở Phòng luyện Toán & Casio →'}
                                          </button>
                                        </div>
                                      </div>
                                    </details>
                                  </nav>
                                )}
                                {activeLesson.kind === 'imported' && (
                                      <>
                                        <button
                                          type="button"
                                          onClick={() => openEditImportedLessonModal(activeLesson.id)}
                                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F5F3EE] dark:hover:bg-[#24221F] transition-colors cursor-pointer"
                                          title="Chỉnh sửa trực tiếp bài học đã nhập"
                                        >
                                          <Edit3 className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                                          <span>✏️ Sửa bài</span>
                                        </button>

                                        {savedImportedNoteMap[activeLesson.id] ? (
                                          <button
                                            type="button"
                                            onClick={() =>
                                              onOpenNote(savedImportedNoteMap[activeLesson.id])
                                            }
                                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50/80 dark:bg-emerald-950/40 text-xs font-medium text-emerald-800 dark:text-emerald-200 hover:bg-emerald-100/80 dark:hover:bg-emerald-950/60 transition-colors cursor-pointer"
                                            title="Mở bản tóm tắt vừa lưu trong Sổ tay"
                                          >
                                            <BookMarked className="w-3.5 h-3.5" />
                                            <span>Đã lưu Sổ tay · Mở →</span>
                                          </button>
                                        ) : (
                                          <button
                                            type="button"
                                            onClick={() =>
                                              handleSaveImportedLessonToNotebook(activeLesson)
                                            }
                                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F5F3EE] dark:hover:bg-[#24221F] transition-colors cursor-pointer"
                                            title="Lưu bản tóm tắt + công thức của bài này sang Sổ tay"
                                          >
                                            <BookMarked className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                                            <span>📒 Lưu sang Sổ tay</span>
                                          </button>
                                        )}
                                      </>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() =>
                                        activeLesson.kind === 'imported'
                                          ? handleDeleteImportedLesson(activeLesson.id)
                                          : handleDeleteCustomLesson(activeLesson.id)
                                      }
                                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs text-stone-600 dark:text-stone-300 hover:text-[#B91C1C] hover:bg-[#FEF2F2] dark:hover:bg-[#2A1515] transition-colors cursor-pointer"
                                      aria-label={
                                        activeLesson.kind === 'imported'
                                          ? 'Xóa bài học đã nhập từ tài liệu'
                                          : 'Xóa bài học tự thêm'
                                      }
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                      <span>Xóa bài</span>
                                    </button>
                                  </div>
                                )}
                              </div>

                              {/* Clear Lesson Title (Never cramped into 3-4 lines) */}
                              <div className="space-y-1.5">
                                {activeLesson.kind === 'imported' && activeLesson.chapterLabel && (
                                  <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-teal-50 dark:bg-teal-950/50 border border-teal-200/80 dark:border-teal-800/60 text-[11px] font-semibold text-teal-800 dark:text-teal-300">
                                    {activeLesson.chapterLabel}
                                  </span>
                                )}
                                <h2 className="text-lg sm:text-xl font-editorial font-semibold tracking-tight text-[#1C1917] dark:text-[#F2EFE9] leading-snug">
                                  {activeLesson.title}
                                </h2>
                                {activeCppMeta && cppGraph && (
                                  <nav
                                    aria-label="Mạch liên kết bài học C++ ScholarRank"
                                    className="mt-3 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6]/85 dark:bg-[#161513] p-3 space-y-2.5"
                                  >
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-indigo-700 dark:text-indigo-400">
                                        <GitBranch className="w-3.5 h-3.5 shrink-0" />
                                        <span>Mạch liên kết ScholarRank · {activeCppMeta.spineStep.stage.toUpperCase()}</span>
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => setCppMapOpen(true)}
                                        className="text-[11px] font-semibold text-indigo-700 dark:text-indigo-300 hover:underline cursor-pointer"
                                      >
                                        Xem bản đồ 22 bài →
                                      </button>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                      {/* Prerequisite */}
                                      <div className="rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] p-2.5 min-w-0">
                                        <p className="text-[10px] font-semibold uppercase tracking-wide text-[#6B655E] dark:text-[#9B958C]">
                                          Nền cần nắm
                                        </p>
                                        {activeCppMeta.prerequisites[0] ? (
                                          <button
                                            type="button"
                                            onClick={() => jumpCppLesson(activeCppMeta.prerequisites[0].id)}
                                            className="mt-1 min-h-[36px] w-full text-left text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9] hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors cursor-pointer"
                                          >
                                            ← {cppGraph[activeCppMeta.prerequisites[0].id]?.spineStep.title ?? activeCppMeta.prerequisites[0].id}
                                          </button>
                                        ) : (
                                          <p className="mt-1 text-xs text-[#6B655E] dark:text-[#9B958C]">
                                            Khởi đầu lộ trình
                                          </p>
                                        )}
                                      </div>

                                      {/* Current spine step */}
                                      <div
                                        aria-current="step"
                                        className="rounded-lg border border-indigo-400/70 dark:border-indigo-700/70 bg-indigo-50/70 dark:bg-indigo-950/30 p-2.5 min-w-0"
                                      >
                                        <p className="text-[10px] font-semibold uppercase tracking-wide text-indigo-700 dark:text-indigo-300">
                                          Bài hiện tại
                                        </p>
                                        <p className="mt-1 text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                                          {activeCppMeta.spineStep.title}
                                        </p>
                                      </div>

                                      {/* Next unlock */}
                                      <div className="rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] p-2.5 min-w-0">
                                        <p className="text-[10px] font-semibold uppercase tracking-wide text-amber-800 dark:text-amber-300">
                                          Mở đường sang
                                        </p>
                                        {activeCppMeta.unlocks[0] ? (
                                          <button
                                            type="button"
                                            onClick={() => jumpCppLesson(activeCppMeta.unlocks[0].id)}
                                            className="mt-1 min-h-[36px] w-full text-left text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9] hover:text-amber-700 dark:hover:text-amber-300 transition-colors cursor-pointer"
                                          >
                                            {cppGraph[activeCppMeta.unlocks[0].id]?.spineStep.title ?? activeCppMeta.unlocks[0].id} →
                                          </button>
                                        ) : (
                                          <p className="mt-1 text-xs text-emerald-700 dark:text-emerald-300 font-medium">
                                            Hoàn tất dự án 🎉
                                          </p>
                                        )}
                                      </div>
                                    </div>

                                    <p className="text-xs text-[#44403C] dark:text-[#D6D3CD] leading-relaxed">
                                      <span className="font-semibold text-amber-800 dark:text-amber-300">Mẹo nối tiếp:</span>{' '}
                                      {activeCppMeta.carryForwardTip}
                                    </p>

                                    <details className="group rounded-lg border border-[#EFECE6] dark:border-[#262422] bg-[#FFFFFF] dark:bg-[#1C1B19]">
                                      <summary className="px-3 py-2 text-[11px] font-semibold text-[#1C1917] dark:text-[#F2EFE9] cursor-pointer select-none flex items-center justify-between gap-2 list-none">
                                        <span>Tiến hóa dự án, bẫy chuyển tiếp &amp; bài luyện liên quan ({activeCppMeta.bridgeProblemIds.length + activeCppMeta.arenaProblemIds.length})</span>
                                        <ChevronRight className="w-3.5 h-3.5 text-[#6B655E] transition-transform duration-200 group-open:rotate-90 shrink-0" />
                                      </summary>
                                      <div className="px-3 pb-3 pt-1 space-y-2.5 border-t border-[#EFECE6] dark:border-[#262422] text-xs">
                                        <p className="text-[#44403C] dark:text-[#D6D3CD] leading-relaxed">
                                          <strong className="text-indigo-700 dark:text-indigo-300">Bước dự án:</strong>{' '}
                                          {activeCppMeta.spineStep.evolution}
                                        </p>
                                        <p className="text-[#44403C] dark:text-[#D6D3CD] leading-relaxed">
                                          <strong className="text-rose-700 dark:text-rose-300">Bẫy dễ nhầm:</strong>{' '}
                                          {activeCppMeta.commonLinkPitfall}
                                        </p>

                                        {(activeCppMeta.prerequisites.length > 0 || activeCppMeta.unlocks.length > 0) && (
                                          <div className="space-y-1">
                                            <p className="text-[11px] font-semibold text-[#6B655E] dark:text-[#9B958C]">
                                              Vì sao các bài liên kết với nhau
                                            </p>
                                            <div className="space-y-1">
                                              {activeCppMeta.prerequisites.map((edge) => (
                                                <div key={`pre-${edge.id}`} className="flex flex-wrap items-baseline gap-1.5 text-[11px]">
                                                  <button
                                                    type="button"
                                                    onClick={() => jumpCppLesson(edge.id)}
                                                    className="font-semibold text-emerald-700 dark:text-emerald-300 hover:underline cursor-pointer"
                                                  >
                                                    ← {cppGraph[edge.id]?.spineStep.title ?? edge.id}
                                                  </button>
                                                  <span className="text-[#6B655E] dark:text-[#9B958C]">· {edge.reason}</span>
                                                </div>
                                              ))}
                                              {activeCppMeta.unlocks.map((edge) => (
                                                <div key={`unl-${edge.id}`} className="flex flex-wrap items-baseline gap-1.5 text-[11px]">
                                                  <button
                                                    type="button"
                                                    onClick={() => jumpCppLesson(edge.id)}
                                                    className="font-semibold text-amber-800 dark:text-amber-300 hover:underline cursor-pointer"
                                                  >
                                                    {cppGraph[edge.id]?.spineStep.title ?? edge.id} →
                                                  </button>
                                                  <span className="text-[#6B655E] dark:text-[#9B958C]">· {edge.reason}</span>
                                                </div>
                                              ))}
                                            </div>
                                          </div>
                                        )}

                                        {activeCppMeta.relatedIds.length > 0 && (
                                          <div className="flex flex-wrap items-center gap-1.5">
                                            <span className="text-[11px] font-semibold text-[#6B655E] dark:text-[#9B958C] mr-1">
                                              Ôn chéo:
                                            </span>
                                            {activeCppMeta.relatedIds.map((rid) => (
                                              <button
                                                key={`rel-${rid}`}
                                                type="button"
                                                onClick={() => jumpCppLesson(rid)}
                                                className="px-2 py-1 rounded-md border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[11px] font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:border-indigo-400 cursor-pointer"
                                              >
                                                {cppGraph[rid]?.spineStep.title ?? rid}
                                              </button>
                                            ))}
                                          </div>
                                        )}

                                        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                                          {activeCppMeta.bridgeProblemIds.length > 0 && (
                                            <>
                                              <span className="text-[11px] font-semibold text-indigo-700 dark:text-indigo-300 mr-0.5">
                                                Cầu nối Ôn học kỳ:
                                              </span>
                                              {activeCppMeta.bridgeProblemIds.map((bid) => (
                                                <button
                                                  key={bid}
                                                  type="button"
                                                  onClick={() => openBridgePractice(bid)}
                                                  className="px-2 py-1 rounded-md border border-indigo-300/80 dark:border-indigo-800 bg-indigo-50/70 dark:bg-indigo-950/35 text-[11px] font-semibold text-indigo-900 dark:text-indigo-200 hover:bg-indigo-100 dark:hover:bg-indigo-950/55 cursor-pointer"
                                                >
                                                  {bid.replace(/^cpp-/, '').toUpperCase()}
                                                </button>
                                              ))}
                                            </>
                                          )}
                                          {activeCppMeta.arenaProblemIds.length > 0 && (
                                            <>
                                              <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 ml-1 mr-0.5">
                                                Arena:
                                              </span>
                                              {activeCppMeta.arenaProblemIds.map((aid) => {
                                                const p = CPP_ARENA_PROBLEMS.find((item) => item.id === aid);
                                                return (
                                                  <button
                                                    key={aid}
                                                    type="button"
                                                    onClick={() => openArenaPractice(aid)}
                                                    title={p?.title ?? aid}
                                                    className="px-2 py-1 rounded-md border border-emerald-300/80 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/35 text-[11px] font-semibold text-emerald-900 dark:text-emerald-200 hover:bg-emerald-100 dark:hover:bg-emerald-950/55 cursor-pointer max-w-[260px] truncate"
                                                  >
                                                    {p ? p.title : aid}
                                                  </button>
                                                );
                                              })}
                                            </>
                                          )}
                                        </div>
                                      </div>
                                    </details>
                                  </nav>
                                )}
                                {activeMathMeta && activeMathGraph && mathGraphTrack && (
                                  <nav
                                    aria-label={
                                      mathGraphTrack === 'discrete'
                                        ? 'Mạch liên kết bài học Toán Rời Rạc'
                                        : 'Mạch liên kết bài học Toán Cao Cấp'
                                    }
                                    className="mt-3 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6]/85 dark:bg-[#161513] p-3 space-y-2.5"
                                  >
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-violet-700 dark:text-violet-400">
                                        <GitBranch className="w-3.5 h-3.5 shrink-0" />
                                        <span>
                                          {mathGraphTrack === 'discrete'
                                            ? 'Mạch liên kết Toán Rời Rạc · 4 Chương K26'
                                            : 'Mạch liên kết Toán Cao Cấp · 6 Chương K26'}
                                        </span>
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => setMathMapOpen(true)}
                                        className="text-[11px] font-semibold text-violet-700 dark:text-violet-300 hover:underline cursor-pointer"
                                      >
                                        {mathGraphTrack === 'discrete'
                                          ? 'Xem bản đồ 12 bài →'
                                          : 'Xem bản đồ 17 bài →'}
                                      </button>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                      <div className="rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] p-2.5 min-w-0">
                                        <p className="text-[10px] font-semibold uppercase tracking-wide text-[#6B655E] dark:text-[#9B958C]">
                                          Nền cần nắm
                                        </p>
                                        {activeMathMeta.prerequisites[0] ? (
                                          <button
                                            type="button"
                                            onClick={() => jumpMathLesson(activeMathMeta.prerequisites[0].id)}
                                            className="mt-1 min-h-[36px] w-full text-left text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9] hover:text-violet-700 dark:hover:text-violet-300 transition-colors cursor-pointer"
                                          >
                                            ← {activeMathGraph[activeMathMeta.prerequisites[0].id]?.shortLabel ?? activeMathMeta.prerequisites[0].id}
                                          </button>
                                        ) : (
                                          <p className="mt-1 text-xs text-[#6B655E] dark:text-[#9B958C]">
                                            Khởi đầu môn học
                                          </p>
                                        )}
                                      </div>

                                      <div
                                        aria-current="step"
                                        className="rounded-lg border border-violet-400/70 dark:border-violet-700/70 bg-violet-50/70 dark:bg-violet-950/30 p-2.5 min-w-0"
                                      >
                                        <p className="text-[10px] font-semibold uppercase tracking-wide text-violet-700 dark:text-violet-300">
                                          Bài hiện tại
                                        </p>
                                        <p className="mt-1 text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                                          {activeMathMeta.shortLabel}
                                        </p>
                                      </div>

                                      <div className="rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] p-2.5 min-w-0">
                                        <p className="text-[10px] font-semibold uppercase tracking-wide text-amber-800 dark:text-amber-300">
                                          Mở đường sang
                                        </p>
                                        {activeMathMeta.unlocks[0] ? (
                                          <button
                                            type="button"
                                            onClick={() => jumpMathLesson(activeMathMeta.unlocks[0].id)}
                                            className="mt-1 min-h-[36px] w-full text-left text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9] hover:text-amber-700 dark:hover:text-amber-300 transition-colors cursor-pointer"
                                          >
                                            {activeMathGraph[activeMathMeta.unlocks[0].id]?.shortLabel ?? activeMathMeta.unlocks[0].id} →
                                          </button>
                                        ) : (
                                          <p className="mt-1 text-xs text-emerald-700 dark:text-emerald-300 font-medium">
                                            Hoàn tất lộ trình 🎉
                                          </p>
                                        )}
                                      </div>
                                    </div>

                                    <p className="text-xs text-[#44403C] dark:text-[#D6D3CD] leading-relaxed">
                                      <span className="font-semibold text-amber-800 dark:text-amber-300">Mẹo nối tiếp:</span>{' '}
                                      {activeMathMeta.carryForwardTip}
                                    </p>

                                    <details className="group rounded-lg border border-[#EFECE6] dark:border-[#262422] bg-[#FFFFFF] dark:bg-[#1C1B19]">
                                      <summary className="px-3 py-2 text-[11px] font-semibold text-[#1C1917] dark:text-[#F2EFE9] cursor-pointer select-none flex items-center justify-between gap-2 list-none">
                                        <span>Trọng tâm thi K26, bẫy chuyển tiếp &amp; liên kết bài</span>
                                        <ChevronRight className="w-3.5 h-3.5 text-[#6B655E] transition-transform duration-200 group-open:rotate-90 shrink-0" />
                                      </summary>
                                      <div className="px-3 pb-3 pt-1 space-y-2.5 border-t border-[#EFECE6] dark:border-[#262422] text-xs">
                                        <p className="text-[#44403C] dark:text-[#D6D3CD] leading-relaxed">
                                          <strong className="text-violet-700 dark:text-violet-300">Trọng tâm thi:</strong>{' '}
                                          {activeMathMeta.examFocus}
                                        </p>
                                        <p className="text-[#44403C] dark:text-[#D6D3CD] leading-relaxed">
                                          <strong className="text-rose-700 dark:text-rose-300">Bẫy dễ nhầm:</strong>{' '}
                                          {activeMathMeta.commonLinkPitfall}
                                        </p>

                                        {(activeMathMeta.prerequisites.length > 0 || activeMathMeta.unlocks.length > 0) && (
                                          <div className="space-y-1">
                                            <p className="text-[11px] font-semibold text-[#6B655E] dark:text-[#9B958C]">
                                              Vì sao các bài liên kết với nhau
                                            </p>
                                            <div className="space-y-1">
                                              {activeMathMeta.prerequisites.map((edge) => (
                                                <div key={`mpre-${edge.id}`} className="flex flex-wrap items-baseline gap-1.5 text-[11px]">
                                                  <button
                                                    type="button"
                                                    onClick={() => jumpMathLesson(edge.id)}
                                                    className="font-semibold text-emerald-700 dark:text-emerald-300 hover:underline cursor-pointer"
                                                  >
                                                    ← {activeMathGraph[edge.id]?.shortLabel ?? edge.id}
                                                  </button>
                                                  <span className="text-[#6B655E] dark:text-[#9B958C]">· {edge.reason}</span>
                                                </div>
                                              ))}
                                              {activeMathMeta.unlocks.map((edge) => (
                                                <div key={`munl-${edge.id}`} className="flex flex-wrap items-baseline gap-1.5 text-[11px]">
                                                  <button
                                                    type="button"
                                                    onClick={() => jumpMathLesson(edge.id)}
                                                    className="font-semibold text-amber-800 dark:text-amber-300 hover:underline cursor-pointer"
                                                  >
                                                    {activeMathGraph[edge.id]?.shortLabel ?? edge.id} →
                                                  </button>
                                                  <span className="text-[#6B655E] dark:text-[#9B958C]">· {edge.reason}</span>
                                                </div>
                                              ))}
                                            </div>
                                          </div>
                                        )}

                                        <div className="flex flex-wrap items-center gap-2 pt-0.5">
                                          {activeMathMeta.relatedIds.length > 0 && (
                                            <>
                                              <span className="text-[11px] font-semibold text-[#6B655E] dark:text-[#9B958C]">
                                                Ôn chéo:
                                              </span>
                                              {activeMathMeta.relatedIds.map((rid) => (
                                                <button
                                                  key={`mrel-${rid}`}
                                                  type="button"
                                                  onClick={() => jumpMathLesson(rid)}
                                                  className="px-2 py-1 rounded-md border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[11px] font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:border-violet-400 cursor-pointer"
                                                >
                                                  {activeMathGraph[rid]?.shortLabel ?? rid}
                                                </button>
                                              ))}
                                            </>
                                          )}
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setSubTab(
                                                mathGraphTrack === 'discrete'
                                                  ? 'discrete_studio'
                                                  : 'math_studio'
                                              );
                                              scrollToElementId('subject-practice-start');
                                            }}
                                            className="px-2.5 py-1 rounded-md border border-violet-300/80 dark:border-violet-800 bg-violet-50/75 dark:bg-violet-950/35 text-[11px] font-semibold text-violet-900 dark:text-violet-200 hover:bg-violet-100 cursor-pointer"
                                          >
                                            {mathGraphTrack === 'discrete'
                                              ? '🎯 Mở Đề mẫu K26 & Phòng Lab →'
                                              : '🧮 Mở Phòng luyện Toán & Casio →'}
                                          </button>
                                        </div>
                                      </div>
                                    </details>
                                  </nav>
                                )}
                                {activeLesson.kind === 'imported' && (
                                  <div className="text-[11px] text-teal-800 dark:text-teal-300 flex flex-wrap items-center gap-x-2 gap-y-1">
                                    <span>Nhập từ tài liệu bằng AI</span>
                                    {activeLesson.sourceFiles && activeLesson.sourceFiles.length > 1 ? (
                                      <>
                                        <span aria-hidden="true">·</span>
                                        <span className="font-sans tabular-nums truncate max-w-[320px]">
                                          {activeLesson.sourceFiles.length} tệp:{' '}
                                          {activeLesson.sourceFiles.slice(0, 2).join(', ')}
                                          {activeLesson.sourceFiles.length > 2 ? '…' : ''}
                                        </span>
                                      </>
                                    ) : activeLesson.sourceFileName ? (
                                      <>
                                        <span aria-hidden="true">·</span>
                                        <span className="font-sans truncate max-w-[260px]">
                                          {activeLesson.sourceFileName}
                                        </span>
                                      </>
                                    ) : null}
                                    {isSafeHttpUrl(activeLesson.sourceUrl) && (
                                      <>
                                        <span aria-hidden="true">·</span>
                                        <a
                                          href={activeLesson.sourceUrl}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="inline-flex items-center gap-1 underline underline-offset-2 hover:opacity-80"
                                        >
                                          <ExternalLink className="w-3 h-3" />
                                          <span>Nguồn web</span>
                                        </a>
                                      </>
                                    )}
                                  </div>
                                )}
                              </div>

                              {/* 4-Milestone Per-Lesson Progress Checklist Strip */}
                              <div className="p-3.5 sm:p-4 rounded-xl border border-[#E6E2DA] dark:border-[#2E2C28] bg-[#FAF9F6] dark:bg-[#161513] space-y-3">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                                    Tiến độ bài học này
                                  </span>
                                  <span
                                    className={`text-xs font-sans tabular-nums font-semibold ${
                                      activeLessonProg.percent >= 100
                                        ? 'text-emerald-700 dark:text-emerald-400'
                                        : 'text-[#1C1917] dark:text-[#F2EFE9]'
                                    }`}
                                  >
                                    {activeLessonProg.percent}%
                                  </span>
                                </div>

                                <div className="h-1.5 w-full rounded-full bg-[#E8E4DC] dark:bg-[#2A2825] overflow-hidden">
                                  <div
                                    className={`h-full rounded-full transition-all duration-300 ease-out ${
                                      activeLessonProg.percent >= 100
                                        ? 'bg-emerald-600 dark:bg-emerald-400'
                                        : activeAccent.barFill
                                    }`}
                                    style={{ width: `${activeLessonProg.percent}%` }}
                                  />
                                </div>

                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      toggleLessonMilestone(activeLesson.id, 'theoryRead')
                                    }
                                    aria-pressed={activeLessonProg.theoryRead}
                                    className={`px-2.5 py-2 rounded-lg border text-left text-xs font-medium transition-colors flex items-center justify-between gap-1.5 cursor-pointer ${
                                      activeLessonProg.theoryRead
                                        ? 'border-emerald-300/90 bg-emerald-50/85 text-emerald-900 dark:border-emerald-800/60 dark:bg-emerald-950/35 dark:text-emerald-200'
                                        : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-stone-700 dark:text-stone-200 hover:border-[#BDB6AA] dark:hover:border-[#44403B]'
                                    }`}
                                  >
                                    <span className="leading-snug">📖 Lý thuyết</span>
                                    <span
                                      className={`w-4 h-4 rounded flex items-center justify-center shrink-0 border ${
                                        activeLessonProg.theoryRead
                                          ? 'border-emerald-600 bg-emerald-600 text-white dark:border-emerald-500 dark:bg-emerald-500 dark:text-[#141312]'
                                          : 'border-stone-300 dark:border-stone-600 text-transparent'
                                      }`}
                                    >
                                      <Check className="w-3 h-3" />
                                    </span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() =>
                                      toggleLessonMilestone(activeLesson.id, 'examplesDone')
                                    }
                                    aria-pressed={activeLessonProg.examplesDone}
                                    className={`px-2.5 py-2 rounded-lg border text-left text-xs font-medium transition-colors flex items-center justify-between gap-1.5 cursor-pointer ${
                                      activeLessonProg.examplesDone
                                        ? 'border-emerald-300/90 bg-emerald-50/85 text-emerald-900 dark:border-emerald-800/60 dark:bg-emerald-950/35 dark:text-emerald-200'
                                        : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-stone-700 dark:text-stone-200 hover:border-[#BDB6AA] dark:hover:border-[#44403B]'
                                    }`}
                                  >
                                    <span className="leading-snug">💡 Ví dụ</span>
                                    <span
                                      className={`w-4 h-4 rounded flex items-center justify-center shrink-0 border ${
                                        activeLessonProg.examplesDone
                                          ? 'border-emerald-600 bg-emerald-600 text-white dark:border-emerald-500 dark:bg-emerald-500 dark:text-[#141312]'
                                          : 'border-stone-300 dark:border-stone-600 text-transparent'
                                      }`}
                                    >
                                      <Check className="w-3 h-3" />
                                    </span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() =>
                                      toggleLessonMilestone(activeLesson.id, 'mindmapDone')
                                    }
                                    aria-pressed={activeLessonProg.mindmapDone}
                                    className={`px-2.5 py-2 rounded-lg border text-left text-xs font-medium transition-colors flex items-center justify-between gap-1.5 cursor-pointer ${
                                      activeLessonProg.mindmapDone
                                        ? 'border-emerald-300/90 bg-emerald-50/85 text-emerald-900 dark:border-emerald-800/60 dark:bg-emerald-950/35 dark:text-emerald-200'
                                        : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-stone-700 dark:text-stone-200 hover:border-[#BDB6AA] dark:hover:border-[#44403B]'
                                    }`}
                                  >
                                    <span className="leading-snug">🧠 Sơ đồ tư duy</span>
                                    <span
                                      className={`w-4 h-4 rounded flex items-center justify-center shrink-0 border ${
                                        activeLessonProg.mindmapDone
                                          ? 'border-emerald-600 bg-emerald-600 text-white dark:border-emerald-500 dark:bg-emerald-500 dark:text-[#141312]'
                                          : 'border-stone-300 dark:border-stone-600 text-transparent'
                                      }`}
                                    >
                                      <Check className="w-3 h-3" />
                                    </span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (activeLessonProg.totalExercises > 0) {
                                        scrollToElementId(`lesson-exercises-${activeLesson.id}`);
                                      } else {
                                        handleToggleReaderLessonComplete(activeLesson);
                                      }
                                    }}
                                    className={`px-2.5 py-2 rounded-lg border text-left text-xs font-medium transition-colors flex items-center justify-between gap-1.5 cursor-pointer ${
                                      exercisesDoneAll ||
                                      (activeLessonProg.totalExercises === 0 && activeLesson.completed)
                                        ? 'border-emerald-300/90 bg-emerald-50/85 text-emerald-900 dark:border-emerald-800/60 dark:bg-emerald-950/35 dark:text-emerald-200'
                                        : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-stone-700 dark:text-stone-200 hover:border-[#BDB6AA] dark:hover:border-[#44403B]'
                                    }`}
                                  >
                                    <span className="leading-snug font-medium tabular-nums">
                                      💻 Bài tập{' '}
                                      {activeLessonProg.totalExercises > 0
                                        ? `${activeLessonProg.passedCount}/${activeLessonProg.totalExercises}`
                                        : activeLesson.completed
                                          ? 'Xong'
                                          : '0/0'}
                                    </span>
                                    <span
                                      className={`w-4 h-4 rounded flex items-center justify-center shrink-0 border ${
                                        exercisesDoneAll ||
                                        (activeLessonProg.totalExercises === 0 &&
                                          activeLesson.completed)
                                          ? 'border-emerald-600 bg-emerald-600 text-white dark:border-emerald-500 dark:bg-emerald-500 dark:text-[#141312]'
                                          : 'border-stone-300 dark:border-stone-600 text-transparent'
                                      }`}
                                    >
                                      <Check className="w-3 h-3" />
                                    </span>
                                  </button>
                                </div>

                                {studioLink && (
                                  <button
                                    type="button"
                                    className="px-3 py-2 text-xs font-semibold rounded-lg bg-emerald-700 text-white cursor-pointer"
                                    onClick={() => {
                                      setStudioEntry(studioLink.tab);
                                      setSubTab('toeic_studio');
                                      scrollToElementId('subject-practice-start');
                                    }}
                                  >
                                    🎧 Mở {studioLink.label} trong Listening Studio →
                                  </button>
                                )}
                                {activeLesson.id === 'cpp-0-03-cli-mini-project' && !activeCppMeta && (
                                  <button
                                    type="button"
                                    className="px-3 py-2 text-xs font-semibold rounded-lg bg-emerald-700 text-white cursor-pointer"
                                    onClick={() => openArenaPractice('cpp-s1-01')}
                                  >
                                    Luyện thêm if/else ở C++ Arena →
                                  </button>
                                )}
                                <LessonMicroStepper
                                  stepsDone={microSteps}
                                  isToeic={isToeicSubject}
                                  isCpp={isCppSubject}
                                  onToggleStep={(idx) => {
                                    const nextVal = !microSteps[idx];
                                    syncLessonMicroStep(
                                      activeLesson.id,
                                      idx,
                                      nextVal,
                                      microSteps,
                                      activeSubject,
                                      activeLesson.title
                                    );
                                    if (idx === 0) toggleLessonMilestone(activeLesson.id, 'theoryRead');
                                    if (idx === 1) toggleLessonMilestone(activeLesson.id, 'examplesDone');
                                    if (idx === 3) toggleLessonMilestone(activeLesson.id, 'mindmapDone');
                                  }}
                                />
                              </div>

                              {/* Core Quick Summary Box */}
                              <div className="p-4 sm:p-5 rounded-xl border border-[#E6E2DA] dark:border-[#2E2C28] bg-[#FAF8F4] dark:bg-[#161513] space-y-1.5">
                                <div className="flex items-center gap-2 text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                                  <Lightbulb className="w-4 h-4 text-amber-500 shrink-0" />
                                  <span>Tóm tắt cốt lõi</span>
                                </div>
                                <div className="text-sm leading-relaxed text-[#292524] dark:text-[#E5E0D8] [&>div>p]:my-0 [&>div>p]:text-sm">
                                  <MarkdownRenderer
                                    content={activeLesson.quickSummary}
                                    compact
                                    inlineCodeStyle={lessonInlineCodeStyle}
                                  />
                                </div>
                              </div>

                              {/* Primary Action Buttons */}
                              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                                <button
                                  type="button"
                                  onClick={() => handleToggleReaderLessonComplete(activeLesson)}
                                  className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                                    activeLesson.completed
                                      ? 'bg-emerald-600 text-white hover:bg-emerald-700 dark:bg-emerald-500 dark:text-[#141312] dark:hover:bg-emerald-400'
                                      : 'bg-[#1C1917] text-[#FAF9F6] hover:opacity-90 dark:bg-[#F2EFE9] dark:text-[#141312]'
                                  }`}
                                >
                                  <CheckCircle2 className="w-4 h-4" />
                                  <span>
                                    {activeLesson.completed
                                      ? 'Đã hiểu bài này'
                                      : 'Đánh dấu đã hiểu'}
                                  </span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => {
                                    if (activeLesson.kind === 'imported') {
                                      const fullContext = buildFullImportedTutorContext(
                                        activeLesson,
                                        activeSubject
                                      );
                                      const formulaHint =
                                        activeLesson.formulaSheet &&
                                        activeLesson.formulaSheet.length > 0
                                          ? `\n\nCác công thức trọng tâm trong bài:\n${activeLesson.formulaSheet
                                              .slice(0, 5)
                                              .map((f) => `- ${f.name}: ${f.formula}`)
                                              .join('\n')}`
                                          : '';
                                      onAskTutorAboutSubject(
                                        activeSubject,
                                        `Chào ${emLower}, hãy giảng bám sát 100% nội dung bài tự nhập **${activeLesson.title}**${
                                          activeLesson.chapterLabel
                                            ? ` (${activeLesson.chapterLabel})`
                                            : ''
                                        } thuộc môn **${activeSubject.name}** giúp ${anhLower} nhé! Tóm tắt mạch tư duy cốt lõi, phân tích công thức/bẫy hay sai trong bài và hỏi nhanh ${anhLower} 2 câu kiểm tra độ hiểu sâu.\n\nTóm tắt bài: ${activeLesson.quickSummary}${formulaHint}`,
                                        {
                                          lessonId: activeLesson.id,
                                          lessonTitle: activeLesson.title,
                                          lessonSummary:
                                            activeLesson.quickSummary || activeLesson.summary,
                                          lessonContent: fullContext.slice(0, 6000),
                                          chapterTitle:
                                            activeLesson.chapterLabel || activeLesson.chapterTitle,
                                        }
                                      );
                                    } else {
                                      onAskTutorAboutSubject(
                                        activeSubject,
                                        `Chào ${emLower}, ${anhLower} đang học **${activeLesson.title}** (${activeLesson.chapterTitle}) trong môn **${activeSubject.name}**. ${em} giải thích thật trực quan phần cốt lõi và đặt giúp ${anhLower} 2 câu hỏi nhanh để kiểm tra xem ${anhLower} đã hiểu sâu chưa nhé ✨\n\nTóm tắt bài: ${activeLesson.quickSummary}`,
                                        {
                                          lessonId: activeLesson.id,
                                          lessonTitle: activeLesson.title,
                                          lessonSummary:
                                            activeLesson.quickSummary || activeLesson.summary,
                                          lessonContent: activeLesson.theoryMarkdown.slice(0, 2600),
                                          chapterTitle: activeLesson.chapterTitle,
                                        }
                                      );
                                    }
                                  }}
                                  className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                                    activeLesson.kind === 'imported'
                                      ? 'border-teal-300 dark:border-teal-700 bg-teal-50/80 dark:bg-teal-950/40 text-teal-900 dark:text-teal-200 hover:bg-teal-100/80 dark:hover:bg-teal-950/70'
                                      : 'border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F5F3EE] dark:hover:bg-[#24221F]'
                                  }`}
                                >
                                  {activeLesson.kind === 'imported' ? (
                                    <>
                                      <MessageSquare className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                                      <span>Hỏi {em} bám sát bài này</span>
                                    </>
                                  ) : (
                                    <>
                                      <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                                      <span>Hỏi {em} về bài này</span>
                                    </>
                                  )}
                                </button>
                              </div>

                              {/* Quick-Jump Tabs Bar for Pro Imported Lessons */}
                              {activeLesson.kind === 'imported' && (
                                <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#EFECE6] dark:border-[#262422]">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      scrollToElementId(`lesson-mindmap-${activeLesson.id}`)
                                    }
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#F5F3EE] dark:bg-[#24221F] text-[11px] font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#EAE6DC] dark:hover:bg-[#2E2C28] transition-colors cursor-pointer"
                                  >
                                    🧠 Sơ đồ tư duy
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      scrollToElementId(`lesson-theory-${activeLesson.id}`)
                                    }
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#F5F3EE] dark:bg-[#24221F] text-[11px] font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#EAE6DC] dark:hover:bg-[#2E2C28] transition-colors cursor-pointer"
                                  >
                                    📖 Lý thuyết KaTeX
                                  </button>
                                  {activeLesson.formulaSheet &&
                                    activeLesson.formulaSheet.length > 0 && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          scrollToElementId(`lesson-formulas-${activeLesson.id}`)
                                        }
                                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-teal-50 dark:bg-teal-950/40 text-[11px] font-semibold text-teal-800 dark:text-teal-200 hover:bg-teal-100/80 dark:hover:bg-teal-950/70 transition-colors cursor-pointer"
                                      >
                                        ∑ Bảng công thức ({activeLesson.formulaSheet.length})
                                      </button>
                                    )}
                                  {activeLesson.importedWorkedExamples &&
                                    activeLesson.importedWorkedExamples.length > 0 && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          scrollToElementId(`lesson-examples-${activeLesson.id}`)
                                        }
                                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#F5F3EE] dark:bg-[#24221F] text-[11px] font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#EAE6DC] dark:hover:bg-[#2E2C28] transition-colors cursor-pointer"
                                      >
                                        🧪 Ví dụ mẫu ({activeLesson.importedWorkedExamples.length})
                                      </button>
                                    )}
                                  {activeLesson.exercises.length > 0 && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        scrollToElementId(`lesson-exercises-${activeLesson.id}`)
                                      }
                                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-[11px] font-semibold text-emerald-800 dark:text-emerald-200 hover:bg-emerald-100/80 dark:hover:bg-emerald-950/70 transition-colors cursor-pointer"
                                    >
                                      🎯 Bài tập thực hành ({activeLesson.exercises.length})
                                    </button>
                                  )}
                                </div>
                              )}

                              {/* Warm Encouragement Banner when Completed */}
                              {activeLesson.completed && (
                                <div className="p-3.5 rounded-xl border border-emerald-200/90 dark:border-emerald-800/60 bg-emerald-50/75 dark:bg-emerald-950/30 space-y-1.5">
                                  <div className="flex items-start gap-2.5">
                                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                                    <p className="text-xs sm:text-[13px] leading-relaxed text-emerald-900 dark:text-emerald-200">
                                      {getWarmEncouragement(activeLesson)}
                                    </p>
                                  </div>
                                  {activeLesson.kind === 'imported' &&
                                    importedSyncBanner?.lessonId === activeLesson.id && (
                                      <p className="pl-6 text-[11px] font-medium text-emerald-800 dark:text-emerald-300">
                                        {importedSyncBanner.message}
                                      </p>
                                    )}
                                </div>
                              )}
                            </div>
                          </article>

                          {/* SƠ ĐỒ TƯ DUY RIÊNG CHO TỪNG BÀI HỌC (Auto-Generated Mind Map) */}
                          <section
                            id={`lesson-mindmap-${activeLesson.id}`}
                            aria-label="Sơ đồ tư duy bài học"
                            className="scroll-mt-6 rounded-2xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] overflow-hidden"
                          >
                            <div className="px-5 sm:px-6 py-3.5 border-b border-[#EFECE6] dark:border-[#262422] bg-[#FAF9F6] dark:bg-[#181715] flex flex-wrap items-center justify-between gap-2.5">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span className="w-7 h-7 rounded-lg bg-indigo-600/12 dark:bg-indigo-400/15 text-indigo-700 dark:text-indigo-300 flex items-center justify-center shrink-0">
                                  <Brain className="w-4 h-4" />
                                </span>
                                <div className="min-w-0">
                                  <h3 className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                                    🧠 Sơ đồ tư duy bài học
                                  </h3>
                                  <p className="text-[11px] text-stone-600 dark:text-stone-300">
                                    Ôn nhanh toàn bộ cấu trúc bài trong 5 giây · Bấm từng nhánh để mở rộng hoặc nhảy tới mục
                                  </p>
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={() => handleToggleAllMindMapBranches(activeLesson.id)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                              >
                                {allMindMapExpanded ? (
                                  <>
                                    <ChevronUp className="w-3.5 h-3.5" />
                                    <span>Thu gọn</span>
                                  </>
                                ) : (
                                  <>
                                    <ChevronDown className="w-3.5 h-3.5" />
                                    <span>Mở rộng toàn bộ</span>
                                  </>
                                )}
                              </button>
                            </div>

                            <div className="p-5 sm:p-6">
                              {/* Center Node */}
                              <div className="flex flex-col items-center">
                                <div className="w-full max-w-xl rounded-2xl border-2 border-[#1C1917]/80 dark:border-[#F2EFE9]/75 bg-[#FAF9F6] dark:bg-[#151412] px-4 py-3.5 text-center shadow-[0_2px_10px_rgba(28,25,23,0.05)]">
                                  <div className="flex flex-wrap items-center justify-center gap-2 mb-1">
                                    <span
                                      className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-semibold ${activeAccent.headerBg} ${activeAccent.headerText}`}
                                    >
                                      {activeLesson.chapterTitle}
                                    </span>
                                    <span className="text-[11px] font-sans tabular-nums text-stone-600 dark:text-stone-300">
                                      Bài {String(activeLesson.order).padStart(2, '0')} · {activeLessonProg.percent}%
                                    </span>
                                  </div>
                                  <p className="text-sm sm:text-base font-editorial font-semibold text-[#1C1917] dark:text-[#F2EFE9] leading-snug">
                                    {activeLesson.shortTitle}
                                  </p>
                                </div>

                                {/* Visual Tree Connector Lines */}
                                <div className="w-px h-5 bg-stone-300 dark:bg-stone-600" aria-hidden="true" />
                                <div
                                  className="hidden md:flex items-start justify-between w-4/5 relative"
                                  aria-hidden="true"
                                >
                                  <div className="absolute top-0 left-0 right-0 h-px bg-stone-300 dark:bg-stone-600" />
                                  <span className="w-2.5 h-2.5 -mt-1 rounded-full bg-indigo-500 ring-2 ring-[#FFFFFF] dark:ring-[#1C1B19]" />
                                  <span className="w-2.5 h-2.5 -mt-1 rounded-full bg-violet-500 ring-2 ring-[#FFFFFF] dark:ring-[#1C1B19]" />
                                  <span className="w-2.5 h-2.5 -mt-1 rounded-full bg-orange-500 ring-2 ring-[#FFFFFF] dark:ring-[#1C1B19]" />
                                  <span className="w-2.5 h-2.5 -mt-1 rounded-full bg-emerald-500 ring-2 ring-[#FFFFFF] dark:ring-[#1C1B19]" />
                                </div>
                              </div>

                              {/* 4 Color-Coded Collapsible Branches */}
                              <div className="mt-3 md:mt-4 grid grid-cols-1 md:grid-cols-2 gap-3.5">
                                {/* Branch 1: Khái niệm cốt lõi (Indigo) */}
                                <div className="rounded-xl border border-indigo-200/85 dark:border-indigo-900/60 bg-indigo-50/35 dark:bg-indigo-950/15 overflow-hidden">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleToggleMindMapBranch(activeLesson.id, 'concepts')
                                    }
                                    aria-expanded={mindMapBranches.concepts}
                                    className="w-full px-3.5 py-2.5 bg-indigo-50/85 dark:bg-indigo-950/40 border-b border-indigo-200/70 dark:border-indigo-900/50 flex items-center justify-between gap-2 text-left cursor-pointer"
                                  >
                                    <span className="flex items-center gap-2 min-w-0">
                                      <span className="w-2.5 h-2.5 rounded-full bg-indigo-600 dark:bg-indigo-400 shrink-0" />
                                      <span className="text-xs font-semibold text-indigo-950 dark:text-indigo-200 truncate">
                                        1. Khái niệm cốt lõi
                                      </span>
                                      <span className="text-[11px] font-sans tabular-nums text-indigo-700 dark:text-indigo-300">
                                        ({mindMapData.concepts.length})
                                      </span>
                                    </span>
                                    {mindMapBranches.concepts ? (
                                      <ChevronUp className="w-3.5 h-3.5 text-indigo-700 dark:text-indigo-300 shrink-0" />
                                    ) : (
                                      <ChevronDown className="w-3.5 h-3.5 text-indigo-700 dark:text-indigo-300 shrink-0" />
                                    )}
                                  </button>

                                  {mindMapBranches.concepts && (
                                    <ul className="p-3 space-y-1.5 border-l-2 border-indigo-300/80 dark:border-indigo-700/70 ml-3 my-2">
                                      {mindMapData.concepts.map((concept, cIdx) => (
                                        <li key={cIdx}>
                                          <button
                                            type="button"
                                            onClick={() => {
                                              markLessonMilestone(activeLesson.id, 'mindmapDone');
                                              scrollToElementId(`lesson-theory-${activeLesson.id}`);
                                            }}
                                            className="w-full text-left px-2.5 py-1.5 rounded-lg bg-[#FFFFFF]/90 dark:bg-[#1C1B19]/90 border border-indigo-200/60 dark:border-indigo-900/45 hover:border-indigo-400 dark:hover:border-indigo-500 text-xs text-[#1C1917] dark:text-[#F2EFE9] leading-snug transition-colors cursor-pointer flex items-start gap-2"
                                          >
                                            <span className="font-sans tabular-nums text-[10.5px] font-semibold text-indigo-700 dark:text-indigo-300 mt-0.5 shrink-0">
                                              0{cIdx + 1}
                                            </span>
                                            <span className="min-w-0 flex-1">
                                              <InlineMathText text={concept} />
                                            </span>
                                          </button>
                                        </li>
                                      ))}
                                    </ul>
                                  )}
                                </div>

                                {/* Branch 2: Ví dụ tiêu biểu (Violet) */}
                                <div className="rounded-xl border border-violet-200/85 dark:border-violet-900/60 bg-violet-50/35 dark:bg-violet-950/15 overflow-hidden">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleToggleMindMapBranch(activeLesson.id, 'examples')
                                    }
                                    aria-expanded={mindMapBranches.examples}
                                    className="w-full px-3.5 py-2.5 bg-violet-50/85 dark:bg-violet-950/40 border-b border-violet-200/70 dark:border-violet-900/50 flex items-center justify-between gap-2 text-left cursor-pointer"
                                  >
                                    <span className="flex items-center gap-2 min-w-0">
                                      <span className="w-2.5 h-2.5 rounded-full bg-violet-600 dark:bg-violet-400 shrink-0" />
                                      <span className="text-xs font-semibold text-violet-950 dark:text-violet-200 truncate">
                                        2. Ví dụ tiêu biểu
                                      </span>
                                      <span className="text-[11px] font-sans tabular-nums text-violet-700 dark:text-violet-300">
                                        ({mindMapData.examples.length})
                                      </span>
                                    </span>
                                    {mindMapBranches.examples ? (
                                      <ChevronUp className="w-3.5 h-3.5 text-violet-700 dark:text-violet-300 shrink-0" />
                                    ) : (
                                      <ChevronDown className="w-3.5 h-3.5 text-violet-700 dark:text-violet-300 shrink-0" />
                                    )}
                                  </button>

                                  {mindMapBranches.examples && (
                                    <ul className="p-3 space-y-1.5 border-l-2 border-violet-300/80 dark:border-violet-700/70 ml-3 my-2">
                                      {mindMapData.examples.map((exNode, eIdx) => (
                                        <li key={eIdx}>
                                          <button
                                            type="button"
                                            onClick={() => {
                                              markLessonMilestone(activeLesson.id, 'mindmapDone');
                                              scrollToElementId(exNode.targetElementId);
                                            }}
                                            className="w-full text-left px-2.5 py-1.5 rounded-lg bg-[#FFFFFF]/90 dark:bg-[#1C1B19]/90 border border-violet-200/60 dark:border-violet-900/45 hover:border-violet-400 dark:hover:border-violet-500 transition-colors cursor-pointer space-y-0.5"
                                          >
                                            <p className="text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] leading-snug flex items-center justify-between gap-1.5">
                                              <span className="truncate">{exNode.title}</span>
                                              <ArrowRight className="w-3 h-3 text-violet-600 dark:text-violet-300 shrink-0" />
                                            </p>
                                            {exNode.subtitle && (
                                              <p className="text-[11px] text-stone-600 dark:text-stone-300 line-clamp-1">
                                                <InlineMathText text={exNode.subtitle} />
                                              </p>
                                            )}
                                          </button>
                                        </li>
                                      ))}
                                    </ul>
                                  )}
                                </div>

                                {/* Branch 3: Lỗi cần tránh (Orange/Rose) */}
                                <div className="rounded-xl border border-orange-200/85 dark:border-orange-900/60 bg-orange-50/35 dark:bg-orange-950/15 overflow-hidden">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleToggleMindMapBranch(activeLesson.id, 'pitfalls')
                                    }
                                    aria-expanded={mindMapBranches.pitfalls}
                                    className="w-full px-3.5 py-2.5 bg-orange-50/85 dark:bg-orange-950/40 border-b border-orange-200/70 dark:border-orange-900/50 flex items-center justify-between gap-2 text-left cursor-pointer"
                                  >
                                    <span className="flex items-center gap-2 min-w-0">
                                      <span className="w-2.5 h-2.5 rounded-full bg-orange-600 dark:bg-orange-400 shrink-0" />
                                      <span className="text-xs font-semibold text-orange-950 dark:text-orange-200 truncate">
                                        3. Lỗi cần tránh
                                      </span>
                                      <span className="text-[11px] font-sans tabular-nums text-orange-800 dark:text-orange-300">
                                        ({mindMapData.pitfalls.length})
                                      </span>
                                    </span>
                                    {mindMapBranches.pitfalls ? (
                                      <ChevronUp className="w-3.5 h-3.5 text-orange-800 dark:text-orange-300 shrink-0" />
                                    ) : (
                                      <ChevronDown className="w-3.5 h-3.5 text-orange-800 dark:text-orange-300 shrink-0" />
                                    )}
                                  </button>

                                  {mindMapBranches.pitfalls && (
                                    <ul className="p-3 space-y-1.5 border-l-2 border-orange-300/80 dark:border-orange-700/70 ml-3 my-2">
                                      {mindMapData.pitfalls.length === 0 ? (
                                        <li className="px-2.5 py-1.5 text-xs text-stone-600 dark:text-stone-300">
                                          Ghi chú thêm lỗi hay gặp khi luyện tập bài này.
                                        </li>
                                      ) : (
                                        mindMapData.pitfalls.map((pitfall, pIdx) => (
                                          <li key={pIdx}>
                                            <button
                                              type="button"
                                              onClick={() => {
                                                markLessonMilestone(activeLesson.id, 'mindmapDone');
                                                scrollToElementId(
                                                  activeLesson.commonPitfalls &&
                                                    activeLesson.commonPitfalls.length > 0
                                                    ? `lesson-pitfalls-${activeLesson.id}`
                                                    : `lesson-theory-${activeLesson.id}`
                                                );
                                              }}
                                              className="w-full text-left px-2.5 py-1.5 rounded-lg bg-[#FFFFFF]/90 dark:bg-[#1C1B19]/90 border border-orange-200/60 dark:border-orange-900/45 hover:border-orange-400 dark:hover:border-orange-500 text-xs text-[#1C1917] dark:text-[#F2EFE9] leading-snug transition-colors cursor-pointer flex items-start gap-2"
                                            >
                                              <span className="text-orange-600 dark:text-orange-400 shrink-0 mt-0.5">
                                                !
                                              </span>
                                              <span className="min-w-0 flex-1 line-clamp-2">
                                                <InlineMathText text={cleanMarkdownSnippet(pitfall)} />
                                              </span>
                                            </button>
                                          </li>
                                        ))
                                      )}
                                    </ul>
                                  )}
                                </div>

                                {/* Branch 4: Thực hành (Emerald) */}
                                <div className="rounded-xl border border-emerald-200/85 dark:border-emerald-900/60 bg-emerald-50/35 dark:bg-emerald-950/15 overflow-hidden">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleToggleMindMapBranch(activeLesson.id, 'practice')
                                    }
                                    aria-expanded={mindMapBranches.practice}
                                    className="w-full px-3.5 py-2.5 bg-emerald-50/85 dark:bg-emerald-950/40 border-b border-emerald-200/70 dark:border-emerald-900/50 flex items-center justify-between gap-2 text-left cursor-pointer"
                                  >
                                    <span className="flex items-center gap-2 min-w-0">
                                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 dark:bg-emerald-400 shrink-0" />
                                      <span className="text-xs font-semibold text-emerald-950 dark:text-emerald-200 truncate">
                                        4. Thực hành
                                      </span>
                                      <span className="text-[11px] font-sans tabular-nums text-emerald-800 dark:text-emerald-300">
                                        ({activeLessonProg.passedCount}/{activeLessonProg.totalExercises})
                                      </span>
                                    </span>
                                    {mindMapBranches.practice ? (
                                      <ChevronUp className="w-3.5 h-3.5 text-emerald-800 dark:text-emerald-300 shrink-0" />
                                    ) : (
                                      <ChevronDown className="w-3.5 h-3.5 text-emerald-800 dark:text-emerald-300 shrink-0" />
                                    )}
                                  </button>

                                  {mindMapBranches.practice && (
                                    <ul className="p-3 space-y-1.5 border-l-2 border-emerald-300/80 dark:border-emerald-700/70 ml-3 my-2">
                                      {mindMapData.exercises.length === 0 ? (
                                        <li className="px-2.5 py-1.5 text-xs text-stone-600 dark:text-stone-300">
                                          Bài học tự thêm — tự kiểm tra kiến thức qua nút Hỏi {em}.
                                        </li>
                                      ) : (
                                        mindMapData.exercises.map((ex) => {
                                          const tier = EXERCISE_TIER_STYLES[ex.difficulty];
                                          const isPassed = activeLessonProg.passedExerciseIds.includes(
                                            ex.id
                                          );
                                          return (
                                            <li
                                              key={ex.id}
                                              className="flex items-center gap-1.5 rounded-lg bg-[#FFFFFF]/90 dark:bg-[#1C1B19]/90 border border-emerald-200/60 dark:border-emerald-900/45 px-2.5 py-1.5"
                                            >
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  toggleLessonExercisePassed(activeLesson.id, ex.id)
                                                }
                                                aria-label={
                                                  isPassed
                                                    ? `Bỏ đánh dấu xong ${ex.title}`
                                                    : `Đánh dấu xong ${ex.title}`
                                                }
                                                className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                                                  isPassed
                                                    ? 'border-emerald-600 bg-emerald-600 text-white dark:border-emerald-500 dark:bg-emerald-500 dark:text-[#141312]'
                                                    : 'border-stone-300 dark:border-stone-600 text-transparent hover:border-emerald-500'
                                                }`}
                                              >
                                                <Check className="w-3 h-3" />
                                              </button>
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  markLessonMilestone(activeLesson.id, 'mindmapDone');
                                                  setExerciseDifficultyFilter('all');
                                                  scrollToElementId(`lesson-exercise-${ex.id}`);
                                                }}
                                                className="min-w-0 flex-1 flex items-center justify-between gap-2 text-left cursor-pointer"
                                              >
                                                <span
                                                  className={`text-xs leading-snug truncate ${
                                                    isPassed
                                                      ? 'text-emerald-800 dark:text-emerald-300 font-medium'
                                                      : 'text-[#1C1917] dark:text-[#F2EFE9]'
                                                  }`}
                                                >
                                                  {ex.title}
                                                </span>
                                                <span
                                                  className={`text-[10.5px] font-semibold shrink-0 ${tier.textCls}`}
                                                >
                                                  {tier.label}
                                                </span>
                                              </button>
                                            </li>
                                          );
                                        })
                                      )}
                                    </ul>
                                  )}
                                </div>
                              </div>

                              {/* AI-Extracted Interactive Hierarchical Mindmap Nodes (for imported study pack lessons) */}
                              {activeLesson.importedMindmapNodes &&
                                activeLesson.importedMindmapNodes.length > 0 && (
                                  <div className="mt-4 pt-4 border-t border-[#EFECE6] dark:border-[#262422] space-y-2.5">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                      <div>
                                        <p className="text-xs font-semibold text-teal-900 dark:text-teal-200">
                                          {activeLesson.kind === 'imported'
                                            ? '🌿 Sơ đồ tư duy tương tác trích xuất từ tài liệu'
                                            : '🌿 Sơ đồ tư duy tổng hợp trọng tâm bài học'}
                                        </p>
                                        <p className="text-[11px] text-stone-500 dark:text-stone-400">
                                          Bấm tiêu đề nhánh để mở/thu gọn · Bấm từng ý để đánh dấu đã nắm chắc
                                        </p>
                                      </div>
                                      <span className="text-[11px] font-sans tabular-nums text-stone-500 dark:text-stone-400">
                                        {activeLesson.importedMindmapNodes.length} nhánh chính
                                      </span>
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                      {activeLesson.importedMindmapNodes.map((node, nIdx) => {
                                        const branchKey = `${activeLesson.id}-mm-${nIdx}`;
                                        const isCollapsed = Boolean(
                                          collapsedImportedNodes[branchKey]
                                        );
                                        const children = node.children || [];
                                        const checkedCount = children.filter((_, cIdx) =>
                                          Boolean(checkedImportedNodes[`${branchKey}-${cIdx}`])
                                        ).length;

                                        return (
                                          <div
                                            key={`${node.label}-${nIdx}`}
                                            className="rounded-xl border border-teal-200/80 dark:border-teal-900/60 bg-teal-50/40 dark:bg-teal-950/20 overflow-hidden"
                                          >
                                            <button
                                              type="button"
                                              onClick={() => {
                                                setCollapsedImportedNodes((prev) => ({
                                                  ...prev,
                                                  [branchKey]: !prev[branchKey],
                                                }));
                                                markLessonMilestone(activeLesson.id, 'mindmapDone');
                                              }}
                                              aria-expanded={!isCollapsed}
                                              className="w-full px-3.5 py-2.5 bg-teal-50/85 dark:bg-teal-950/40 flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-teal-100/60 dark:hover:bg-teal-950/60 transition-colors"
                                            >
                                              <span className="text-xs font-semibold text-teal-950 dark:text-teal-200 flex items-center gap-2 min-w-0">
                                                <span className="inline-flex items-center justify-center w-5 h-5 rounded-md bg-teal-600/15 dark:bg-teal-400/15 text-teal-800 dark:text-teal-300 font-sans tabular-nums text-[10px] shrink-0">
                                                  {nIdx + 1}
                                                </span>
                                                <span className="min-w-0 truncate">
                                                  <InlineMathText text={node.label} />
                                                </span>
                                              </span>
                                              <span className="flex items-center gap-1.5 shrink-0">
                                                {children.length > 0 && (
                                                  <span className="text-[10px] font-sans tabular-nums text-teal-700 dark:text-teal-300">
                                                    {checkedCount}/{children.length}
                                                  </span>
                                                )}
                                                {isCollapsed ? (
                                                  <ChevronDown className="w-3.5 h-3.5 text-teal-700 dark:text-teal-300" />
                                                ) : (
                                                  <ChevronUp className="w-3.5 h-3.5 text-teal-700 dark:text-teal-300" />
                                                )}
                                              </span>
                                            </button>

                                            {!isCollapsed && children.length > 0 && (
                                              <ul className="p-3 space-y-1.5 border-l-2 border-teal-300/80 dark:border-teal-700/70 ml-3 my-2">
                                                {children.map((child, chIdx) => {
                                                  const leafKey = `${branchKey}-${chIdx}`;
                                                  const leafChecked = Boolean(
                                                    checkedImportedNodes[leafKey]
                                                  );
                                                  return (
                                                    <li key={chIdx}>
                                                      <button
                                                        type="button"
                                                        onClick={() => {
                                                          setCheckedImportedNodes((prev) => ({
                                                            ...prev,
                                                            [leafKey]: !prev[leafKey],
                                                          }));
                                                          markLessonMilestone(
                                                            activeLesson.id,
                                                            'mindmapDone'
                                                          );
                                                        }}
                                                        className={`w-full text-left px-2.5 py-1.5 rounded-lg border text-xs leading-snug transition-colors cursor-pointer flex items-start gap-2 ${
                                                          leafChecked
                                                            ? 'border-emerald-300 dark:border-emerald-800/70 bg-emerald-50/80 dark:bg-emerald-950/35 text-emerald-950 dark:text-emerald-200'
                                                            : 'border-teal-200/60 dark:border-teal-900/45 bg-[#FFFFFF]/90 dark:bg-[#1C1B19]/90 text-[#292524] dark:text-[#E5E0D8] hover:border-teal-400 dark:hover:border-teal-600'
                                                        }`}
                                                      >
                                                        <span
                                                          className={`mt-0.5 w-3.5 h-3.5 rounded border flex items-center justify-center shrink-0 ${
                                                            leafChecked
                                                              ? 'border-emerald-600 bg-emerald-600 text-white dark:border-emerald-500 dark:bg-emerald-500 dark:text-[#141312]'
                                                              : 'border-stone-300 dark:border-stone-600 text-transparent'
                                                          }`}
                                                        >
                                                          <Check className="w-2.5 h-2.5" />
                                                        </span>
                                                        <span className="min-w-0 flex-1">
                                                          <InlineMathText text={child} />
                                                        </span>
                                                      </button>
                                                    </li>
                                                  );
                                                })}
                                              </ul>
                                            )}
                                          </div>
                                        );
                                      })}
                                    </div>
                                  </div>
                                )}
                            </div>
                          </section>

                          {/* KHỐI 1 — Lý thuyết cốt lõi */}
                          <section
                            id={`lesson-theory-${activeLesson.id}`}
                            className="scroll-mt-6 rounded-2xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] overflow-hidden"
                          >
                            <div className="px-5 sm:px-6 py-3.5 border-b border-[#EFECE6] dark:border-[#262422] bg-[#FAF9F6] dark:bg-[#181715] flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2.5">
                                <span className="w-7 h-7 rounded-lg bg-[#1C1917]/8 dark:bg-[#F2EFE9]/10 text-[#1C1917] dark:text-[#F2EFE9] flex items-center justify-center shrink-0">
                                  <BookOpen className="w-4 h-4" />
                                </span>
                                <h3 className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                                  1. Lý thuyết cốt lõi
                                </h3>
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  toggleLessonMilestone(activeLesson.id, 'theoryRead')
                                }
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-medium transition-colors cursor-pointer ${
                                  activeLessonProg.theoryRead
                                    ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/35 dark:text-emerald-300'
                                    : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-stone-600 dark:text-stone-300 hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
                                }`}
                              >
                                <Check className="w-3 h-3" />
                                <span>
                                  {activeLessonProg.theoryRead ? 'Đã đọc lý thuyết' : 'Đánh dấu đã đọc'}
                                </span>
                              </button>
                            </div>
                            <div className="p-5 sm:p-7">
                              <MarkdownRenderer
                                content={activeLesson.theoryMarkdown}
                                inlineCodeStyle={lessonInlineCodeStyle}
                              />
                            </div>
                          </section>

                          {/* KHỐI 1B — Bảng công thức trọng tâm (Formula Sheet cho bài nhập AI) */}
                          {activeLesson.formulaSheet && activeLesson.formulaSheet.length > 0 && (
                            <section
                              id={`lesson-formulas-${activeLesson.id}`}
                              className="scroll-mt-6 rounded-2xl border border-teal-200/85 dark:border-teal-900/60 bg-[#FFFFFF] dark:bg-[#1C1B19] overflow-hidden"
                            >
                              <div className="px-5 sm:px-6 py-3.5 border-b border-teal-200/70 dark:border-teal-900/50 bg-teal-50/70 dark:bg-teal-950/30 flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <span className="w-7 h-7 rounded-lg bg-teal-600/15 dark:bg-teal-400/15 text-teal-800 dark:text-teal-300 flex items-center justify-center shrink-0">
                                    <Sigma className="w-4 h-4" />
                                  </span>
                                  <div className="min-w-0">
                                    <h3 className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                                      Bảng công thức trọng tâm (Formula Sheet)
                                    </h3>
                                    <p className="text-[11px] text-stone-600 dark:text-stone-300">
                                      {activeLesson.formulaSheet.length} công thức / định lý cốt lõi · Bấm biểu tượng sao chép để lấy mã LaTeX
                                    </p>
                                  </div>
                                </div>
                              </div>

                              <div className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-3.5">
                                {activeLesson.formulaSheet.map((item, fIdx) => {
                                  const fKey = `${activeLesson.id}-formula-${fIdx}`;
                                  const isCopied = copiedFormulaKey === fKey;
                                  return (
                                    <div
                                      key={fKey}
                                      className="min-w-0 rounded-xl border border-[#E6E2DA] dark:border-[#2E2C28] bg-[#FAF9F6]/80 dark:bg-[#161513] p-4 flex flex-col justify-between gap-2.5"
                                    >
                                      <div className="flex items-start justify-between gap-2">
                                        <p className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9] leading-snug">
                                          <InlineMathText text={item.name} />
                                        </p>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            navigator.clipboard?.writeText(item.formula);
                                            setCopiedFormulaKey(fKey);
                                            setTimeout(() => {
                                              setCopiedFormulaKey((cur) =>
                                                cur === fKey ? null : cur
                                              );
                                            }, 1800);
                                          }}
                                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[10px] font-medium text-stone-600 dark:text-stone-300 hover:text-[#1C1917] dark:hover:text-[#F2EFE9] shrink-0 cursor-pointer"
                                          title="Sao chép mã LaTeX"
                                        >
                                          {isCopied ? (
                                            <>
                                              <Check className="w-3 h-3 text-emerald-600" />
                                              <span>Đã chép</span>
                                            </>
                                          ) : (
                                            <>
                                              <Copy className="w-3 h-3" />
                                              <span>LaTeX</span>
                                            </>
                                          )}
                                        </button>
                                      </div>

                                      <div className="px-3 py-2.5 rounded-lg border border-teal-200/70 dark:border-teal-900/50 bg-[#FFFFFF] dark:bg-[#1C1B19] text-sm text-[#1C1917] dark:text-[#F2EFE9] overflow-x-auto [&>div>p]:my-0">
                                        <MarkdownRenderer
                                          content={item.formula}
                                          compact
                                          inlineCodeStyle={lessonInlineCodeStyle}
                                        />
                                      </div>

                                      {item.usage && (
                                        <p className="text-[11.5px] leading-relaxed text-stone-600 dark:text-stone-300">
                                          <span className="font-semibold text-teal-800 dark:text-teal-300">
                                            Khi nào dùng:{' '}
                                          </span>
                                          <InlineMathText text={item.usage} />
                                        </p>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            </section>
                          )}

                          {/* KHỐI 2 — Bảng so sánh nhanh (if present) */}
                          {activeLesson.comparisonTable && (
                            <section className="rounded-2xl border border-indigo-200/80 dark:border-indigo-900/60 bg-[#FFFFFF] dark:bg-[#1C1B19] overflow-hidden min-w-0 max-w-full">
                              <div className="px-5 sm:px-6 py-3.5 border-b border-indigo-200/70 dark:border-indigo-900/50 bg-indigo-50/70 dark:bg-indigo-950/30 flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <span className="w-7 h-7 rounded-lg bg-indigo-600/12 dark:bg-indigo-400/15 text-indigo-700 dark:text-indigo-300 flex items-center justify-center shrink-0">
                                    <Table2 className="w-4 h-4" />
                                  </span>
                                  <div className="min-w-0">
                                    <h3 className="text-sm font-semibold text-indigo-950 dark:text-indigo-200">
                                      2. Bảng so sánh nhanh
                                    </h3>
                                    <p className="text-xs text-indigo-800/80 dark:text-indigo-300/80 truncate">
                                      {activeLesson.comparisonTable.title}
                                    </p>
                                  </div>
                                </div>
                              </div>

                              <div className="p-4 sm:p-6 max-w-full overflow-x-auto">
                                <table className="w-full min-w-[540px] border-collapse text-left text-xs sm:text-[13px]">
                                  <thead>
                                    <tr className="bg-indigo-50/80 dark:bg-indigo-950/40">
                                      {activeLesson.comparisonTable.headers.map((header, hIdx) => (
                                        <th
                                          key={hIdx}
                                          className="px-3.5 py-2.5 border border-[#DFDBD2] dark:border-[#32302C] font-semibold text-[#1C1917] dark:text-[#F2EFE9] align-top"
                                        >
                                          <div className="[&>div>p]:my-0 [&>div>p]:text-xs sm:[&>div>p]:text-[13px] [&>div>p]:font-semibold">
                                            <MarkdownRenderer
                                              content={header}
                                              compact
                                              inlineCodeStyle={lessonInlineCodeStyle}
                                            />
                                          </div>
                                        </th>
                                      ))}
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {activeLesson.comparisonTable.rows.map((row, rIdx) => (
                                      <tr
                                        key={rIdx}
                                        className={
                                          rIdx % 2 === 1
                                            ? 'bg-[#FAF9F6] dark:bg-[#171614]'
                                            : 'bg-[#FFFFFF] dark:bg-[#1C1B19]'
                                        }
                                      >
                                        {row.map((cell, cIdx) => (
                                          <td
                                            key={cIdx}
                                            className={`px-3.5 py-2.5 border border-[#E6E2DA] dark:border-[#2D2B28] align-top leading-relaxed ${
                                              cIdx === 0
                                                ? 'font-medium text-[#1C1917] dark:text-[#F2EFE9]'
                                                : 'text-[#292524] dark:text-[#E5E0D8]'
                                            }`}
                                          >
                                            <div className="[&>div>p]:my-0 [&>div>p]:text-xs sm:[&>div>p]:text-[13px] [&>div>p]:leading-relaxed">
                                              <MarkdownRenderer
                                                content={cell}
                                                compact
                                                inlineCodeStyle={lessonInlineCodeStyle}
                                              />
                                            </div>
                                          </td>
                                        ))}
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            </section>
                          )}

                          {/* KHỐI 3 — Hình ảnh minh họa trực quan (LessonDiagram + Nano Banana 3 AI) */}
                          <section className="rounded-2xl border border-teal-200/80 dark:border-teal-900/60 bg-[#FFFFFF] dark:bg-[#1C1B19] overflow-hidden">
                            <div className="px-5 sm:px-6 py-3.5 border-b border-teal-200/70 dark:border-teal-900/50 bg-teal-50/75 dark:bg-teal-950/30 flex flex-wrap items-center justify-between gap-2.5">
                              <div className="flex items-center gap-2.5">
                                <span className="w-7 h-7 rounded-lg bg-teal-600/12 dark:bg-teal-400/15 text-teal-700 dark:text-teal-300 flex items-center justify-center shrink-0">
                                  <ImageIcon className="w-4 h-4" />
                                </span>
                                <h3 className="text-sm font-semibold text-teal-950 dark:text-teal-200">
                                  3. Hình ảnh minh họa trực quan
                                </h3>
                              </div>

                              <div className="flex flex-wrap items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  disabled={isIllustrating}
                                  onClick={() => {
                                    playSoftTap();
                                    setImagePromptInitialTab('create');
                                    setImagePromptLesson(activeLesson);
                                  }}
                                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-700 text-white hover:bg-teal-800 dark:bg-teal-400 dark:text-[#141312] dark:hover:bg-teal-300 text-xs font-semibold transition-colors disabled:opacity-55 whitespace-nowrap shrink-0 cursor-pointer"
                                >
                                  {isIllustrating ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  ) : (
                                    <Wand2 className="w-3.5 h-3.5" />
                                  )}
                                  <span>
                                    {isIllustrating
                                      ? 'Đang vẽ bằng Nano Banana 3...'
                                      : generatedIllust
                                        ? 'Vẽ lại / Sửa mô tả AI ✨'
                                        : 'Nhập mô tả & Vẽ ảnh AI ✨'}
                                  </span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    playSoftTap();
                                    setImagePromptInitialTab('history');
                                    setImagePromptLesson(activeLesson);
                                  }}
                                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-teal-300/80 dark:border-teal-700/70 bg-[#FFFFFF]/90 dark:bg-[#1C1B19] text-teal-900 dark:text-teal-200 hover:bg-teal-100/70 dark:hover:bg-teal-950/60 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                                  title="Xem lại kho ảnh minh họa AI đã vẽ"
                                >
                                  <History className="w-3.5 h-3.5 shrink-0" />
                                  <span>Lịch sử ảnh ({illustrationHistoryCount}) 🖼️</span>
                                </button>
                                {onOpenMath3DStudio && activeSubject.domain !== 'language' && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      playSoftTap();
                                      onOpenMath3DStudio(
                                        `Vẽ mô hình 3D trực quan cho bài: ${activeLesson.title} (${activeSubject.code})`
                                      );
                                    }}
                                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-indigo-300/80 dark:border-indigo-700/70 bg-indigo-50/90 dark:bg-indigo-950/40 text-indigo-900 dark:text-indigo-200 hover:bg-indigo-100 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                                    title="Mở Xưởng AI 3D Google (Gemini 4 3D & Genie 4)"
                                  >
                                    <Box className="w-3.5 h-3.5 shrink-0" />
                                    <span>Hình 3D Toán 🧊</span>
                                  </button>
                                )}
                              </div>
                            </div>

                            <div className="p-4 sm:p-6 space-y-4">
                              {/* Built-in Interactive SVG Diagram */}
                              {activeLesson.diagramId && (
                                <div className="rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] overflow-hidden">
                                  <LessonDiagram type={activeLesson.diagramId} />
                                </div>
                              )}

                              {/* Visual Caption */}
                              {activeLesson.visualCaption && (
                                <div className="p-3.5 rounded-xl bg-teal-50/50 dark:bg-teal-950/20 border border-teal-200/60 dark:border-teal-900/40 text-xs sm:text-[13px] leading-relaxed text-[#292524] dark:text-[#E5E0D8] [&>div>p]:my-0 [&>div>p]:text-xs sm:[&>div>p]:text-[13px]">
                                  <MarkdownRenderer
                                    content={`**Ghi chú minh họa:** ${activeLesson.visualCaption}`}
                                    compact
                                    inlineCodeStyle={lessonInlineCodeStyle}
                                  />
                                </div>
                              )}

                              {/* Subtle invitation when no diagram or generated image yet */}
                              {!activeLesson.diagramId &&
                                !activeLesson.visualCaption &&
                                !generatedIllust &&
                                !isIllustrating && (
                                  <p className="text-xs text-[#6B655E] dark:text-[#9B958C] leading-relaxed">
                                    {anh} bấm <strong>Nhập mô tả &amp; Vẽ ảnh AI ✨</strong> để tự gõ ý tưởng và nhờ {emLower} dùng Nano Banana 3 vẽ sơ đồ PNG, nền trong suốt hoặc Vector SVG riêng cho bài “{activeLesson.shortTitle}”.
                                  </p>
                                )}

                              {/* AI Illustration Loading State */}
                              {isIllustrating && (
                                <div className="p-6 rounded-xl border border-dashed border-teal-300 dark:border-teal-800 bg-teal-50/40 dark:bg-teal-950/20 flex flex-col items-center justify-center gap-2 text-center">
                                  <Loader2 className="w-5 h-5 animate-spin text-teal-700 dark:text-teal-300" />
                                  <p className="text-xs font-medium text-teal-900 dark:text-teal-200">
                                    {em} đang vẽ tranh minh họa trực quan bằng Nano Banana 3 cho bài này...
                                  </p>
                                </div>
                              )}

                              {/* AI Illustration Error State (when no versions exist yet) */}
                              {illustError && !isIllustrating && !generatedIllust && (
                                <div className="p-3.5 rounded-xl border border-rose-200 dark:border-rose-800/60 bg-rose-50/70 dark:bg-rose-950/25 flex flex-wrap items-center justify-between gap-2">
                                  <p className="text-xs text-rose-800 dark:text-rose-200">
                                    {illustError}
                                  </p>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setImagePromptInitialTab('create');
                                      setImagePromptLesson(activeLesson);
                                    }}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-300 dark:border-rose-700 text-xs font-medium text-rose-800 dark:text-rose-200 cursor-pointer"
                                  >
                                    <RefreshCw className="w-3 h-3" />
                                    <span>Chỉnh mô tả &amp; thử lại</span>
                                  </button>
                                </div>
                              )}

                              {/* Rendered Nano Banana 3 Illustration with Versions & Direct Feedback */}
                              {generatedIllust && generatedIllust.versions.length > 0 && !isIllustrating && (
                                <InteractiveGeneratedImage
                                  title={`Tranh minh họa AI · ${activeLesson.shortTitle}`}
                                  titleHint={activeLesson.shortTitle}
                                  versions={generatedIllust.versions}
                                  activeVersionIndex={generatedIllust.activeIndex}
                                  onSelectVersion={(idx) => {
                                    const cur = aiIllustrationsRef.current[activeLesson.id];
                                    if (!cur) return;
                                    setAiIllustrations((prev) => ({
                                      ...prev,
                                      [activeLesson.id]: { ...cur, activeIndex: idx },
                                    }));
                                    const now = new Date().toISOString();
                                    void saveIllustrationRecord({
                                      id: `lesson-${activeLesson.id}`,
                                      title: activeLesson.shortTitle || activeLesson.title,
                                      source: 'lesson',
                                      sourceLabel: `Giáo trình · ${activeLesson.title}`,
                                      lessonId: activeLesson.id,
                                      activeVersionIndex: idx,
                                      versions: cur.versions,
                                      createdAt: cur.createdAt || now,
                                      updatedAt: now,
                                    });
                                  }}
                                  onRevise={(feedback, baseVersion, reviseOptions) =>
                                    handleReviseLessonIllustration(
                                      activeLesson,
                                      feedback,
                                      baseVersion,
                                      reviseOptions
                                    )
                                  }
                                  onUpdateSvgContent={(versionId, nextSvg, nextDataUrl) => {
                                    const cur = aiIllustrationsRef.current[activeLesson.id];
                                    if (!cur) return;
                                    const nextVersions = cur.versions.map((v) =>
                                      v.id === versionId
                                        ? {
                                            ...v,
                                            svgContent: nextSvg,
                                            imageUrl: nextDataUrl,
                                            outputFormat: 'svg' as const,
                                          }
                                        : v
                                    );
                                    setAiIllustrations((prev) => ({
                                      ...prev,
                                      [activeLesson.id]: { ...cur, versions: nextVersions },
                                    }));
                                    const now = new Date().toISOString();
                                    void saveIllustrationRecord({
                                      id: `lesson-${activeLesson.id}`,
                                      title: activeLesson.shortTitle || activeLesson.title,
                                      source: 'lesson',
                                      sourceLabel: `Giáo trình · ${activeLesson.title}`,
                                      lessonId: activeLesson.id,
                                      activeVersionIndex: cur.activeIndex,
                                      versions: nextVersions,
                                      createdAt: cur.createdAt || now,
                                      updatedAt: now,
                                    });
                                  }}
                                  revising={isRevisingIllust}
                                  revisionError={illustError || null}
                                  onClearRevisionError={() =>
                                    setIllustrationErrors((prev) => {
                                      const next = { ...prev };
                                      delete next[activeLesson.id];
                                      return next;
                                    })
                                  }
                                  onEditPrompt={() => {
                                    setImagePromptInitialTab('create');
                                    setImagePromptLesson(activeLesson);
                                  }}
                                  accent="teal"
                                  renderMarkdownCaption={(cap) => (
                                    <MarkdownRenderer
                                      content={cap}
                                      compact
                                      inlineCodeStyle={lessonInlineCodeStyle}
                                    />
                                  )}
                                  userName={anh}
                                  companionName={em}
                                />
                              )}
                            </div>
                          </section>

                          {/* KHỐI 4 — Ví dụ minh họa từng bước (workedExamples) */}
                          {trace && (
                            <InteractiveTraceBox
                              key={trace.id}
                              sample={trace}
                              onPractice={() => openArenaPractice(trace.practiceProblemId)}
                            />
                          )}
                          {activeLesson.workedExamples && activeLesson.workedExamples.length > 0 && (
                            <section
                              id={`lesson-examples-${activeLesson.id}`}
                              className="scroll-mt-6 rounded-2xl border border-violet-200/80 dark:border-violet-900/60 bg-[#FFFFFF] dark:bg-[#1C1B19] overflow-hidden"
                            >
                              <div className="px-5 sm:px-6 py-3.5 border-b border-violet-200/70 dark:border-violet-900/50 bg-violet-50/75 dark:bg-violet-950/30 flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2.5">
                                  <span className="w-7 h-7 rounded-lg bg-violet-600/12 dark:bg-violet-400/15 text-violet-700 dark:text-violet-300 flex items-center justify-center shrink-0">
                                    <Code2 className="w-4 h-4" />
                                  </span>
                                  <h3 className="text-sm font-semibold text-violet-950 dark:text-violet-200">
                                    4. Ví dụ minh họa từng bước
                                  </h3>
                                </div>
                                <div className="flex items-center gap-2.5">
                                  <span className="text-xs font-sans tabular-nums text-violet-800 dark:text-violet-300">
                                    {activeLesson.workedExamples.length} ví dụ
                                  </span>
                                  {activeSubject.curriculumTrackId !== 'cpp' && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        markLessonMilestone(activeLesson.id, 'examplesDone')
                                      }
                                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                                        activeLessonProg.examplesDone
                                          ? 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-[#141312]'
                                          : 'border border-violet-300 dark:border-violet-800 bg-[#FFFFFF] dark:bg-[#1C1B19] text-violet-900 dark:text-violet-200 hover:bg-violet-50 dark:hover:bg-violet-950/40'
                                      }`}
                                    >
                                      <Check className="w-3.5 h-3.5" />
                                      <span>
                                        {activeLessonProg.examplesDone
                                          ? 'Đã xem ví dụ ✓'
                                          : 'Đánh dấu đã hiểu ví dụ'}
                                      </span>
                                    </button>
                                  )}
                                </div>
                              </div>

                              <div className="divide-y divide-[#EFECE6] dark:divide-[#262422]">
                                {activeLesson.workedExamples.map((example, exIdx) => {
                                  const isCppExample = activeSubject.curriculumTrackId === 'cpp';
                                  const copyKey = `${activeLesson.id}-ex-${exIdx}`;
                                  const isCopied = copiedExampleKey === copyKey;
                                  const hasOutput = Boolean(
                                    example.output && example.output.trim().length > 0
                                  );
                                  const isPredictEnabled =
                                    isCppExample &&
                                    hasOutput &&
                                    (predictChallengeEnabled[copyKey] ?? exIdx === 0);
                                  const isOutputRevealed =
                                    !isPredictEnabled || Boolean(predictRevealed[copyKey]);
                                  const predictInputVal = predictInputs[copyKey] ?? '';
                                  const predictResult = predictResults[copyKey];
                                  const isMultiLineOutput =
                                    hasOutput && example.output.includes('\n');
                                  const exampleCodeLabel = isCppExample
                                    ? 'Code C++17'
                                    : activeSubject.curriculumTrackId === 'toeic'
                                      ? 'Phân tích cấu trúc & bẫy đáp án'
                                      : activeSubject.curriculumTrackId === 'web'
                                        ? 'Mã nguồn / Tình huống kỹ thuật'
                                        : 'Kịch bản áp dụng thực tế';

                                  return (
                                    <div
                                      key={copyKey}
                                      id={`worked-example-${activeLesson.id}-${exIdx}`}
                                      className="scroll-mt-6 p-5 sm:p-6 space-y-4"
                                    >
                                      {/* Example Title + Predict Toggle + Run Now Button (C++ only) */}
                                      <div className="flex flex-wrap items-start justify-between gap-3">
                                        <h4 className="text-sm sm:text-base font-semibold text-[#1C1917] dark:text-[#F2EFE9] leading-snug">
                                          {example.title}
                                        </h4>
                                        {isCppExample && (
                                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                                            {hasOutput && (
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  handleTogglePredictMode(
                                                    copyKey,
                                                    !isOutputRevealed
                                                  )
                                                }
                                                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                                                  !isOutputRevealed
                                                    ? 'border-amber-300/90 bg-amber-50/90 text-amber-900 hover:bg-amber-100/80 dark:border-amber-700/70 dark:bg-amber-950/40 dark:text-amber-200 dark:hover:bg-amber-950/60'
                                                    : 'border-violet-200/90 bg-violet-50/70 text-violet-800 hover:bg-violet-100/80 dark:border-violet-800/60 dark:bg-violet-950/30 dark:text-violet-200 dark:hover:bg-violet-950/50'
                                                }`}
                                              >
                                                {!isOutputRevealed ? (
                                                  <>
                                                    <Eye className="w-3.5 h-3.5" />
                                                    <span>Xem luôn Output</span>
                                                  </>
                                                ) : (
                                                  <>
                                                    <Zap className="w-3.5 h-3.5" />
                                                    <span>
                                                      {predictResult
                                                        ? 'Thử đoán lại ⚡'
                                                        : 'Thử đoán trước ⚡'}
                                                    </span>
                                                  </>
                                                )}
                                              </button>
                                            )}
                                            <button
                                              type="button"
                                              onClick={() =>
                                                openWorkedExampleInCodeLab(
                                                  example,
                                                  exIdx,
                                                  activeLesson.id
                                                )
                                              }
                                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-violet-700 text-white hover:bg-violet-800 dark:bg-violet-400 dark:text-[#141312] dark:hover:bg-violet-300 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                                            >
                                              <Play className="w-3.5 h-3.5 fill-current" />
                                              <span>Chạy thử ngay ▶️</span>
                                            </button>
                                          </div>
                                        )}
                                      </div>

                                      {/* Scenario */}
                                      <div className="space-y-1">
                                        <p className="text-[11px] font-semibold text-[#6B655E] dark:text-[#9B958C]">
                                          {activeSubject.curriculumTrackId === 'toeic'
                                            ? 'Câu hỏi mẫu & Bẫy thường gặp'
                                            : 'Tình huống'}
                                        </p>
                                        <div className="text-xs sm:text-sm text-[#292524] dark:text-[#E5E0D8] [&>div>p]:my-0">
                                          <MarkdownRenderer
                                            content={example.scenario}
                                            compact
                                            inlineCodeStyle={lessonInlineCodeStyle}
                                          />
                                        </div>
                                      </div>

                                      {/* Code / Breakdown Block */}
                                      <div className="rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] overflow-hidden bg-[#181715] text-[#F2EFE9]">
                                        <div className="px-3.5 py-2 border-b border-[#2D2B28] bg-[#21201D] flex items-center justify-between gap-2">
                                          <span className="text-[11px] font-sans font-medium text-[#B5AFA6]">
                                            {exampleCodeLabel}
                                          </span>
                                          <button
                                            type="button"
                                            onClick={() =>
                                              handleCopyExampleCode(copyKey, example.code)
                                            }
                                            className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] text-[#D6D1C8] hover:text-white hover:bg-[#2F2D29] transition-colors cursor-pointer"
                                          >
                                            {isCopied ? (
                                              <>
                                                <Check className="w-3 h-3 text-emerald-400" />
                                                <span className="text-emerald-300">Đã chép</span>
                                              </>
                                            ) : (
                                              <>
                                                <Copy className="w-3 h-3" />
                                                <span>Sao chép</span>
                                              </>
                                            )}
                                          </button>
                                        </div>
                                        <pre
                                          className={`p-4 overflow-x-auto text-xs leading-relaxed text-[#F2EFE9] whitespace-pre-wrap ${
                                            isCppExample || activeSubject.curriculumTrackId === 'web'
                                              ? 'font-mono'
                                              : 'font-sans text-[13px]'
                                          }`}
                                        >
                                          <code
                                            className={
                                              isCppExample || activeSubject.curriculumTrackId === 'web'
                                                ? 'font-mono'
                                                : 'font-sans'
                                            }
                                          >
                                            {example.code}
                                          </code>
                                        </pre>
                                      </div>

                                      {/* Hidden Output State: Input + Compact "⚡ Đoán nhanh Output 30 giây" Box */}
                                      {!isOutputRevealed && hasOutput ? (
                                        <div className="space-y-3">
                                          <div className="rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] p-3.5 space-y-1.5">
                                            <p className="text-[11px] font-semibold text-[#6B655E] dark:text-[#9B958C]">
                                              Input (Đầu vào)
                                            </p>
                                            <pre className="font-mono text-xs leading-relaxed text-[#1C1917] dark:text-[#E5E0D8] whitespace-pre-wrap break-words">
                                              {example.input && example.input.trim()
                                                ? example.input
                                                : '(Không cần nhập Input)'}
                                            </pre>
                                          </div>

                                          <div className="rounded-xl border border-amber-200/90 dark:border-amber-800/60 bg-gradient-to-br from-amber-50/85 via-[#FFFDF8] to-violet-50/50 dark:from-amber-950/30 dark:via-[#1B1916] dark:to-violet-950/20 p-4 space-y-3">
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                              <div className="flex items-center gap-2">
                                                <span className="w-6 h-6 rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
                                                  <Zap className="w-3.5 h-3.5" />
                                                </span>
                                                <p className="text-xs sm:text-[13px] font-semibold text-amber-950 dark:text-amber-200">
                                                  ⚡ Đoán nhanh Output 30 giây
                                                </p>
                                              </div>
                                              <span className="text-[11px] text-[#6B655E] dark:text-[#9B958C]">
                                                {isMultiLineOutput
                                                  ? 'Ctrl + Enter để kiểm tra'
                                                  : 'Enter để kiểm tra'}
                                              </span>
                                            </div>

                                            <div className="space-y-2.5">
                                              {isMultiLineOutput ? (
                                                <textarea
                                                  rows={Math.min(
                                                    4,
                                                    Math.max(
                                                      2,
                                                      example.output.trim().split('\n').length
                                                    )
                                                  )}
                                                  value={predictInputVal}
                                                  onChange={(e) =>
                                                    setPredictInputs((prev) => ({
                                                      ...prev,
                                                      [copyKey]: e.target.value,
                                                    }))
                                                  }
                                                  onKeyDown={(e) => {
                                                    playTypingKeySound(e.key);
                                                    if (
                                                      (e.ctrlKey || e.metaKey) &&
                                                      e.key === 'Enter'
                                                    ) {
                                                      e.preventDefault();
                                                      handleCheckOutputPrediction(
                                                        copyKey,
                                                        example.output,
                                                        activeLesson.id
                                                      );
                                                    }
                                                  }}
                                                  placeholder={`Gõ nhanh kết quả ${anhLower} dự đoán chương trình sẽ in ra...`}
                                                  className="w-full px-3.5 py-2.5 rounded-xl border border-amber-200/90 dark:border-amber-800/60 bg-[#FFFFFF] dark:bg-[#141312] font-mono text-xs leading-relaxed text-[#1C1917] dark:text-[#F2EFE9] placeholder:text-[#9B958C] focus:outline-none focus:ring-2 focus:ring-amber-500/35 focus:border-amber-500 resize-y"
                                                />
                                              ) : (
                                                <input
                                                  type="text"
                                                  value={predictInputVal}
                                                  onChange={(e) =>
                                                    setPredictInputs((prev) => ({
                                                      ...prev,
                                                      [copyKey]: e.target.value,
                                                    }))
                                                  }
                                                  onKeyDown={(e) => {
                                                    playTypingKeySound(e.key);
                                                    if (e.key === 'Enter') {
                                                      e.preventDefault();
                                                      handleCheckOutputPrediction(
                                                        copyKey,
                                                        example.output,
                                                        activeLesson.id
                                                      );
                                                    }
                                                  }}
                                                  placeholder={`Gõ nhanh Output ${anhLower} dự đoán...`}
                                                  className="w-full px-3.5 py-2.5 rounded-xl border border-amber-200/90 dark:border-amber-800/60 bg-[#FFFFFF] dark:bg-[#141312] font-mono text-xs text-[#1C1917] dark:text-[#F2EFE9] placeholder:text-[#9B958C] focus:outline-none focus:ring-2 focus:ring-amber-500/35 focus:border-amber-500"
                                                />
                                              )}

                                              <div className="flex flex-wrap items-center justify-between gap-2">
                                                <div className="flex flex-wrap items-center gap-2">
                                                  <button
                                                    type="button"
                                                    disabled={!predictInputVal.trim()}
                                                    onClick={() =>
                                                      handleCheckOutputPrediction(
                                                        copyKey,
                                                        example.output,
                                                        activeLesson.id
                                                      )
                                                    }
                                                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-600 text-white hover:bg-amber-700 dark:bg-amber-400 dark:text-[#141312] dark:hover:bg-amber-300 text-xs font-semibold transition-colors disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                                                  >
                                                    <Zap className="w-3.5 h-3.5" />
                                                    <span>Kiểm tra ⚡</span>
                                                  </button>
                                                  <button
                                                    type="button"
                                                    onClick={() =>
                                                      handleTogglePredictMode(copyKey, true)
                                                    }
                                                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#E6E2DA] dark:border-[#34322E] bg-[#FFFFFF]/90 dark:bg-[#1C1B19] text-xs font-medium text-[#57534E] dark:text-[#B5AFA6] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] hover:border-[#A8A29E] transition-colors cursor-pointer"
                                                  >
                                                    <Eye className="w-3.5 h-3.5" />
                                                    <span>Xem luôn Output</span>
                                                  </button>
                                                </div>
                                                <span className="text-[11px] text-amber-900/75 dark:text-amber-300/80">
                                                  Output & Giải thích sẽ mở ngay sau khi thử
                                                </span>
                                              </div>
                                            </div>
                                          </div>
                                        </div>
                                      ) : (
                                        <>
                                          {/* Prediction Feedback Banner (shown when user checked a guess) */}
                                          {predictResult && (
                                            <div
                                              className={`p-3.5 rounded-xl border space-y-2 ${
                                                predictResult.status === 'correct'
                                                  ? 'border-emerald-200/90 dark:border-emerald-800/60 bg-emerald-50/80 dark:bg-emerald-950/30'
                                                  : 'border-amber-200/90 dark:border-amber-800/60 bg-amber-50/80 dark:bg-amber-950/30'
                                              }`}
                                            >
                                              <p
                                                className={`text-xs sm:text-[13px] font-semibold ${
                                                  predictResult.status === 'correct'
                                                    ? 'text-emerald-900 dark:text-emerald-200'
                                                    : 'text-amber-900 dark:text-amber-200'
                                                }`}
                                              >
                                                {predictResult.status === 'correct'
                                                  ? `✨ Chuẩn xác — À há! ${anh} đã đọc hiểu luồng chạy rồi đó`
                                                  : '💡 Gần đúng rồi — cùng đối chiếu đáp án & giải thích bên dưới nhé!'}
                                              </p>
                                              {predictResult.status === 'close' && (
                                                <div className="rounded-lg border border-amber-200/80 dark:border-amber-800/50 bg-[#FFFFFF]/80 dark:bg-[#141312]/70 px-3 py-2 space-y-1">
                                                  <p className="text-[11px] font-medium text-amber-900/80 dark:text-amber-300/85">
                                                    Dự đoán của {anhLower}:
                                                  </p>
                                                  <pre className="font-mono text-xs leading-relaxed text-[#292524] dark:text-[#E5E0D8] whitespace-pre-wrap break-words">
                                                    {predictResult.submitted}
                                                  </pre>
                                                </div>
                                              )}
                                            </div>
                                          )}

                                          {/* Parallel Input -> Output Frame (or single Result Card for non-C++) */}
                                          {isCppExample || (example.input && example.input.trim()) ? (
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                              <div className="rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] p-3.5 space-y-1.5">
                                                <p className="text-[11px] font-semibold text-[#6B655E] dark:text-[#9B958C]">
                                                  Input (Đầu vào)
                                                </p>
                                                <pre className="font-mono text-xs leading-relaxed text-[#1C1917] dark:text-[#E5E0D8] whitespace-pre-wrap break-words">
                                                  {example.input && example.input.trim()
                                                    ? example.input
                                                    : '(Không cần nhập Input)'}
                                                </pre>
                                              </div>
                                              <div className="rounded-xl border border-emerald-200/80 dark:border-emerald-900/60 bg-emerald-50/45 dark:bg-emerald-950/20 p-3.5 space-y-1.5">
                                                <p className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300 flex items-center gap-1">
                                                  <ArrowRight className="w-3 h-3" />
                                                  <span>Output (Kết quả)</span>
                                                </p>
                                                <pre className="font-mono text-xs leading-relaxed text-[#1C1917] dark:text-[#E5E0D8] whitespace-pre-wrap break-words">
                                                  {example.output}
                                                </pre>
                                              </div>
                                            </div>
                                          ) : (
                                            <div className="rounded-xl border border-emerald-200/80 dark:border-emerald-900/60 bg-emerald-50/45 dark:bg-emerald-950/20 p-3.5 space-y-1">
                                              <p className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300 flex items-center gap-1">
                                                <CheckCircle2 className="w-3.5 h-3.5" />
                                                <span>
                                                  {activeSubject.curriculumTrackId === 'toeic'
                                                    ? 'Chốt đáp án chuẩn'
                                                    : 'Kết quả & Ý nghĩa'}
                                                </span>
                                              </p>
                                              <p className="text-xs sm:text-[13px] font-semibold text-[#1C1917] dark:text-[#F2EFE9] leading-relaxed">
                                                {example.output}
                                              </p>
                                            </div>
                                          )}

                                          {/* Step-by-Step Explanation via MarkdownRenderer */}
                                          <div className="p-4 rounded-xl border border-violet-200/60 dark:border-violet-900/40 bg-violet-50/40 dark:bg-violet-950/20 space-y-1.5">
                                            <p className="text-xs font-semibold text-violet-900 dark:text-violet-200">
                                              Giải thích từng bước
                                            </p>
                                            <div className="[&>div>p]:my-1.5 [&>div>p]:text-xs sm:[&>div>p]:text-[13px]">
                                              <MarkdownRenderer
                                                content={example.explanation}
                                                compact
                                                inlineCodeStyle={lessonInlineCodeStyle}
                                              />
                                            </div>
                                          </div>
                                        </>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            </section>
                          )}

                          {/* KHỐI 4B — Ví dụ giải mẫu từng bước cho bài học nhập từ tài liệu AI */}
                          {(!activeLesson.workedExamples || activeLesson.workedExamples.length === 0) &&
                            activeLesson.importedWorkedExamples &&
                            activeLesson.importedWorkedExamples.length > 0 && (
                              <section
                                id={`lesson-examples-${activeLesson.id}`}
                                className="scroll-mt-6 rounded-2xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] overflow-hidden"
                              >
                                <div className="px-5 sm:px-6 py-3.5 border-b border-[#EFECE6] dark:border-[#262422] bg-violet-50/55 dark:bg-violet-950/20 flex flex-wrap items-center justify-between gap-2">
                                  <div className="flex items-center gap-2.5">
                                    <span className="w-7 h-7 rounded-lg bg-violet-600/12 dark:bg-violet-400/15 text-violet-700 dark:text-violet-300 flex items-center justify-center shrink-0">
                                      <FlaskConical className="w-4 h-4" />
                                    </span>
                                    <div>
                                      <h3 className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                                        4. Ví dụ giải mẫu từng bước ({activeLesson.importedWorkedExamples.length} bài)
                                      </h3>
                                      <p className="text-[11px] text-stone-600 dark:text-stone-300">
                                        Đọc đề bài → theo dõi từng bước giải KaTeX → đối chiếu đáp số cuối cùng
                                      </p>
                                    </div>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      markLessonMilestone(activeLesson.id, 'examplesDone')
                                    }
                                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                                      activeLessonProg.examplesDone
                                        ? 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-[#141312]'
                                        : 'border border-violet-300 dark:border-violet-800 bg-[#FFFFFF] dark:bg-[#1C1B19] text-violet-900 dark:text-violet-200 hover:bg-violet-50 dark:hover:bg-violet-950/40'
                                    }`}
                                  >
                                    <Check className="w-3.5 h-3.5" />
                                    <span>
                                      {activeLessonProg.examplesDone
                                        ? 'Đã xem ví dụ ✓'
                                        : 'Đánh dấu đã hiểu ví dụ'}
                                    </span>
                                  </button>
                                </div>

                                <div className="p-5 sm:p-6 space-y-5">
                                  {activeLesson.importedWorkedExamples.map((example, exIdx) => (
                                    <div
                                      key={`${activeLesson.id}-imp-ex-${exIdx}`}
                                      id={`imported-example-${activeLesson.id}-${exIdx}`}
                                      className="scroll-mt-6 rounded-xl border border-[#E6E2DA] dark:border-[#2E2C28] bg-[#FAF9F6]/70 dark:bg-[#161513] p-4 sm:p-5 space-y-3.5"
                                    >
                                      <div className="flex items-start gap-2.5">
                                        <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-md bg-violet-100 dark:bg-violet-950/60 text-violet-800 dark:text-violet-200 font-sans tabular-nums text-[11px] font-semibold shrink-0 mt-0.5">
                                          VD {exIdx + 1}
                                        </span>
                                        <h4 className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9] leading-snug">
                                          <InlineMathText text={example.title} />
                                        </h4>
                                      </div>

                                      <div className="p-3.5 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] space-y-1">
                                        <p className="text-[11px] font-semibold text-stone-500 dark:text-stone-400">
                                          Đề bài
                                        </p>
                                        <div className="text-xs sm:text-[13px] leading-relaxed text-[#1C1917] dark:text-[#F2EFE9] [&>div>p]:my-1">
                                          <MarkdownRenderer
                                            content={example.problem}
                                            compact
                                            inlineCodeStyle={lessonInlineCodeStyle}
                                          />
                                        </div>
                                      </div>

                                      {example.steps && example.steps.length > 0 && (
                                        <div className="space-y-2">
                                          <p className="text-xs font-semibold text-violet-900 dark:text-violet-200">
                                            Các bước giải chi tiết
                                          </p>
                                          <ol className="space-y-2">
                                            {example.steps.map((step, sIdx) => (
                                              <li
                                                key={sIdx}
                                                className="flex items-start gap-2.5 p-3 rounded-xl border border-violet-200/60 dark:border-violet-900/45 bg-violet-50/40 dark:bg-violet-950/20 text-xs sm:text-[13px] text-[#292524] dark:text-[#E5E0D8]"
                                              >
                                                <span className="w-5 h-5 rounded-md bg-violet-600/15 dark:bg-violet-400/15 text-violet-800 dark:text-violet-200 font-sans tabular-nums text-[11px] font-semibold flex items-center justify-center shrink-0 mt-0.5">
                                                  {sIdx + 1}
                                                </span>
                                                <div className="min-w-0 flex-1 [&>div>p]:my-0">
                                                  <MarkdownRenderer
                                                    content={step}
                                                    compact
                                                    inlineCodeStyle={lessonInlineCodeStyle}
                                                  />
                                                </div>
                                              </li>
                                            ))}
                                          </ol>
                                        </div>
                                      )}

                                      {example.answer && (
                                        <div className="p-3.5 rounded-xl border border-emerald-300/80 dark:border-emerald-800/60 bg-emerald-50/60 dark:bg-emerald-950/25 space-y-1">
                                          <p className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
                                            Đáp số / Kết luận
                                          </p>
                                          <div className="text-xs sm:text-[13px] font-medium text-emerald-950 dark:text-emerald-100 [&>div>p]:my-0">
                                            <MarkdownRenderer
                                              content={example.answer}
                                              compact
                                              inlineCodeStyle={lessonInlineCodeStyle}
                                            />
                                          </div>
                                        </div>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              </section>
                            )}

                          {/* KHỐI 5 — Cảnh báo lỗi hay gặp ⚠️ (commonPitfalls) */}
                          {activeLesson.commonPitfalls && activeLesson.commonPitfalls.length > 0 && (
                            <section
                              id={`lesson-pitfalls-${activeLesson.id}`}
                              className="scroll-mt-6 rounded-2xl border border-orange-200/90 dark:border-orange-800/60 bg-gradient-to-br from-amber-50/85 via-orange-50/65 to-rose-50/65 dark:from-amber-950/25 dark:via-orange-950/25 dark:to-rose-950/25 overflow-hidden"
                            >
                              <div className="px-5 sm:px-6 py-3.5 border-b border-orange-200/75 dark:border-orange-800/50 flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2.5">
                                  <span className="w-7 h-7 rounded-lg bg-orange-500/15 text-orange-700 dark:text-orange-300 flex items-center justify-center shrink-0">
                                    <AlertTriangle className="w-4 h-4" />
                                  </span>
                                  <div>
                                    <h3 className="text-sm font-semibold text-orange-950 dark:text-orange-200">
                                      5. Cảnh báo lỗi hay gặp ⚠️
                                    </h3>
                                    <p className="text-[11px] text-orange-900/80 dark:text-orange-200/85">
                                      {activeSubject.domain === 'language'
                                        ? 'Những bẫy kinh điển cần tránh khi làm bài thi TOEIC & ngoại ngữ'
                                        : 'Những bẫy kinh điển cần tránh khi lập trình & làm bài thi'}
                                    </p>
                                  </div>
                                </div>
                              </div>

                              <ul className="p-5 sm:p-6 space-y-3">
                                {activeLesson.commonPitfalls.map((pitfall, pIdx) => (
                                  <li
                                    key={pIdx}
                                    className="p-3.5 rounded-xl border border-orange-200/70 dark:border-orange-900/50 bg-[#FFFFFF]/80 dark:bg-[#1C1B19]/75 flex items-start gap-3"
                                  >
                                    <span className="w-6 h-6 rounded-lg bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 font-sans tabular-nums text-[11px] font-semibold flex items-center justify-center shrink-0 mt-0.5">
                                      {String(pIdx + 1).padStart(2, '0')}
                                    </span>
                                    <div className="min-w-0 flex-1 [&>div>p]:my-0 [&>div>p]:text-xs sm:[&>div>p]:text-[13.5px] [&>div>p]:leading-relaxed">
                                      <MarkdownRenderer
                                        content={pitfall}
                                        compact
                                        inlineCodeStyle={lessonInlineCodeStyle}
                                      />
                                    </div>
                                  </li>
                                ))}
                              </ul>
                            </section>
                          )}

                          {/* KHỐI 6 — Kiểm tra nhanh Trắc nghiệm A/B/C/D (6A) & Bài tập Code phân tầng (6B) */}
                          {activeLesson.exercises.length > 0 && (() => {
                            const mcqExercises = activeLesson.exercises.filter((ex) =>
                              Boolean(ex.mcqExercise)
                            );
                            const hasMcq = mcqExercises.length > 0;
                            const hasPractice = practiceExercisesAll.length > 0;
                            const isGraded = Boolean(mcqGradedLessons[activeLesson.id]);
                            const totalMcq = mcqExercises.length;
                            const reviewIds = quickReview[activeLesson.id];
                            const visibleMcq = reviewIds
                              ? mcqExercises.filter((ex) => reviewIds.includes(ex.id))
                              : mcqExercises;
                            const answeredCount = visibleMcq.filter(
                              (ex) => typeof mcqSelections[ex.id] === 'number'
                            ).length;
                            const currentCorrectCount = isGraded
                              ? mcqExercises.filter(
                                  (ex) =>
                                    mcqSelections[ex.id] === ex.mcqExercise?.correctIndex
                                ).length
                              : 0;
                            const wrongMcqCount = isGraded ? totalMcq - currentCorrectCount : 0;
                            const currentPct =
                              totalMcq > 0
                                ? Math.round((currentCorrectCount / totalMcq) * 100)
                                : 0;
                            const rubric10 =
                              totalMcq > 0
                                ? ((currentCorrectCount / totalMcq) * 10).toFixed(1)
                                : '0.0';
                            const storedBest =
                              lessonProgressMap[activeLesson.id]?.mcqBestScore;
                            const storedTotal =
                              lessonProgressMap[activeLesson.id]?.mcqTotal || totalMcq;
                            const savedInfo = mcqMistakesSavedMap[activeLesson.id];
                            const optionLetters = ['A', 'B', 'C', 'D'] as const;

                            return (
                              <div
                                id={`lesson-exercises-${activeLesson.id}`}
                                className="scroll-mt-6 space-y-5"
                              >
                                {hasMcq && (
                                  <section className="rounded-2xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] overflow-hidden">
                                    <div className="px-5 sm:px-6 py-4 border-b border-[#EFECE6] dark:border-[#262422] bg-[#FAF9F6] dark:bg-[#181715] flex flex-wrap items-center justify-between gap-3">
                                      <div className="flex items-center gap-2.5">
                                        <span className="w-7 h-7 rounded-lg bg-emerald-600/12 dark:bg-emerald-400/15 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
                                          <Target className="w-4 h-4" />
                                        </span>
                                        <div>
                                          <h3 className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                                            {activeSubject.curriculumTrackId === 'toeic'
                                              ? '6. Kiểm tra & Luyện thực chiến TOEIC (Tự chấm điểm)'
                                              : hasPractice
                                              ? '6A. Kiểm tra nhanh bẫy kiến thức (Quiz tự chấm · Rubric 10)'
                                              : '6. Bài luyện trắc nghiệm kiểm tra hiểu bài'}
                                          </h3>
                                          <p className="text-[11px] text-stone-600 dark:text-stone-300">
                                            <span className="font-sans tabular-nums font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                                              {totalMcq} câu hỏi
                                            </span>
                                            {' · '}
                                            {typeof storedBest === 'number' ? (
                                              <>
                                                Điểm cao nhất:{' '}
                                                <span className="font-sans tabular-nums font-semibold text-emerald-700 dark:text-emerald-400">
                                                  {storedBest}/{storedTotal} ({((storedBest / Math.max(1, storedTotal)) * 10).toFixed(1)}/10)
                                                </span>
                                                {' · '}
                                              </>
                                            ) : null}
                                            {mcqExercises.every((ex) =>
                                              activeLessonProg.passedExerciseIds.includes(ex.id)
                                            )
                                              ? 'Đã hoàn thành phần Quiz của bài'
                                              : 'Đạt ≥ 60% (6.0/10) hoặc hoàn tất để ghi nhận tiến độ'}
                                          </p>
                                        </div>
                                      </div>

                                      {isGraded && (
                                        <button
                                          type="button"
                                          onClick={() => handleRetryLessonMcq(activeLesson)}
                                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9] hover:border-[#1C1917] dark:hover:border-[#F2EFE9] transition-colors cursor-pointer"
                                        >
                                          <RotateCcw className="w-3.5 h-3.5" />
                                          <span>Làm lại bài kiểm tra</span>
                                        </button>
                                      )}
                                    </div>

                                    <div className="p-5 sm:p-6 space-y-5">
                                      {reviewIds && (
                                        <p className="text-xs">Ôn nhanh · Các câu đúng đã được giữ lại. Điểm sẽ tính trên cả bài.</p>
                                      )}
                                      {visibleMcq.map((ex, qIdx) => {
                                        const mcq = ex.mcqExercise!;
                                        const tier = EXERCISE_TIER_STYLES[ex.difficulty];
                                        const selectedIdx = mcqSelections[ex.id];
                                        const hasSelected = typeof selectedIdx === 'number';
                                        const isCorrect =
                                          isGraded && selectedIdx === mcq.correctIndex;
                                        const showHint = Boolean(expandedHints[ex.id]);
                                        const shuffled = shuffleAssessmentQuestion(
                                          normalizeLegacyQuestion({
                                            id: ex.id,
                                            source: activeSubject?.id?.includes('cpp') ? 'cpp_mcq' : 'toeic_mcq',
                                            prompt: ex.prompt,
                                            options: mcq.options,
                                            correctIndex: mcq.correctIndex,
                                            optionExplanations: mcq.optionExplanations,
                                          }),
                                          `subject-mcq::${activeLesson.id}::${mcqAttemptNonceByLesson[activeLesson.id] ?? 0}`
                                        );

                                        return (
                                          <div
                                            key={ex.id}
                                            id={`lesson-exercise-${ex.id}`}
                                            className={`scroll-mt-6 p-4 sm:p-5 rounded-xl border transition-colors space-y-4 ${
                                              isGraded
                                                ? isCorrect
                                                  ? 'border-emerald-300/90 dark:border-emerald-800/70 bg-emerald-50/30 dark:bg-emerald-950/15'
                                                  : 'border-rose-300/90 dark:border-rose-800/70 bg-rose-50/25 dark:bg-rose-950/15'
                                                : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6]/65 dark:bg-[#151412]'
                                            }`}
                                          >
                                            {/* Metadata line */}
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                                                <span className="font-sans tabular-nums font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                                                  Câu {String(qIdx + 1).padStart(2, '0')}
                                                </span>
                                                {mcq.partLabel && (
                                                  <>
                                                    <span className="text-stone-400" aria-hidden="true">·</span>
                                                    <span className="font-medium text-stone-600 dark:text-stone-300">
                                                      {mcq.partLabel}
                                                    </span>
                                                  </>
                                                )}
                                                <span className="text-stone-400" aria-hidden="true">·</span>
                                                <span className={`font-semibold ${tier.textCls}`}>
                                                  Mức: {tier.label}
                                                </span>
                                              </div>

                                              {isGraded && (
                                                <span
                                                  className={`inline-flex items-center gap-1 text-xs font-semibold ${
                                                    isCorrect
                                                      ? 'text-emerald-700 dark:text-emerald-400'
                                                      : 'text-rose-700 dark:text-rose-400'
                                                  }`}
                                                >
                                                  {isCorrect ? (
                                                    <>
                                                      <CheckCircle2 className="w-4 h-4" />
                                                      <span>Chính xác</span>
                                                    </>
                                                  ) : (
                                                    <>
                                                      <XCircle className="w-4 h-4" />
                                                      <span>Đáp án đúng: {optionLetters[shuffled.correctShuffledIndex]}</span>
                                                    </>
                                                  )}
                                                </span>
                                              )}
                                            </div>

                                            {mcq.passage && (
                                              <div className="p-3.5 sm:p-4 rounded-xl border border-[#DFDBD2] dark:border-[#32302C] bg-[#FFFFFF] dark:bg-[#1C1B19] text-xs sm:text-[13.5px] leading-relaxed text-[#292524] dark:text-[#E5E0D8] [&>div>p]:my-1.5">
                                                <MarkdownRenderer
                                                  content={mcq.passage}
                                                  compact
                                                  inlineCodeStyle={lessonInlineCodeStyle}
                                                />
                                              </div>
                                            )}

                                            <div className="text-sm sm:text-[15px] font-medium text-[#1C1917] dark:text-[#F2EFE9] leading-relaxed [&>div>p]:my-1">
                                              <MarkdownRenderer
                                                content={ex.prompt}
                                                compact
                                                inlineCodeStyle={lessonInlineCodeStyle}
                                              />
                                            </div>

                                            <div
                                              role="radiogroup"
                                              aria-label={`Các đáp án cho câu ${qIdx + 1}`}
                                              className="grid grid-cols-1 gap-2"
                                            >
                                              {shuffled.orderedOptions.map((optItem, displayIdx) => {
                                                const origIdx = getOriginalOptionIndex(optItem.id);
                                                const isSelected = selectedIdx === origIdx;
                                                const isRightOption = origIdx === mcq.correctIndex;

                                                let optionCls =
                                                  'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#292524] dark:text-[#E5E0D8] hover:border-[#A8A29E] dark:hover:border-[#57534E]';
                                                let letterCls =
                                                  'border-[#D8D3C8] dark:border-[#3A3733] bg-[#FAF9F6] dark:bg-[#161513] text-[#57534E] dark:text-[#B5AFA6]';

                                                if (!isGraded && isSelected) {
                                                  optionCls =
                                                    'border-[#1C1917] dark:border-[#F2EFE9] bg-[#F5F2EB] dark:bg-[#252320] text-[#1C1917] dark:text-[#F2EFE9]';
                                                  letterCls =
                                                    'border-[#1C1917] dark:border-[#F2EFE9] bg-[#1C1917] dark:bg-[#F2EFE9] text-[#FAF9F6] dark:text-[#141312]';
                                                } else if (isGraded) {
                                                  if (isRightOption) {
                                                    optionCls =
                                                      'border-emerald-500 dark:border-emerald-500/80 bg-emerald-50/85 dark:bg-emerald-950/40 text-emerald-950 dark:text-emerald-100';
                                                    letterCls =
                                                      'border-emerald-600 bg-emerald-600 text-white dark:bg-emerald-500 dark:text-[#141312]';
                                                  } else if (isSelected && !isRightOption) {
                                                    optionCls =
                                                      'border-rose-500 dark:border-rose-500/80 bg-rose-50/85 dark:bg-rose-950/40 text-rose-950 dark:text-rose-100';
                                                    letterCls =
                                                      'border-rose-600 bg-rose-600 text-white dark:bg-rose-500 dark:text-[#141312]';
                                                  } else {
                                                    optionCls =
                                                      'border-[#EFECE6] dark:border-[#262422] bg-[#FFFFFF]/60 dark:bg-[#191816]/60 text-stone-500 dark:text-stone-400';
                                                  }
                                                }

                                                return (
                                                  <button
                                                    key={optItem.id}
                                                    type="button"
                                                    role="radio"
                                                    aria-checked={isSelected}
                                                    disabled={isGraded}
                                                    onClick={() =>
                                                      handleSelectMcqOption(
                                                        activeLesson.id,
                                                        ex.id,
                                                        origIdx
                                                      )
                                                    }
                                                    className={`min-h-[44px] w-full px-3.5 py-2.5 rounded-xl border text-left transition-colors flex items-start gap-3 ${optionCls} ${
                                                      isGraded ? 'cursor-default' : 'cursor-pointer'
                                                    }`}
                                                  >
                                                    <span
                                                      className={`w-6 h-6 rounded-lg border font-sans text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5 ${letterCls}`}
                                                    >
                                                      {optionLetters[displayIdx]}
                                                    </span>
                                                    <span className="flex-1 text-xs sm:text-[13.5px] leading-relaxed">
                                                      <InlineRichText
                                                        text={optItem.text}
                                                        inlineCodeStyle={lessonInlineCodeStyle}
                                                      />
                                                    </span>
                                                    {isGraded && isRightOption && (
                                                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-1" />
                                                    )}
                                                    {isGraded && isSelected && !isRightOption && (
                                                      <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-1" />
                                                    )}
                                                  </button>
                                                );
                                              })}
                                            </div>

                                            {!isGraded && ex.hint && (
                                              <div className="space-y-2 pt-0.5">
                                                <button
                                                  type="button"
                                                  onClick={() =>
                                                    setExpandedHints((p) => ({
                                                      ...p,
                                                      [ex.id]: !p[ex.id],
                                                    }))
                                                  }
                                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-xs font-medium text-[#57534E] dark:text-[#B5AFA6] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] transition-colors cursor-pointer"
                                                >
                                                  <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
                                                  <span>
                                                    {showHint ? 'Ẩn gợi ý chiến thuật' : 'Xem gợi ý nhanh'}
                                                  </span>
                                                  {showHint ? (
                                                    <ChevronUp className="w-3 h-3" />
                                                  ) : (
                                                    <ChevronDown className="w-3 h-3" />
                                                  )}
                                                </button>

                                                {showHint && (
                                                  <div className="p-3 rounded-xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/50 text-xs text-amber-950 dark:text-amber-100 [&>div>p]:my-0">
                                                    <MarkdownRenderer
                                                      content={ex.hint}
                                                      compact
                                                      inlineCodeStyle={lessonInlineCodeStyle}
                                                    />
                                                  </div>
                                                )}
                                              </div>
                                            )}

                                            {isGraded && (
                                              <div className="p-4 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] space-y-3">
                                                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFECE6] dark:border-[#262422] pb-2">
                                                  <p className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                                                    Phân tích chi tiết từng đáp án A · B · C · D
                                                  </p>
                                                  {!hasSelected && (
                                                    <span className="text-[11px] font-medium text-amber-700 dark:text-amber-400">
                                                      Chưa chọn đáp án ở lượt này
                                                    </span>
                                                  )}
                                                </div>

                                                <ul className="space-y-2">
                                                  {shuffled.orderedOptions.map((optItem, displayIdx) => {
                                                    const origIdx = getOriginalOptionIndex(optItem.id);
                                                    const exp =
                                                      optItem.explanation ??
                                                      mcq.optionExplanations[origIdx] ??
                                                      '';
                                                    const isRightExp = origIdx === mcq.correctIndex;
                                                    const wasPickedWrong =
                                                      selectedIdx === origIdx && !isRightExp;
                                                    return (
                                                      <li
                                                        key={optItem.id}
                                                        className={`flex items-start gap-2.5 p-2.5 rounded-lg text-xs leading-relaxed ${
                                                          isRightExp
                                                            ? 'bg-emerald-50/75 dark:bg-emerald-950/30 text-emerald-950 dark:text-emerald-100'
                                                            : wasPickedWrong
                                                              ? 'bg-rose-50/75 dark:bg-rose-950/30 text-rose-950 dark:text-rose-100'
                                                              : 'bg-[#FAF9F6] dark:bg-[#161513] text-[#57534E] dark:text-[#B5AFA6]'
                                                        }`}
                                                      >
                                                        <span
                                                          className={`font-sans font-bold shrink-0 ${
                                                            isRightExp
                                                              ? 'text-emerald-700 dark:text-emerald-400'
                                                              : wasPickedWrong
                                                                ? 'text-rose-700 dark:text-rose-400'
                                                                : 'text-stone-500 dark:text-stone-400'
                                                          }`}
                                                        >
                                                          {optionLetters[displayIdx]}.
                                                        </span>
                                                        <span className="flex-1">
                                                          <InlineRichText
                                                            text={exp}
                                                            inlineCodeStyle={lessonInlineCodeStyle}
                                                          />
                                                        </span>
                                                      </li>
                                                    );
                                                  })}
                                                </ul>

                                                {mcq.takeaway && (
                                                  <div className="pt-2 border-t border-[#EFECE6] dark:border-[#262422] text-xs text-[#292524] dark:text-[#E5E0D8]">
                                                    <span className="font-semibold text-amber-800 dark:text-amber-300">
                                                      Mẹo nhớ nhanh:{' '}
                                                    </span>
                                                    <span>
                                                      <InlineRichText
                                                        text={mcq.takeaway}
                                                        inlineCodeStyle={lessonInlineCodeStyle}
                                                      />
                                                    </span>
                                                  </div>
                                                )}
                                              </div>
                                            )}
                                          </div>
                                        );
                                      })}

                                      {/* Grade / Result Action Footer */}
                                      <div className="pt-2 border-t border-[#EFECE6] dark:border-[#262422] flex flex-wrap items-center justify-between gap-3">
                                        {!isGraded ? (
                                          <>
                                            <p className="text-xs text-stone-600 dark:text-stone-300">
                                              Đã chọn{' '}
                                              <span className="font-sans tabular-nums font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                                                {answeredCount}/{visibleMcq.length}
                                              </span>{' '}
                                              câu · Chọn xong rồi bấm chấm điểm để xem giải thích từng bẫy A/B/C/D.
                                            </p>
                                            <button
                                              type="button"
                                              disabled={answeredCount === 0}
                                              onClick={() => handleGradeLessonMcq(activeLesson)}
                                              className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs sm:text-sm font-semibold hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed transition-opacity cursor-pointer"
                                            >
                                              <CheckCircle2 className="w-4 h-4" />
                                              <span>Chấm điểm &amp; Xem giải thích chi tiết</span>
                                            </button>
                                          </>
                                        ) : (
                                          <>
                                            <div className="flex items-center gap-3">
                                              <span
                                                className={`px-2.5 h-10 rounded-xl flex items-center justify-center font-sans tabular-nums text-sm font-bold shrink-0 ${
                                                  Number(rubric10) >= 8
                                                    ? 'bg-emerald-600/15 text-emerald-700 dark:text-emerald-300'
                                                    : currentPct >= 60
                                                    ? 'bg-indigo-600/15 text-indigo-700 dark:text-indigo-300'
                                                    : 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                                                }`}
                                              >
                                                {currentCorrectCount}/{totalMcq} · {rubric10}/10
                                              </span>
                                              <div>
                                                <p className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9] tabular-nums">
                                                  Kết quả: {currentCorrectCount}/{totalMcq} câu ({currentPct}% · Rubric {rubric10}/10)
                                                </p>
                                                <p className="text-xs text-stone-600 dark:text-stone-300">
                                                  {Number(rubric10) >= 8
                                                    ? 'Đạt chuẩn qua chặng Rubric ≥ 8.0/10 — rất chắc kiến thức!'
                                                    : currentCorrectCount / totalMcq >= 0.6
                                                    ? 'Đã ghi nhận phần Quiz. Nên ôn thêm để đạt chuẩn Rubric ≥ 8.0/10.'
                                                    : 'Xem kỹ phần giải thích A/B/C/D rồi làm lại để đạt trên 60%.'}
                                                </p>
                                              </div>
                                            </div>
                                            <div className="flex flex-wrap items-center gap-2">
                                              {currentCorrectCount / totalMcq < 0.6 && (
                                                <button
                                                  type="button"
                                                  onClick={() => handleRetryLessonMcq(activeLesson, true)}
                                                  className="min-h-[44px] rounded-xl bg-emerald-700 text-white px-3 py-2 text-xs font-semibold cursor-pointer"
                                                >
                                                  Ôn nhanh {wrongMcqCount} câu sai để vượt mốc 60%
                                                </button>
                                              )}
                                              {wrongMcqCount > 0 && onSaveMistakesAndCreateFlashcards && (
                                                <button
                                                  type="button"
                                                  disabled={Boolean(savedInfo)}
                                                  onClick={() =>
                                                    handleSaveWrongMcqToMistakes(activeLesson, mcqExercises)
                                                  }
                                                  className={`min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer disabled:cursor-default ${
                                                    savedInfo
                                                      ? 'border-emerald-400 bg-emerald-50 dark:bg-emerald-950/35 text-emerald-800 dark:text-emerald-200'
                                                      : 'border-amber-400/80 dark:border-amber-700/70 bg-[#FFFBEB] dark:bg-[#261E10] text-amber-950 dark:text-amber-200 hover:bg-amber-100/80 dark:hover:bg-amber-950/60'
                                                  }`}
                                                >
                                                  <ShieldAlert className="w-4 h-4" />
                                                  <span>
                                                    {savedInfo
                                                      ? `Đã lưu ${savedInfo.mistakesSaved} lỗi & ${savedInfo.cardsCreated} thẻ SM-2`
                                                      : `Lưu ${wrongMcqCount} câu sai → Sổ lỗi sai & SM-2`}
                                                  </span>
                                                </button>
                                              )}
                                              <button
                                                type="button"
                                                onClick={() => handleRetryLessonMcq(activeLesson)}
                                                className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#1C1917] dark:border-[#F2EFE9] text-[#1C1917] dark:text-[#F2EFE9] text-xs sm:text-sm font-semibold hover:bg-[#1C1917] hover:text-[#FAF9F6] dark:hover:bg-[#F2EFE9] dark:hover:text-[#141312] transition-colors cursor-pointer"
                                              >
                                                <RotateCcw className="w-4 h-4" />
                                                <span>Làm lại</span>
                                              </button>
                                            </div>
                                          </>
                                        )}
                                      </div>
                                    </div>
                                  </section>
                                )}

                                {hasPractice && (
                                  <section className="rounded-2xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] overflow-hidden">
                                    <div className="px-5 sm:px-6 py-4 border-b border-[#EFECE6] dark:border-[#262422] bg-[#FAF9F6] dark:bg-[#181715] flex flex-wrap items-center justify-between gap-3">
                                      <div className="flex items-center gap-2.5">
                                        <span className="w-7 h-7 rounded-lg bg-emerald-600/12 dark:bg-emerald-400/15 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
                                          <Target className="w-4 h-4" />
                                        </span>
                                        <div>
                                          <h3 className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                                            {activeLesson.kind === 'imported'
                                              ? 'Bài tập thực hành (Dễ · Vừa · Khó)'
                                              : hasMcq
                                              ? '6B. Bài tập thực hành phân tầng (Dễ · Vừa · Khó)'
                                              : '6. Bài tập phân tầng (Dễ · Vừa · Khó)'}
                                          </h3>
                                          <p className="text-[11px] text-stone-600 dark:text-stone-300">
                                            Đã đạt{' '}
                                            <span className="font-sans tabular-nums font-semibold text-emerald-700 dark:text-emerald-400">
                                              {practicePassedCount}/{practiceExercisesAll.length}
                                            </span>{' '}
                                            bài tập ·{' '}
                                            {activeLesson.kind === 'imported'
                                              ? 'Tự giải rồi bấm Mở gợi ý hoặc Lời giải chi tiết KaTeX để đối chiếu'
                                              : 'Chạy đạt 100% Test Case sẽ tự động đánh dấu hoàn thành'}
                                          </p>
                                        </div>
                                      </div>

                                      {/* 4-Button Tier Filter */}
                                      <div
                                        role="group"
                                        aria-label="Lọc bài tập theo độ khó"
                                        className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#EFECE6] dark:bg-[#24221F]"
                                      >
                                        <button
                                          type="button"
                                          onClick={() => setExerciseDifficultyFilter('all')}
                                          className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                                            exerciseDifficultyFilter === 'all'
                                              ? 'bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312]'
                                              : 'text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
                                          }`}
                                        >
                                          Tất cả{' '}
                                          <span className="font-sans tabular-nums">
                                            ({practiceExercisesAll.length})
                                          </span>
                                        </button>
                                      {(
                                        [
                                          { id: 'easy', count: easyCount },
                                          { id: 'medium', count: mediumCount },
                                          { id: 'hard', count: hardCount },
                                        ] as const
                                      ).map((tier) => {
                                        const meta = EXERCISE_TIER_STYLES[tier.id];
                                        const active = exerciseDifficultyFilter === tier.id;
                                        return (
                                          <button
                                            key={tier.id}
                                            type="button"
                                            onClick={() => setExerciseDifficultyFilter(tier.id)}
                                            className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                                              active
                                                ? meta.activeBtnCls
                                                : `${meta.textCls} hover:bg-[#FFFFFF]/70 dark:hover:bg-[#2F2D29]`
                                            }`}
                                          >
                                            {meta.label}{' '}
                                            <span className="font-sans tabular-nums">({tier.count})</span>
                                          </button>
                                        );
                                      })}
                                  </div>
                                </div>

                                <div className="p-5 sm:p-6 space-y-4">
                                  {filteredExercises.length === 0 ? (
                                    <p className="py-6 text-center text-xs text-[#6B655E] dark:text-[#9B958C]">
                                      Không có bài tập nào thuộc mức này trong bài học hiện tại.
                                    </p>
                                  ) : (
                                    filteredExercises.map((ex, idx) => {
                                      const tier = EXERCISE_TIER_STYLES[ex.difficulty];
                                      const showHint = Boolean(expandedHints[ex.id]);
                                      const showSol = Boolean(expandedSolutions[ex.id]);
                                      const isOpenInLab = activeCodeExercise?.id === ex.id;
                                      const isExPassed = activeLessonProg.passedExerciseIds.includes(
                                        ex.id
                                      );

                                      return (
                                        <div
                                          key={ex.id}
                                          id={`lesson-exercise-${ex.id}`}
                                          className={`scroll-mt-6 p-4 sm:p-5 rounded-xl border transition-colors space-y-3.5 ${
                                            isOpenInLab
                                              ? 'border-[#1C1917] dark:border-[#F2EFE9] bg-[#FAF9F6] dark:bg-[#171614]'
                                              : isExPassed
                                                ? 'border-emerald-300/80 dark:border-emerald-800/60 bg-emerald-50/35 dark:bg-emerald-950/15'
                                                : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6]/70 dark:bg-[#151412]'
                                          }`}
                                        >
                                          {/* Top Row: Tier Metadata + Title + Manual Tick + Compiler CTA */}
                                          <div className="flex flex-wrap items-start justify-between gap-3">
                                            <div className="space-y-1 min-w-0 flex-1">
                                              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                                                <span
                                                  className={`inline-flex items-center gap-1 font-semibold ${tier.textCls}`}
                                                >
                                                  <ListChecks className="w-3.5 h-3.5" />
                                                  <span>Mức: {tier.label}</span>
                                                </span>
                                                <span className="text-stone-400" aria-hidden="true">
                                                  ·
                                                </span>
                                                <span className="font-sans tabular-nums text-[11px] text-stone-600 dark:text-stone-300">
                                                  Bài tập {String(idx + 1).padStart(2, '0')}
                                                </span>
                                                {ex.codeExercise && (
                                                  <>
                                                    <span className="text-stone-400" aria-hidden="true">
                                                      ·
                                                    </span>
                                                    <span className="font-sans tabular-nums text-[11px] text-stone-600 dark:text-stone-300">
                                                      {ex.codeExercise.language === 'cpp'
                                                        ? 'C++17'
                                                        : ex.codeExercise.language === 'python'
                                                          ? 'Python 3'
                                                          : 'JavaScript'}{' '}
                                                      · {ex.codeExercise.testCases.length} test
                                                    </span>
                                                  </>
                                                )}
                                              </div>
                                              <h4 className="text-sm sm:text-[15px] font-semibold text-[#1C1917] dark:text-[#F2EFE9] leading-snug">
                                                {ex.title}
                                              </h4>
                                            </div>

                                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  toggleLessonExercisePassed(activeLesson.id, ex.id)
                                                }
                                                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                                                  isExPassed
                                                    ? 'border-emerald-600 bg-emerald-600 text-white dark:border-emerald-500 dark:bg-emerald-500 dark:text-[#141312]'
                                                    : 'border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] text-stone-700 dark:text-stone-200 hover:border-emerald-500'
                                                }`}
                                              >
                                                <Check className="w-3.5 h-3.5" />
                                                <span>{isExPassed ? 'Đã xong' : 'Đánh dấu xong'}</span>
                                              </button>

                                              {ex.codeExercise && (
                                                <button
                                                  type="button"
                                                  onClick={() =>
                                                    openExerciseInCodeLab(ex, activeLesson.id)
                                                  }
                                                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap cursor-pointer"
                                                >
                                                  <Code2 className="w-3.5 h-3.5" />
                                                  <span>
                                                    {isOpenInLab
                                                      ? 'Đang mở trên trình biên dịch 💻'
                                                      : 'Làm bài trên trình biên dịch 💻'}
                                                  </span>
                                                </button>
                                              )}
                                            </div>
                                          </div>

                                          {/* Exercise Prompt via MarkdownRenderer */}
                                          <div className="text-xs sm:text-sm text-[#292524] dark:text-[#E5E0D8] leading-relaxed [&>div>p]:my-1">
                                            <MarkdownRenderer
                                              content={ex.prompt}
                                              compact
                                              inlineCodeStyle={lessonInlineCodeStyle}
                                            />
                                          </div>

                                          {/* Hint & Solution Toggle Controls */}
                                          {(isCppSubject || Boolean(ex.codeExercise)) ? (
                                            <HintLadder
                                              onAskTutor={() => {
                                                recordV3Mastery(activeLesson.id, ex.id, 'hint');
                                                onAskTutorAboutSubject(activeSubject, buildTrapPrompt({
                                                  questionId: ex.id,
                                                  skillId: activeLesson.id,
                                                  trapType: (isOpenInLab && runnerResult?.status) || 'edge-case',
                                                  prompt: ex.prompt,
                                                  code: isOpenInLab ? runnerCode : ex.codeExercise?.starterCode,
                                                  explanation: isOpenInLab ? runnerResult?.compileError : undefined,
                                                }));
                                              }}
                                              tiers={buildExerciseHintTiers(ex)}
                                              revealedCount={revealedHintTiers[ex.id] || 0}
                                              onRevealNext={() => {
                                                setRevealedHintTiers((prev) => ({
                                                  ...prev,
                                                  [ex.id]: Math.min(3, (prev[ex.id] || 0) + 1),
                                                }));
                                                recordV3Mastery(activeLesson.id, ex.id, 'hint');
                                              }}
                                              solutionVisible={showSol}
                                              onToggleSolution={() => {
                                                const nextShow = !showSol;
                                                setExpandedSolutions((p) => ({
                                                  ...p,
                                                  [ex.id]: nextShow,
                                                }));
                                                if (nextShow) {
                                                  recordV3Mastery(activeLesson.id, ex.id, 'solution');
                                                }
                                              }}
                                            />
                                          ) : (
                                            <>
                                              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                                                <button
                                                  type="button"
                                                  onClick={() =>
                                                    setExpandedHints((p) => ({
                                                      ...p,
                                                      [ex.id]: !p[ex.id],
                                                    }))
                                                  }
                                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-xs font-medium text-[#57534E] dark:text-[#B5AFA6] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] transition-colors cursor-pointer"
                                                >
                                                  <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
                                                  <span>
                                                    {showHint
                                                      ? 'Ẩn gợi ý'
                                                      : activeLesson.kind === 'imported'
                                                        ? 'Mở gợi ý'
                                                        : 'Xem gợi ý'}
                                                  </span>
                                                  {showHint ? (
                                                    <ChevronUp className="w-3 h-3" />
                                                  ) : (
                                                    <ChevronDown className="w-3 h-3" />
                                                  )}
                                                </button>

                                                <button
                                                  type="button"
                                                  onClick={() =>
                                                    setExpandedSolutions((p) => ({
                                                      ...p,
                                                      [ex.id]: !p[ex.id],
                                                    }))
                                                  }
                                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-xs font-medium text-[#57534E] dark:text-[#B5AFA6] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] transition-colors cursor-pointer"
                                                >
                                                  <Eye className="w-3.5 h-3.5" />
                                                  <span>
                                                    {showSol
                                                      ? 'Ẩn lời giải'
                                                      : activeLesson.kind === 'imported'
                                                        ? 'Lời giải chi tiết KaTeX'
                                                        : 'Lời giải chi tiết'}
                                                  </span>
                                                  {showSol ? (
                                                    <ChevronUp className="w-3 h-3" />
                                                  ) : (
                                                    <ChevronDown className="w-3 h-3" />
                                                  )}
                                                </button>
                                              </div>

                                              {showHint && (
                                                <div className="p-3.5 rounded-xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/50 space-y-1">
                                                  <p className="text-xs font-semibold text-amber-900 dark:text-amber-200">
                                                    Gợi ý từ {emLower}:
                                                  </p>
                                                  <div className="text-xs text-amber-950 dark:text-amber-100 [&>div>p]:my-0 [&>div>p]:text-xs">
                                                    <MarkdownRenderer
                                                      content={ex.hint}
                                                      compact
                                                      inlineCodeStyle={lessonInlineCodeStyle}
                                                    />
                                                  </div>
                                                </div>
                                              )}
                                            </>
                                          )}

                                          {showSol && (
                                            <div className="p-4 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19]">
                                              <MarkdownRenderer
                                                content={ex.solutionMarkdown}
                                                compact
                                                inlineCodeStyle={lessonInlineCodeStyle}
                                              />
                                            </div>
                                          )}
                                        </div>
                                      );
                                    })
                                  )}
                                </div>
                              </section>
                                )}
                              </div>
                            );
                          })()}

                          {/* 1-LINE BREAKTHROUGH CAPTURE CARD (companionStorage) */}
                          <section className="rounded-2xl border border-amber-200/85 dark:border-amber-900/55 bg-gradient-to-br from-[#FFFDF8] via-amber-50/55 to-stone-50/60 dark:from-[#1D1B17] dark:via-amber-950/20 dark:to-[#181715] p-5 sm:p-6 space-y-3.5">
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div className="flex items-start gap-2.5 min-w-0">
                                <span className="w-7 h-7 rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0 mt-0.5">
                                  <PenLine className="w-4 h-4" />
                                </span>
                                <div className="min-w-0">
                                  <h3 className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                                    ✍️ Ghi 1 dòng {anhLower} vừa vỡ ra từ bài này
                                  </h3>
                                  <p className="text-xs text-[#6B655E] dark:text-[#9B958C] mt-0.5">
                                    Lưu vào Dòng thời gian ở trang Hôm nay để nuôi Cây Tri Thức lớn lên.
                                  </p>
                                </div>
                              </div>
                              <span className="text-[11px] font-sans font-medium tabular-nums text-amber-900/85 dark:text-amber-300/90 min-w-0 max-w-full truncate">
                                {activeSubject.code} · {activeLesson.shortTitle}
                              </span>
                            </div>

                            <form
                              onSubmit={(e) =>
                                handleSaveLessonBreakthrough(e, activeLesson, activeSubject)
                              }
                              className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
                            >
                              <input
                                type="text"
                                value={lessonBreakthroughInput}
                                onChange={(e) => setLessonBreakthroughInput(e.target.value)}
                                onKeyDown={(e) => playTypingKeySound(e.key)}
                                placeholder={`Một ý chốt hạ hoặc điều vừa "à há" ở bài ${activeLesson.shortTitle}...`}
                                className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl border border-amber-200/90 dark:border-amber-800/60 bg-[#FFFFFF] dark:bg-[#141312] text-xs sm:text-[13px] text-[#1C1917] dark:text-[#F2EFE9] placeholder:text-[#9B958C] focus:outline-none focus:ring-2 focus:ring-amber-500/35 focus:border-amber-500"
                              />
                              <button
                                type="submit"
                                disabled={!lessonBreakthroughInput.trim()}
                                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-semibold hover:opacity-90 transition-opacity disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer"
                              >
                                <Sparkles className="w-3.5 h-3.5" />
                                <span>Lưu vào Dòng thời gian</span>
                              </button>
                            </form>

                            {lessonBreakthroughNotice && (
                              <p className="text-xs font-medium text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                <span>{lessonBreakthroughNotice}</span>
                              </p>
                            )}

                            {(lessonBreakthroughSavedMap[activeLesson.id] || []).length > 0 && (
                              <div className="pt-2 border-t border-amber-200/60 dark:border-amber-900/40 space-y-1.5">
                                <p className="text-[11px] font-medium text-[#6B655E] dark:text-[#9B958C]">
                                  Dấu ấn vừa ghi cho bài này:
                                </p>
                                {(lessonBreakthroughSavedMap[activeLesson.id] || [])
                                  .slice(0, 3)
                                  .map((line, idx) => (
                                    <p
                                      key={idx}
                                      className="text-xs text-[#292524] dark:text-[#E5E0D8] pl-2.5 border-l-2 border-amber-400/80 dark:border-amber-500/60 leading-relaxed"
                                    >
                                      {line}
                                    </p>
                                  ))}
                              </div>
                            )}
                          </section>

                          {/* BOTTOM LESSON NAVIGATION BAR */}
                          <nav
                            aria-label="Điều hướng bài học"
                            className="p-4 rounded-2xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] grid grid-cols-1 sm:grid-cols-2 gap-3"
                          >
                            <button
                              type="button"
                              disabled={!prevLesson}
                              onClick={() =>
                                prevLesson && handleSelectLesson(prevLesson.id, true)
                              }
                              className="p-3.5 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#151412] text-left transition-colors hover:border-[#A8A29E] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer flex items-center gap-3"
                            >
                              <ChevronLeft className="w-4 h-4 text-[#6B655E] dark:text-[#9B958C] shrink-0" />
                              <div className="min-w-0">
                                <p className="text-[11px] font-medium text-[#6B655E] dark:text-[#9B958C]">
                                  ← Bài trước
                                </p>
                                <p className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9] truncate">
                                  {prevLesson
                                    ? `${String(prevLesson.order).padStart(2, '0')}. ${prevLesson.shortTitle}`
                                    : 'Đang ở bài đầu tiên'}
                                </p>
                              </div>
                            </button>

                            <button
                              type="button"
                              disabled={!nextLesson}
                              onClick={() =>
                                nextLesson && handleSelectLesson(nextLesson.id, true)
                              }
                              className="p-3.5 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#151412] text-right transition-colors hover:border-[#A8A29E] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer flex items-center justify-end gap-3"
                            >
                              <div className="min-w-0">
                                <p className="text-[11px] font-medium text-[#6B655E] dark:text-[#9B958C]">
                                  Bài tiếp theo →
                                </p>
                                <p className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9] truncate">
                                  {nextLesson
                                    ? `${String(nextLesson.order).padStart(2, '0')}. ${nextLesson.shortTitle}`
                                    : 'Đã tới bài cuối giáo trình 🎉'}
                                </p>
                              </div>
                              <ChevronRight className="w-4 h-4 text-[#6B655E] dark:text-[#9B958C] shrink-0" />
                            </button>
                          </nav>
                        </>
                      );
                    })()}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* SUB-TAB 2: Ghi chú */}
        {subTab === 'notes' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-[#6B655E] dark:text-[#9B958C]">
                Tất cả ghi chú Markdown liên kết với môn {activeSubject.name}.
              </p>
              <button
                type="button"
                onClick={() => {
                  const newNote: Note = {
                    id: createId('note'),
                    title: `[${activeSubject.code}] Ghi chú bài mới`,
                    domain: activeSubject.domain,
                    tags: [activeSubject.code.toLowerCase(), activeSubject.domain],
                    subjectId: activeSubject.id,
                    content: `# ${activeSubject.name} — Ghi chú mới\n\n## Ý cốt lõi\n- \n\n## Câu hỏi tự kiểm tra\n- [ ] \n`,
                    pinned: false,
                    nextReviewDate: addDaysToDateStr(todayStr, 3),
                    reviewIntervalDays: 3,
                    createdAt: todayStr,
                    updatedAt: todayStr,
                  };
                  onCreateNoteForSubject(newNote, true);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FilePlus2 className="w-3.5 h-3.5" />
                <span>Tạo ghi chú mới cho môn này</span>
              </button>
            </div>

            {subjNotes.length === 0 ? (
              <div className="p-8 rounded-xl border border-dashed border-[#D8D3C8] dark:border-[#34322E] text-center text-sm text-[#6B655E] dark:text-[#9B958C]">
                Chưa có ghi chú nào gắn với môn {activeSubject.name}. Anh bấm nút phía trên để tạo ghi chú đầu tiên nhé 📝
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {subjNotes.map((note) => (
                  <button
                    key={note.id}
                    type="button"
                    onClick={() => onOpenNote(note.id)}
                    className="p-4 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] hover:border-[#A8A29E] text-left transition-colors space-y-1.5 cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-medium text-[#1C1917] dark:text-[#F2EFE9] truncate">
                        {note.title}
                      </h3>
                      <span className="text-[11px] font-sans tabular-nums text-[#6B655E] dark:text-[#9B958C] shrink-0">
                        {formatShortDateVi(note.updatedAt)}
                      </span>
                    </div>
                    <p className="text-xs text-[#6B655E] dark:text-[#9B958C] line-clamp-2">
                      {note.content.replace(/[#>*`]/g, '').slice(0, 140)}
                    </p>
                    <p className="text-[11px] font-sans text-[#8A837A]">
                      {note.tags.map((t) => `#${t}`).join(' · ') || 'ghi-chú'}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* SUB-TAB 3: Tài liệu & Sách */}
        {subTab === 'library' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-[#6B655E] dark:text-[#9B958C]">
                Giáo trình PDF, sách chuyên ngành và video bài giảng thuộc môn {activeSubject.code}.
              </p>
              <button
                type="button"
                onClick={() => setLibFormOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Thêm tài liệu</span>
              </button>
            </div>

            {libFormOpen && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!libTitle.trim()) return;
                  const newRes: LibraryResource = {
                    id: createId('lib'),
                    title: libTitle.trim(),
                    authorOrSource: libAuthor.trim() || activeSubject.name,
                    type: libType,
                    domain: activeSubject.domain,
                    status: 'studying',
                    progressCurrent: 0,
                    progressTotal: Math.max(1, Number(libTotal) || 100),
                    unitLabel: libUnit.trim() || 'trang',
                    url: libUrl.trim() || undefined,
                    subjectId: activeSubject.id,
                    createdAt: todayStr,
                    updatedAt: todayStr,
                  };
                  onAddLibraryResource(newRes);
                  setLibTitle('');
                  setLibAuthor('');
                  setLibUrl('');
                  setLibFormOpen(false);
                }}
                className="p-4 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] space-y-3"
              >
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <input
                    type="text"
                    required
                    value={libTitle}
                    onChange={(e) => setLibTitle(e.target.value)}
                    placeholder="Tên sách / slide / video bài giảng..."
                    className="sm:col-span-2 px-3 py-2 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312]"
                  />
                  <select
                    value={libType}
                    onChange={(e) => setLibType(e.target.value as LibraryResourceType)}
                    className="px-3 py-2 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312]"
                  >
                    <option value="book">Sách</option>
                    <option value="pdf">Tệp PDF</option>
                    <option value="video">Video / YouTube</option>
                    <option value="doc">Tài liệu kỹ thuật</option>
                  </select>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                  <input
                    type="text"
                    value={libAuthor}
                    onChange={(e) => setLibAuthor(e.target.value)}
                    placeholder="Tác giả / Nguồn"
                    className="sm:col-span-2 px-3 py-2 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312]"
                  />
                  <input
                    type="number"
                    min={1}
                    value={libTotal}
                    onChange={(e) => setLibTotal(Number(e.target.value) || 100)}
                    placeholder="Tổng trang/bài"
                    className="px-3 py-2 text-xs font-sans tabular-nums rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312]"
                  />
                  <input
                    type="text"
                    value={libUnit}
                    onChange={(e) => setLibUnit(e.target.value)}
                    placeholder="Đơn vị (trang/bài)"
                    className="px-3 py-2 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312]"
                  />
                </div>
                <input
                  type="url"
                  value={libUrl}
                  onChange={(e) => setLibUrl(e.target.value)}
                  placeholder="Liên kết tham khảo hoặc YouTube URL (tùy chọn)"
                  className="w-full px-3 py-2 text-xs font-sans rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312]"
                />
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    className="px-3.5 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium cursor-pointer"
                  >
                    Lưu lên kệ
                  </button>
                  <button
                    type="button"
                    onClick={() => setLibFormOpen(false)}
                    className="px-3 py-2 text-xs text-[#6B655E] cursor-pointer"
                  >
                    Hủy
                  </button>
                </div>
              </form>
            )}

            {subjLib.length === 0 ? (
              <div className="p-8 rounded-xl border border-dashed border-[#D8D3C8] dark:border-[#34322E] text-center text-sm text-[#6B655E] dark:text-[#9B958C]">
                Chưa có sách hoặc tài liệu nào được gắn với môn này.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {subjLib.map((res) => {
                  const pct =
                    res.progressTotal > 0
                      ? Math.min(100, Math.round((res.progressCurrent / res.progressTotal) * 100))
                      : 0;
                  return (
                    <div
                      key={res.id}
                      className="p-4 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <p className="text-[11px] font-sans text-[#6B655E] dark:text-[#9B958C]">
                          {res.type.toUpperCase()} · {res.authorOrSource}
                        </p>
                        <h3 className="text-sm font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                          {res.title}
                        </h3>
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-[11px] font-sans tabular-nums text-[#6B655E] dark:text-[#9B958C]">
                          <span>
                            {res.progressCurrent}/{res.progressTotal} {res.unitLabel}
                          </span>
                          <span>{pct}%</span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-[#EAE6DE] dark:bg-[#2A2825] overflow-hidden">
                          <div
                            className="h-full bg-[#1C1917] dark:bg-[#F2EFE9]"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => onOpenLibraryResource(res.id)}
                          className="w-full py-2 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F] cursor-pointer"
                        >
                          Mở trình đọc tách đôi 📖
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* SUB-TAB 4: Thẻ nhớ & Quiz */}
        {subTab === 'practice' && (
          <div className="space-y-6">
            {/* Flashcard Decks */}
            <section className="space-y-3">
              <h3 className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9] flex items-center gap-1.5">
                <Layers className="w-4 h-4" />
                <span>Bộ thẻ Flashcard SM-2</span>
              </h3>
              {subjDecks.length === 0 ? (
                <p className="text-xs text-[#6B655E] dark:text-[#9B958C]">
                  Chưa có bộ thẻ nào thuộc môn {activeSubject.name}. Anh có thể tạo mới trong tab Thẻ nhớ.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {subjDecks.map((deck) => {
                    const deckCards = cards.filter((c) => c.deckId === deck.id);
                    const due = deckCards.filter((c) => isCardDue(c, todayStr)).length;
                    return (
                      <div
                        key={deck.id}
                        className="p-4 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <h4 className="text-sm font-medium text-[#1C1917] dark:text-[#F2EFE9] truncate">
                            {deck.title}
                          </h4>
                          <p className="mt-0.5 text-xs font-sans tabular-nums text-[#6B655E] dark:text-[#9B958C]">
                            {deckCards.length} thẻ · {due > 0 ? `${due} thẻ đến hạn` : 'Đã ôn xong hôm nay'}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onStartDeck(deck.id)}
                          className="px-3.5 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Ôn ngay
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Quizzes */}
            <section className="space-y-3 pt-4 border-t border-[#E6E2DA] dark:border-[#2D2B28]">
              <h3 className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9] flex items-center gap-1.5">
                <HelpCircle className="w-4 h-4" />
                <span>Bài kiểm tra Quiz</span>
              </h3>
              {subjQuizzes.length === 0 ? (
                <p className="text-xs text-[#6B655E] dark:text-[#9B958C]">
                  Chưa có bài Quiz nào thuộc môn {activeSubject.name}.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {subjQuizzes.map((quiz) => {
                    const lastAttempt = quiz.attempts[0];
                    return (
                      <div
                        key={quiz.id}
                        className="p-4 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <h4 className="text-sm font-medium text-[#1C1917] dark:text-[#F2EFE9] truncate">
                            {quiz.title}
                          </h4>
                          <p className="mt-0.5 text-xs font-sans tabular-nums text-[#6B655E] dark:text-[#9B958C]">
                            {quiz.questions.length} câu · {quiz.timeLimitMinutes} phút
                            {lastAttempt ? ` · Gần nhất ${lastAttempt.score}/${lastAttempt.total}` : ''}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onStartQuiz(quiz.id)}
                          className="px-3.5 py-2 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F] whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Làm bài
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Mistakes */}
            <section className="space-y-3 pt-4 border-t border-[#E6E2DA] dark:border-[#2D2B28]">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9] flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  <span>Lỗi hay nhầm trong môn ({unresolvedMistakesInSubj.length} đang mở)</span>
                </h3>
                {subjMistakes.length > 0 && (
                  <button
                    type="button"
                    onClick={onOpenMistakes}
                    className="text-xs underline underline-offset-2 text-[#6B655E] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
                  >
                    Mở Sổ lỗi sai
                  </button>
                )}
              </div>
              {unresolvedMistakesInSubj.length === 0 ? (
                <p className="text-xs text-[#6B655E] dark:text-[#9B958C]">
                  Không có lỗ hổng nào đang mở ở môn này ✨
                </p>
              ) : (
                <div className="space-y-2">
                  {unresolvedMistakesInSubj.slice(0, 4).map((m) => (
                    <div
                      key={m.id}
                      className="p-3.5 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] space-y-1"
                    >
                      <p className="text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                        {m.prompt}
                      </p>
                      <p className="text-xs text-[#15803D] dark:text-[#4ADE80]">
                        Đáp án đúng: {m.correctAnswer}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {/* SUB-TAB 5: Nhiệm vụ & Lịch thi */}
        {subTab === 'tasks' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Tasks */}
            <div className="lg:col-span-7 space-y-3">
              <h3 className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9] flex items-center gap-1.5">
                <ListTodo className="w-4 h-4" />
                <span>Nhiệm vụ học tập của môn {activeSubject.code}</span>
              </h3>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const clean = newTaskTitle.trim();
                  if (!clean) return;
                  onAddTask({
                    id: createId('task'),
                    title: clean,
                    domain: activeSubject.domain,
                    status: 'todo',
                    priority: newTaskPriority,
                    dueDate: todayStr,
                    estimatedMinutes: 30,
                    subjectId: activeSubject.id,
                    createdAt: todayStr,
                  });
                  setNewTaskTitle('');
                }}
                className="flex flex-col sm:flex-row gap-2"
              >
                <input
                  type="text"
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  placeholder={`Thêm việc cần làm cho ${activeSubject.code}...`}
                  className="flex-1 px-3 py-2 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9]"
                />
                <select
                  value={newTaskPriority}
                  onChange={(e) => setNewTaskPriority(e.target.value as TaskPriority)}
                  className="px-2.5 py-2 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19]"
                >
                  <option value="high">Ưu tiên cao</option>
                  <option value="medium">Trung bình</option>
                  <option value="low">Thấp</option>
                </select>
                <button
                  type="submit"
                  disabled={!newTaskTitle.trim()}
                  className="px-3.5 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium disabled:opacity-40 whitespace-nowrap cursor-pointer"
                >
                  Thêm việc
                </button>
              </form>

              {subjTasks.length === 0 ? (
                <p className="text-xs text-[#6B655E] dark:text-[#9B958C] py-3">
                  Chưa có nhiệm vụ nào cho môn này.
                </p>
              ) : (
                <div className="divide-y divide-[#EFECE6] dark:divide-[#262422] rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19]">
                  {subjTasks.map((task) => {
                    const done = task.status === 'done';
                    return (
                      <button
                        key={task.id}
                        type="button"
                        onClick={() => onToggleTaskDone(task.id)}
                        className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-[#FAF9F6] dark:hover:bg-[#22201E] cursor-pointer"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                              done
                                ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF9F6] dark:border-[#F2EFE9] dark:bg-[#F2EFE9] dark:text-[#141312]'
                                : 'border-[#C8C2B6] dark:border-[#4A4640]'
                            }`}
                          >
                            {done && <Check className="w-3 h-3" />}
                          </span>
                          <span
                            className={`text-xs sm:text-sm truncate ${
                              done ? 'line-through text-[#8A837A]' : 'text-[#1C1917] dark:text-[#F2EFE9]'
                            }`}
                          >
                            {task.title}
                          </span>
                        </div>
                        <span className="text-[11px] font-sans tabular-nums text-[#6B655E] dark:text-[#9B958C] shrink-0">
                          {task.dueDate ? formatShortDateVi(task.dueDate) : task.priority}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Exams */}
            <div className="lg:col-span-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9] flex items-center gap-1.5">
                  <CalendarClock className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  <span>Lịch thi môn này</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setExamFormOpen((v) => !v)}
                  className="text-xs underline underline-offset-2 text-[#1C1917] dark:text-[#F2EFE9] cursor-pointer"
                >
                  + Thêm ngày thi
                </button>
              </div>

              {examFormOpen && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!examTitle.trim() || !examDate) return;
                    onAddExam({
                      id: createId('exam'),
                      title: examTitle.trim(),
                      date: examDate,
                      targetScore: examTarget.trim() || activeSubject.targetGrade,
                      domain: activeSubject.domain,
                      subjectId: activeSubject.id,
                    });
                    setExamTitle('');
                    setExamTarget('');
                    setExamFormOpen(false);
                  }}
                  className="p-3.5 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] space-y-2.5"
                >
                  <input
                    type="text"
                    required
                    value={examTitle}
                    onChange={(e) => setExamTitle(e.target.value)}
                    placeholder={`VD: Thi cuối kỳ ${activeSubject.code}`}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312]"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="date"
                      required
                      value={examDate}
                      onChange={(e) => setExamDate(e.target.value)}
                      className="px-3 py-2 text-xs font-sans tabular-nums rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312]"
                    />
                    <input
                      type="text"
                      value={examTarget}
                      onChange={(e) => setExamTarget(e.target.value)}
                      placeholder="Mục tiêu điểm"
                      className="px-3 py-2 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-3 py-1.5 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium cursor-pointer"
                  >
                    Lưu lịch thi
                  </button>
                </form>
              )}

              {subjExams.length === 0 ? (
                <p className="text-xs text-[#6B655E] dark:text-[#9B958C] py-3">
                  Chưa có kỳ thi nào gắn với môn này.
                </p>
              ) : (
                <div className="space-y-2">
                  {subjExams.map((ex) => {
                    const days = getDaysRemaining(ex.date);
                    return (
                      <div
                        key={ex.id}
                        className={`p-3.5 rounded-xl border flex items-center justify-between gap-2 ${
                          days >= 0 && days <= 7
                            ? 'border-amber-300/80 dark:border-amber-800/60 bg-amber-50/50 dark:bg-amber-950/20'
                            : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19]'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] truncate">
                            {ex.title}
                          </p>
                          <p className="text-[11px] font-sans tabular-nums text-[#6B655E] dark:text-[#9B958C]">
                            {formatShortDateVi(ex.date)}
                            {ex.targetScore ? ` · Mục tiêu ${ex.targetScore}` : ''}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-xs font-sans tabular-nums font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                            {days > 0 ? `Còn ${days} ngày` : days === 0 ? 'Hôm nay' : 'Đã qua'}
                          </span>
                          <button
                            type="button"
                            onClick={() => onDeleteExam(ex.id)}
                            className="p-1 text-[#8A837A] hover:text-[#B91C1C] cursor-pointer"
                            aria-label="Xóa kỳ thi"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* SUB-TAB 6: Công thức & Đề cương (Cheat Sheet) */}
        {subTab === 'cheatsheet' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex p-1 rounded-lg bg-[#F3F1EC] dark:bg-[#22201E]">
                <button
                  type="button"
                  onClick={() => setCheatMode('preview')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                    cheatMode === 'preview'
                      ? 'bg-[#FFFFFF] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9]'
                      : 'text-[#6B655E] dark:text-[#9B958C]'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Xem đề cương</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCheatMode('edit')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                    cheatMode === 'edit'
                      ? 'bg-[#FFFFFF] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9]'
                      : 'text-[#6B655E] dark:text-[#9B958C]'
                  }`}
                >
                  <PenLine className="w-3.5 h-3.5" />
                  <span>Chỉnh sửa Markdown</span>
                </button>
              </div>

              <button
                type="button"
                disabled={cheatAiLoading}
                onClick={() => void handleGenerateCheatSheetAI()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {cheatAiLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5 text-amber-400 dark:text-amber-600" />
                )}
                <span>Nhờ {em} tạo đề cương ôn tập môn này ✨</span>
              </button>
            </div>

            {cheatAiError && (
              <div className="p-3 rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] dark:bg-[#2A1515] text-xs text-[#B91C1C] dark:text-[#FCA5A5]">
                {cheatAiError}
              </div>
            )}

            <div className="rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] p-5 sm:p-6">
              {cheatMode === 'edit' ? (
                <textarea
                  rows={18}
                  value={activeSubject.cheatSheetMarkdown}
                  onChange={(e) =>
                    onUpsertSubject({
                      ...activeSubject,
                      cheatSheetMarkdown: e.target.value,
                    })
                  }
                  placeholder="Viết công thức, bảng so sánh hoặc đề cương Markdown cho môn học này..."
                  className="w-full p-3 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] font-mono text-xs leading-relaxed text-[#1C1917] dark:text-[#F2EFE9]"
                />
              ) : (
                <MarkdownRenderer
                  content={
                    activeSubject.cheatSheetMarkdown ||
                    '_Chưa có nội dung đề cương. Anh bấm "Chỉnh sửa Markdown" hoặc "Nhờ Em tạo đề cương" nhé ✨_'
                  }
                  inlineCodeStyle={lessonInlineCodeStyle}
                />
              )}
            </div>
          </div>
        )}
        {subjectModal}
        {editingImportedLessonId && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-imported-lesson-title"
          >
            <div className="w-full max-w-3xl max-h-[90vh] rounded-2xl border border-[#E6E2DA] dark:border-[#2E2C28] bg-[#FAF9F6] dark:bg-[#161513] shadow-2xl flex flex-col overflow-hidden">
              <div className="px-5 py-4 border-b border-[#E6E2DA] dark:border-[#2E2C28] bg-[#FFFFFF] dark:bg-[#1C1B19] flex items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-8 h-8 rounded-xl bg-teal-600/12 dark:bg-teal-400/15 text-teal-700 dark:text-teal-300 flex items-center justify-center shrink-0">
                    <Edit3 className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <h3
                      id="edit-imported-lesson-title"
                      className="text-sm sm:text-base font-semibold text-[#1C1917] dark:text-[#F2EFE9] truncate"
                    >
                      Chỉnh sửa bài học đã nhập
                    </h3>
                    <p className="text-[11px] text-stone-500 dark:text-stone-400">
                      Cập nhật trực tiếp tiêu đề, nội dung KaTeX, công thức & lỗi hay gặp
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingImportedLessonId(null)}
                  className="p-1.5 rounded-lg text-stone-500 hover:text-[#1C1917] dark:hover:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#262420] cursor-pointer"
                  aria-label="Đóng cửa sổ chỉnh sửa"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form
                onSubmit={handleSaveImportedLessonEdits}
                className="flex-1 overflow-y-auto p-5 space-y-4"
              >
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2 space-y-1">
                    <label className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                      Tiêu đề bài học *
                    </label>
                    <input
                      type="text"
                      required
                      value={impEditTitle}
                      onChange={(e) => setImpEditTitle(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-[#E6E2DA] dark:border-[#2E2C28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-xs sm:text-sm text-[#1C1917] dark:text-[#F2EFE9]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                      Thời lượng (phút)
                    </label>
                    <input
                      type="number"
                      min={5}
                      max={240}
                      value={impEditMinutes}
                      onChange={(e) => setImpEditMinutes(Number(e.target.value) || 25)}
                      className="w-full px-3 py-2 rounded-xl border border-[#E6E2DA] dark:border-[#2E2C28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-xs sm:text-sm font-mono text-[#1C1917] dark:text-[#F2EFE9]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                      Nhãn chương / Phần (tùy chọn)
                    </label>
                    <input
                      type="text"
                      value={impEditChapterLabel}
                      onChange={(e) => setImpEditChapterLabel(e.target.value)}
                      placeholder="VD: Chương 1 · Giới hạn hàm số"
                      className="w-full px-3 py-2 rounded-xl border border-[#E6E2DA] dark:border-[#2E2C28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-xs sm:text-sm text-[#1C1917] dark:text-[#F2EFE9]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                      Tóm tắt cốt lõi
                    </label>
                    <input
                      type="text"
                      value={impEditSummary}
                      onChange={(e) => setImpEditSummary(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-[#E6E2DA] dark:border-[#2E2C28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-xs sm:text-sm text-[#1C1917] dark:text-[#F2EFE9]"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                    Nội dung lý thuyết (Markdown + KaTeX $...$ / $$...$$)
                  </label>
                  <textarea
                    rows={10}
                    value={impEditCoreMarkdown}
                    onChange={(e) => setImpEditCoreMarkdown(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#E6E2DA] dark:border-[#2E2C28] bg-[#FFFFFF] dark:bg-[#1C1B19] font-mono text-xs leading-relaxed text-[#1C1917] dark:text-[#F2EFE9]"
                  />
                </div>

                {/* Formula Sheet Editor */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                      Bảng công thức trọng tâm ({impEditFormulaSheet.length})
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setImpEditFormulaSheet((prev) => [
                          ...prev,
                          { name: '', formula: '', usage: '' },
                        ])
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-teal-300 dark:border-teal-800 bg-teal-50/70 dark:bg-teal-950/40 text-[11px] font-semibold text-teal-800 dark:text-teal-200 hover:bg-teal-100/70 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Thêm công thức</span>
                    </button>
                  </div>
                  {impEditFormulaSheet.length > 0 && (
                    <div className="space-y-2">
                      {impEditFormulaSheet.map((f, fIdx) => (
                        <div
                          key={fIdx}
                          className="p-3 rounded-xl border border-[#E6E2DA] dark:border-[#2E2C28] bg-[#FFFFFF] dark:bg-[#1C1B19] grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
                        >
                          <input
                            type="text"
                            value={f.name}
                            onChange={(e) =>
                              setImpEditFormulaSheet((prev) =>
                                prev.map((row, idx) =>
                                  idx === fIdx ? { ...row, name: e.target.value } : row
                                )
                              )
                            }
                            placeholder="Tên công thức"
                            className="sm:col-span-3 px-2.5 py-1.5 rounded-lg border border-[#E6E2DA] dark:border-[#2E2C28] bg-[#FAF9F6] dark:bg-[#141312] text-xs text-[#1C1917] dark:text-[#F2EFE9]"
                          />
                          <input
                            type="text"
                            value={f.formula}
                            onChange={(e) =>
                              setImpEditFormulaSheet((prev) =>
                                prev.map((row, idx) =>
                                  idx === fIdx ? { ...row, formula: e.target.value } : row
                                )
                              )
                            }
                            placeholder="$f'(x) = ...$"
                            className="sm:col-span-4 px-2.5 py-1.5 rounded-lg border border-[#E6E2DA] dark:border-[#2E2C28] bg-[#FAF9F6] dark:bg-[#141312] font-mono text-xs text-[#1C1917] dark:text-[#F2EFE9]"
                          />
                          <input
                            type="text"
                            value={f.usage}
                            onChange={(e) =>
                              setImpEditFormulaSheet((prev) =>
                                prev.map((row, idx) =>
                                  idx === fIdx ? { ...row, usage: e.target.value } : row
                                )
                              )
                            }
                            placeholder="Khi nào dùng"
                            className="sm:col-span-4 px-2.5 py-1.5 rounded-lg border border-[#E6E2DA] dark:border-[#2E2C28] bg-[#FAF9F6] dark:bg-[#141312] text-xs text-[#1C1917] dark:text-[#F2EFE9]"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setImpEditFormulaSheet((prev) =>
                                prev.filter((_, idx) => idx !== fIdx)
                              )
                            }
                            className="sm:col-span-1 p-1.5 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 justify-self-end cursor-pointer"
                            aria-label="Xóa công thức"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                      Lỗi hay gặp (mỗi dòng 1 ý)
                    </label>
                    <textarea
                      rows={4}
                      value={impEditPitfallsText}
                      onChange={(e) => setImpEditPitfallsText(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-[#E6E2DA] dark:border-[#2E2C28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-xs leading-relaxed text-[#1C1917] dark:text-[#F2EFE9]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                      Bản tóm tắt khi lưu sang Sổ tay (Markdown)
                    </label>
                    <textarea
                      rows={4}
                      value={impEditNoteSummary}
                      onChange={(e) => setImpEditNoteSummary(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-[#E6E2DA] dark:border-[#2E2C28] bg-[#FFFFFF] dark:bg-[#1C1B19] font-mono text-xs leading-relaxed text-[#1C1917] dark:text-[#F2EFE9]"
                    />
                  </div>
                </div>

                <div className="pt-2 border-t border-[#E6E2DA] dark:border-[#2E2C28] flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingImportedLessonId(null)}
                    className="px-4 py-2 rounded-xl border border-[#D8D3C8] dark:border-[#34322E] text-xs font-medium text-stone-700 dark:text-stone-300 hover:bg-[#F3F1EC] dark:hover:bg-[#24221F] cursor-pointer"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-semibold hover:opacity-90 cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Lưu thay đổi</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
        <CustomImagePromptModal
          open={Boolean(imagePromptLesson)}
          onClose={() => setImagePromptLesson(null)}
          initialPrompt={
            imagePromptLesson ? buildDefaultLessonIllustrationPrompt(imagePromptLesson) : ''
          }
          initialTab={imagePromptInitialTab}
          contextBadge={
            imagePromptLesson
              ? `${activeSubject.name} · ${imagePromptLesson.shortTitle}`
              : activeSubject.name
          }
          submitting={Boolean(illustratingLessonId)}
          userName={anh}
          companionName={em}
          onSubmit={({
            finalPrompt,
            userPrompt,
            aspectRatio,
            tone,
            outputFormat,
            resolution,
            transparentBg,
            hexPalette,
            referenceImageBase64,
            referenceMimeType,
          }) => {
            if (!imagePromptLesson) return;
            const target = imagePromptLesson;
            setImagePromptLesson(null);
            void handleGenerateLessonIllustration(target, finalPrompt, {
              aspectRatio,
              tone,
              outputFormat,
              resolution,
              transparentBg,
              hexPalette,
              referenceImageBase64,
              referenceMimeType,
              userPrompt,
            });
          }}
        />
      </div>
    );
  }

  // RENDER: Subjects Overview Grid
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-8 py-7 sm:py-9 space-y-7">
      {/* Top Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1.5">
          <p className="text-xs font-medium text-[#6B655E] dark:text-[#9B958C] flex items-center gap-1.5">
            <GraduationCap className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Trung tâm Giáo trình · {subjects.length} lộ trình đang theo dõi</span>
          </p>
          <h1 className="text-2xl sm:text-3xl font-editorial font-medium tracking-tight text-[#1C1917] dark:text-[#F2EFE9] break-words">
            Giáo trình của {anhLower}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onOpenStudyPackImporter && (
            <button
              type="button"
              onClick={() => onOpenStudyPackImporter()}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-indigo-400/80 dark:border-indigo-700/70 bg-indigo-50/90 dark:bg-indigo-950/40 text-xs font-semibold text-indigo-900 dark:text-indigo-200 hover:bg-indigo-100/90 dark:hover:bg-indigo-950/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>📄 Nhập PDF / Đề cương AI</span>
            </button>
          )}
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>+ Thêm giáo trình</span>
          </button>
        </div>
      </div>

      <LearningProgressHubCard
        onAskMistake={askAboutMistake}
        completionPercent={semesterGoalSummary.averagePercent}
        masteryPercent={overviewMasteryPercent}
        onResumeLesson={handleResumeV3Lesson}
        onPushMistakesToSm2={pushV3MistakesToSm2}
        collapsed={learnPrefs.resumeHubCollapsed}
        onToggleCollapsed={() =>
          updateLearnPrefs((prev) => ({ ...prev, resumeHubCollapsed: !prev.resumeHubCollapsed }))
        }
      />

      {/* Compact Semester Goal Journey Summary Bar (100% Real Data, Collapsible) */}
      <section
        aria-label="Hành trình chinh phục học kỳ"
        className="rounded-2xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] px-4 sm:px-5 py-3.5 sm:py-4 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 min-w-0 flex-1">
            <p className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9] inline-flex items-center gap-1.5 shrink-0">
              <Target className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>Hành trình chinh phục học kỳ</span>
            </p>
            {learnPrefs.journeyCollapsed && (
              <div className="flex items-center gap-2 min-w-0 flex-1 max-w-[220px]">
                <div className="h-1.5 flex-1 rounded-full bg-[#EFECE6] dark:bg-[#262422] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-emerald-600 dark:bg-emerald-400 transition-all duration-300"
                    style={{ width: `${semesterGoalSummary.averagePercent}%` }}
                  />
                </div>
                <span className="text-xs font-semibold tabular-nums text-[#1C1917] dark:text-[#F2EFE9] shrink-0">
                  {semesterGoalSummary.averagePercent}%
                </span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!learnPrefs.journeyCollapsed && (
              <div className="flex items-baseline gap-1.5 shrink-0">
                <span className="text-xl sm:text-2xl font-sans font-semibold tabular-nums text-[#1C1917] dark:text-[#F2EFE9]">
                  {semesterGoalSummary.averagePercent}%
                </span>
                <span className="text-[11px] text-[#6B655E] dark:text-[#9B958C]">
                  tiến độ thật
                </span>
              </div>
            )}
            <button
              type="button"
              onClick={() =>
                updateLearnPrefs((prev) => ({ ...prev, journeyCollapsed: !prev.journeyCollapsed }))
              }
              aria-expanded={!learnPrefs.journeyCollapsed}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FAF9F6] dark:bg-[#141312] text-[11.5px] font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:border-[#A8A29E] cursor-pointer whitespace-nowrap"
            >
              <span>{learnPrefs.journeyCollapsed ? 'Mở rộng' : 'Thu gọn'}</span>
              {learnPrefs.journeyCollapsed ? (
                <ChevronDown className="w-3.5 h-3.5" />
              ) : (
                <ChevronUp className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </div>

        {!learnPrefs.journeyCollapsed && (
          <>
            <p className="text-xs text-[#6B655E] dark:text-[#9B958C] tabular-nums">
              {semesterGoalSummary.activeSubjectsCount} môn đang chạy lộ trình ·{' '}
              {semesterGoalSummary.completedLessonsTotal}/{semesterGoalSummary.totalLessonsTotal} bài hoàn thành
              {semesterGoalSummary.cppTotal > 0
                ? ` · ${semesterGoalSummary.cppSolved}/${semesterGoalSummary.cppTotal} C++ AC`
                : ''}
              {' · '}
              {semesterGoalSummary.completedStagesTotal}/{semesterGoalSummary.totalStagesTotal} chặng chinh phục
              {semesterGoalSummary.awaitingSubjectsCount > 0 && (
                <>
                  {' · '}
                  <span className="text-amber-700 dark:text-amber-400">
                    Chờ cập nhật: {semesterGoalSummary.awaitingSubjectCodes.join(', ')}
                  </span>
                </>
              )}
            </p>
            <div className="h-2 w-full rounded-full bg-[#EFECE6] dark:bg-[#262422] overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-600 dark:bg-emerald-400 transition-all duration-300"
                style={{ width: `${semesterGoalSummary.averagePercent}%` }}
              />
            </div>
          </>
        )}
      </section>

      {algoVisualizerOpen && <AlgorithmVisualizer initialAlgo="binary-search" />}

      {(() => {
        const pinnedSet = new Set(learnPrefs.pinnedIds);
        const enrichedAll = subjects.map((subj) => {
          const baseProg = getSubjectLessonProgress(subj, completedCurriculumIds);
          const subjImported = importedLessons.filter((l) => l.subjectId === subj.id);
          const subjImportedDone = subjImported.filter((l) => l.completed).length;
          const totalSubjLessons = baseProg.total + subjImported.length;
          const doneSubjLessons = baseProg.done + subjImportedDone;
          const prog = {
            done: doneSubjLessons,
            total: totalSubjLessons,
            percent:
              totalSubjLessons > 0
                ? Math.round((doneSubjLessons / totalSubjLessons) * 100)
                : 0,
          };
          const subjNotesCount = filterNotesForSubject(notes, subj, subjects).length;
          const subjLibCount = filterLibraryForSubject(library, subj, subjects).length;
          const subjDecks = filterDecksForSubject(decks, subj, subjects);
          const subjQuizzesCount = filterQuizzesForSubject(quizzes, subj, subjects).length;
          const subjDueCards = subjDecks.reduce(
            (sum, d) =>
              sum + cards.filter((c) => c.deckId === d.id && isCardDue(c, todayStr)).length,
            0
          );
          const nextExam = filterExamsForSubject(exams, subj, subjects)
            .filter((ex) => getDaysRemaining(ex.date) >= 0)
            .sort((a, b) => a.date.localeCompare(b.date))[0];
          const nextExamDays = nextExam ? getDaysRemaining(nextExam.date) : null;
          const goalSnap =
            subjectGoalMap[subj.id] ??
            computeSubjectGoalSnapshot(subj, {
              completedCurriculumIds,
              lessonProgressMap,
              importedLessons,
              cppSolvedIds,
            });
          return {
            subj,
            prog,
            subjNotesCount,
            subjLibCount,
            subjQuizzesCount,
            subjDueCards,
            nextExam,
            nextExamDays,
            goalSnap,
            isPinned: pinnedSet.has(subj.id),
          };
        });

        const counts = {
          pinned: enrichedAll.filter((x) => x.isPinned).length,
          dueCards: enrichedAll.filter((x) => x.subjDueCards > 0).length,
          hasExam: enrichedAll.filter((x) => x.nextExam !== undefined).length,
          inProgress: enrichedAll.filter((x) => x.prog.total > 0 && x.prog.percent < 100).length,
          awaiting: enrichedAll.filter((x) => x.prog.total === 0).length,
        };

        const filteredIds = new Set(filteredSubjects.map((s) => s.id));
        const advancedFiltered = enrichedAll.filter((item) => {
          if (!filteredIds.has(item.subj.id)) return false;
          switch (learnPrefs.statusFilter) {
            case 'pinned':
              return item.isPinned;
            case 'due_cards':
              return item.subjDueCards > 0;
            case 'has_exam':
              return item.nextExam !== undefined;
            case 'in_progress':
              return item.prog.total > 0 && item.prog.percent < 100;
            case 'awaiting':
              return item.prog.total === 0;
            default:
              return true;
          }
        });

        const sortedItems = [...advancedFiltered].sort((a, b) => {
          if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
          switch (learnPrefs.sortMode) {
            case 'exam_soon': {
              const da = a.nextExamDays ?? Number.POSITIVE_INFINITY;
              const db = b.nextExamDays ?? Number.POSITIVE_INFINITY;
              return da - db;
            }
            case 'due_cards':
              return b.subjDueCards - a.subjDueCards;
            case 'progress_asc':
              return a.goalSnap.overallPercent - b.goalSnap.overallPercent;
            case 'progress_desc':
              return b.goalSnap.overallPercent - a.goalSnap.overallPercent;
            case 'name_asc':
              return a.subj.name.localeCompare(b.subj.name, 'vi');
            default:
              return 0;
          }
        });

        const activeAdvancedCount =
          (learnPrefs.sortMode !== 'default' ? 1 : 0) +
          (learnPrefs.statusFilter !== 'all' ? 1 : 0) +
          (learnPrefs.viewMode !== 'cards' ? 1 : 0);

        const bothTopCollapsed = learnPrefs.resumeHubCollapsed && learnPrefs.journeyCollapsed;
        const nearestExamItem = [...enrichedAll]
          .filter((x) => x.nextExamDays !== null)
          .sort((a, b) => (a.nextExamDays ?? 9999) - (b.nextExamDays ?? 9999))[0];

        const handleExportOverviewMarkdown = () => {
          const lines = [
            `# Tổng quan các môn học — ScholarOS (${todayStr})`,
            '',
            `- Tiến độ trung bình: **${semesterGoalSummary.averagePercent}%**`,
            `- Tổng bài hoàn thành: **${semesterGoalSummary.completedLessonsTotal}/${semesterGoalSummary.totalLessonsTotal}**`,
            '',
            '| Mã môn | Tên môn | TC | Tiến độ | Bài học | Thẻ đến hạn | Kỳ thi gần nhất |',
            '| --- | --- | ---: | ---: | ---: | ---: | --- |',
            ...enrichedAll.map((x) => {
              const examText =
                x.nextExam && x.nextExamDays !== null
                  ? `${x.nextExam.title} (còn ${x.nextExamDays} ngày)`
                  : 'Chưa đặt';
              return `| ${x.subj.code} | ${x.subj.name} | ${x.subj.credits} | ${x.goalSnap.overallPercent}% | ${x.prog.done}/${x.prog.total} | ${x.subjDueCards} | ${examText} |`;
            }),
          ];
          const blob = new Blob([lines.join('\n') + '\n'], {
            type: 'text/markdown;charset=utf-8',
          });
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = `scholaros-tong-quan-mon-hoc-${todayStr}.md`;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          URL.revokeObjectURL(url);
        };

        const renderRichCard = (item: (typeof enrichedAll)[number]) => {
          const {
            subj,
            prog,
            subjNotesCount,
            subjLibCount,
            subjQuizzesCount,
            subjDueCards,
            nextExam,
            nextExamDays,
            goalSnap,
            isPinned,
          } = item;
          const color = COLOR_STYLES[subj.colorToken] || COLOR_STYLES.slate;
          const isCompact = learnPrefs.viewMode === 'compact';

          return (
            <article
              key={subj.id}
              className={`group h-full rounded-2xl border bg-[#FFFFFF] dark:bg-[#1C1B19] overflow-hidden flex flex-col justify-between transition-colors duration-150 ${
                isPinned
                  ? 'border-amber-400/90 dark:border-amber-600/80 shadow-[0_2px_10px_rgba(217,119,6,0.08)]'
                  : 'border-[#E6E2DA] dark:border-[#2D2B28] hover:border-[#BDB6AA] dark:hover:border-[#45423D]'
              }`}
            >
              <div className="flex-1 flex flex-col">
                <div className={`h-1 w-full ${color.topBar}`} />
                <div className={`${isCompact ? 'p-3.5 gap-2.5' : 'p-5 gap-4'} flex-1 flex flex-col`}>
                  {/* Card Header */}
                  <div className={isCompact ? 'space-y-1.5' : 'space-y-2.5'}>
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveSubjectId(subj.id);
                          setSubTab('lessons');
                        }}
                        className="flex items-center gap-2.5 text-left min-w-0 flex-1 cursor-pointer focus-visible:outline-none"
                      >
                        <span
                          className={`${
                            isCompact ? 'w-8 h-8 text-sm' : 'w-9 h-9 text-base'
                          } rounded-xl border flex items-center justify-center shrink-0 ${color.iconBox}`}
                        >
                          {subj.icon}
                        </span>
                        <p className="text-[11px] font-sans tabular-nums text-stone-600 dark:text-stone-300 truncate min-w-0">
                          {subj.code} · {subj.credits} TC · {subj.targetGrade}
                        </p>
                      </button>

                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => togglePinSubject(subj.id)}
                          className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                            isPinned
                              ? 'text-amber-600 bg-amber-50 dark:text-amber-400 dark:bg-amber-950/40'
                              : 'text-stone-400 hover:text-amber-600 hover:bg-[#F3F1EC] dark:hover:text-amber-400 dark:hover:bg-[#262420]'
                          }`}
                          aria-label={isPinned ? `Bỏ ghim ${subj.name}` : `Ghim ${subj.name}`}
                          aria-pressed={isPinned}
                          title={isPinned ? 'Bỏ ghim môn ưu tiên' : 'Ghim lên đầu danh sách'}
                        >
                          <Pin className={`w-3.5 h-3.5 ${isPinned ? 'fill-current' : ''}`} />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(subj)}
                          className="p-1.5 rounded-lg text-stone-500 dark:text-stone-400 hover:text-[#1C1917] hover:bg-[#F3F1EC] dark:hover:text-[#F2EFE9] dark:hover:bg-[#262420] transition-colors cursor-pointer"
                          aria-label={`Sửa ${subj.name}`}
                          title="Sửa giáo trình"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        {confirmDeleteId === subj.id ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteSubject(subj.id);
                                setConfirmDeleteId(null);
                              }}
                              className="px-2 py-1 rounded-md bg-[#B91C1C] text-white text-[10px] font-medium whitespace-nowrap cursor-pointer"
                            >
                              Xóa
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="p-1 rounded-md text-stone-600 dark:text-stone-300 hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
                              aria-label="Hủy xóa"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(subj.id)}
                            className="p-1.5 rounded-lg text-stone-500 dark:text-stone-400 hover:text-[#B91C1C] hover:bg-[#FEF2F2] dark:hover:bg-[#2A1515] transition-colors cursor-pointer"
                            aria-label={`Xóa ${subj.name}`}
                            title="Xóa giáo trình"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setActiveSubjectId(subj.id);
                        setSubTab('lessons');
                      }}
                      className="block w-full text-left cursor-pointer focus-visible:outline-none"
                    >
                      <h2
                        className={`${
                          isCompact ? 'text-base sm:text-lg' : 'text-lg sm:text-xl'
                        } font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9] leading-snug group-hover:text-black dark:group-hover:text-white transition-colors`}
                      >
                        {subj.name}
                      </h2>
                    </button>
                  </div>

                  {!isCompact && (
                    <p className="text-xs leading-relaxed text-stone-600 dark:text-stone-300 line-clamp-2 min-h-[2.4rem]">
                      {subj.instructorOrDesc}
                    </p>
                  )}

                  <div className={`mt-auto ${isCompact ? 'space-y-2' : 'space-y-3.5'}`}>
                    <div className="space-y-1.5">
                      <div className="flex items-baseline justify-between gap-2 text-xs">
                        <span className="font-semibold text-[#1C1917] dark:text-[#F2EFE9] leading-snug line-clamp-1">
                          {goalSnap.shortGoalLabel}
                        </span>
                        <span className="font-sans tabular-nums font-semibold text-[#1C1917] dark:text-[#F2EFE9] shrink-0">
                          {goalSnap.isAwaitingCurriculum
                            ? 'Chờ cập nhật'
                            : goalSnap.isToeic && goalSnap.toeicScoreLabel
                              ? `${goalSnap.toeicScoreLabel} · ${goalSnap.overallPercent}%`
                              : `${goalSnap.overallPercent}%`}
                        </span>
                      </div>

                      <div className="h-2 w-full rounded-full bg-[#EFECE6] dark:bg-[#2A2825] overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            goalSnap.isAwaitingCurriculum
                              ? 'bg-[#D8D3C8] dark:bg-[#34322E]'
                              : color.topBar
                          }`}
                          style={{ width: `${goalSnap.overallPercent}%` }}
                        />
                      </div>

                      <div className="flex items-center justify-between gap-2 text-[11px] font-sans tabular-nums text-[#6B655E] dark:text-[#9B958C]">
                        <span className="leading-snug truncate">
                          {goalSnap.isAwaitingCurriculum
                            ? '0 bài · Sẵn sàng nạp PDF / AI'
                            : goalSnap.isCpp
                              ? `${goalSnap.completedLessonsCount}/${goalSnap.totalLessonsCount} bài · ${goalSnap.cppSolvedCount}/${goalSnap.cppTotalCount} AC`
                              : `${prog.done}/${prog.total} bài · ${goalSnap.completedStagesCount}/${goalSnap.stages.length} chặng`}
                        </span>
                        {isCompact && subjDueCards > 0 && (
                          <span className="text-amber-700 dark:text-amber-400 font-medium shrink-0">
                            {subjDueCards} thẻ ôn
                          </span>
                        )}
                      </div>
                    </div>

                    {!isCompact && (
                      <div className="pt-2.5 border-t border-[#EFECE6] dark:border-[#262422] space-y-2">
                        <p className="text-[11.5px] text-[#1C1917] dark:text-[#E5E2D9] truncate">
                          {goalSnap.isAwaitingCurriculum ? (
                            <span className="text-[#6B655E] dark:text-[#9B958C]">
                              Sẵn sàng nạp giáo trình PDF / Đề cương AI
                            </span>
                          ) : goalSnap.nextStep ? (
                            <>
                              <span className="font-medium text-[#6B655E] dark:text-[#9B958C]">
                                Tiếp theo:{' '}
                              </span>
                              <span className="font-medium">{goalSnap.nextStep.shortTitle}</span>
                            </>
                          ) : (
                            <span className="font-medium text-emerald-700 dark:text-emerald-400">
                              ✓ Đã chinh phục trọn mục tiêu
                            </span>
                          )}
                        </p>

                        <p className="text-[11px] tabular-nums text-[#6B655E] dark:text-[#9B958C] truncate">
                          {subjNotesCount} ghi chú ·{' '}
                          <span
                            className={
                              subjDueCards > 0
                                ? 'text-amber-700 dark:text-amber-400 font-medium'
                                : ''
                            }
                          >
                            {subjDueCards} thẻ ôn
                          </span>{' '}
                          · {subjLibCount} tài liệu · {subjQuizzesCount} quiz
                        </p>
                      </div>
                    )}

                    <div className="min-h-[1.125rem]">
                      {nextExam && nextExamDays !== null ? (
                        <p className="text-[11px] text-[#B45309] dark:text-[#FBBF24] font-medium truncate">
                          Kỳ thi gần nhất: {nextExam.title} · Còn {nextExamDays} ngày
                        </p>
                      ) : (
                        <p className="text-[11px] text-[#8A837A] dark:text-[#78716C] truncate">
                          {isPinned ? '★ Đã ghim · ' : ''}
                          {DOMAIN_MAP[subj.domain].shortLabel} · Chưa đặt lịch thi
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className={`${isCompact ? 'px-3.5 py-2.5' : 'px-5 py-3.5'} border-t border-[#EFECE6] dark:border-[#262422] bg-[#FAF9F6]/80 dark:bg-[#181715] flex items-center justify-between gap-2`}>
                <button
                  type="button"
                  onClick={() => {
                    setActiveSubjectId(subj.id);
                    setSubTab('lessons');
                  }}
                  className="text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:underline underline-offset-4 whitespace-nowrap cursor-pointer"
                >
                  Mở không gian môn →
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onAskTutorAboutSubject(
                      subj,
                      `Chào ${emLower}, giúp ${anhLower} tóm tắt trọng tâm và đặt lộ trình ôn nhanh môn ${subj.name} (${subj.code}) nhé ✨`
                    )
                  }
                  className="inline-flex items-center gap-1.5 text-xs text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] whitespace-nowrap transition-colors cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  <span>Hỏi {em}</span>
                </button>
              </div>
            </article>
          );
        };

        const renderListRow = (item: (typeof enrichedAll)[number]) => {
          const { subj, prog, subjDueCards, nextExam, nextExamDays, goalSnap, isPinned } = item;
          const color = COLOR_STYLES[subj.colorToken] || COLOR_STYLES.slate;
          return (
            <div
              key={subj.id}
              className={`rounded-xl border px-3.5 py-3 flex flex-wrap sm:flex-nowrap items-center gap-3 transition-colors ${
                isPinned
                  ? 'border-amber-400/90 bg-amber-50/30 dark:border-amber-600/80 dark:bg-amber-950/15'
                  : 'border-[#E6E2DA] bg-[#FFFFFF] dark:border-[#2D2B28] dark:bg-[#1C1B19] hover:border-[#BDB6AA] dark:hover:border-[#45423D]'
              }`}
            >
              <button
                type="button"
                onClick={() => togglePinSubject(subj.id)}
                aria-label={isPinned ? `Bỏ ghim ${subj.name}` : `Ghim ${subj.name}`}
                aria-pressed={isPinned}
                className={`p-1.5 rounded-lg shrink-0 cursor-pointer transition-colors ${
                  isPinned
                    ? 'text-amber-600 bg-amber-100/70 dark:text-amber-400 dark:bg-amber-950/50'
                    : 'text-stone-400 hover:text-amber-600 hover:bg-[#F3F1EC] dark:hover:bg-[#262420]'
                }`}
              >
                <Pin className={`w-3.5 h-3.5 ${isPinned ? 'fill-current' : ''}`} />
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveSubjectId(subj.id);
                  setSubTab('lessons');
                }}
                className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
              >
                <span className={`w-8 h-8 rounded-lg border flex items-center justify-center text-sm shrink-0 ${color.iconBox}`}>
                  {subj.icon}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9] truncate">
                    {subj.name}
                  </p>
                  <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C] truncate tabular-nums">
                    {subj.code} · {subj.credits} TC · {prog.done}/{prog.total} bài
                    {subjDueCards > 0 ? ` · ${subjDueCards} thẻ ôn` : ''}
                    {nextExam && nextExamDays !== null ? ` · Thi còn ${nextExamDays} ngày` : ''}
                  </p>
                </div>
              </button>

              <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end shrink-0">
                <div className="flex items-center gap-2 w-28 sm:w-32 shrink-0">
                  <div className="h-1.5 flex-1 rounded-full bg-[#EFECE6] dark:bg-[#2A2825] overflow-hidden">
                    <div
                      className={`h-full rounded-full ${goalSnap.isAwaitingCurriculum ? 'bg-[#D8D3C8] dark:bg-[#34322E]' : color.topBar}`}
                      style={{ width: `${goalSnap.overallPercent}%` }}
                    />
                  </div>
                  <span className="text-[11px] font-semibold tabular-nums text-[#1C1917] dark:text-[#F2EFE9] w-8 text-right">
                    {goalSnap.isAwaitingCurriculum ? '—' : `${goalSnap.overallPercent}%`}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setActiveSubjectId(subj.id);
                    setSubTab('lessons');
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-[11px] font-medium whitespace-nowrap cursor-pointer hover:opacity-90"
                >
                  Mở →
                </button>
              </div>
            </div>
          );
        };

        const officialItems = sortedItems.filter((x) => x.prog.total > 0);
        const selfManagedItems = sortedItems.filter((x) => x.prog.total === 0);

        return (
          <div className="space-y-5">
            {/* Filter & Search Bar */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
                <div className="relative flex-1 min-w-[200px] max-w-sm">
                  <Search className="w-3.5 h-3.5 text-[#8A837A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Tìm tên môn, mã môn (VD: CS101)..."
                    className="w-full pl-9 pr-8 py-2.5 text-xs rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9] placeholder:text-[#8A837A] focus:outline-none focus:border-[#A8A29E] dark:focus:border-[#57534E] transition-colors"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Xóa từ khóa tìm kiếm"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 rounded text-[#8A837A] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {(domainFilter === 'all' || domainFilter === 'it') && (
                  <button
                    type="button"
                    onClick={() => setAlgoVisualizerOpen((v) => !v)}
                    className={`inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      algoVisualizerOpen
                        ? 'border-amber-600 bg-amber-50 text-amber-900 dark:border-amber-500 dark:bg-amber-950/40 dark:text-amber-200'
                        : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9] hover:border-[#A8A29E]'
                    }`}
                  >
                    <Play className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                    <span>{algoVisualizerOpen ? 'Ẩn mô phỏng' : 'Mô phỏng Thuật toán 🎬'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() =>
                    updateLearnPrefs((prev) => ({ ...prev, advancedOpen: !prev.advancedOpen }))
                  }
                  aria-expanded={learnPrefs.advancedOpen}
                  aria-controls="learn-advanced-panel"
                  className={`inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    learnPrefs.advancedOpen || activeAdvancedCount > 0
                      ? 'border-indigo-500/80 bg-indigo-50/90 text-indigo-900 dark:border-indigo-500/70 dark:bg-indigo-950/40 dark:text-indigo-200'
                      : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9] hover:border-[#A8A29E]'
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>
                    Nâng cao{activeAdvancedCount > 0 ? ` · ${activeAdvancedCount}` : ''}
                  </span>
                  {learnPrefs.advancedOpen ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>

              <div className="inline-flex items-center gap-1 p-1 rounded-full bg-[#F2EFE9] dark:bg-[#1E1C19] border border-[#E6E2DA] dark:border-[#2D2B28] overflow-x-auto no-scrollbar max-w-full">
                {(
                  [
                    { id: 'all', label: 'Tất cả' },
                    ...DOMAINS.map((d) => ({ id: d.id, label: d.shortLabel })),
                  ] as const
                ).map((tab) => {
                  const active = domainFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setDomainFilter(tab.id)}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-all duration-150 ${
                        active
                          ? 'bg-[#FFFFFF] dark:bg-[#2C2A26] text-[#1C1917] dark:text-[#F2EFE9] shadow-[0_1px_2px_rgba(28,25,23,0.08)]'
                          : 'text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Collapsible Advanced Controls Panel */}
            {learnPrefs.advancedOpen && (
              <section
                id="learn-advanced-panel"
                aria-label="Công cụ nâng cao mục Học"
                className="rounded-2xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#161513] p-4 space-y-3.5"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {/* Sort */}
                  <div className="space-y-1.5 min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6B655E] dark:text-[#9B958C]">
                      Sắp xếp môn học
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {(
                        [
                          { id: 'default', label: 'Mặc định' },
                          { id: 'exam_soon', label: 'Thi gần nhất' },
                          { id: 'due_cards', label: 'Nhiều thẻ ôn' },
                          { id: 'progress_asc', label: 'Tiến độ ↑' },
                          { id: 'progress_desc', label: 'Tiến độ ↓' },
                          { id: 'name_asc', label: 'Tên A–Z' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => updateLearnPrefs({ sortMode: opt.id })}
                          className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium cursor-pointer transition-colors ${
                            learnPrefs.sortMode === opt.id
                              ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF9F6] dark:border-[#F2EFE9] dark:bg-[#F2EFE9] dark:text-[#141312]'
                              : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#57534E] dark:text-[#D6D3CD] hover:border-[#A8A29E]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Status Filter */}
                  <div className="space-y-1.5 min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6B655E] dark:text-[#9B958C]">
                      Lọc theo trạng thái
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {(
                        [
                          { id: 'all', label: `Tất cả (${enrichedAll.length})` },
                          { id: 'pinned', label: `Đã ghim (${counts.pinned})` },
                          { id: 'due_cards', label: `Cần ôn thẻ (${counts.dueCards})` },
                          { id: 'has_exam', label: `Có lịch thi (${counts.hasExam})` },
                          { id: 'in_progress', label: `Đang học dở (${counts.inProgress})` },
                          { id: 'awaiting', label: `Chờ tài liệu (${counts.awaiting})` },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => updateLearnPrefs({ statusFilter: opt.id })}
                          className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium cursor-pointer transition-colors ${
                            learnPrefs.statusFilter === opt.id
                              ? 'border-indigo-600 bg-indigo-600 text-white dark:border-indigo-400 dark:bg-indigo-500'
                              : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#57534E] dark:text-[#D6D3CD] hover:border-[#A8A29E]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Layout Mode */}
                  <div className="space-y-1.5 min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6B655E] dark:text-[#9B958C]">
                      Kiểu hiển thị
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {(
                        [
                          { id: 'cards', label: 'Thẻ đầy đủ', Icon: LayoutGrid },
                          { id: 'compact', label: 'Thẻ gọn', Icon: Rows3 },
                          { id: 'list', label: 'Danh sách', Icon: LayoutList },
                        ] as const
                      ).map(({ id, label, Icon }) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => updateLearnPrefs({ viewMode: id })}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-medium cursor-pointer transition-colors ${
                            learnPrefs.viewMode === id
                              ? 'border-amber-600 bg-amber-50 text-amber-900 dark:border-amber-500 dark:bg-amber-950/45 dark:text-amber-200'
                              : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#57534E] dark:text-[#D6D3CD] hover:border-[#A8A29E]'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                          <span>{label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Quick Actions Row */}
                <div className="pt-2.5 border-t border-[#E6E2DA] dark:border-[#2D2B28] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        updateLearnPrefs((prev) => ({
                          ...prev,
                          resumeHubCollapsed: !bothTopCollapsed,
                          journeyCollapsed: !bothTopCollapsed,
                        }))
                      }
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[11px] font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:border-[#A8A29E] cursor-pointer"
                    >
                      {bothTopCollapsed ? (
                        <ChevronDown className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronUp className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {bothTopCollapsed ? 'Mở lại cả 2 bảng trên' : 'Thu gọn cả 2 bảng trên'}
                      </span>
                    </button>

                    {nearestExamItem && (
                      <button
                        type="button"
                        onClick={() => {
                          setActiveSubjectId(nearestExamItem.subj.id);
                          setSubTab('lessons');
                        }}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-amber-300/90 dark:border-amber-700/70 bg-amber-50/80 dark:bg-amber-950/30 text-[11px] font-medium text-amber-900 dark:text-amber-200 hover:bg-amber-100/80 cursor-pointer"
                      >
                        <CalendarClock className="w-3.5 h-3.5" />
                        <span>
                          Môn thi gần nhất: {nearestExamItem.subj.code} ({nearestExamItem.nextExamDays}n)
                        </span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={handleExportOverviewMarkdown}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[11px] font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:border-[#A8A29E] cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Xuất tổng quan (.md)</span>
                    </button>
                  </div>

                  {(searchQuery || domainFilter !== 'all' || activeAdvancedCount > 0) && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setDomainFilter('all');
                        updateLearnPrefs({
                          sortMode: 'default',
                          statusFilter: 'all',
                          viewMode: 'cards',
                        });
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-rose-700 dark:text-rose-400 hover:underline cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Đặt lại bộ lọc</span>
                    </button>
                  )}
                </div>
              </section>
            )}

            {/* Subjects Display */}
            {sortedItems.length === 0 ? (
              <div className="p-10 rounded-2xl border border-dashed border-[#D8D3C8] dark:border-[#34322E] text-center space-y-3">
                <p className="text-sm text-[#6B655E] dark:text-[#9B958C]">
                  Không tìm thấy giáo trình nào phù hợp với bộ lọc hiện tại.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {(searchQuery || domainFilter !== 'all' || learnPrefs.statusFilter !== 'all') && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setDomainFilter('all');
                        updateLearnPrefs({ statusFilter: 'all' });
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#D8D3C8] dark:border-[#34322E] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Xóa bộ lọc</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={openCreateModal}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Thêm giáo trình mới</span>
                  </button>
                </div>
              </div>
            ) : learnPrefs.viewMode === 'list' ? (
              <section aria-label="Danh sách giáo trình" className="space-y-2">
                {sortedItems.map(renderListRow)}
              </section>
            ) : (
              <div className="space-y-8">
                {officialItems.length > 0 && (
                  <section aria-label="Giáo trình chính thức" className="space-y-3.5">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h2 className="text-base font-editorial font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                        Giáo trình chính thức
                      </h2>
                      <span className="text-xs text-[#6B655E] dark:text-[#9B958C] tabular-nums">
                        {officialItems.length} lộ trình có bài học &amp; thực hành sẵn
                      </span>
                    </div>
                    <div
                      className={
                        learnPrefs.viewMode === 'compact'
                          ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5 items-stretch'
                          : 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 items-stretch'
                      }
                    >
                      {officialItems.map(renderRichCard)}
                    </div>
                  </section>
                )}

                {selfManagedItems.length > 0 && (
                  <section
                    aria-label="Môn tự quản lý và tự nhập tài liệu"
                    className="pt-6 border-t border-[#E6E2DA] dark:border-[#2D2B28] space-y-3.5"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h2 className="text-base font-editorial font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                        Môn tự quản lý &amp; Tự nhập tài liệu
                      </h2>
                      <span className="text-xs text-[#6B655E] dark:text-[#9B958C] tabular-nums">
                        {selfManagedItems.length} môn sẵn sàng nạp PDF / đề cương AI
                      </span>
                    </div>
                    <div
                      className={
                        learnPrefs.viewMode === 'compact'
                          ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5 items-stretch'
                          : 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 items-stretch'
                      }
                    >
                      {selfManagedItems.map(renderRichCard)}
                    </div>
                  </section>
                )}
              </div>
            )}
          </div>
        );
      })()}

      {subjectModal}
    </div>
  );
};

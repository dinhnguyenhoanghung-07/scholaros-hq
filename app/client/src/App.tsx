import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BookMarked,
  BookOpen,
  Box,
  CalendarRange,
  CheckCircle2,
  ChevronDown,
  Compass,
  GraduationCap,
  HelpCircle,
  Layers,
  LayoutGrid,
  LifeBuoy,
  Loader2,
  Lock,
  MessageCircleHeart,
  Mic,
  Microscope,
  Moon,
  Notebook,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Pause,
  Play,
  Scissors,
  Search,
  Settings,
  Sparkles,
  Sun,
  Timer,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  ActiveTab,
  AppSettings,
  ChatAttachment,
  ChatSubjectFilter,
  ChatThread,
  ChatThreadMessage,
  DEFAULT_GEMINI_MODEL,
  DOMAIN_MAP,
  DailyReflection,
  DomainId,
  ExamCountdown,
  Flashcard,
  FlashcardDeck,
  FontSizeScale,
  GeminiModelId,
  HeadingStylePreference,
  LearningGoal,
  LibraryResource,
  Math3DSceneSpec,
  MistakeItem,
  Note,
  Quiz,
  QuizAttempt,
  RegionCapturePayload,
  SM2Rating,
  SavedRegionCaptureRecord,
  ScholarData,
  StudyTask,
  SubjectItem,
  TaskStatus,
  TutorContextInfo,
  TutorMemoryItem,
  VoiceCoachScenario,
  WeeklyScheduleItem,
  getGeminiModelShortLabel,
  normalizeGeminiModelId,
} from './types';
import {
  EXTERNAL_RESTORE_STATE_EVENT,
  canPersist,
  isExternalRestoreActive,
  isStaleGenerationFenced,
  markGenerationHydrated,
  markRecoveryRequired,
  reconcileExternalRestoreState,
} from './storage/bootstrap';
import {
  getMediaSyncPersistenceStatus,
  initMediaSyncCoordination,
  subscribeMediaSyncPersistenceStatus,
  type MediaSyncPersistenceStatus,
} from './storage/mediaSyncState';
import {
  hasAnyMeaningfulScholarData,
  sanitizeScholarData,
} from './storage/sanitize';
import { ViewErrorBoundary } from './components/ViewErrorBoundary';
import { createSeedData } from './data/seedData';
import {
  buildCleanLearningSnapshot,
  loadFromIndexedDB,
  loadFromIndexedDBStrict,
  loadLocalSyncFallback,
  pushToSupabase,
  readDurableProfileWriteRevision,
} from './utils/storage';
import { reconcileProfileSnapshots3Way } from './utils/profileMerge';
import {
  ProfileAutosaveCoordinator,
  reconcilePreHydrationEdit,
} from './utils/profileAutosaveCoordinator';
import {
  loadExams,
  resetExamsReadiness,
  resetExamsToFinal5Defaults,
  resetGpaCourses,
  saveExams,
} from './utils/plannerToolsStorage';
import {
  loadCompletedCurriculumIds,
  loadSubjects,
  recordCurriculumLessonDate,
  resetAllSubjectsProgress,
  saveCompletedCurriculumIds,
  saveSubjects,
} from './utils/subjectsStorage';
import { resetCompanionState } from './utils/companionStorage';
import { loadPrivacyLockConfig } from './utils/privacyLock';
import { formatHashRoute, parseHashRoute } from './utils/hashRouter';
import {
  clearPomodoroRuntimeDraft,
  loadPomodoroRuntimeDraft,
  savePomodoroRuntimeDraft,
} from './utils/sessionPersistence';
import {
  createTutorMemoryItem,
  loadTutorMemories,
  saveTutorMemories,
} from './utils/tutorMemoryStorage';
import {
  CHAT_THREADS_RECONCILED_EVENT,
  createNewChatThread,
  deriveFlashcardDraftFromPair,
  deriveNoteTitleFromReply,
  deriveThreadTitleFromPrompt,
  hydrateChatThreadsFromIDBStrict,
  invalidatePendingChatThreadsPersist,
  loadActiveThreadId,
  loadChatThreads,
  markChatThreadDeleted,
  mergeChatThreadsWithDurable,
  reconcileHydratedChatThreads,
  resetChatThreadsStorage,
  saveActiveThreadId,
  saveChatThreads,
  serializeChatThreadsCanonical,
} from './utils/chatStorage';
import {
  readChatTombstonesSync,
  resetInMemoryChatTombstonesForGeneration,
} from './utils/chatTombstones';
import {
  TUTOR_OVERLAY_EVENT,
  TutorOverlayChangedDetail,
  deleteTutorOverlayThread,
  hydrateTutorOverlayFromIDBStrict,
  invalidatePendingTutorOverlayPersist,
  mergeAndSortThreadMessages,
  nextMonotonicIso,
  updateTutorOverlayThread,
} from './utils/tutorOverlayStore';
import { addDaysToDateStr, calculateSM2, getTodayDateStr, isCardDue } from './utils/sm2';
import { createId, formatSecondsTimer } from './utils/helpers';
import {
  StudyAudioState,
  getStudyAudioState,
  playCompletionChime,
  playReceiveChime,
  playSecondTick,
  playSendWhoosh,
  playSoftTap,
  playSuccessChime,
  resumeAudioContext,
  subscribeStudyAudio,
  toggleStudyAudioPlayback,
  zenAudio,
} from './utils/audio';
import {
  AIStatus,
  askAITutor,
  fetchAIStatus,
  setAIFallbackHandler,
  setActiveGeminiApiKey,
  setActiveGeminiModel,
} from './services/aiClient';
const TodayHub = lazy(() =>
  import('./components/TodayHub').then((m) => ({ default: m.TodayHub }))
);
import type {
  AutoCyclePresetId,
  LastCompletedFocusInfo,
  PendingPhaseTransition,
  PomodoroPhase,
  PomodoroState,
} from './utils/pomodoroCore';
import { GlobalStudyDock } from './components/GlobalStudyDock';
import { OPEN_FOCUS_MUSIC_EVENT } from './utils/musicHistoryStorage';
import type { PlannerSubTab } from './components/PlannerView';
import type {
  LessonTutorContextPayload,
  SubjectLessonJumpTarget,
} from './components/SubjectsView';
import type { IllustrationInsertToNotesPayload } from './components/ImageStudioModals';
import type { MistakeLessonTarget } from './components/QuizView';
import type { OnboardingResultPayload } from './components/OnboardingWizardModal';
import {
  checkAndNotifyStudyReminders,
  notifyPomodoroComplete,
} from './utils/notifications';
import { registerScholarServiceWorker } from './utils/pwaInstall';
import type {
  SaveStudyPackPayload,
  SaveStudyPackSummary,
  SpacedReviewLessonInput,
} from './components/StudyPackImporterModal';
import {
  CustomImportedLesson,
  resetCustomLessonsCompleted,
  saveCustomLesson,
} from './utils/customStudyPackStorage';
import type {
  DeepResearchGeneratedPackMeta,
  SaveResearchStudyPackPayload,
} from './components/DeepResearchView';
import type { VoiceImprovementSavePayload } from './components/VoicePracticeView';
import type { StudyMethodId } from './data/studyMethodsData';
import {
  getActiveTutorStreams,
  subscribeTutorStreamCompletions,
  subscribeTutorStreams,
  type ActiveTutorStreamState,
} from './utils/tutorStreamManager';
import type { CppArenaTopicId } from './data/cppPracticeArenaData';
import { CelebrationOverlay } from './components/CelebrationOverlay';
import { saveRegionCaptureRecord } from './utils/regionCaptureHistoryStorage';
import type { RegionCaptureDestination } from './components/RegionCaptureOverlay';
import {
  isCelebrationSoundEnabled,
  playCelebrationChord,
  setCelebrationSoundEnabled,
  subscribeCelebrationSound,
  triggerCelebration,
} from './utils/celebration';
import {
  BG_PATTERNS,
  BgPatternId,
  DARK_MOOD_THEMES,
  LIGHT_MOOD_THEMES,
  MOOD_THEMES,
  MOOD_THEME_MAP,
  MoodThemeId,
  applyBgPatternToDocument,
  applyMoodThemeToDocument,
  getDailySuggestedMood,
  isDarkMoodTheme,
  loadBgPattern,
  loadDailyAutoMood,
  loadLastDarkMood,
  loadLastLightMood,
  loadMoodTheme,
  saveBgPattern,
  saveDailyAutoMood,
  saveMoodTheme,
} from './utils/moodTheme';
import { resetDailySparkHistory } from './data/dailyMicroSparks';
import { emitLearningProgressSynced } from './utils/learningEvents';
import type { GuideCategoryId } from './data/userGuideData';
import {
  ALL_NAV_META,
  MOBILE_BOTTOM_NAV,
  MOBILE_MORE_NAV,
  NavItemMeta,
  PRIMARY_DESKTOP_NAV,
  SECONDARY_TOOLS_NAV,
  isMobileMoreTab,
  isSecondaryDesktopTab,
} from './features/navigation/navConfig';

const TutorWorkspace = lazy(() =>
  import('./components/TutorWorkspace').then((m) => ({ default: m.TutorWorkspace }))
);
const DeepResearchView = lazy(() =>
  import('./components/DeepResearchView').then((m) => ({ default: m.DeepResearchView }))
);
const VoicePracticeView = lazy(() =>
  import('./components/VoicePracticeView').then((m) => ({ default: m.VoicePracticeView }))
);
const SubjectsView = lazy(() =>
  import('./components/SubjectsView').then((m) => ({ default: m.SubjectsView }))
);
const SkillsHubView = lazy(() =>
  import('./components/SkillsHubView').then((m) => ({ default: m.SkillsHubView }))
);
const KnowledgeWorkspace = lazy(() =>
  import('./components/KnowledgeWorkspace').then((m) => ({ default: m.KnowledgeWorkspace }))
);
const LibraryView = lazy(() =>
  import('./components/LibraryView').then((m) => ({ default: m.LibraryView }))
);
const GoogleStudyHub = lazy(() =>
  import('./components/GoogleStudyHub').then((m) => ({ default: m.GoogleStudyHub }))
);
const FlashcardsView = lazy(() =>
  import('./components/FlashcardsView').then((m) => ({ default: m.FlashcardsView }))
);
const QuizView = lazy(() =>
  import('./components/QuizView').then((m) => ({ default: m.QuizView }))
);
const FocusModeView = lazy(() =>
  import('./components/FocusModeView').then((m) => ({ default: m.FocusModeView }))
);
const PlannerView = lazy(() =>
  import('./components/PlannerView').then((m) => ({ default: m.PlannerView }))
);
const GuideView = lazy(() =>
  import('./components/GuideView').then((m) => ({ default: m.GuideView }))
);
const RegionCaptureHubView = lazy(() =>
  import('./components/RegionCaptureHubView').then((m) => ({ default: m.RegionCaptureHubView }))
);
const SettingsModal = lazy(() =>
  import('./components/SettingsModal').then((m) => ({ default: m.SettingsModal }))
);
const WeeklyReviewModal = lazy(() =>
  import('./components/WeeklyReviewModal').then((m) => ({ default: m.WeeklyReviewModal }))
);
const Math3DWorkspaceView = lazy(() =>
  import('./components/Math3DWorkspaceView').then((m) => ({ default: m.Math3DWorkspaceView }))
);
const StudyPackImporterModal = lazy(() =>
  import('./components/StudyPackImporterModal').then((m) => ({
    default: m.StudyPackImporterModal,
  }))
);
const GlobalTutorDrawer = lazy(() =>
  import('./components/GlobalTutorDrawer').then((m) => ({ default: m.GlobalTutorDrawer }))
);
const CommandPalette = lazy(() =>
  import('./components/CommandPalette').then((m) => ({ default: m.CommandPalette }))
);
const QuickFlashcardModal = lazy(() =>
  import('./components/QuickFlashcardModal').then((m) => ({ default: m.QuickFlashcardModal }))
);
const OnboardingWizardModal = lazy(() =>
  import('./components/OnboardingWizardModal').then((m) => ({ default: m.OnboardingWizardModal }))
);
const PrivacyLockScreen = lazy(() =>
  import('./components/PrivacyLockScreen').then((m) => ({ default: m.PrivacyLockScreen }))
);
const RegionCaptureOverlay = lazy(() =>
  import('./components/RegionCaptureOverlay').then((m) => ({ default: m.RegionCaptureOverlay }))
);

function ViewLoadingFallback() {
  return (
    <div
      className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6"
      role="status"
      aria-busy="true"
      aria-label="Đang tải không gian học"
    >
      {/* Editorial Header Skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E5E2D9] dark:border-[#262623]">
        <div className="space-y-2.5 flex-1 max-w-md">
          <div className="h-3 w-28 rounded-md bg-[#E8E4DC] dark:bg-[#242320] motion-safe:animate-pulse" />
          <div className="h-7 w-64 sm:w-80 rounded-lg bg-[#E4E0D7] dark:bg-[#2A2926] motion-safe:animate-pulse" />
          <div className="h-3.5 w-full max-w-sm rounded-md bg-[#ECE9E2] dark:bg-[#21201D] motion-safe:animate-pulse" />
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <div className="h-9 w-28 rounded-xl bg-[#E8E4DC] dark:bg-[#242320] motion-safe:animate-pulse" />
          <div className="h-9 w-36 rounded-xl bg-[#E0DCD2] dark:bg-[#2E2D29] motion-safe:animate-pulse" />
        </div>
      </div>

      {/* 4-Column KPI Skeleton Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {[0, 1, 2, 3].map((idx) => (
          <div
            key={idx}
            className="p-4 rounded-2xl border border-[#E5E2D9] dark:border-[#262623] bg-[#FFFFFF] dark:bg-[#1A1A18] space-y-3"
          >
            <div className="h-3 w-20 rounded bg-[#ECE9E2] dark:bg-[#262522] motion-safe:animate-pulse" />
            <div className="h-7 w-24 rounded-md bg-[#E4E0D7] dark:bg-[#2D2C28] motion-safe:animate-pulse" />
            <div className="h-2.5 w-32 rounded bg-[#F0EDE6] dark:bg-[#22211E] motion-safe:animate-pulse" />
          </div>
        ))}
      </div>

      {/* Main 2-Column Content Skeleton Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
        <div className="lg:col-span-8 p-5 rounded-2xl border border-[#E5E2D9] dark:border-[#262623] bg-[#FFFFFF] dark:bg-[#1A1A18] space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="h-4 w-44 rounded bg-[#E4E0D7] dark:bg-[#2A2926] motion-safe:animate-pulse" />
            <div className="h-4 w-20 rounded bg-[#ECE9E2] dark:bg-[#242320] motion-safe:animate-pulse" />
          </div>
          <div className="space-y-3 pt-1">
            {[0, 1, 2].map((row) => (
              <div
                key={row}
                className="p-3.5 rounded-xl border border-[#EFECE6] dark:border-[#242320] bg-[#FAF9F6] dark:bg-[#151513] space-y-2"
              >
                <div className="h-4 w-3/4 rounded bg-[#E5E1D8] dark:bg-[#282724] motion-safe:animate-pulse" />
                <div className="h-3 w-1/2 rounded bg-[#EEEBE4] dark:bg-[#21201D] motion-safe:animate-pulse" />
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-4 p-5 rounded-2xl border border-[#E5E2D9] dark:border-[#262623] bg-[#FFFFFF] dark:bg-[#1A1A18] space-y-3.5">
          <div className="h-4 w-36 rounded bg-[#E4E0D7] dark:bg-[#2A2926] motion-safe:animate-pulse" />
          <div className="h-28 w-full rounded-xl bg-[#F3F0E9] dark:bg-[#201F1C] motion-safe:animate-pulse" />
          <div className="space-y-2 pt-1">
            <div className="h-3 w-full rounded bg-[#ECE9E2] dark:bg-[#242320] motion-safe:animate-pulse" />
            <div className="h-3 w-5/6 rounded bg-[#ECE9E2] dark:bg-[#242320] motion-safe:animate-pulse" />
            <div className="h-3 w-2/3 rounded bg-[#F0EDE6] dark:bg-[#22211E] motion-safe:animate-pulse" />
          </div>
        </div>
      </div>

      <span className="sr-only">Đang mở không gian học...</span>
    </div>
  );
}

type NavItemDef = {
  id: ActiveTab;
  label: string;
  shortLabel: string;
  icon: React.FC<{ className?: string }>;
};

export interface DirectFlashcardInput {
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
}

const NAV_ICON_MAP: Record<ActiveTab, React.FC<{ className?: string }>> = {
  today: Compass,
  subjects: GraduationCap,
  quiz: HelpCircle,
  flashcards: Layers,
  planner: CalendarRange,
  library: BookMarked,
  skills: Award,
  tutor: MessageCircleHeart,
  focus: Timer,
  notes: BookOpen,
  studio3d: Box,
  capture: Scissors,
  research: Microscope,
  voice: Mic,
  google: Notebook,
  guide: LifeBuoy,
};

function toNavItemDef(meta: NavItemMeta): NavItemDef {
  return {
    id: meta.id,
    label: meta.label,
    shortLabel: meta.shortLabel,
    icon: NAV_ICON_MAP[meta.id],
  };
}

const PRIMARY_DESKTOP_ITEMS: NavItemDef[] = PRIMARY_DESKTOP_NAV.map(toNavItemDef);
const SECONDARY_TOOLS_ITEMS: NavItemDef[] = SECONDARY_TOOLS_NAV.map(toNavItemDef);
const NAV_ITEMS: NavItemDef[] = ALL_NAV_META.map(toNavItemDef);

/**
 * Safely migrates cached v1 localStorage/IndexedDB state into the v2 ScholarData shape
 * so users keep all their existing notes/cards while receiving new v2 library, mistakes,
 * reflections, and companion persona defaults seamlessly.
 */
export { hasAnyMeaningfulScholarData };

function normalizeScholarData(raw: Partial<ScholarData> | null): ScholarData {
  const seed = createSeedData();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return seed;
  }

  const { data: safeRaw } = sanitizeScholarData(raw, seed);

  const migratedUserName =
    !safeRaw.settings?.userName || safeRaw.settings.userName.trim() === 'Người học'
      ? 'Anh'
      : safeRaw.settings.userName;

  const migratedCompanionName = safeRaw.settings?.companionName?.trim() || 'Em';

  const migratedAiModel: GeminiModelId = normalizeGeminiModelId(safeRaw.settings?.aiModel);
  const migratedFontSize: FontSizeScale =
    safeRaw.settings?.fontSize === 'small' || safeRaw.settings?.fontSize === 'large'
      ? safeRaw.settings.fontSize
      : 'medium';
  const migratedHeadingStyle: HeadingStylePreference =
    safeRaw.settings?.headingStyle === 'modern' ? 'modern' : 'editorial';
  const storedLock = safeRaw.settings?.privacyLock?.enabled
    ? safeRaw.settings.privacyLock
    : loadPrivacyLockConfig() || undefined;

  return {
    ...safeRaw,
    version: Math.max(2, safeRaw.version || 1),
    settings: {
      ...seed.settings,
      ...(safeRaw.settings || {}),
      userName: migratedUserName,
      companionName: migratedCompanionName,
      aiModel: migratedAiModel,
      fontSize: migratedFontSize,
      headingStyle: migratedHeadingStyle,
      privacyLock: storedLock,
      cloudSync: {
        ...seed.settings.cloudSync,
        ...(safeRaw.settings?.cloudSync || {}),
        autoSync: Boolean(safeRaw.settings?.cloudSync?.autoSync),
      },
    },
  };
}

const CLEAN_REAL_MIGRATION_KEY = 'scholaros_clean_real_v1';

/**
 * Non-destructive migration check: strictly preserves ALL existing user collections
 * (tasks, scratchpad, library, goals, schedule, notes, cards, exams, sessions, mistakes).
 */
function ensureCleanRealMigrationOnce(): void {
  if (typeof window === 'undefined') return;
  try {
    if (window.localStorage.getItem(CLEAN_REAL_MIGRATION_KEY) === '1') {
      return;
    }
    window.localStorage.setItem(CLEAN_REAL_MIGRATION_KEY, '1');
  } catch {
    // Never block app boot if storage is restricted
  }
}

export default function App() {
  ensureCleanRealMigrationOnce();

  const [data, setData] = useState<ScholarData>(() => {
    const cached = loadLocalSyncFallback();
    return normalizeScholarData(cached);
  });

  const [isLocked, setIsLocked] = useState<boolean>(() => {
    const cachedLock = loadLocalSyncFallback()?.settings?.privacyLock || loadPrivacyLockConfig();
    return Boolean(cachedLock?.enabled && cachedLock.autoLockOnLoad);
  });

  const [exams, setExams] = useState<ExamCountdown[]>(() => loadExams());
  const [subjects, setSubjects] = useState<SubjectItem[]>(() => loadSubjects());
  const [completedCurriculumIds, setCompletedCurriculumIds] = useState<string[]>(() =>
    loadCompletedCurriculumIds()
  );
  const [activeTab, setActiveTab] = useState<ActiveTab>(() => {
    if (typeof window === 'undefined') return 'today';
    return parseHashRoute(window.location.hash)?.tab || 'today';
  });
  const [subjectsResetKey, setSubjectsResetKey] = useState(0);
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(() => data.notes[0]?.id || null);
  const [autoStartQuizId, setAutoStartQuizId] = useState<string | null>(null);
  const [quizInitialSubTab, setQuizInitialSubTab] = useState<'library' | 'mistakes' | 'mock_exam' | null>(null);
  const [libraryInitialSection, setLibraryInitialSection] = useState<'shelf' | 'curriculum' | null>(null);
  const [libraryInitialResourceId, setLibraryInitialResourceId] = useState<string | null>(null);
  const [flashcardInitialDeckId, setFlashcardInitialDeckId] = useState<string | null>(null);
  const [flashcardInitialFilter, setFlashcardInitialFilter] = useState<'mistakes' | null>(null);
  const [plannerInitialSubTab, setPlannerInitialSubTab] = useState<PlannerSubTab | null>(null);
  const [guideInitialTarget, setGuideInitialTarget] = useState<{
    category: GuideCategoryId | 'all';
    query?: string;
    requestKey: number;
  } | null>(null);
  const [pendingDrawerAttachment, setPendingDrawerAttachment] = useState<ChatAttachment | null>(null);
  const [pendingDrawerPrompt, setPendingDrawerPrompt] = useState<string | null>(null);
  const [regionCaptureActive, setRegionCaptureActive] = useState(false);
  const [regionCaptureHideDrawer, setRegionCaptureHideDrawer] = useState(false);
  const [regionCaptureDefaultDest, setRegionCaptureDefaultDest] =
    useState<RegionCaptureDestination>('tutor');
  const [pendingTutorRegion, setPendingTutorRegion] = useState<RegionCapturePayload | null>(null);
  const [pendingDrawerRegion, setPendingDrawerRegion] = useState<RegionCapturePayload | null>(null);
  const [math3DInitialPrompt, setMath3DInitialPrompt] = useState<string | undefined>(undefined);
  const [math3DInitialScene, setMath3DInitialScene] = useState<Math3DSceneSpec | null>(null);
  const [pendingMath3DProblemCapture, setPendingMath3DProblemCapture] =
    useState<RegionCapturePayload | null>(null);
  const lastStudyTabRef = useRef<ActiveTab>('today');
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [onboardingBannerDismissed, setOnboardingBannerDismissed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('scholaros_onboarding_dismissed') === 'true';
    } catch {
      return false;
    }
  });
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const [secondaryNavOpen, setSecondaryNavOpen] = useState<boolean>(() =>
    isSecondaryDesktopTab(activeTab)
  );
  useEffect(() => {
    if (isSecondaryDesktopTab(activeTab)) {
      setSecondaryNavOpen(true);
    }
  }, [activeTab]);
  const [focusFullscreen, setFocusFullscreen] = useState(false);
  const [weeklyReviewOpen, setWeeklyReviewOpen] = useState(false);
  const [aiStatus, setAiStatus] = useState<AIStatus>({
    configured: true,
    reachable: true,
    model: DEFAULT_GEMINI_MODEL,
  });
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [toastAction, setToastAction] = useState<{ label: string; onClick: () => void } | null>(
    null
  );
  const [subjectLessonTarget, setSubjectLessonTarget] = useState<SubjectLessonJumpTarget | null>(
    () => {
      if (typeof window === 'undefined') return null;
      const parsed = parseHashRoute(window.location.hash);
      if (parsed?.tab === 'subjects' && parsed.subjectId) {
        return {
          subjectId: parsed.subjectId,
          lessonId: parsed.lessonId,
          requestKey: 1,
        };
      }
      return null;
    }
  );
  const [studyPackModalOpen, setStudyPackModalOpen] = useState(false);
  const [studyPackInitialSubjectId, setStudyPackInitialSubjectId] = useState<string | null>(null);
  const [voiceInitialScenario, setVoiceInitialScenario] = useState<VoiceCoachScenario | null>(null);
  const [lectureTranscriberKey, setLectureTranscriberKey] = useState(0);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('scholaros_sidebar_collapsed_v1') === 'true';
    } catch {
      return false;
    }
  });
  const [railTooltip, setRailTooltip] = useState<{ label: string; top: number } | null>(null);

  const handleToggleSidebar = useCallback(() => {
    setRailTooltip(null);
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('scholaros_sidebar_collapsed_v1', String(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  // Global AI Tutor ("Hỏi Em mọi lúc ✨") & Multi-Thread Chat State + Long-Term Memory
  const [initialChatBoot] = useState(() => {
    const loaded = loadChatThreads();
    const savedActive = loadActiveThreadId();
    const validActive =
      savedActive && loaded.some((t) => t.id === savedActive)
        ? savedActive
        : loaded[0]?.id || '';
    return { threads: loaded, activeId: validActive };
  });
  const [chatThreads, setChatThreads] = useState<ChatThread[]>(initialChatBoot.threads);
  const [activeThreadId, setActiveThreadId] = useState<string>(initialChatBoot.activeId);
  const [tutorMemories, setTutorMemories] = useState<TutorMemoryItem[]>(() => loadTutorMemories());
  const [drawerOpen, setDrawerOpen] = useState(false);
  const drawerOpenRef = useRef(drawerOpen);
  drawerOpenRef.current = drawerOpen;
  const activeTabRef = useRef(activeTab);
  activeTabRef.current = activeTab;
  const activeThreadIdRef = useRef(activeThreadId);
  activeThreadIdRef.current = activeThreadId;
  const [bgTutorStreams, setBgTutorStreams] = useState<ActiveTutorStreamState[]>(() =>
    getActiveTutorStreams()
  );
  const [tutorSending, setTutorSending] = useState(false);
  const [tutorError, setTutorError] = useState<string | null>(null);
  const [tutorHintMode, setTutorHintMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('scholaros_tutor_hint_mode') === 'true';
    } catch {
      return false;
    }
  });
  const handleToggleHintMode = useCallback(() => {
    setTutorHintMode((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('scholaros_tutor_hint_mode', String(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);
  const [dismissedContextId, setDismissedContextId] = useState<string | null>(null);
  const [libraryContext, setLibraryContext] = useState<TutorContextInfo | null>(null);
  const [flashcardContext, setFlashcardContext] = useState<TutorContextInfo | null>(null);
  const [quizContext, setQuizContext] = useState<TutorContextInfo | null>(null);
  const [subjectContext, setSubjectContext] = useState<TutorContextInfo | null>(null);
  const [quickCardDraft, setQuickCardDraft] = useState<{
    open: boolean;
    front: string;
    back: string;
    example: string;
    domain: DomainId;
  }>({
    open: false,
    front: '',
    back: '',
    example: '',
    domain: 'it',
  });

  // Auto-Cycle Pomodoro persistence (localStorage)
  const AUTO_CYCLE_STORAGE_KEY = 'scholaros_auto_cycle_prefs_v1';
  const AUTO_CYCLE_PRESET_MAP: Record<
    Exclude<AutoCyclePresetId, 'custom'>,
    {
      focusMinutes: number;
      shortBreakMinutes: number;
      longBreakMinutes: number;
      sessionsPerCycle: number;
      label: string;
    }
  > = {
    '25-5': {
      focusMinutes: 25,
      shortBreakMinutes: 5,
      longBreakMinutes: 15,
      sessionsPerCycle: 4,
      label: '25p Học ↔ 5p Nghỉ',
    },
    '45-10': {
      focusMinutes: 45,
      shortBreakMinutes: 10,
      longBreakMinutes: 20,
      sessionsPerCycle: 3,
      label: '45p Học ↔ 10p Nghỉ',
    },
    '50-10': {
      focusMinutes: 50,
      shortBreakMinutes: 10,
      longBreakMinutes: 20,
      sessionsPerCycle: 3,
      label: '50p Học ↔ 10p Nghỉ',
    },
  };

  // Persistent Pomodoro state across tabs (Focus Studio Ultra + Global Study Dock)
  const [pomodoro, setPomodoro] = useState<PomodoroState>(() => {
    const fallbackFocus = Math.max(1, Math.min(180, data.settings.pomodoroMinutes || 25));
    const fallbackShort = Math.max(1, Math.min(60, data.settings.shortBreakMinutes || 5));
    const fallbackLong = Math.max(1, Math.min(90, data.settings.longBreakMinutes || 15));
    let storedAutoCycleEnabled = true;
    let storedPresetId: AutoCyclePresetId = '25-5';
    let storedFocus = fallbackFocus;
    let storedShort = fallbackShort;
    let storedLong = fallbackLong;
    let storedSessionsPerCycle = 4;

    if (typeof window !== 'undefined') {
      try {
        const raw = window.localStorage.getItem(AUTO_CYCLE_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<{
            enabled: boolean;
            presetId: AutoCyclePresetId;
            focusMinutes: number;
            shortBreakMinutes: number;
            longBreakMinutes: number;
            sessionsPerCycle: number;
          }>;
          if (typeof parsed.enabled === 'boolean') storedAutoCycleEnabled = parsed.enabled;
          if (
            parsed.presetId === '25-5' ||
            parsed.presetId === '45-10' ||
            parsed.presetId === '50-10' ||
            parsed.presetId === 'custom'
          ) {
            storedPresetId = parsed.presetId;
          }
          if (typeof parsed.focusMinutes === 'number' && Number.isFinite(parsed.focusMinutes)) {
            storedFocus = Math.max(1, Math.min(180, Math.round(parsed.focusMinutes)));
          }
          if (
            typeof parsed.shortBreakMinutes === 'number' &&
            Number.isFinite(parsed.shortBreakMinutes)
          ) {
            storedShort = Math.max(1, Math.min(60, Math.round(parsed.shortBreakMinutes)));
          }
          if (
            typeof parsed.longBreakMinutes === 'number' &&
            Number.isFinite(parsed.longBreakMinutes)
          ) {
            storedLong = Math.max(1, Math.min(90, Math.round(parsed.longBreakMinutes)));
          }
          if (
            typeof parsed.sessionsPerCycle === 'number' &&
            Number.isFinite(parsed.sessionsPerCycle)
          ) {
            storedSessionsPerCycle = Math.max(1, Math.min(8, Math.round(parsed.sessionsPerCycle)));
          }
        }
      } catch {
        // Ignore storage read errors
      }
    }

    const restoredRuntime = loadPomodoroRuntimeDraft();
    const hasActiveRuntime =
      restoredRuntime &&
      (restoredRuntime.elapsedSeconds > 0 ||
        restoredRuntime.isRunning ||
        Boolean(restoredRuntime.pendingTransition));

    return {
      phase: hasActiveRuntime ? restoredRuntime.phase : 'focus',
      focusMinutes: hasActiveRuntime ? restoredRuntime.focusMinutes : storedFocus,
      totalPhaseSeconds: hasActiveRuntime
        ? restoredRuntime.totalPhaseSeconds
        : storedFocus * 60,
      secondsLeft: hasActiveRuntime ? restoredRuntime.secondsLeft : storedFocus * 60,
      elapsedSeconds: hasActiveRuntime ? restoredRuntime.elapsedSeconds : 0,
      activeStudySeconds: hasActiveRuntime ? restoredRuntime.activeStudySeconds : 0,
      isRunning: hasActiveRuntime ? restoredRuntime.isRunning : false,
      cycleCompleted: hasActiveRuntime ? restoredRuntime.cycleCompleted : 0,
      distractionCount: hasActiveRuntime ? restoredRuntime.distractionCount : 0,
      domain: hasActiveRuntime ? restoredRuntime.domain : 'it',
      sessionNote: hasActiveRuntime ? restoredRuntime.sessionNote : '',
      linkedTaskId: hasActiveRuntime ? restoredRuntime.linkedTaskId : null,
      linkedSubjectId: hasActiveRuntime ? restoredRuntime.linkedSubjectId : null,
      lastCompleted: null,
      ambientSound: 'none',
      ambientVolume: 0.28,
      autoCycleEnabled: hasActiveRuntime ? restoredRuntime.autoCycleEnabled : storedAutoCycleEnabled,
      autoCyclePresetId: hasActiveRuntime ? restoredRuntime.autoCyclePresetId : storedPresetId,
      shortBreakMinutes: hasActiveRuntime ? restoredRuntime.shortBreakMinutes : storedShort,
      longBreakMinutes: hasActiveRuntime ? restoredRuntime.longBreakMinutes : storedLong,
      sessionsPerCycle: hasActiveRuntime ? restoredRuntime.sessionsPerCycle : storedSessionsPerCycle,
      pendingTransition: hasActiveRuntime ? restoredRuntime.pendingTransition : null,
    };
  });
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);

  // Persist Auto-Cycle preferences to localStorage whenever updated
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(
        AUTO_CYCLE_STORAGE_KEY,
        JSON.stringify({
          enabled: pomodoro.autoCycleEnabled,
          presetId: pomodoro.autoCyclePresetId,
          focusMinutes: pomodoro.focusMinutes,
          shortBreakMinutes: pomodoro.shortBreakMinutes,
          longBreakMinutes: pomodoro.longBreakMinutes,
          sessionsPerCycle: pomodoro.sessionsPerCycle,
        })
      );
    } catch {
      // Ignore storage write errors
    }
  }, [
    pomodoro.autoCycleEnabled,
    pomodoro.autoCyclePresetId,
    pomodoro.focusMinutes,
    pomodoro.shortBreakMinutes,
    pomodoro.longBreakMinutes,
    pomodoro.sessionsPerCycle,
  ]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!pomodoro.isRunning && pomodoro.elapsedSeconds === 0 && !pomodoro.pendingTransition) {
      clearPomodoroRuntimeDraft();
      return;
    }
    if (!canPersist()) return;
    savePomodoroRuntimeDraft({
      phase: pomodoro.phase,
      focusMinutes: pomodoro.focusMinutes,
      totalPhaseSeconds: pomodoro.totalPhaseSeconds,
      secondsLeft: pomodoro.secondsLeft,
      elapsedSeconds: pomodoro.elapsedSeconds,
      activeStudySeconds: pomodoro.activeStudySeconds ?? 0,
      isRunning: pomodoro.isRunning,
      cycleCompleted: pomodoro.cycleCompleted,
      distractionCount: pomodoro.distractionCount,
      domain: pomodoro.domain,
      sessionNote: pomodoro.sessionNote,
      linkedTaskId: pomodoro.linkedTaskId,
      linkedSubjectId: pomodoro.linkedSubjectId,
      autoCycleEnabled: pomodoro.autoCycleEnabled,
      autoCyclePresetId: pomodoro.autoCyclePresetId,
      shortBreakMinutes: pomodoro.shortBreakMinutes,
      longBreakMinutes: pomodoro.longBreakMinutes,
      sessionsPerCycle: pomodoro.sessionsPerCycle,
      pendingTransition: pomodoro.pendingTransition,
      savedAtMs: Date.now(),
    });
  }, [
    pomodoro.phase,
    pomodoro.focusMinutes,
    pomodoro.totalPhaseSeconds,
    pomodoro.secondsLeft,
    pomodoro.elapsedSeconds,
    pomodoro.activeStudySeconds,
    pomodoro.isRunning,
    pomodoro.cycleCompleted,
    pomodoro.distractionCount,
    pomodoro.domain,
    pomodoro.sessionNote,
    pomodoro.linkedTaskId,
    pomodoro.linkedSubjectId,
    pomodoro.autoCycleEnabled,
    pomodoro.autoCyclePresetId,
    pomodoro.shortBreakMinutes,
    pomodoro.longBreakMinutes,
    pomodoro.sessionsPerCycle,
    pomodoro.pendingTransition,
  ]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const currentParsed = parseHashRoute(window.location.hash);
    if (currentParsed?.tab !== activeTab) {
      const targetHash = formatHashRoute(
        activeTab,
        activeTab === 'subjects' && subjectLessonTarget?.subjectId
          ? {
              subjectId: subjectLessonTarget.subjectId,
              lessonId: subjectLessonTarget.lessonId,
            }
          : undefined
      );
      if (window.location.hash !== targetHash) {
        window.location.hash = targetHash;
      }
    }
  }, [activeTab, subjectLessonTarget?.subjectId, subjectLessonTarget?.lessonId]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onHashChange = () => {
      const parsed = parseHashRoute(window.location.hash);
      if (!parsed) return;
      setActiveTab(parsed.tab);
      if (parsed.tab === 'subjects' && parsed.subjectId) {
        setSubjectLessonTarget({
          subjectId: parsed.subjectId,
          lessonId: parsed.lessonId,
          requestKey: Date.now(),
        });
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Global real-time Study Audio state for Mini Music Pill outside Focus tab
  const [studyAudio, setStudyAudio] = useState<StudyAudioState>(() => getStudyAudioState());

  useEffect(() => {
    return subscribeStudyAudio((nextState) => {
      setStudyAudio(nextState);
    });
  }, []);

  const [moodTheme, setMoodTheme] = useState<MoodThemeId>(() => loadMoodTheme(data.settings.theme));
  const [bgPattern, setBgPattern] = useState<BgPatternId>(() => loadBgPattern());
  const [dailyAutoMood, setDailyAutoMood] = useState<boolean>(() => loadDailyAutoMood());
  const [moodPopoverOpen, setMoodPopoverOpen] = useState(false);
  const moodPopoverRef = useRef<HTMLDivElement | null>(null);
  const lastAutoMoodDateRef = useRef<string | null>(null);
  const [celebrationSoundOn, setCelebrationSoundOn] = useState<boolean>(() =>
    isCelebrationSoundEnabled()
  );

  useEffect(() => {
    return subscribeCelebrationSound(setCelebrationSoundOn);
  }, []);

  const [externalRestoreBlocking, setExternalRestoreBlocking] = useState<boolean>(() =>
    isExternalRestoreActive()
  );
  const [hasPendingDirtyData, setHasPendingDirtyData] = useState(false);
  const [profileHydrated, setProfileHydrated] = useState(false);
  const [chatHydrated, setChatHydrated] = useState(false);
  const [mediaSyncStatus, setMediaSyncStatus] = useState<MediaSyncPersistenceStatus>(() =>
    getMediaSyncPersistenceStatus()
  );

  const isMountedRef = useRef(true);
  const appShellRef = useRef<HTMLDivElement | null>(null);
  const hydratedRef = useRef(false);
  const initialBootDataRef = useRef<ScholarData>(data);
  const preHydrationPendingDataRef = useRef<ScholarData | null>(null);
  const preHydrationImmediateRef = useRef(false);
  const chatHydratedRef = useRef(false);
  const skipRedundantChatCanonicalRef = useRef<string | null>(null);
  const skipAutosaveDataRef = useRef<ScholarData | null>(null);
  const immediateAutosaveDataRef = useRef<ScholarData | null>(null);
  const replaceAllAutosaveDataRef = useRef<ScholarData | null>(null);
  const preserveSettingsReplaceDataRef = useRef<ScholarData | null>(null);
  const autosaveCoordinatorRef = useRef<ProfileAutosaveCoordinator | null>(null);
  if (!autosaveCoordinatorRef.current) {
    autosaveCoordinatorRef.current = new ProfileAutosaveCoordinator({
      debounceMs: 150,
      onPendingChange: (pending) => {
        if (isMountedRef.current) {
          setHasPendingDirtyData(pending);
        }
      },
      onExternalRestoreBlockingChange: (blocking) => {
        if (isMountedRef.current) {
          setExternalRestoreBlocking(blocking);
        }
      },
      onReconciledCommit: (committedData, submittedTarget) => {
        if (!isMountedRef.current) return;
        setData((cur) => {
          if (cur === submittedTarget) {
            skipAutosaveDataRef.current = committedData;
            return committedData;
          }
          return reconcileProfileSnapshots3Way(submittedTarget, cur, committedData);
        });
      },
    });
    autosaveCoordinatorRef.current.setCommittedBase(initialBootDataRef.current, 0);
  }

  useEffect(() => {
    isMountedRef.current = true;
    const coordinator = autosaveCoordinatorRef.current;
    coordinator?.activate();
    return () => {
      isMountedRef.current = false;
      coordinator?.dispose();
    };
  }, []);
  const toastTimerRef = useRef<number | null>(null);
  const mainScrollRef = useRef<HTMLElement | null>(null);

  const displayUser = data.settings.userName.trim() || 'Anh';
  const displayCompanion = (data.settings.companionName || 'Em').trim() || 'Em';

  const activeThread = useMemo(() => {
    return chatThreads.find((t) => t.id === activeThreadId) || chatThreads[0];
  }, [chatThreads, activeThreadId]);

  useEffect(() => {
    setMediaSyncStatus(getMediaSyncPersistenceStatus());
    return subscribeMediaSyncPersistenceStatus(setMediaSyncStatus);
  }, []);

  useEffect(() => {
    if (!chatHydratedRef.current) return;
    if (canPersist()) {
      const skipCanonical = skipRedundantChatCanonicalRef.current;
      if (skipCanonical !== null) {
        skipRedundantChatCanonicalRef.current = null;
        if (serializeChatThreadsCanonical(chatThreads) !== skipCanonical) {
          saveChatThreads(chatThreads);
        }
      } else {
        saveChatThreads(chatThreads);
      }
    }
    setChatHydrated((cur) => (cur ? cur : true));
  }, [chatThreads]);

  useEffect(() => {
    if (!chatHydratedRef.current || !canPersist()) return;
    if (activeThreadId) {
      saveActiveThreadId(activeThreadId);
    }
  }, [activeThreadId]);

  // Hydrate full Hỏi Em chat threads & media-rich overlay history durably from IndexedDB on boot
  useEffect(() => {
    let mounted = true;
    void Promise.all([hydrateChatThreadsFromIDBStrict(), hydrateTutorOverlayFromIDBStrict()]).then(
      ([chatSnap, overlaySnap]) => {
        if (!mounted) return;
        if (!chatSnap.ok || !overlaySnap.ok) {
          markRecoveryRequired(
            chatSnap.error ||
              overlaySnap.error ||
              'Không thể đọc đầy đủ lịch sử trò chuyện từ IndexedDB. Vui lòng tải lại trang.'
          );
          return;
        }
        const idbThreads = chatSnap.threads;
        const overlayMap = overlaySnap.data || {};
        chatHydratedRef.current = true;
        let recoveredThreads: ChatThread[] = [];
        setChatThreads((prev) => {
          const reconciled = reconcileHydratedChatThreads(prev, idbThreads, overlayMap);
          recoveredThreads = reconciled.threads;
          skipRedundantChatCanonicalRef.current = reconciled.needsPersist
            ? null
            : reconciled.canonical;
          return [...recoveredThreads];
        });

        const savedActive = loadActiveThreadId();
        setActiveThreadId((cur) => {
          if (recoveredThreads.some((t) => t.id === cur)) return cur;
          if (savedActive && recoveredThreads.some((t) => t.id === savedActive)) return savedActive;
          return recoveredThreads[0]?.id || cur;
        });
      }
    );
    return () => {
      mounted = false;
    };
  }, []);

  // Reconcile durable cross-tab chat merges back into in-memory React state without triggering redundant writes
  useEffect(() => {
    const onChatReconciled = (ev: Event) => {
      const detail = (ev as CustomEvent<{ threads?: ChatThread[] }> | undefined)?.detail;
      if (!detail || !Array.isArray(detail.threads)) return;
      const committed = detail.threads;
      setChatThreads((prev) => {
        const merged = mergeChatThreadsWithDurable(committed, prev, readChatTombstonesSync());
        const mergedCanonical = serializeChatThreadsCanonical(merged);
        if (mergedCanonical === serializeChatThreadsCanonical(committed)) {
          skipRedundantChatCanonicalRef.current = mergedCanonical;
        }
        return merged;
      });
    };
    window.addEventListener(CHAT_THREADS_RECONCILED_EVENT, onChatReconciled as EventListener);
    return () => {
      window.removeEventListener(CHAT_THREADS_RECONCILED_EVENT, onChatReconciled as EventListener);
    };
  }, []);

  // Automatically sync persisted overlay updates (from TutorWorkspace & GlobalTutorDrawer) into chatThreads
  useEffect(() => {
    const onOverlayUpdated = (ev: Event) => {
      const detail = (ev as CustomEvent<TutorOverlayChangedDetail | undefined>).detail;
      if (!detail?.persisted || !detail.threadId || !Array.isArray(detail.messages)) return;
      const tid = detail.threadId;
      const incomingMsgs = detail.messages;
      setChatThreads((prev) => {
        const idx = prev.findIndex((t) => t.id === tid);
        if (idx === -1) return prev;
        const target = prev[idx];
        const merged = mergeAndSortThreadMessages(target.messages, incomingMsgs);
        const firstUserPrompt = merged.find(
          (m) => m.role === 'user' && m.content.trim().length > 0
        )?.content;
        const isDefaultTitle =
          target.title.startsWith('Cuộc trò chuyện mới') ||
          target.title.startsWith('Góc hỏi đáp');
        const nextTitle =
          isDefaultTitle && firstUserPrompt
            ? deriveThreadTitleFromPrompt(firstUserPrompt)
            : target.title;
        const nextUpdatedAt = new Date().toISOString();
        const next = [...prev];
        next[idx] = {
          ...target,
          title: nextTitle,
          updatedAt: nextUpdatedAt,
          messages: merged,
        };
        return next;
      });
    };

    window.addEventListener(TUTOR_OVERLAY_EVENT, onOverlayUpdated as EventListener);
    return () => {
      window.removeEventListener(TUTOR_OVERLAY_EVENT, onOverlayUpdated as EventListener);
    };
  }, []);

  useEffect(() => {
    if (!canPersist()) return;
    saveTutorMemories(tutorMemories);
  }, [tutorMemories]);

  const showToast = useCallback(
    (msg: string, action?: { label: string; onClick: () => void }) => {
      setToastMsg(msg);
      setToastAction(action || null);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = window.setTimeout(() => {
        setToastMsg(null);
        setToastAction(null);
      }, action ? 5500 : 3500);
    },
    []
  );

  // Fence & rehydrate immediately when another browser tab commits a new storage generation
  useEffect(() => {
    let active = true;
    const handleGenerationChanged = (event: Event) => {
      const detail = (
        event as CustomEvent<{ activeGeneration?: string; revision?: number }>
      ).detail;
      const targetGen = detail?.activeGeneration;
      const targetRev = detail?.revision;
      void (async () => {
        try {
          const [idbSnap, chatSnap, overlaySnap] = await Promise.all([
            loadFromIndexedDBStrict(),
            hydrateChatThreadsFromIDBStrict(),
            hydrateTutorOverlayFromIDBStrict({ replace: true }),
          ]);
          if (!active) return;
          if (!idbSnap.ok || !chatSnap.ok || !overlaySnap.ok) {
            chatHydratedRef.current = false;
            markRecoveryRequired(
              idbSnap.error ||
                chatSnap.error ||
                overlaySnap.error ||
                'Không thể đồng bộ thế hệ dữ liệu mới từ tab khác. Vui lòng tải lại trang.'
            );
            return;
          }
          const nextGenKey =
            targetGen && typeof targetRev === 'number' ? `${targetGen}:${targetRev}` : undefined;
          preHydrationPendingDataRef.current = null;
          preHydrationImmediateRef.current = false;
          autosaveCoordinatorRef.current?.resetForGenerationChange(nextGenKey);
          invalidatePendingChatThreadsPersist(nextGenKey);
          invalidatePendingTutorOverlayPersist(nextGenKey);
          resetInMemoryChatTombstonesForGeneration(nextGenKey);
          setHasPendingDirtyData(false);
          setExternalRestoreBlocking(false);
          const freshProfile = idbSnap.data || loadLocalSyncFallback();
          if (freshProfile) {
            const normalized = normalizeScholarData(freshProfile);
            skipAutosaveDataRef.current = normalized;
            autosaveCoordinatorRef.current?.setCommittedBase(normalized, 0);
            setData(normalized);
            setSelectedNoteId(normalized.notes[0]?.id || null);
          }
          setSubjects(loadSubjects());
          setCompletedCurriculumIds(loadCompletedCurriculumIds());
          setExams(loadExams());
          setTutorMemories(loadTutorMemories());

          chatHydratedRef.current = false;
          const idbThreads = chatSnap.threads;
          const baseThreads =
            idbThreads && idbThreads.length > 0 ? idbThreads : loadChatThreads();
          const overlayMap = overlaySnap.data || {};
          const nextThreads = baseThreads.map((t) => {
            const oMsgs = overlayMap[t.id];
            if (!Array.isArray(oMsgs) || oMsgs.length === 0) return t;
            return {
              ...t,
              messages: mergeAndSortThreadMessages(t.messages, oMsgs),
            };
          });
          const nextCanonical = serializeChatThreadsCanonical(nextThreads);
          const nextMatchesIdb =
            (idbThreads &&
              idbThreads.length > 0 &&
              nextCanonical === serializeChatThreadsCanonical(idbThreads)) ||
            nextThreads.every((t) => (t.messages?.length || 0) === 0);
          skipRedundantChatCanonicalRef.current = nextMatchesIdb ? nextCanonical : null;
          setChatThreads(nextThreads);
          const restoredActive = loadActiveThreadId();
          setActiveThreadId(
            restoredActive && nextThreads.some((t) => t.id === restoredActive)
              ? restoredActive
              : nextThreads[0]?.id || ''
          );
          setSubjectsResetKey((k) => k + 1);

          window.setTimeout(() => {
            if (!active) return;
            chatHydratedRef.current = true;
            setChatHydrated(true);
            if (targetGen && typeof targetRev === 'number') {
              markGenerationHydrated(targetGen, targetRev);
            }
          }, 0);
          showToast(
            `${displayCompanion} đã tự động đồng bộ hồ sơ mới nhất từ tab vừa khôi phục ✨`
          );
        } catch {
          if (active) {
            markRecoveryRequired(
              'Không thể đồng bộ thế hệ dữ liệu mới từ tab khác. Vui lòng tải lại trang.'
            );
          }
        }
      })();
    };

    window.addEventListener(
      'scholaros:core-generation-changed',
      handleGenerationChanged as EventListener
    );
    return () => {
      active = false;
      window.removeEventListener(
        'scholaros:core-generation-changed',
        handleGenerationChanged as EventListener
      );
    };
  }, [displayCompanion, showToast]);

  const refreshAIStatus = useCallback(async () => {
    const status = await fetchAIStatus();
    setAiStatus(status);
  }, []);

  // Hydrate from IndexedDB if newer than localStorage — preserving any edit made before hydration finished (P1-R17-02)
  useEffect(() => {
    let mounted = true;
    initMediaSyncCoordination();
    void Promise.all([loadFromIndexedDB(), readDurableProfileWriteRevision()]).then(
      ([idbData, durableWriteRev]) => {
        if (!mounted) return;
        hydratedRef.current = true;
        setProfileHydrated(true);

        const preEdit = preHydrationPendingDataRef.current;
        const preImmediate = preHydrationImmediateRef.current;
        preHydrationPendingDataRef.current = null;
        preHydrationImmediateRef.current = false;

        if (preEdit) {
          if (idbData && Array.isArray(idbData.notes)) {
            const bootBase = initialBootDataRef.current;
            const idbIsNewer =
              !bootBase.updatedAt || (idbData.updatedAt && idbData.updatedAt > bootBase.updatedAt);
            const normalizedIdb = normalizeScholarData(idbData);
            if (idbIsNewer) {
              autosaveCoordinatorRef.current?.setCommittedBase(normalizedIdb, durableWriteRev);
              const reconciled = reconcilePreHydrationEdit(bootBase, preEdit, normalizedIdb);
              if (preImmediate) {
                immediateAutosaveDataRef.current = reconciled;
              }
              setData(reconciled);
              return;
            }
          }
          autosaveCoordinatorRef.current?.setCommittedBase(
            initialBootDataRef.current,
            durableWriteRev
          );
          autosaveCoordinatorRef.current?.recordEdit(preEdit, { immediate: preImmediate });
          return;
        }

        if (idbData && Array.isArray(idbData.notes)) {
          const normalized = normalizeScholarData(idbData);
          const bootBase = initialBootDataRef.current;
          const idbMs = idbData.updatedAt ? Date.parse(idbData.updatedAt) || 0 : 0;
          const lsMs = bootBase.updatedAt ? Date.parse(bootBase.updatedAt) || 0 : 0;
          if (lsMs > idbMs) {
            // localStorage survived a prior IndexedDB abort across reload and is strictly fresher -> heal IDB immediately!
            autosaveCoordinatorRef.current?.setCommittedBase(normalized, durableWriteRev);
            autosaveCoordinatorRef.current?.recordEdit(bootBase, { immediate: true });
            return;
          }
          const idbIsNewer =
            !bootBase.updatedAt || (idbData.updatedAt && idbData.updatedAt > bootBase.updatedAt);
          autosaveCoordinatorRef.current?.setCommittedBase(
            idbIsNewer ? normalized : bootBase,
            durableWriteRev
          );
          setData((current) => {
            if (!current.updatedAt || (idbData.updatedAt && idbData.updatedAt > current.updatedAt)) {
              skipAutosaveDataRef.current = normalized;
              return normalized;
            }
            return current;
          });
          return;
        }
        autosaveCoordinatorRef.current?.setCommittedBase(
          initialBootDataRef.current,
          durableWriteRev
        );
      }
    );
    return () => {
      mounted = false;
    };
  }, []);

  // Sync active AI model, optional Gemini API key & refresh AI status cleanly once
  useEffect(() => {
    setActiveGeminiModel(data.settings.aiModel || DEFAULT_GEMINI_MODEL);
  }, [data.settings.aiModel]);

  useEffect(() => {
    let active = true;
    setActiveGeminiApiKey(data.settings.geminiApiKey || '');
    void fetchAIStatus().then((status) => {
      if (active) setAiStatus(status);
    });
    return () => {
      active = false;
    };
  }, [data.settings.geminiApiKey]);

  useEffect(() => {
    setAIFallbackHandler(({ requestedModel, usedModel, fallbackNotice }) => {
      if (fallbackNotice) {
        showToast(fallbackNotice);
        return;
      }
      showToast(
        `${getGeminiModelShortLabel(requestedModel)} tạm bận một chút ☕ ${displayCompanion} đã tự chuyển mượt sang ${getGeminiModelShortLabel(usedModel)} để tiếp tục cùng ${displayUser.toLowerCase()} nhé 💛`
      );
    });
    return () => setAIFallbackHandler(null);
  }, [displayCompanion, displayUser, showToast]);

  // Sync 10-Mood Theme (5 Light · 5 Dark) & light/dark class on <html>
  useEffect(() => {
    if (data.settings.theme === 'dark' && !isDarkMoodTheme(moodTheme)) {
      const restoredDark = loadLastDarkMood();
      setMoodTheme(restoredDark);
      saveMoodTheme(restoredDark);
      applyMoodThemeToDocument(restoredDark);
      return;
    }
    if (data.settings.theme === 'light' && isDarkMoodTheme(moodTheme)) {
      const restoredLight = loadLastLightMood();
      setMoodTheme(restoredLight);
      saveMoodTheme(restoredLight);
      applyMoodThemeToDocument(restoredLight);
      return;
    }
    applyMoodThemeToDocument(moodTheme);
  }, [data.settings.theme, moodTheme]);

  // Apply subtle background texture pattern on <html>
  useEffect(() => {
    applyBgPatternToDocument(bgPattern);
  }, [bgPattern]);

  // Auto-rotate background mood once per calendar day when user enables "Tự đổi nền mỗi ngày"
  useEffect(() => {
    if (!dailyAutoMood) return;
    const today = getTodayDateStr();
    if (lastAutoMoodDateRef.current === today) return;
    lastAutoMoodDateRef.current = today;
    const suggested = getDailySuggestedMood(today, data.settings.theme);
    if (suggested !== moodTheme) {
      setMoodTheme(suggested);
      saveMoodTheme(suggested);
      applyMoodThemeToDocument(suggested);
    }
  }, [dailyAutoMood, data.settings.theme, moodTheme]);

  // Close sidebar mood & pattern popover on outside click / Escape
  useEffect(() => {
    if (!moodPopoverOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (moodPopoverRef.current && !moodPopoverRef.current.contains(e.target as Node)) {
        setMoodPopoverOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMoodPopoverOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [moodPopoverOpen]);

  // Apply Font Size & Heading Style preferences smoothly to root <html> and persist to localStorage
  useEffect(() => {
    const scale = data.settings.fontSize || 'medium';
    document.documentElement.style.fontSize =
      scale === 'small' ? '14px' : scale === 'large' ? '18px' : '16px';
    try {
      window.localStorage.setItem('scholaros_font_size_v1', scale);
    } catch {
      // Ignore storage write restriction
    }
  }, [data.settings.fontSize]);

  useEffect(() => {
    const style: HeadingStylePreference =
      data.settings.headingStyle === 'modern' ? 'modern' : 'editorial';
    document.documentElement.setAttribute('data-heading-style', style);
    try {
      window.localStorage.setItem('scholaros_heading_style_v1', style);
    } catch {
      // Ignore storage write restriction
    }
  }, [data.settings.headingStyle]);

  // Persist Exam Countdowns & Subjects in localStorage
  useEffect(() => {
    if (!canPersist()) return;
    saveExams(exams);
  }, [exams]);

  useEffect(() => {
    if (!canPersist()) return;
    saveSubjects(subjects);
  }, [subjects]);

  useEffect(() => {
    if (!canPersist()) return;
    saveCompletedCurriculumIds(completedCurriculumIds);
  }, [completedCurriculumIds]);

  const flushPendingDirtyData = useCallback(async () => {
    if (!isMountedRef.current || isStaleGenerationFenced()) return;
    const coordinator = autosaveCoordinatorRef.current;
    if (!coordinator) return;
    await coordinator.flush({ reconcileFirst: true });
  }, []);

  // Persist to IndexedDB + localStorage via monotonic revisioned coordinator (superseding stale edits & serializing retries)
  useEffect(() => {
    if (skipAutosaveDataRef.current === data) {
      skipAutosaveDataRef.current = null;
      return;
    }
    const immediate = immediateAutosaveDataRef.current === data;
    if (immediate) {
      immediateAutosaveDataRef.current = null;
    }
    const replaceAll = replaceAllAutosaveDataRef.current === data;
    if (replaceAll) {
      replaceAllAutosaveDataRef.current = null;
    }
    const preserveDurableSettings = preserveSettingsReplaceDataRef.current === data;
    if (preserveDurableSettings) {
      preserveSettingsReplaceDataRef.current = null;
    }
    if (!hydratedRef.current) {
      if (data !== initialBootDataRef.current) {
        preHydrationPendingDataRef.current = data;
        if (immediate) preHydrationImmediateRef.current = true;
      }
      return;
    }
    autosaveCoordinatorRef.current?.recordEdit(data, {
      immediate,
      replaceAll,
      preserveDurableSettings,
    });
  }, [data]);

  // Effect A: Stable external-restore listener (never tears down when externalRestoreBlocking flips)
  useEffect(() => {
    const handleExternalRestoreState = (event: Event) => {
      const detail = (event as CustomEvent<{ active?: boolean }>).detail;
      const blocking =
        typeof detail?.active === 'boolean' ? detail.active : isExternalRestoreActive();
      setExternalRestoreBlocking(blocking);
      if (!blocking) {
        void flushPendingDirtyData();
      }
    };

    window.addEventListener(
      EXTERNAL_RESTORE_STATE_EVENT,
      handleExternalRestoreState as EventListener
    );
    return () => {
      window.removeEventListener(
        EXTERNAL_RESTORE_STATE_EVENT,
        handleExternalRestoreState as EventListener
      );
    };
  }, [flushPendingDirtyData]);

  // Effect B: Poll lease/WAL state until waiting overlay unlocks & buffered edits flush cleanly
  useEffect(() => {
    if (!externalRestoreBlocking && !hasPendingDirtyData) return;
    const pollTimer = window.setInterval(() => {
      void reconcileExternalRestoreState().then((stillBlocked) => {
        if (!isMountedRef.current) return;
        setExternalRestoreBlocking(stillBlocked);
        if (!stillBlocked && autosaveCoordinatorRef.current?.hasPendingUnsavedEdit()) {
          void flushPendingDirtyData();
        }
      });
    }, 250);
    return () => window.clearInterval(pollTimer);
  }, [externalRestoreBlocking, hasPendingDirtyData, flushPendingDirtyData]);

  // Effect C: Make underlying app inert and blur focused inputs whenever blocking overlay is active
  useEffect(() => {
    const shell = appShellRef.current as (HTMLDivElement & { inert?: boolean }) | null;
    if (shell) {
      shell.inert = externalRestoreBlocking;
      if (externalRestoreBlocking) {
        shell.setAttribute('inert', '');
      } else {
        shell.removeAttribute('inert');
      }
    }
    if (externalRestoreBlocking && typeof document !== 'undefined') {
      const activeEl = document.activeElement as HTMLElement | null;
      if (activeEl && typeof activeEl.blur === 'function') {
        activeEl.blur();
      }
    }
  }, [externalRestoreBlocking]);

  // Debounced Supabase Auto-Sync (triggers only when autoSync is enabled & credentials exist)
  const lastAutoSyncedUpdatedAtRef = useRef<string>(data.updatedAt);
  useEffect(() => {
    const cs = data.settings.cloudSync;
    if (!cs.autoSync || !cs.supabaseUrl?.trim() || !cs.supabaseAnonKey?.trim() || !cs.syncKey?.trim()) {
      return;
    }
    if (data.updatedAt === lastAutoSyncedUpdatedAtRef.current) {
      return;
    }
    const timer = window.setTimeout(async () => {
      try {
        const snapshotUpdatedAt = data.updatedAt;
        await pushToSupabase(cs, data);
        lastAutoSyncedUpdatedAtRef.current = snapshotUpdatedAt;
        setData((prev) => ({
          ...prev,
          settings: {
            ...prev.settings,
            cloudSync: {
              ...prev.settings.cloudSync,
              lastSyncedAt: new Date().toISOString(),
            },
          },
        }));
      } catch {
        // Silent retry on next user edit without spamming error toasts
      }
    }, 3000);
    return () => window.clearTimeout(timer);
  }, [data]);

  // Global Ctrl+K / Cmd+K, Ctrl+J / Cmd+J and Ctrl+B / Cmd+B shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'j') {
        e.preventDefault();
        setDrawerOpen((v) => !v);
      } else if (e.altKey && !e.ctrlKey && !e.metaKey && e.code === 'KeyS') {
        e.preventDefault();
        setRegionCaptureDefaultDest('tutor');
        setRegionCaptureHideDrawer(false);
        setRegionCaptureActive((v) => !v);
      } else if (e.altKey && !e.ctrlKey && !e.metaKey && e.code === 'Digit3') {
        e.preventDefault();
        setRegionCaptureDefaultDest('math3d');
        setRegionCaptureHideDrawer(false);
        setRegionCaptureActive((v) => !v);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
        const target = e.target as HTMLElement | null;
        const isEditingText = Boolean(
          target &&
            (target.tagName === 'INPUT' ||
              target.tagName === 'TEXTAREA' ||
              target.isContentEditable)
        );
        if (!isEditingText) {
          e.preventDefault();
          handleToggleSidebar();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleToggleSidebar]);

  // Cleanup Web Audio ambient on unmount
  useEffect(() => {
    return () => {
      zenAudio.stopAmbient();
    };
  }, []);

  const lastUserActivityAtRef = useRef<number>(Date.now());

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const touchActivity = () => {
      lastUserActivityAtRef.current = Date.now();
    };
    window.addEventListener('pointerdown', touchActivity, { passive: true });
    window.addEventListener('keydown', touchActivity, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', touchActivity);
      window.removeEventListener('keydown', touchActivity);
    };
  }, []);

  const logSession = useCallback(
    (
      minutes: number,
      domain: DomainId,
      note: string,
      type: 'pomodoro' | 'micro_review' | 'quiz' | 'manual',
      clockMeta?: {
        plannedSeconds?: number;
        timerElapsedSeconds?: number;
        activeStudySeconds?: number;
      }
    ) => {
      if (minutes <= 0) return;
      const today = getTodayDateStr();
      setData((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        sessions: [
          {
            id: createId('ses'),
            date: today,
            minutes,
            domain,
            note,
            type,
            ...(clockMeta?.plannedSeconds !== undefined
              ? { plannedSeconds: clockMeta.plannedSeconds }
              : {}),
            ...(clockMeta?.timerElapsedSeconds !== undefined
              ? { timerElapsedSeconds: clockMeta.timerElapsedSeconds }
              : {}),
            ...(clockMeta?.activeStudySeconds !== undefined
              ? { activeStudySeconds: clockMeta.activeStudySeconds }
              : {}),
            createdAt: new Date().toISOString(),
          },
          ...prev.sessions,
        ],
      }));
    },
    []
  );

  // Persistent Pomodoro & Flow Ticker
  const pomodoroRef = useRef(pomodoro);
  pomodoroRef.current = pomodoro;
  const settingsRef = useRef(data.settings);
  settingsRef.current = data.settings;
  const tasksRef = useRef(data.tasks);
  tasksRef.current = data.tasks;
  const subjectsRef = useRef(subjects);
  subjectsRef.current = subjects;

  const handleMarkFocusTaskDone = useCallback(
    (taskId: string) => {
      const existing = tasksRef.current.find((t) => t.id === taskId);
      if (!existing) return;
      if (existing.status !== 'done') {
        playSuccessChime();
        setData((prev) => ({
          ...prev,
          updatedAt: new Date().toISOString(),
          tasks: prev.tasks.map((t) =>
            t.id === taskId ? { ...t, status: 'done' as TaskStatus } : t
          ),
        }));
        showToast(`Đã đánh dấu hoàn thành "${existing.title}" trong Kế hoạch ✓`);
      }
      setPomodoro((prev) =>
        prev.lastCompleted && prev.lastCompleted.linkedTaskId === taskId
          ? { ...prev, lastCompleted: { ...prev.lastCompleted, taskMarkedDone: true } }
          : prev
      );
    },
    [showToast]
  );

  useEffect(() => {
    if (!pomodoro.isRunning) return;
    const id = window.setInterval(() => {
      const current = pomodoroRef.current;
      if (!current.isRunning) return;

      const isActivelyStudying =
        typeof document === 'undefined' ||
        (document.visibilityState === 'visible' && Date.now() - lastUserActivityAtRef.current <= 120_000);

      if (current.phase === 'flow') {
        const nextElapsed = current.elapsedSeconds + 1;
        playSecondTick(nextElapsed % 2 === 0);
        setPomodoro((prev) =>
          prev.isRunning && prev.phase === 'flow'
            ? {
                ...prev,
                elapsedSeconds: prev.elapsedSeconds + 1,
                activeStudySeconds: (prev.activeStudySeconds || 0) + (isActivelyStudying ? 1 : 0),
              }
            : prev
        );
        return;
      }

      if (current.secondsLeft <= 1) {
        const s = settingsRef.current;
        const uName = s.userName.trim() || 'Anh';
        const cName = (s.companionName || 'Em').trim() || 'Em';
        const sessionsPerCycle = Math.max(1, current.sessionsPerCycle || 4);

        if (current.phase === 'focus') {
          playCompletionChime('focus_done');
          const completedMins = Math.max(1, Math.round(current.totalPhaseSeconds / 60));
          const linkedTask = current.linkedTaskId
            ? tasksRef.current.find((t) => t.id === current.linkedTaskId) || null
            : null;
          const linkedSubject = current.linkedSubjectId
            ? subjectsRef.current.find((sub) => sub.id === current.linkedSubjectId) || null
            : null;
          const noteText =
            current.sessionNote.trim() ||
            (linkedTask
              ? linkedTask.title
              : linkedSubject
                ? `Tập trung môn ${linkedSubject.name}`
                : `Hoàn thành phiên Focus ${completedMins} phút`);

          logSession(completedMins, current.domain, noteText, 'pomodoro', {
            plannedSeconds: current.totalPhaseSeconds,
            timerElapsedSeconds: current.elapsedSeconds + 1,
            activeStudySeconds: (current.activeStudySeconds || 0) + (isActivelyStudying ? 1 : 0),
          });

          const nextCycle =
            current.cycleCompleted >= sessionsPerCycle ? 1 : current.cycleCompleted + 1;
          const isLongBreak = nextCycle >= sessionsPerCycle;
          const nextBreakPhase: PomodoroPhase = isLongBreak ? 'long_break' : 'short_break';
          const nextBreakMins = isLongBreak
            ? Math.max(1, current.longBreakMinutes || s.longBreakMinutes || 15)
            : Math.max(1, current.shortBreakMinutes || s.shortBreakMinutes || 5);

          const completedInfo: LastCompletedFocusInfo = {
            id: createId('focus_done'),
            minutes: completedMins,
            domain: current.domain,
            note: noteText,
            linkedTaskId: linkedTask ? linkedTask.id : null,
            linkedTaskTitle: linkedTask ? linkedTask.title : null,
            linkedSubjectTitle: linkedSubject ? linkedSubject.name : null,
            distractionCount: current.distractionCount,
            completedAt: new Date().toISOString(),
            taskMarkedDone: linkedTask ? linkedTask.status === 'done' : false,
          };

          notifyPomodoroComplete('focus', completedMins, uName, cName);
          triggerCelebration({
            title: isLongBreak
              ? `Hoàn tất trọn chu kỳ ${sessionsPerCycle} phiên`
              : 'Hoàn tất phiên tập trung',
            subtitle: `${completedMins} phút Focus · ${DOMAIN_MAP[current.domain]?.shortLabel || 'Tập trung sâu'} · Chu kỳ ${nextCycle}/${sessionsPerCycle}`,
            xpNote: '+ánh nắng & +nước mát cho Cây Sồi Cổ Thụ 🌱',
          });
          showToast(
            isLongBreak
              ? `${uName} tuyệt vời quá! Xong trọn ${sessionsPerCycle}/${sessionsPerCycle} phiên (${completedMins}p) — nghỉ dài ${nextBreakMins} phút hồi sức nhé ☕💛`
              : `${uName} giỏi quá! Hoàn thành ${completedMins} phút tập trung — nghỉ ngắn ${nextBreakMins} phút cùng ${cName.toLowerCase()} nhé ☕💛`,
            linkedTask && linkedTask.status !== 'done'
              ? {
                  label: 'Đánh dấu xong việc ✓',
                  onClick: () => handleMarkFocusTaskDone(linkedTask.id),
                }
              : undefined
          );

          const pending: PendingPhaseTransition | null = current.autoCycleEnabled
            ? {
                kind: 'to_break',
                nextPhase: nextBreakPhase,
                nextMinutes: nextBreakMins,
                completedCycleCount: nextCycle,
                nextSessionIndex: isLongBreak ? 1 : nextCycle + 1,
                sessionsPerCycle,
                secondsRemaining: 5,
              }
            : null;

          setPomodoro((prev) => ({
            ...prev,
            phase: nextBreakPhase,
            totalPhaseSeconds: nextBreakMins * 60,
            secondsLeft: nextBreakMins * 60,
            elapsedSeconds: 0,
            activeStudySeconds: 0,
            isRunning: false,
            cycleCompleted: nextCycle,
            distractionCount: 0,
            lastCompleted: completedInfo,
            pendingTransition: pending,
          }));
        } else {
          playCompletionChime('break_done');
          const breakMins = Math.max(1, Math.round(current.totalPhaseSeconds / 60));
          const resetAfterLong =
            current.phase === 'long_break' || current.cycleCompleted >= sessionsPerCycle;
          const nextCycleAfterBreak = resetAfterLong ? 0 : current.cycleCompleted;
          const nextSessionIndex = nextCycleAfterBreak + 1;

          notifyPomodoroComplete(current.phase, breakMins, uName, cName);
          showToast(
            `Hết giờ nghỉ rồi ${uName.toLowerCase()} ơi! Chuẩn bị vào Phiên học #${nextSessionIndex}/${sessionsPerCycle} cùng ${cName.toLowerCase()} nhé ✨`
          );

          const pending: PendingPhaseTransition | null = current.autoCycleEnabled
            ? {
                kind: 'to_focus',
                nextPhase: 'focus',
                nextMinutes: current.focusMinutes,
                completedCycleCount: nextCycleAfterBreak,
                nextSessionIndex,
                sessionsPerCycle,
                secondsRemaining: 5,
              }
            : null;

          setPomodoro((prev) => ({
            ...prev,
            phase: 'focus',
            totalPhaseSeconds: prev.focusMinutes * 60,
            secondsLeft: prev.focusMinutes * 60,
            elapsedSeconds: 0,
            activeStudySeconds: 0,
            isRunning: false,
            cycleCompleted: nextCycleAfterBreak,
            pendingTransition: pending,
          }));
        }
        return;
      }

      const nextSeconds = current.secondsLeft - 1;
      // Pause second-ticking completely during breaks so break time stays genuinely restful
      if (current.phase === 'focus') {
        playSecondTick(nextSeconds % 2 === 0);
      }
      setPomodoro((prev) =>
        prev.isRunning
          ? {
              ...prev,
              secondsLeft: Math.max(0, prev.secondsLeft - 1),
              elapsedSeconds: prev.elapsedSeconds + 1,
              activeStudySeconds:
                prev.phase === 'focus'
                  ? (prev.activeStudySeconds || 0) + (isActivelyStudying ? 1 : 0)
                  : prev.activeStudySeconds || 0,
            }
          : prev
      );
    }, 1000);
    return () => window.clearInterval(id);
  }, [pomodoro.isRunning, logSession, showToast, handleMarkFocusTaskDone]);

  // Auto-Cycle 5-second transition countdown (runs cleanly across all tabs; tick stays silent)
  const hasPendingTransition = Boolean(pomodoro.pendingTransition);
  useEffect(() => {
    if (!hasPendingTransition) return;
    const id = window.setInterval(() => {
      const current = pomodoroRef.current;
      const pending = current.pendingTransition;
      if (!pending) return;

      if (pending.secondsRemaining <= 1) {
        resumeAudioContext();
        setPomodoro((prev) => {
          if (!prev.pendingTransition) return prev;
          return {
            ...prev,
            pendingTransition: null,
            isRunning: true,
          };
        });
        return;
      }

      setPomodoro((prev) =>
        prev.pendingTransition
          ? {
              ...prev,
              pendingTransition: {
                ...prev.pendingTransition,
                secondsRemaining: Math.max(0, prev.pendingTransition.secondsRemaining - 1),
              },
            }
          : prev
      );
    }, 1000);
    return () => window.clearInterval(id);
  }, [hasPendingTransition]);

  // Live browser tab title synchronization while timer or 5s Auto-Cycle transition is active
  const defaultDocumentTitleRef = useRef<string>(
    typeof document !== 'undefined' && document.title ? document.title : 'ScholarOS'
  );

  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (pomodoro.pendingTransition) {
      const t = pomodoro.pendingTransition;
      if (t.kind === 'to_break') {
        const breakLabel = t.nextPhase === 'long_break' ? 'Nghỉ dài' : 'Nghỉ ngắn';
        document.title = `⏳ ${t.secondsRemaining}s · Sắp ${breakLabel} — ScholarOS`;
      } else {
        document.title = `⏳ ${t.secondsRemaining}s · Sắp Học #${t.nextSessionIndex}/${t.sessionsPerCycle} — ScholarOS`;
      }
      return;
    }
    if (!pomodoro.isRunning) {
      document.title = defaultDocumentTitleRef.current;
      return;
    }
    const timeStr = formatSecondsTimer(
      pomodoro.phase === 'flow' ? pomodoro.elapsedSeconds : pomodoro.secondsLeft
    );
    const sessionsPerCycle = Math.max(1, pomodoro.sessionsPerCycle || 4);
    const currentFocusNum = Math.min(
      sessionsPerCycle,
      (pomodoro.cycleCompleted % sessionsPerCycle) + 1
    );
    if (pomodoro.phase === 'short_break') {
      document.title = `☕ ${timeStr} · Nghỉ ngắn — ScholarOS`;
    } else if (pomodoro.phase === 'long_break') {
      document.title = `☕ ${timeStr} · Nghỉ dài — ScholarOS`;
    } else if (pomodoro.phase === 'flow') {
      document.title = `⏱️ ${timeStr} · Đang vào Flow — ScholarOS`;
    } else {
      document.title = `⏱️ ${timeStr} · Học #${currentFocusNum}/${sessionsPerCycle} — ScholarOS`;
    }
  }, [
    pomodoro.isRunning,
    pomodoro.phase,
    pomodoro.secondsLeft,
    pomodoro.elapsedSeconds,
    pomodoro.cycleCompleted,
    pomodoro.sessionsPerCycle,
    pomodoro.pendingTransition,
  ]);

  useEffect(() => {
    return () => {
      if (typeof document !== 'undefined') {
        document.title = defaultDocumentTitleRef.current;
      }
    };
  }, []);

  // Register lightweight PWA Service Worker safely on mount
  useEffect(() => {
    registerScholarServiceWorker();
  }, []);

  // Periodic Browser Study Notifications check (upcoming exams, schedule slots, due SM-2 cards)
  const reminderSnapshotRef = useRef({
    cards: data.cards,
    exams,
    schedule: data.schedule,
    tasks: data.tasks,
    userName: data.settings.userName,
    companionName: data.settings.companionName,
  });
  reminderSnapshotRef.current = {
    cards: data.cards,
    exams,
    schedule: data.schedule,
    tasks: data.tasks,
    userName: data.settings.userName,
    companionName: data.settings.companionName,
  };

  useEffect(() => {
    const runCheck = () => {
      const snap = reminderSnapshotRef.current;
      const todayStr = getTodayDateStr();
      const dueCardsCount = snap.cards.filter((c) => isCardDue(c, todayStr)).length;
      checkAndNotifyStudyReminders({
        dueCardsCount,
        exams: snap.exams,
        schedule: snap.schedule,
        tasks: snap.tasks,
        userName: snap.userName || 'Anh',
        companionName: snap.companionName || 'Em',
      });
    };
    const initialTimer = window.setTimeout(runCheck, 4000);
    const interval = window.setInterval(runCheck, 15 * 60 * 1000);
    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(interval);
    };
  }, []);

  const handleSelectFocusPreset = useCallback((minutes: number) => {
    const safeMinutes = Math.max(1, Math.min(180, Math.round(minutes)));
    setPomodoro((prev) => {
      if (safeMinutes === 25) {
        return {
          ...prev,
          phase: 'focus',
          autoCyclePresetId: '25-5',
          focusMinutes: 25,
          shortBreakMinutes: 5,
          longBreakMinutes: 15,
          sessionsPerCycle: 4,
          totalPhaseSeconds: 25 * 60,
          secondsLeft: 25 * 60,
          elapsedSeconds: 0,
          activeStudySeconds: 0,
          isRunning: false,
          distractionCount: 0,
          pendingTransition: null,
        };
      }
      if (safeMinutes === 45) {
        return {
          ...prev,
          phase: 'focus',
          autoCyclePresetId: '45-10',
          focusMinutes: 45,
          shortBreakMinutes: 10,
          longBreakMinutes: 20,
          sessionsPerCycle: 3,
          totalPhaseSeconds: 45 * 60,
          secondsLeft: 45 * 60,
          elapsedSeconds: 0,
          activeStudySeconds: 0,
          isRunning: false,
          distractionCount: 0,
          pendingTransition: null,
        };
      }
      if (safeMinutes === 50) {
        return {
          ...prev,
          phase: 'focus',
          autoCyclePresetId: '50-10',
          focusMinutes: 50,
          shortBreakMinutes: 10,
          longBreakMinutes: 20,
          sessionsPerCycle: 3,
          totalPhaseSeconds: 50 * 60,
          secondsLeft: 50 * 60,
          elapsedSeconds: 0,
          activeStudySeconds: 0,
          isRunning: false,
          distractionCount: 0,
          pendingTransition: null,
        };
      }
      // Custom study duration: keep current short/long break & sessionsPerCycle for Auto-Cycle
      return {
        ...prev,
        phase: 'focus',
        autoCyclePresetId: 'custom',
        focusMinutes: safeMinutes,
        totalPhaseSeconds: safeMinutes * 60,
        secondsLeft: safeMinutes * 60,
        elapsedSeconds: 0,
        activeStudySeconds: 0,
        isRunning: false,
        distractionCount: 0,
        pendingTransition: null,
      };
    });
  }, []);

  const handleToggleAutoCycle = useCallback(() => {
    setPomodoro((prev) => {
      const nextEnabled = !prev.autoCycleEnabled;
      return {
        ...prev,
        autoCycleEnabled: nextEnabled,
        pendingTransition: nextEnabled ? prev.pendingTransition : null,
      };
    });
  }, []);

  const handleSelectAutoCyclePreset = useCallback(
    (presetId: Exclude<AutoCyclePresetId, 'custom'>) => {
      const preset = AUTO_CYCLE_PRESET_MAP[presetId];
      if (!preset) return;
      setPomodoro((prev) => ({
        ...prev,
        phase: 'focus',
        autoCyclePresetId: presetId,
        focusMinutes: preset.focusMinutes,
        shortBreakMinutes: preset.shortBreakMinutes,
        longBreakMinutes: preset.longBreakMinutes,
        sessionsPerCycle: preset.sessionsPerCycle,
        totalPhaseSeconds: preset.focusMinutes * 60,
        secondsLeft: preset.focusMinutes * 60,
        elapsedSeconds: 0,
        activeStudySeconds: 0,
        cycleCompleted: Math.min(prev.cycleCompleted, preset.sessionsPerCycle - 1),
        isRunning: false,
        distractionCount: 0,
        pendingTransition: null,
      }));
      showToast(
        `Đã chọn nhịp ${preset.label} (sau ${preset.sessionsPerCycle} phiên → Nghỉ dài ${preset.longBreakMinutes}p) 🔁`
      );
    },
    [showToast]
  );

  const handleTransitionPrimaryAction = useCallback(() => {
    resumeAudioContext();
    setPomodoro((prev) => {
      if (!prev.pendingTransition) return prev;
      return {
        ...prev,
        pendingTransition: null,
        isRunning: true,
      };
    });
  }, []);

  const handleTransitionSecondaryAction = useCallback(() => {
    resumeAudioContext();
    const pending = pomodoroRef.current.pendingTransition;
    if (!pending) return;

    if (pending.kind === 'to_break') {
      // [Bỏ qua nghỉ]: jump directly into the next Focus session and start immediately
      setPomodoro((prev) => {
        const sessionsPerCycle = Math.max(1, prev.sessionsPerCycle || 4);
        const nextCycle = prev.cycleCompleted >= sessionsPerCycle ? 0 : prev.cycleCompleted;
        return {
          ...prev,
          phase: 'focus',
          totalPhaseSeconds: prev.focusMinutes * 60,
          secondsLeft: prev.focusMinutes * 60,
          elapsedSeconds: 0,
          activeStudySeconds: 0,
          cycleCompleted: nextCycle,
          isRunning: true,
          pendingTransition: null,
        };
      });
      showToast('Đã bỏ qua giờ nghỉ và bắt đầu ngay phiên học tiếp theo ✨');
    } else {
      // [Nghỉ thêm 2p]: start a 2-minute extension break immediately
      setPomodoro((prev) => ({
        ...prev,
        phase: 'short_break',
        totalPhaseSeconds: 120,
        secondsLeft: 120,
        elapsedSeconds: 0,
        isRunning: true,
        pendingTransition: null,
      }));
      showToast('Đã cộng thêm 2 phút nghỉ thư giãn ☕');
    }
  }, [showToast]);

  const handleTransitionStop = useCallback(() => {
    setPomodoro((prev) => ({
      ...prev,
      isRunning: false,
      pendingTransition: null,
    }));
  }, []);

  const handleSwitchPhase = useCallback((phase: PomodoroPhase) => {
    setPomodoro((prev) => {
      if (phase === 'flow') {
        return {
          ...prev,
          phase: 'flow',
          totalPhaseSeconds: 60,
          secondsLeft: 0,
          elapsedSeconds: 0,
          activeStudySeconds: 0,
          isRunning: false,
          distractionCount: 0,
          pendingTransition: null,
        };
      }
      const mins =
        phase === 'focus'
          ? prev.focusMinutes || 25
          : phase === 'short_break'
            ? Math.max(1, prev.shortBreakMinutes || 5)
            : Math.max(1, prev.longBreakMinutes || 15);
      return {
        ...prev,
        phase,
        totalPhaseSeconds: mins * 60,
        secondsLeft: mins * 60,
        elapsedSeconds: 0,
        activeStudySeconds: 0,
        isRunning: false,
        pendingTransition: null,
      };
    });
  }, []);

  const handleAddFiveMinutes = useCallback(() => {
    setPomodoro((prev) => {
      if (prev.phase === 'flow') return prev;
      return {
        ...prev,
        totalPhaseSeconds: prev.totalPhaseSeconds + 300,
        secondsLeft: prev.secondsLeft + 300,
      };
    });
  }, []);

  const handleCompleteFlowSession = useCallback((): { logged: boolean; minutes: number } => {
    const current = pomodoroRef.current;
    const realMinutes = Math.floor(current.elapsedSeconds / 60);
    if (realMinutes < 1) {
      showToast('Chế độ Flow cần tối thiểu 1 phút tập trung thực tế để ghi nhận vào nhật ký.');
      return { logged: false, minutes: 0 };
    }

    const s = settingsRef.current;
    const uName = s.userName.trim() || 'Anh';
    const cName = (s.companionName || 'Em').trim() || 'Em';
    const linkedTask = current.linkedTaskId
      ? tasksRef.current.find((t) => t.id === current.linkedTaskId) || null
      : null;
    const linkedSubject = current.linkedSubjectId
      ? subjectsRef.current.find((sub) => sub.id === current.linkedSubjectId) || null
      : null;
    const noteText =
      current.sessionNote.trim() ||
      (linkedTask
        ? `${linkedTask.title} (Flow ${realMinutes}p)`
        : linkedSubject
          ? `Flow tập trung ${linkedSubject.name} (${realMinutes}p)`
          : `Phiên Flow đếm xuôi ${realMinutes} phút`);

    playCompletionChime('focus_done');
    logSession(realMinutes, current.domain, noteText, 'pomodoro');

    const sessionsPerCycle = Math.max(1, current.sessionsPerCycle || 4);
    const nextCycle = current.cycleCompleted >= sessionsPerCycle ? 1 : current.cycleCompleted + 1;
    const completedInfo: LastCompletedFocusInfo = {
      id: createId('flow_done'),
      minutes: realMinutes,
      domain: current.domain,
      note: noteText,
      linkedTaskId: linkedTask ? linkedTask.id : null,
      linkedTaskTitle: linkedTask ? linkedTask.title : null,
      linkedSubjectTitle: linkedSubject ? linkedSubject.name : null,
      distractionCount: current.distractionCount,
      completedAt: new Date().toISOString(),
      taskMarkedDone: linkedTask ? linkedTask.status === 'done' : false,
    };

    triggerCelebration({
      title: 'Lưu trọn phiên Flow sâu',
      subtitle: `${realMinutes} phút thực tế · ${DOMAIN_MAP[current.domain]?.shortLabel || 'Tập trung sâu'}`,
      xpNote: '+ánh nắng & +nước mát cho Cây Sồi Cổ Thụ 🌱',
    });
    showToast(
      `Đã ghi nhận chính xác ${realMinutes} phút Flow thực tế của ${uName.toLowerCase()} vào Nhiệt học 365 cùng ${cName.toLowerCase()} ✨`,
      linkedTask && linkedTask.status !== 'done'
        ? {
            label: 'Đánh dấu xong việc ✓',
            onClick: () => handleMarkFocusTaskDone(linkedTask.id),
          }
        : undefined
    );

    setPomodoro((prev) => ({
      ...prev,
      isRunning: false,
      elapsedSeconds: 0,
      cycleCompleted: nextCycle,
      distractionCount: 0,
      lastCompleted: completedInfo,
      pendingTransition: null,
    }));
    return { logged: true, minutes: realMinutes };
  }, [handleMarkFocusTaskDone, logSession, showToast]);

  const handleResetTimer = useCallback(() => {
    handleSwitchPhase(pomodoroRef.current.phase);
  }, [handleSwitchPhase]);

  const handleResetCycle = useCallback(() => {
    setPomodoro((prev) => ({ ...prev, cycleCompleted: 0, pendingTransition: null }));
  }, []);

  const handleIncrementDistraction = useCallback(() => {
    setPomodoro((prev) => ({ ...prev, distractionCount: prev.distractionCount + 1 }));
  }, []);

  const handleResetDistraction = useCallback(() => {
    setPomodoro((prev) => ({ ...prev, distractionCount: 0 }));
  }, []);

  const handleDismissLastCompleted = useCallback(() => {
    setPomodoro((prev) => ({ ...prev, lastCompleted: null }));
  }, []);

  // Domain Mutations
  const handleUpdateSettings = useCallback((patch: Partial<AppSettings>) => {
    setData((prev) => {
      const nextSettings = { ...prev.settings, ...patch };
      return {
        ...prev,
        updatedAt: new Date().toISOString(),
        settings: nextSettings,
      };
    });
    if (patch.pomodoroMinutes && !pomodoroRef.current.isRunning && pomodoroRef.current.phase === 'focus') {
      const nextMins = Math.max(1, Math.min(180, patch.pomodoroMinutes));
      setPomodoro((p) => ({
        ...p,
        focusMinutes: nextMins,
        totalPhaseSeconds: nextMins * 60,
        secondsLeft: nextMins * 60,
        elapsedSeconds: 0,
      }));
    }
  }, []);

  const handleSelectMoodTheme = useCallback(
    (nextMood: MoodThemeId) => {
      setMoodTheme(nextMood);
      saveMoodTheme(nextMood);
      applyMoodThemeToDocument(nextMood);
      const nextThemeMode: 'light' | 'dark' = isDarkMoodTheme(nextMood) ? 'dark' : 'light';
      if (data.settings.theme !== nextThemeMode) {
        handleUpdateSettings({ theme: nextThemeMode });
      }
    },
    [data.settings.theme, handleUpdateSettings]
  );

  const handleSelectBgPattern = useCallback((nextPattern: BgPatternId) => {
    setBgPattern(nextPattern);
    saveBgPattern(nextPattern);
    applyBgPatternToDocument(nextPattern);
  }, []);

  const handleToggleDailyAutoMood = useCallback(() => {
    setDailyAutoMood((prev) => {
      const next = !prev;
      saveDailyAutoMood(next);
      if (next) {
        const today = getTodayDateStr();
        lastAutoMoodDateRef.current = today;
        const suggested = getDailySuggestedMood(today, data.settings.theme);
        setMoodTheme(suggested);
        saveMoodTheme(suggested);
        applyMoodThemeToDocument(suggested);
        const def = MOOD_THEME_MAP[suggested];
        showToast(`Đã bật tự đổi nền mỗi ngày · Hôm nay: ${def.emoji} ${def.name} ✨`);
      } else {
        showToast('Đã tắt tự đổi nền mỗi ngày — giữ cố định nền anh chọn.');
      }
      return next;
    });
  }, [data.settings.theme, showToast]);

  const handleToggleTheme = useCallback(() => {
    const nextMood: MoodThemeId =
      data.settings.theme === 'light' ? loadLastDarkMood() : loadLastLightMood();
    setMoodTheme(nextMood);
    saveMoodTheme(nextMood);
    applyMoodThemeToDocument(nextMood);
    handleUpdateSettings({ theme: isDarkMoodTheme(nextMood) ? 'dark' : 'light' });
  }, [data.settings.theme, handleUpdateSettings]);

  const handleToggleCelebrationSound = useCallback(() => {
    const next = setCelebrationSoundEnabled(!celebrationSoundOn);
    if (next) {
      playCelebrationChord(true);
      showToast('Đã bật âm thanh ăn mừng thành tựu (Piano/Chime) ✨');
    } else {
      showToast('Đã tắt âm thanh ăn mừng thành tựu (vẫn giữ hiệu ứng lá rơi dịu mắt).');
    }
  }, [celebrationSoundOn, showToast]);

  const handleDismissOnboardingBanner = useCallback(() => {
    setOnboardingBannerDismissed(true);
    try {
      localStorage.setItem('scholaros_onboarding_dismissed', 'true');
    } catch {
      // Ignore storage write restriction
    }
  }, []);

  const handleCleanSlateReset = useCallback(() => {
    setData((prev) => {
      const cleaned = buildCleanLearningSnapshot(prev, createSeedData());
      immediateAutosaveDataRef.current = cleaned;
      replaceAllAutosaveDataRef.current = cleaned;
      preserveSettingsReplaceDataRef.current = cleaned;
      return cleaned;
    });
    setSelectedNoteId(null);

    const resetSubjs = resetAllSubjectsProgress(subjects);
    setSubjects(resetSubjs);
    setCompletedCurriculumIds([]);
    resetCustomLessonsCompleted();
    setSubjectsResetKey((k) => k + 1);

    const zeroExams = resetExamsReadiness(exams);
    setExams(zeroExams);

    resetCompanionState();
    resetDailySparkHistory();
    resetGpaCourses();

    const freshThreads = resetChatThreadsStorage();
    setChatThreads(freshThreads);
    setActiveThreadId(freshThreads[0]?.id || '');

    try {
      window.sessionStorage.removeItem('scholaros_weekly_report_cache_v1');
      window.localStorage.setItem(CLEAN_REAL_MIGRATION_KEY, '1');
    } catch {
      // Ignore storage restrictions
    }

    showToast(
      `${displayCompanion} đã đặt lại toàn bộ tiến độ & dữ liệu học tập về 0 (giữ nguyên Cài đặt, API key, link Google & kho ảnh) ✨`
    );
  }, [displayCompanion, exams, showToast, subjects]);

  const handleCompleteOnboarding = useCallback(
    (res: OnboardingResultPayload) => {
      const today = getTodayDateStr();
      const deadline = addDaysToDateStr(today, 30);
      const uName = res.userName.trim() || 'Anh';
      const cName = res.companionName.trim() || 'Em';
      const uLower = uName.toLowerCase();
      const cLower = cName.toLowerCase();
      const domainLabel = DOMAIN_MAP[res.primaryDomain].label;

      const defaultGoalTitles: Record<DomainId, string> = {
        it: 'Nâng cấp kỹ năng Lập trình & Thiết kế hệ thống mỗi ngày',
        language: 'Nâng cao phản xạ Ngoại ngữ & diễn đạt tự nhiên',
        exam: 'Ôn luyện chắc kiến thức trọng tâm & giải đề đều đặn',
        reading: 'Đọc sâu sách hay & ghi chú kết nối Zettelkasten',
      };

      const finalGoalTitle = res.personalGoalTitle.trim() || defaultGoalTitles[res.primaryDomain];
      const shouldCreateGoalAndTasks = res.mode === 'clean_slate' || Boolean(res.personalGoalTitle.trim());

      const newGoal: LearningGoal | null = shouldCreateGoalAndTasks
        ? {
            id: createId('goal'),
            title: finalGoalTitle,
            domain: res.primaryDomain,
            deadline,
            dailyMinutes: res.dailyTargetMinutes,
            milestones: [
              { id: createId('ms'), title: 'Thiết lập nhịp học ổn định tuần đầu tiên', completed: false },
              { id: createId('ms'), title: 'Ghi chú cốt lõi & tạo bộ thẻ ôn tập SM-2', completed: false },
              { id: createId('ms'), title: 'Tổng kết & tự kiểm tra lại kiến thức trọng tâm', completed: false },
            ],
            createdAt: today,
          }
        : null;

      const starterTasksByDomain: Record<DomainId, string[]> = {
        it: [
          `Dành ${Math.min(30, res.dailyTargetMinutes)} phút thực hành code / đọc tài liệu kỹ thuật`,
          'Ghi chú 1 khái niệm hoặc bug đáng nhớ vào Sổ tay Tri thức',
          'Kiểm thử nhanh 1 đoạn mã hoặc giải thích lại theo phương pháp Feynman',
        ],
        language: [
          `Ôn hoặc thêm 5 thẻ từ vựng / cấu trúc mới vào Flashcard SM-2`,
          'Luyện 1 lượt Hội thoại thực tế cùng ' + cName,
          'Nghe & chép lại 1 đoạn ngắn để giữ cảm giác ngôn ngữ',
        ],
        exam: [
          'Hệ thống lại 1 chuyên đề trọng tâm bằng ghi chú ngắn gọn',
          'Làm 1 bài Quiz ngắn để rà soát lỗ hổng kiến thức',
          'Xem lại các câu dễ nhầm trong Sổ lỗi sai',
        ],
        reading: [
          `Đọc tập trung 15–20 trang sách trong Trình đọc chia đôi`,
          'Chắt lọc 3 ý tâm đắc nhất bằng lời văn của chính ' + uLower,
          'Liên kết ghi chú vừa viết với các ý tưởng cũ bằng [[...]]',
        ],
      };

      const starterTasks: StudyTask[] = shouldCreateGoalAndTasks
        ? starterTasksByDomain[res.primaryDomain].map((title, idx) => ({
            id: createId('task'),
            title,
            domain: res.primaryDomain,
            status: 'todo',
            priority: idx === 0 ? 'high' : 'medium',
            dueDate: idx === 0 ? today : addDaysToDateStr(today, idx),
            estimatedMinutes: idx === 0 ? Math.min(30, res.dailyTargetMinutes) : 20,
            createdAt: today,
          }))
        : [];

      const welcomeNoteId = createId('note');
      const welcomeNote: Note = {
        id: welcomeNoteId,
        title: `Thư chào mừng từ ${cName} ✨`,
        domain: res.primaryDomain,
        tags: ['khởi-đầu', res.primaryDomain],
        pinned: true,
        nextReviewDate: addDaysToDateStr(today, 3),
        reviewIntervalDays: 3,
        createdAt: today,
        updatedAt: today,
        content: `# Chào ${uLower} yêu quý đến với góc học tập mới ☕✨\n\n${cName} đã dọn sẵn bàn học theo đúng trọng tâm **${domainLabel}** và mục tiêu **${res.dailyTargetMinutes} phút/ngày** của ${uLower} rồi nè 💛\n\n## Mục tiêu đồng hành hiện tại\n- **${finalGoalTitle}**\n\n## Gợi ý khởi động nhẹ nhàng cùng ${cLower}\n- [ ] Mở tab **Hôm nay** để tick 1 đầu việc đầu tiên\n- [ ] Thêm tài liệu, sách hoặc video vào **Thư viện** để đọc song song\n- [ ] Nhấn **Hỏi ${cName} ✨** (hoặc \`Ctrl+J\`) bất cứ lúc nào ${uLower} cần giải thích code hay tài liệu nhé!\n`,
      };

      setData((prev) => {
        const nextSettings: AppSettings = {
          ...prev.settings,
          userName: uName,
          companionName: cName,
          dailyTargetMinutes: res.dailyTargetMinutes,
        };

        if (res.mode === 'clean_slate') {
          return {
            version: Math.max(2, prev.version || 2),
            updatedAt: new Date().toISOString(),
            settings: nextSettings,
            notes: [welcomeNote],
            library: [],
            decks: [],
            cards: [],
            quizzes: [],
            mistakes: [],
            tasks: starterTasks,
            goals: newGoal ? [newGoal] : [],
            schedule: [],
            sessions: [],
            reflections: [],
            scratchpad: '',
          };
        }

        return {
          ...prev,
          updatedAt: new Date().toISOString(),
          settings: nextSettings,
          goals: newGoal ? [newGoal, ...prev.goals] : prev.goals,
          tasks: starterTasks.length > 0 ? [...starterTasks, ...prev.tasks] : prev.tasks,
        };
      });

      if (res.mode === 'clean_slate') {
        setSelectedNoteId(welcomeNoteId);
      }

      handleDismissOnboardingBanner();
      showToast(
        res.mode === 'clean_slate'
          ? `${cName} đã tạo không gian học mới thật gọn gàng cho ${uLower} rồi nhé ✨💛`
          : `${cName} đã cập nhật cá nhân hóa & mục tiêu mới cho ${uLower} rồi nhé ✨`
      );
    },
    [handleDismissOnboardingBanner, showToast]
  );

  const handleRateCard = useCallback((cardId: string, rating: SM2Rating) => {
    const today = getTodayDateStr();
    setData((prev) => {
      let capturedMistake: MistakeItem | null = null;
      let resolvedSourceMistakeId: string | null = null;
      const updatedCards = prev.cards.map((c) => {
        if (c.id !== cardId) return c;
        const next = calculateSM2(c, rating, today);
        if (c.sourceMistakeId && rating >= 3 && next.repetitions >= 2) {
          resolvedSourceMistakeId = c.sourceMistakeId;
        }
        // Auto-capture high-lapse flashcards into Mistake Bank ("Vá lỗ hổng")
        if (rating === 1 && next.lapses >= 2) {
          const deck = prev.decks.find((d) => d.id === c.deckId);
          capturedMistake = {
            id: createId('mis'),
            source: 'flashcard',
            sourceId: c.id,
            sourceTitle: deck?.title || 'Bộ thẻ SM-2',
            domain: deck?.domain || 'it',
            prompt: c.front,
            correctAnswer: c.back,
            explanation: c.example ? c.example.replace(/\{\{|\}\}/g, '') : undefined,
            lapseCount: next.lapses,
            createdAt: today,
            resolved: false,
            linkedCardId: c.id,
          };
        }
        return {
          ...c,
          interval: next.interval,
          easeFactor: next.easeFactor,
          repetitions: next.repetitions,
          lapses: next.lapses,
          nextReview: next.nextReview,
          lastReviewed: today,
        };
      });

      let nextMistakes = prev.mistakes;
      if (resolvedSourceMistakeId) {
        nextMistakes = nextMistakes.map((m) =>
          m.id === resolvedSourceMistakeId || m.linkedCardId === cardId
            ? { ...m, resolved: true }
            : m
        );
      }
      if (capturedMistake) {
        const cm = capturedMistake as MistakeItem;
        const existingIdx = nextMistakes.findIndex(
          (m) => m.source === 'flashcard' && (m.sourceId === cm.sourceId || m.linkedCardId === cm.sourceId)
        );
        if (existingIdx !== -1) {
          nextMistakes = nextMistakes.map((m, i) =>
            i === existingIdx
              ? { ...m, lapseCount: cm.lapseCount, resolved: false, createdAt: today, linkedCardId: cm.sourceId }
              : m
          );
        } else {
          nextMistakes = [cm, ...nextMistakes];
        }
      }

      return {
        ...prev,
        updatedAt: new Date().toISOString(),
        cards: updatedCards,
        mistakes: nextMistakes,
      };
    });
  }, []);

  const handleSaveNote = useCallback((note: Note, openAfter = false) => {
    setData((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      notes: [note, ...prev.notes],
    }));
    if (openAfter) {
      setSelectedNoteId(note.id);
      setActiveTab('notes');
    }
  }, []);

  const handleUpdateNote = useCallback((updated: Note) => {
    setData((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      notes: prev.notes.map((n) => (n.id === updated.id ? updated : n)),
    }));
  }, []);

  const handleDeleteNote = useCallback((noteId: string) => {
    setData((prev) => {
      const remaining = prev.notes.filter((n) => n.id !== noteId);
      setSelectedNoteId(remaining[0]?.id || null);
      return {
        ...prev,
        updatedAt: new Date().toISOString(),
        notes: remaining,
      };
    });
  }, []);

  const handleScheduleNoteReview = useCallback(
    (noteId: string, intervalDays: number) => {
      const today = getTodayDateStr();
      const nextDate = addDaysToDateStr(today, intervalDays);
      setData((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        notes: prev.notes.map((n) =>
          n.id === noteId
            ? { ...n, nextReviewDate: nextDate, reviewIntervalDays: intervalDays, updatedAt: today }
            : n
        ),
      }));
      showToast(`${displayCompanion} sẽ nhắc ${displayUser.toLowerCase()} đọc lại ghi chú sau ${intervalDays} ngày nữa nhé ✨`);
    },
    [displayCompanion, displayUser, showToast]
  );

  const handleOpenNote = useCallback((noteId: string) => {
    setSelectedNoteId(noteId);
    setActiveTab('notes');
  }, []);

  const handleInsertIllustrationToNotes = useCallback(
    (payload: IllustrationInsertToNotesPayload): string => {
      const { record, version, versionIndex } = payload;
      const today = getTodayDateStr();
      const baseTitle = (record.title || 'Ảnh minh họa AI').trim();
      const versionSuffix = record.versions.length > 1 ? ` (Bản ${versionIndex + 1})` : '';
      const noteTitle = `${baseTitle}${versionSuffix}`;
      const safeAlt = noteTitle.replace(/[\[\]]/g, '').trim() || 'Ảnh minh họa AI';

      const combinedMeta = `${record.title} ${record.sourceLabel} ${version.caption || ''}`.toLowerCase();
      const inferredDomain: DomainId =
        /(giải tích|toán rời rạc|math101|math201|đạo hàm|tích phân|đồ thị|ma trận|xác suất)/i.test(
          combinedMeta
        )
          ? 'exam'
          : /(ielts|english|eng101|tiếng anh|collocation)/i.test(combinedMeta)
            ? 'language'
            : 'it';

      const captionText = (version.caption || '').trim();
      const promptText = (version.userPrompt || version.feedback || version.prompt || '').trim();
      const contentLines: string[] = [
        `# ${noteTitle}`,
        '',
        `![${safeAlt}](${version.imageUrl})`,
      ];
      if (captionText) {
        contentLines.push('', `> **Chú thích:** ${captionText}`);
      }
      if (promptText && promptText !== captionText) {
        contentLines.push('', `**Mô tả tạo ảnh:** ${promptText}`);
      }
      if (record.sourceLabel) {
        contentLines.push('', `_Nguồn: ${record.sourceLabel} · Lưu từ Thư viện Ảnh minh họa AI_`);
      }

      const noteId = createId('note');
      const newNote: Note = {
        id: noteId,
        title: noteTitle,
        domain: inferredDomain,
        tags: ['anh-minh-hoa'],
        content: contentLines.join('\n'),
        pinned: false,
        createdAt: today,
        updatedAt: today,
        nextReviewDate: addDaysToDateStr(today, 3),
        reviewIntervalDays: 3,
      };
      handleSaveNote(newNote, false);
      showToast('Đã lưu ảnh minh họa vào Sổ tay (#anh-minh-hoa) 📝', {
        label: 'Mở Sổ tay →',
        onClick: () => handleOpenNote(noteId),
      });
      return noteId;
    },
    [handleSaveNote, handleOpenNote, showToast]
  );

  const handleSaveReflection = useCallback(
    (reflection: DailyReflection) => {
      setData((prev) => {
        const filtered = prev.reflections.filter((r) => r.date !== reflection.date);
        return {
          ...prev,
          updatedAt: new Date().toISOString(),
          reflections: [reflection, ...filtered],
        };
      });
      showToast(`${displayCompanion} đã lưu tổng kết hôm nay lại rồi, chúc ${displayUser.toLowerCase()} ngủ thật ngon nhé 🌙💛`);
    },
    [displayCompanion, displayUser, showToast]
  );

  // Library CRUD
  const handleAddResource = useCallback(
    (res: LibraryResource) => {
      setData((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        library: [res, ...prev.library],
      }));
      showToast(`${displayCompanion} đã xếp “${res.title}” lên kệ Thư viện giúp ${displayUser.toLowerCase()} 📖`);
    },
    [displayCompanion, displayUser, showToast]
  );

  const handleUpdateResource = useCallback((res: LibraryResource) => {
    setData((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      library: prev.library.map((item) => (item.id === res.id ? res : item)),
    }));
  }, []);

  const handleDeleteResource = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      library: prev.library.filter((item) => item.id !== id),
    }));
  }, []);

  // Mistake Bank handlers
  const handleAddMistakes = useCallback((items: MistakeItem[]) => {
    if (items.length === 0) return;
    setData((prev) => {
      const merged = [...prev.mistakes];
      for (const item of items) {
        const idx = merged.findIndex(
          (m) => m.source === item.source && m.prompt.trim().toLowerCase() === item.prompt.trim().toLowerCase()
        );
        if (idx !== -1) {
          merged[idx] = {
            ...merged[idx],
            userWrongAnswer: item.userWrongAnswer || merged[idx].userWrongAnswer,
            lapseCount: merged[idx].lapseCount + 1,
            resolved: false,
            createdAt: item.createdAt,
          };
        } else {
          merged.unshift(item);
        }
      }
      return {
        ...prev,
        updatedAt: new Date().toISOString(),
        mistakes: merged,
      };
    });
  }, []);

  const handleToggleResolveMistake = useCallback((mistakeId: string) => {
    setData((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      mistakes: prev.mistakes.map((m) => (m.id === mistakeId ? { ...m, resolved: !m.resolved } : m)),
    }));
  }, []);

  const handleResolveMistakes = useCallback((mistakeIds: string[]) => {
    if (mistakeIds.length === 0) return;
    const idSet = new Set(mistakeIds);
    setData((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      mistakes: prev.mistakes.map((m) => (idSet.has(m.id) ? { ...m, resolved: true } : m)),
    }));
  }, []);

  const handleSaveMistakeAnalysis = useCallback((mistakeId: string, analysis: string) => {
    setData((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      mistakes: prev.mistakes.map((m) => (m.id === mistakeId ? { ...m, aiAnalysis: analysis } : m)),
    }));
  }, []);

  const handleDeleteMistake = useCallback((mistakeId: string) => {
    setData((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      mistakes: prev.mistakes.filter((m) => m.id !== mistakeId),
    }));
  }, []);

  const buildMistakeFlashcard = useCallback(
    (mistake: MistakeItem, deckId: string, today: string): Flashcard => {
      const wrongPart =
        mistake.userWrongAnswer && mistake.userWrongAnswer.trim() && mistake.userWrongAnswer !== '(Chưa trả lời)'
          ? `\n⚠️ Bẫy hay nhầm: ${mistake.userWrongAnswer.trim()}`
          : '';
      const explanationPart = mistake.explanation?.trim()
        ? `\n💡 Rút kinh nghiệm: ${mistake.explanation.trim()}`
        : '';
      return {
        id: createId('card'),
        deckId,
        front: `${mistake.prompt.trim()}${wrongPart}`,
        back: `✅ Đáp án đúng: ${mistake.correctAnswer.trim()}${explanationPart}`,
        example: `Nguồn: ${mistake.sourceTitle} · #so-loi-sai`,
        tags: ['#so-loi-sai', DOMAIN_MAP[mistake.domain].shortLabel],
        sourceMistakeId: mistake.id,
        interval: 0,
        easeFactor: 2.5,
        repetitions: 0,
        lapses: 0,
        nextReview: today,
      };
    },
    []
  );

  const handleSyncMistakesToFlashcards = useCallback(
    (items: MistakeItem[]): { createdCount: number; skippedCount: number } => {
      if (items.length === 0) return { createdCount: 0, skippedCount: 0 };
      const today = getTodayDateStr();
      const MISTAKE_DECK_ID = 'deck-mistake-bank';

      const existingIdsNow = new Set(
        data.cards.map((c) => c.sourceMistakeId).filter(Boolean) as string[]
      );
      const uniqueTargets: MistakeItem[] = [];
      const seenTargetIds = new Set<string>();
      for (const item of items) {
        if (seenTargetIds.has(item.id)) continue;
        seenTargetIds.add(item.id);
        if (!existingIdsNow.has(item.id)) {
          uniqueTargets.push(item);
        }
      }

      const createdCount = uniqueTargets.length;
      const skippedCount = seenTargetIds.size - createdCount;

      if (createdCount > 0) {
        setData((prev) => {
          const prevLinkedByMistake = new Map<string, string>();
          for (const c of prev.cards) {
            if (c.sourceMistakeId) prevLinkedByMistake.set(c.sourceMistakeId, c.id);
          }
          const toCreate = uniqueTargets
            .filter((m) => !prevLinkedByMistake.has(m.id) && !(m.linkedCardId && prev.cards.some((c) => c.id === m.linkedCardId)))
            .map((m) => {
              const card = buildMistakeFlashcard(m, MISTAKE_DECK_ID, today);
              prevLinkedByMistake.set(m.id, card.id);
              return card;
            });
          if (toCreate.length === 0) return prev;

          const nextMistakes = prev.mistakes.map((m) => {
            const cid = prevLinkedByMistake.get(m.id);
            return cid && m.linkedCardId !== cid ? { ...m, linkedCardId: cid } : m;
          });

          const hasMistakeDeck = prev.decks.some((d) => d.id === MISTAKE_DECK_ID);
          const nextDecks: FlashcardDeck[] = hasMistakeDeck
            ? prev.decks
            : [
                {
                  id: MISTAKE_DECK_ID,
                  title: 'Sổ lỗi sai · Thẻ nhớ SM-2 🔄',
                  description:
                    'Thẻ nhớ tạo trực tiếp từ Sổ lỗi sai & đề Thi thử để ôn vá lỗ hổng theo chu kỳ SM-2 (#so-loi-sai).',
                  domain: 'exam',
                  isLanguageDeck: false,
                  speechLang: 'vi-VN',
                  createdAt: today,
                },
                ...prev.decks,
              ];

          return {
            ...prev,
            updatedAt: new Date().toISOString(),
            mistakes: nextMistakes,
            decks: nextDecks,
            cards: [...toCreate, ...prev.cards],
          };
        });

        showToast(
          createdCount === 1
            ? `${displayCompanion} đã tạo 1 Thẻ nhớ SM-2 (#so-loi-sai) từ Sổ lỗi sai cho ${displayUser.toLowerCase()} ✨`
            : `${displayCompanion} đã đồng bộ ${createdCount} lỗi sai thành Thẻ nhớ SM-2 (#so-loi-sai) cho ${displayUser.toLowerCase()} 🔄✨`
        );
      } else {
        showToast(
          `Các lỗi sai này đều đã được nối với Thẻ nhớ SM-2 rồi nhé ${displayUser.toLowerCase()} ✓`
        );
      }

      return { createdCount, skippedCount };
    },
    [buildMistakeFlashcard, data.cards, displayCompanion, displayUser, showToast]
  );

  const handleSaveMistakesAndCreateFlashcards = useCallback(
    (items: MistakeItem[]): { mistakesSaved: number; cardsCreated: number } => {
      if (items.length === 0) return { mistakesSaved: 0, cardsCreated: 0 };
      const today = getTodayDateStr();
      const MISTAKE_DECK_ID = 'deck-mistake-bank';

      // Estimate counts synchronously for UI feedback
      const existingCardMistakeIds = new Set(
        data.cards.map((c) => c.sourceMistakeId).filter(Boolean) as string[]
      );
      let estimatedCardsCreated = 0;
      const seenPrompts = new Set<string>();
      for (const item of items) {
        const key = `${item.source}::${item.prompt.trim().toLowerCase()}`;
        if (seenPrompts.has(key)) continue;
        seenPrompts.add(key);
        const existingMistake = data.mistakes.find(
          (m) =>
            m.source === item.source &&
            m.prompt.trim().toLowerCase() === item.prompt.trim().toLowerCase()
        );
        const canonicalId = existingMistake ? existingMistake.id : item.id;
        if (!existingCardMistakeIds.has(canonicalId)) {
          estimatedCardsCreated += 1;
        }
      }

      setData((prev) => {
        const mergedMistakes = [...prev.mistakes];
        const canonicalItems: MistakeItem[] = [];

        for (const item of items) {
          const idx = mergedMistakes.findIndex(
            (m) =>
              m.source === item.source &&
              m.prompt.trim().toLowerCase() === item.prompt.trim().toLowerCase()
          );
          if (idx !== -1) {
            const updated: MistakeItem = {
              ...mergedMistakes[idx],
              userWrongAnswer: item.userWrongAnswer || mergedMistakes[idx].userWrongAnswer,
              explanation: item.explanation || mergedMistakes[idx].explanation,
              lapseCount: mergedMistakes[idx].lapseCount + 1,
              resolved: false,
              createdAt: item.createdAt,
            };
            mergedMistakes[idx] = updated;
            canonicalItems.push(updated);
          } else {
            mergedMistakes.unshift(item);
            canonicalItems.push(item);
          }
        }

        const linkedMap = new Map<string, string>();
        for (const c of prev.cards) {
          if (c.sourceMistakeId) linkedMap.set(c.sourceMistakeId, c.id);
        }
        const newCards: Flashcard[] = [];
        for (const canonical of canonicalItems) {
          if (linkedMap.has(canonical.id)) {
            canonical.linkedCardId = linkedMap.get(canonical.id);
            continue;
          }
          if (canonical.linkedCardId && prev.cards.some((c) => c.id === canonical.linkedCardId)) {
            linkedMap.set(canonical.id, canonical.linkedCardId);
            continue;
          }
          const createdCard = buildMistakeFlashcard(canonical, MISTAKE_DECK_ID, today);
          linkedMap.set(canonical.id, createdCard.id);
          canonical.linkedCardId = createdCard.id;
          newCards.push(createdCard);
        }

        const hasMistakeDeck = prev.decks.some((d) => d.id === MISTAKE_DECK_ID);
        const nextDecks: FlashcardDeck[] =
          newCards.length > 0 && !hasMistakeDeck
            ? [
                {
                  id: MISTAKE_DECK_ID,
                  title: 'Sổ lỗi sai · Thẻ nhớ SM-2 🔄',
                  description:
                    'Thẻ nhớ tạo trực tiếp từ Sổ lỗi sai & đề Thi thử để ôn vá lỗ hổng theo chu kỳ SM-2 (#so-loi-sai).',
                  domain: 'exam',
                  isLanguageDeck: false,
                  speechLang: 'vi-VN',
                  createdAt: today,
                },
                ...prev.decks,
              ]
            : prev.decks;

        return {
          ...prev,
          updatedAt: new Date().toISOString(),
          mistakes: mergedMistakes,
          decks: nextDecks,
          cards: newCards.length > 0 ? [...newCards, ...prev.cards] : prev.cards,
        };
      });

      showToast(
        `${displayCompanion} đã lưu ${seenPrompts.size} câu sai vào Sổ lỗi sai & tạo ${estimatedCardsCreated} Thẻ nhớ SM-2 (#so-loi-sai) 🔄✨`
      );
      return { mistakesSaved: seenPrompts.size, cardsCreated: estimatedCardsCreated };
    },
    [buildMistakeFlashcard, data.cards, data.mistakes, displayCompanion, showToast]
  );

  const handleAddFlashcardsDirect = useCallback(
    (input: DirectFlashcardInput): { added: number; skippedDuplicates: number } => {
      if (input.cards.length === 0) return { added: 0, skippedDuplicates: 0 };
      const today = getTodayDateStr();

      const existingFronts = new Set(
        data.cards
          .filter((c) => c.deckId === input.deckId)
          .map((c) => c.front.trim().toLowerCase())
      );
      const batchSeen = new Set<string>();
      let estimatedAdded = 0;
      let estimatedDup = 0;
      for (const c of input.cards) {
        const key = c.front.trim().toLowerCase();
        if (!key) continue;
        if (existingFronts.has(key) || batchSeen.has(key)) {
          estimatedDup += 1;
        } else {
          batchSeen.add(key);
          estimatedAdded += 1;
        }
      }

      setData((prev) => {
        const deckExisting = new Set(
          prev.cards
            .filter((c) => c.deckId === input.deckId)
            .map((c) => c.front.trim().toLowerCase())
        );
        const addedCards: Flashcard[] = [];
        for (const item of input.cards) {
          const norm = item.front.trim().toLowerCase();
          if (!norm || deckExisting.has(norm)) continue;
          deckExisting.add(norm);
          addedCards.push({
            id: createId('card'),
            deckId: input.deckId,
            front: item.front.trim(),
            back: item.back.trim(),
            ipa: item.ipa,
            example: item.example,
            tags: item.tags,
            interval: 0,
            easeFactor: 2.5,
            repetitions: 0,
            lapses: 0,
            nextReview: today,
          });
        }

        const hasDeck = prev.decks.some((d) => d.id === input.deckId);
        const nextDecks: FlashcardDeck[] = hasDeck
          ? prev.decks
          : [
              {
                id: input.deckId,
                title: input.deckTitle,
                description: input.deckDescription,
                domain: input.domain,
                isLanguageDeck: Boolean(input.isLanguageDeck),
                speechLang: input.speechLang || (input.isLanguageDeck ? 'en-US' : 'vi-VN'),
                createdAt: today,
              },
              ...prev.decks,
            ];

        if (addedCards.length === 0 && hasDeck) return prev;
        return {
          ...prev,
          updatedAt: new Date().toISOString(),
          decks: nextDecks,
          cards: addedCards.length > 0 ? [...addedCards, ...prev.cards] : prev.cards,
        };
      });

      if (estimatedAdded > 0) {
        showToast(
          `${displayCompanion} đã thêm ${estimatedAdded} thẻ mới vào "${input.deckTitle}" (giữ sạch Sổ lỗi sai) ✨`
        );
      } else if (estimatedDup > 0) {
        showToast(`Toàn bộ ${estimatedDup} thẻ đã có sẵn trong "${input.deckTitle}" nên không bị trùng 👌`);
      }

      return { added: estimatedAdded, skippedDuplicates: estimatedDup };
    },
    [data.cards, displayCompanion, showToast]
  );

  const jumpToMistakeFlashcards = useCallback(() => {
    setFlashcardInitialFilter('mistakes');
    setActiveTab('flashcards');
  }, []);

  const handleSaveFlashcardsDraft = useCallback(
    (
      deckIdOrNew: string,
      newDeckTitle: string,
      domain: DomainId,
      draftCards: Array<{ front: string; back: string; example: string }>
    ) => {
      const today = getTodayDateStr();
      let targetDeckId = deckIdOrNew;
      let createdDeck: FlashcardDeck | null = null;

      if (deckIdOrNew === '__new__') {
        targetDeckId = createId('deck');
        createdDeck = {
          id: targetDeckId,
          title: newDeckTitle || 'Bộ thẻ mới từ AI',
          description: 'Được tạo tự động từ tài liệu và lưu vào lịch lặp lại SM-2.',
          domain,
          isLanguageDeck: domain === 'language',
          speechLang: domain === 'language' ? 'en-US' : 'vi-VN',
          createdAt: today,
        };
      }

      const newCards: Flashcard[] = draftCards.map((c) => ({
        id: createId('card'),
        deckId: targetDeckId,
        front: c.front,
        back: c.back,
        example: c.example || undefined,
        interval: 0,
        easeFactor: 2.5,
        repetitions: 0,
        lapses: 0,
        nextReview: today,
      }));

      setData((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        decks: createdDeck ? [createdDeck, ...prev.decks] : prev.decks,
        cards: [...newCards, ...prev.cards],
      }));
      showToast(`${displayCompanion} đã lưu ${newCards.length} thẻ mới vào kho SM-2 cho ${displayUser.toLowerCase()} ✨`);
    },
    [displayCompanion, displayUser, showToast]
  );

  const handleSaveQuiz = useCallback((quiz: Quiz, startNow = false) => {
    setData((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      quizzes: [quiz, ...prev.quizzes],
    }));
    if (startNow) {
      setAutoStartQuizId(quiz.id);
      setActiveTab('quiz');
    }
  }, []);

  const handleOpenStudyPackImporter = useCallback((subjectId?: string) => {
    setStudyPackInitialSubjectId(subjectId || null);
    setStudyPackModalOpen(true);
  }, []);

  const handleSaveStudyPack = useCallback(
    (payload: SaveStudyPackPayload): SaveStudyPackSummary => {
      const { subject, result, sourceFileName } = payload;
      const today = getTodayDateStr();
      const lessonDraft = result.lesson;

      // 1) Save AI-generated lesson into persistent localStorage (scholaros_custom_lessons_v1)
      const lessonId = createId('imp');
      const wordCount = (lessonDraft.coreMarkdown || '').split(/\s+/).filter(Boolean).length;
      const estimatedMinutes = Math.min(45, Math.max(15, Math.round(wordCount / 30) + 10));

      const importedLesson: CustomImportedLesson = {
        id: lessonId,
        subjectId: subject.id,
        subjectName: subject.name,
        title: lessonDraft.title,
        summary: lessonDraft.summary,
        keyConcepts: lessonDraft.keyConcepts || [],
        coreMarkdown: lessonDraft.coreMarkdown,
        workedExamples: lessonDraft.workedExamples || [],
        commonPitfalls: lessonDraft.commonPitfalls || [],
        mindmapNodes: lessonDraft.mindmapNodes || [],
        sourceFileName,
        generatedModel: result.usedModel,
        estimatedMinutes,
        completed: false,
        createdAt: today,
      };
      saveCustomLesson(importedLesson);

      // 2) Prepare SM-2 Flashcards for this subject (deduplicated + #tu-tai-lieu tag)
      const existingDeck = data.decks.find(
        (d) =>
          d.subjectId === subject.id &&
          d.title.toLowerCase().includes('từ tài liệu')
      );
      const targetDeckId = existingDeck ? existingDeck.id : createId('deck');
      const newDeck: FlashcardDeck | null = existingDeck
        ? null
        : {
            id: targetDeckId,
            title: `${subject.code} · Thẻ nhớ từ tài liệu`,
            description: `Bộ thẻ SM-2 tự động trích xuất từ PDF/đề cương môn ${subject.name}.`,
            domain: subject.domain,
            isLanguageDeck: subject.domain === 'language',
            speechLang: subject.domain === 'language' ? 'en-US' : 'vi-VN',
            subjectId: subject.id,
            createdAt: today,
          };

      const existingFrontSet = new Set(
        data.cards.map((c) => c.front.trim().toLowerCase())
      );
      const seenBatchFronts = new Set<string>();
      const newCards: Flashcard[] = [];
      let skippedCardsCount = 0;

      for (const draft of result.flashcards || []) {
        const cleanFront = (draft.front || '').trim();
        const cleanBack = (draft.back || '').trim();
        if (!cleanFront || !cleanBack) continue;
        const normFront = cleanFront.toLowerCase();
        if (existingFrontSet.has(normFront) || seenBatchFronts.has(normFront)) {
          skippedCardsCount += 1;
          continue;
        }
        seenBatchFronts.add(normFront);

        const rawTags = Array.isArray(draft.tags) ? draft.tags : [];
        const normalizedTags = Array.from(
          new Set([
            '#tu-tai-lieu',
            ...rawTags
              .map((t) => t.trim())
              .filter(Boolean)
              .map((t) => (t.startsWith('#') ? t : `#${t}`)),
          ])
        );

        newCards.push({
          id: createId('card'),
          deckId: targetDeckId,
          front: cleanFront,
          back: cleanBack,
          example: (draft.hint || '').trim() || undefined,
          tags: normalizedTags,
          interval: 0,
          easeFactor: 2.5,
          repetitions: 0,
          lapses: 0,
          nextReview: today,
        });
      }

      // 3) Create Quiz linked directly to this subjectId
      const quizId = createId('quiz');
      const quizQuestions = (result.quizQuestions || []).map((q) => ({
        id: createId('qq'),
        type: 'single' as const,
        question: q.prompt,
        options: q.options,
        correctIndex: q.correctIndex,
        explanation: q.explanation,
      }));

      const newQuiz: Quiz | null =
        quizQuestions.length > 0
          ? {
              id: quizId,
              title: `${subject.code} · ${lessonDraft.title}`,
              domain: subject.domain,
              subjectId: subject.id,
              timeLimitMinutes: Math.max(5, quizQuestions.length * 2),
              questions: quizQuestions,
              attempts: [],
              createdAt: today,
            }
          : null;

      setData((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        decks:
          newDeck && newCards.length > 0 ? [newDeck, ...prev.decks] : prev.decks,
        cards: newCards.length > 0 ? [...newCards, ...prev.cards] : prev.cards,
        quizzes: newQuiz ? [newQuiz, ...prev.quizzes] : prev.quizzes,
      }));

      showToast(
        `${displayCompanion} đã lưu trọn bộ: 1 bài học + ${newCards.length} thẻ SM-2 + ${quizQuestions.length} câu Quiz vào ${subject.code} ✨`,
        {
          label: 'Mở bài học',
          onClick: () => {
            setSubjectLessonTarget({
              subjectId: subject.id,
              lessonId,
              requestKey: Date.now(),
            });
            setActiveTab('subjects');
          },
        }
      );

      return {
        lessonId,
        subjectId: subject.id,
        lessonTitle: lessonDraft.title,
        savedCardsCount: newCards.length,
        skippedCardsCount,
        quizId: newQuiz ? quizId : '',
        quizQuestionsCount: quizQuestions.length,
      };
    },
    [data.cards, data.decks, displayCompanion, showToast]
  );

  // Auto-schedule 1-3-7-14 spaced repetition tasks in Kế hoạch (Kanban & Monthly Calendar) with strict deduplication
  const handleScheduleSpacedReviews = useCallback(
    (items: SpacedReviewLessonInput[]): number => {
      if (!Array.isArray(items) || items.length === 0) return 0;
      const today = getTodayDateStr();
      const milestones: Array<{
        offset: number;
        stepLabel: string;
        priority: 'high' | 'medium' | 'low';
        estimatedMinutes: number;
      }> = [
        { offset: 1, stepLabel: 'Ôn lần 1 (+1 ngày)', priority: 'high', estimatedMinutes: 20 },
        { offset: 3, stepLabel: 'Ôn lần 2 (+3 ngày)', priority: 'medium', estimatedMinutes: 20 },
        { offset: 7, stepLabel: 'Ôn lần 3 (+7 ngày)', priority: 'medium', estimatedMinutes: 25 },
        { offset: 14, stepLabel: 'Ôn tổng hợp (+14 ngày)', priority: 'low', estimatedMinutes: 30 },
      ];

      const existingDedupeKeys = new Set<string>();
      const existingTitleDateKeys = new Set<string>();
      for (const t of data.tasks) {
        if (t.dedupeKey) existingDedupeKeys.add(t.dedupeKey.toLowerCase());
        existingTitleDateKeys.add(`${t.title.trim().toLowerCase()}__${t.dueDate || ''}`);
      }

      const seenBatchDedupe = new Set<string>();
      const seenBatchTitleDate = new Set<string>();
      const newTasks: StudyTask[] = [];

      for (const item of items) {
        const cleanTitle = (item.lessonTitle || '').trim().slice(0, 72);
        if (!cleanTitle) continue;
        const normalizedLessonKey = cleanTitle.toLowerCase().replace(/\s+/g, ' ');
        const subjectCode = (item.subject.code || item.subject.id || 'MON').trim();

        for (const step of milestones) {
          const dueDate = addDaysToDateStr(today, step.offset);
          const dedupeKey = `sr:${item.lessonId}:+${step.offset}`.toLowerCase();
          const semanticKey = `sr-sem:${item.subject.id}:${normalizedLessonKey}:${dueDate}`;
          const taskTitle = `[${subjectCode}] ${step.stepLabel}: ${cleanTitle} #on-ngat-quang`;
          const titleDateKey = `${taskTitle.toLowerCase()}__${dueDate}`;

          if (
            existingDedupeKeys.has(dedupeKey) ||
            existingDedupeKeys.has(semanticKey) ||
            existingTitleDateKeys.has(titleDateKey) ||
            seenBatchDedupe.has(dedupeKey) ||
            seenBatchDedupe.has(semanticKey) ||
            seenBatchTitleDate.has(titleDateKey)
          ) {
            continue;
          }

          seenBatchDedupe.add(dedupeKey);
          seenBatchDedupe.add(semanticKey);
          seenBatchTitleDate.add(titleDateKey);

          newTasks.push({
            id: createId('task'),
            title: taskTitle,
            domain: item.subject.domain,
            subjectId: item.subject.id,
            status: 'todo',
            priority: step.priority,
            dueDate,
            estimatedMinutes: step.estimatedMinutes,
            tags: ['#on-ngat-quang', `#${subjectCode.toLowerCase()}`],
            dedupeKey: semanticKey,
            createdAt: today,
          });
        }
      }

      if (newTasks.length > 0) {
        setData((prev) => {
          const prevKeys = new Set<string>();
          const prevTitleDates = new Set<string>();
          for (const t of prev.tasks) {
            if (t.dedupeKey) prevKeys.add(t.dedupeKey.toLowerCase());
            prevTitleDates.add(`${t.title.trim().toLowerCase()}__${t.dueDate || ''}`);
          }
          const uniqueToInsert = newTasks.filter((t) => {
            const dk = (t.dedupeKey || '').toLowerCase();
            const td = `${t.title.trim().toLowerCase()}__${t.dueDate || ''}`;
            return (!dk || !prevKeys.has(dk)) && !prevTitleDates.has(td);
          });
          if (uniqueToInsert.length === 0) return prev;
          return {
            ...prev,
            updatedAt: new Date().toISOString(),
            tasks: [...uniqueToInsert, ...prev.tasks],
          };
        });
      }

      return newTasks.length;
    },
    [data.tasks]
  );

  // Closed-loop Deep Research -> Auto-save SM-2 Flashcards + Quiz
  const handleSaveStudyPackFromResearch = useCallback(
    (payload: SaveResearchStudyPackPayload): DeepResearchGeneratedPackMeta => {
      const today = getTodayDateStr();
      const { pack, domain, subjectName, topic } = payload;

      const deckId = createId('deck');
      const deckTitle = (pack.deckTitle || `Nghiên cứu · ${topic}`).trim().slice(0, 96);
      const existingFrontSet = new Set(
        data.cards.map((c) => c.front.trim().toLowerCase())
      );
      const seenBatch = new Set<string>();
      const newCards: Flashcard[] = [];

      for (const draft of pack.flashcards || []) {
        const front = (draft.front || '').trim();
        const back = (draft.back || '').trim();
        if (!front || !back) continue;
        const norm = front.toLowerCase();
        if (existingFrontSet.has(norm) || seenBatch.has(norm)) continue;
        seenBatch.add(norm);
        const rawTags = Array.isArray(draft.tags) ? draft.tags : [];
        const normalizedTags = Array.from(
          new Set([
            '#nghien-cuu-sau',
            ...rawTags
              .map((t) => t.trim())
              .filter(Boolean)
              .map((t) => (t.startsWith('#') ? t : `#${t}`)),
          ])
        );
        newCards.push({
          id: createId('card'),
          deckId,
          front,
          back,
          example: (draft.example || '').trim() || undefined,
          tags: normalizedTags,
          interval: 0,
          easeFactor: 2.5,
          repetitions: 0,
          lapses: 0,
          nextReview: today,
        });
      }

      const matchedSubject = subjects.find(
        (s) =>
          subjectName.toLowerCase().includes(s.code.toLowerCase()) ||
          subjectName.toLowerCase().includes(s.name.toLowerCase())
      );

      const newDeck: FlashcardDeck | null =
        newCards.length > 0
          ? {
              id: deckId,
              title: deckTitle,
              description:
                (pack.deckDescription || '').trim() ||
                `Thẻ nhớ SM-2 chắt lọc từ báo cáo Deep Research (${subjectName}).`,
              domain,
              isLanguageDeck: domain === 'language',
              speechLang: domain === 'language' ? 'en-US' : 'vi-VN',
              subjectId: matchedSubject?.id,
              createdAt: today,
            }
          : null;

      const quizId = createId('quiz');
      const quizQuestions = (pack.quizQuestions || []).map((q) => ({
        id: createId('qq'),
        type: 'single' as const,
        question: q.prompt,
        options: q.options,
        correctIndex: q.correctIndex,
        explanation: q.explanation,
      }));

      const newQuiz: Quiz | null =
        quizQuestions.length > 0
          ? {
              id: quizId,
              title: (pack.quizTitle || `Quiz · ${topic}`).trim().slice(0, 100),
              domain,
              subjectId: matchedSubject?.id,
              timeLimitMinutes: Math.max(5, quizQuestions.length * 2),
              questions: quizQuestions,
              attempts: [],
              createdAt: today,
            }
          : null;

      setData((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        decks: newDeck ? [newDeck, ...prev.decks] : prev.decks,
        cards: newCards.length > 0 ? [...newCards, ...prev.cards] : prev.cards,
        quizzes: newQuiz ? [newQuiz, ...prev.quizzes] : prev.quizzes,
      }));

      showToast(
        `Đã lưu ${newCards.length} thẻ SM-2 và ${quizQuestions.length} câu Quiz từ báo cáo Deep Research`,
        newDeck
          ? {
              label: 'Mở Thẻ SM-2 →',
              onClick: () => {
                setFlashcardInitialDeckId(newDeck.id);
                setActiveTab('flashcards');
              },
            }
          : newQuiz
            ? {
                label: 'Làm Quiz →',
                onClick: () => {
                  setAutoStartQuizId(newQuiz.id);
                  setActiveTab('quiz');
                },
              }
            : undefined
      );

      return {
        deckId: newDeck?.id,
        quizId: newQuiz?.id,
        cardsCount: newCards.length,
        quizCount: quizQuestions.length,
      };
    },
    [data.cards, subjects, showToast]
  );

  // Closed-loop Voice Practice -> Mistake Bank + Scenario-specific SM-2 Flashcard Deck (deduplicated)
  const handleSaveVoiceImprovementToStudy = useCallback(
    (payload: VoiceImprovementSavePayload): { saved: boolean; duplicate: boolean } => {
      const cleanSaid = payload.said.trim();
      const cleanBetter = payload.better.trim();
      const cleanWhy = (payload.why || '').trim();
      if (!cleanSaid || !cleanBetter) {
        return { saved: false, duplicate: false };
      }

      const normSaid = cleanSaid.toLowerCase();
      const normBetter = cleanBetter.toLowerCase();

      const alreadyInMistakes = data.mistakes.some((m) => {
        const mSaid = (m.userWrongAnswer || m.prompt.replace(/^Sửa câu luyện nói:\s*/i, ''))
          .trim()
          .toLowerCase();
        const mBetter = m.correctAnswer.trim().toLowerCase();
        return mSaid === normSaid && mBetter === normBetter;
      });
      const alreadyInCards = data.cards.some((c) => {
        const cFront = c.front.replace(/^Sửa câu luyện nói:\s*/i, '').trim().toLowerCase();
        const cBack = c.back.trim().toLowerCase();
        return cFront === normSaid && cBack === normBetter;
      });

      if (alreadyInMistakes && alreadyInCards) {
        return { saved: false, duplicate: true };
      }

      const today = getTodayDateStr();
      const targetDeckTitle = `Luyện nói · ${payload.scenarioShortTitle}`;
      const existingDeck = data.decks.find(
        (d) => d.title.trim().toLowerCase() === targetDeckTitle.toLowerCase()
      );
      const targetDeckId = existingDeck ? existingDeck.id : createId('deck');
      const isEngScenario = payload.scenario === 'eng101_speaking';

      const newDeck: FlashcardDeck | null = existingDeck
        ? null
        : {
            id: targetDeckId,
            title: targetDeckTitle,
            description: `Các mẫu câu sửa tự nhiên và lỗi diễn đạt từ kịch bản ${payload.scenarioTitle}.`,
            domain: payload.domain,
            isLanguageDeck: isEngScenario,
            speechLang: isEngScenario ? 'en-US' : 'vi-VN',
            createdAt: today,
          };

      const cardId = createId('card');
      const newCard: Flashcard | null = alreadyInCards
        ? null
        : {
            id: cardId,
            deckId: targetDeckId,
            front: `Sửa câu luyện nói: ${cleanSaid}`,
            back: cleanBetter,
            example: cleanWhy || undefined,
            tags: ['#luyen-noi', '#sua-cau', `#${payload.scenario}`],
            interval: 0,
            easeFactor: 2.5,
            repetitions: 0,
            lapses: 0,
            nextReview: today,
          };

      const newMistake: MistakeItem | null = alreadyInMistakes
        ? null
        : {
            id: createId('mis'),
            source: 'flashcard',
            sourceId: cardId,
            sourceTitle: `${targetDeckTitle}${payload.topic ? ` (${payload.topic})` : ''}`,
            domain: payload.domain,
            prompt: `Sửa câu luyện nói: ${cleanSaid}`,
            userWrongAnswer: cleanSaid,
            correctAnswer: cleanBetter,
            explanation: cleanWhy || undefined,
            lapseCount: 1,
            createdAt: today,
            resolved: false,
          };

      setData((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        decks: newDeck ? [newDeck, ...prev.decks] : prev.decks,
        cards: newCard ? [newCard, ...prev.cards] : prev.cards,
        mistakes: newMistake ? [newMistake, ...prev.mistakes] : prev.mistakes,
      }));

      showToast(`Đã lưu vào Sổ lỗi sai & bộ thẻ "${targetDeckTitle}"`, {
        label: 'Mở bộ thẻ →',
        onClick: () => {
          setFlashcardInitialDeckId(targetDeckId);
          setActiveTab('flashcards');
        },
      });

      return { saved: true, duplicate: false };
    },
    [data.cards, data.decks, data.mistakes, showToast]
  );

  const handleStartFocus25 = useCallback(() => {
    resumeAudioContext();
    setPomodoro((prev) =>
      prev.isRunning && prev.phase === 'focus'
        ? prev
        : {
            ...prev,
            phase: 'focus',
            autoCyclePresetId: '25-5',
            focusMinutes: 25,
            shortBreakMinutes: 5,
            longBreakMinutes: 15,
            sessionsPerCycle: 4,
            totalPhaseSeconds: 25 * 60,
            secondsLeft: 25 * 60,
            elapsedSeconds: 0,
            distractionCount: 0,
            isRunning: true,
            pendingTransition: null,
          }
    );
    setActiveTab('focus');
  }, []);

  const handleDownloadBackup = useCallback(async () => {
    try {
      const { exportScholarOSBackupAsync } = await import('./utils/backupStorage');
      const result = await exportScholarOSBackupAsync(data, { mode: 'quick' });
      showToast(`Đã tải tệp sao lưu ${result.fileName} (đã ẩn API key & mã PIN)`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể xuất tệp sao lưu lúc này.');
    }
  }, [data, showToast]);

  const handleToggleTaskDone = useCallback((taskId: string) => {
    const existing = tasksRef.current.find((t) => t.id === taskId);
    if (existing && existing.status !== 'done') {
      playSuccessChime();
    } else {
      playSoftTap();
    }
    setData((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      tasks: prev.tasks.map((t) =>
        t.id === taskId ? { ...t, status: t.status === 'done' ? 'todo' : 'done' } : t
      ),
    }));
  }, []);

  const handleSaveScratchpadToNote = useCallback(() => {
    if (!data.scratchpad.trim()) return;
    const today = getTodayDateStr();
    const newNote: Note = {
      id: createId('note'),
      title: `Ghi chép từ phiên tập trung (${today})`,
      domain: pomodoro.domain,
      tags: ['giấy-nháp', 'pomodoro'],
      content: `# Ghi chép nhanh trong phiên Pomodoro\n\n${data.scratchpad}\n`,
      pinned: false,
      createdAt: today,
      updatedAt: today,
    };
    handleSaveNote(newNote, false);
    setData((prev) => ({ ...prev, scratchpad: '' }));
    showToast(`${displayCompanion} đã cất giấy nháp thành ghi chú mới trong Sổ tay rồi nhé ✨`);
  }, [data.scratchpad, pomodoro.domain, handleSaveNote, displayCompanion, showToast]);

  const dueCount = useMemo(
    () => data.cards.filter((c) => isCardDue(c)).length,
    [data.cards]
  );

  const unresolvedMistakesCount = useMemo(
    () => data.mistakes.filter((m) => !m.resolved).length,
    [data.mistakes]
  );

  const activeNavInfo = NAV_ITEMS.find((n) => n.id === activeTab) || NAV_ITEMS[0];

  const handleNavigateTab = useCallback((tab: ActiveTab) => {
    playSoftTap();
    if (tab === 'subjects') {
      // Reset SubjectsView internal selectedSubjectId back to null so clicking "Môn học"
      // from Sidebar or Mobile Nav always returns immediately to the all-subjects grid.
      setSubjectLessonTarget(null);
      setSubjectsResetKey((k) => k + 1);
      setSubjectContext(null);
    }
    setActiveTab(tab);
    mainScrollRef.current?.scrollTo({ top: 0, behavior: 'auto' });
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  const handleJumpToSubjectLesson = useCallback((target: MistakeLessonTarget) => {
    playSoftTap();
    setSubjectLessonTarget({
      subjectId: target.subjectId,
      subjectCode: target.subjectCode,
      lessonId: target.lessonId,
      requestKey: Date.now(),
    });
    setActiveTab('subjects');
    mainScrollRef.current?.scrollTo({ top: 0, behavior: 'auto' });
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  useEffect(() => {
    mainScrollRef.current?.scrollTo({ top: 0, behavior: 'auto' });
    if (activeTab === 'tutor' && typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [activeTab]);

  const jumpToMistakeBank = useCallback(() => {
    setQuizInitialSubTab('mistakes');
    handleNavigateTab('quiz');
  }, [handleNavigateTab]);

  // Context-Aware detection across ScholarOS tabs
  const detectedContext = useMemo<TutorContextInfo | null>(() => {
    if (activeTab === 'notes') {
      const note = data.notes.find((n) => n.id === selectedNoteId) || data.notes[0];
      if (!note) return null;
      return {
        id: `note-${note.id}`,
        kind: 'note',
        label: `Sổ tay · ${note.title}`,
        title: note.title,
        content: note.content.slice(0, 3500),
        domain: note.domain,
      };
    }
    if (activeTab === 'subjects') {
      return subjectContext;
    }
    if (activeTab === 'library') {
      return libraryContext;
    }
    if (activeTab === 'flashcards') {
      return flashcardContext;
    }
    if (activeTab === 'quiz') {
      return quizContext;
    }
    if (activeTab === 'today') {
      const openTasks = data.tasks.filter((t) => t.status !== 'done').slice(0, 4);
      const dueCardsCount = data.cards.filter((c) => isCardDue(c)).length;
      return {
        id: `today-${getTodayDateStr()}`,
        kind: 'today',
        label: 'Trang Hôm nay · Ưu tiên học tập',
        title: 'Ưu tiên học hôm nay',
        content: `Số thẻ SM-2 đến hạn: ${dueCardsCount}\nNhiệm vụ ưu tiên:\n${
          openTasks.length
            ? openTasks.map((t) => `- [${t.domain}] ${t.title}`).join('\n')
            : '- Đã hoàn thành hết đầu việc hôm nay'
        }`,
        domain: 'it',
      };
    }
    if (activeTab === 'focus') {
      return {
        id: `focus-${pomodoro.domain}`,
        kind: 'today',
        label: `Pomodoro (${pomodoro.domain.toUpperCase()})`,
        title: pomodoro.sessionNote || 'Phiên tập trung Pomodoro',
        content: `Anh đang ở phiên Pomodoro (${pomodoro.phase}) cho lĩnh vực ${pomodoro.domain}. Mục tiêu phiên: ${
          pomodoro.sessionNote || 'Tập trung học sâu'
        }`,
        domain: pomodoro.domain,
      };
    }
    if (activeTab === 'planner') {
      const activeGoals = data.goals.slice(0, 2);
      const pendingTasks = data.tasks.filter((t) => t.status !== 'done').slice(0, 4);
      if (activeGoals.length === 0 && pendingTasks.length === 0) return null;
      return {
        id: 'planner-overview',
        kind: 'today',
        label: 'Kế hoạch & Lộ trình học',
        title: activeGoals[0]?.title || 'Lộ trình học tập',
        content: `Mục tiêu chính:\n${activeGoals.map((g) => `- ${g.title} (hạn ${g.deadline})`).join('\n')}\nNhiệm vụ mở:\n${pendingTasks
          .map((t) => `- ${t.title}`)
          .join('\n')}`,
        domain: activeGoals[0]?.domain || 'it',
      };
    }
    return null;
  }, [
    activeTab,
    data.notes,
    data.tasks,
    data.cards,
    data.goals,
    selectedNoteId,
    subjectContext,
    libraryContext,
    flashcardContext,
    quizContext,
    pomodoro.domain,
    pomodoro.phase,
    pomodoro.sessionNote,
  ]);

  const contextDismissed = Boolean(detectedContext && dismissedContextId === detectedContext.id);

  const handleCreateNewThread = useCallback(
    (domain: ChatSubjectFilter = 'it') => {
      const created = createNewChatThread(domain);
      setChatThreads((prev) => [
        created,
        ...prev.filter(
          (t) =>
            t.messages.length > 0 ||
            (!t.title.startsWith('Cuộc trò chuyện mới') && !t.title.startsWith('Góc hỏi đáp'))
        ),
      ]);
      setActiveThreadId(created.id);
      setTutorError(null);
      return created;
    },
    []
  );

  const handleRenameThread = useCallback((threadId: string, newTitle: string) => {
    setChatThreads((prev) =>
      prev.map((t) =>
        t.id === threadId ? { ...t, title: newTitle, updatedAt: new Date().toISOString() } : t
      )
    );
  }, []);

  const handleChangeThreadDomain = useCallback((threadId: string, domain: ChatSubjectFilter) => {
    setChatThreads((prev) =>
      prev.map((t) =>
        t.id === threadId ? { ...t, domain, updatedAt: new Date().toISOString() } : t
      )
    );
  }, []);

  const handleDeleteThread = useCallback(
    (threadId: string) => {
      markChatThreadDeleted(threadId);
      deleteTutorOverlayThread(threadId);
      setChatThreads((prev) => {
        const remaining = prev.filter((t) => t.id !== threadId);
        if (remaining.length === 0) {
          const fresh = createNewChatThread('it');
          setActiveThreadId(fresh.id);
          return [fresh];
        }
        if (activeThreadId === threadId) {
          setActiveThreadId(remaining[0].id);
        }
        return remaining;
      });
    },
    [activeThreadId]
  );

  const handleAddTutorMemory = useCallback((text: string) => {
    const clean = text.trim();
    if (!clean) return;
    setTutorMemories((prev) => [createTutorMemoryItem(clean), ...prev]);
  }, []);

  const handleUpdateTutorMemory = useCallback((id: string, text: string) => {
    const clean = text.trim();
    if (!clean) return;
    setTutorMemories((prev) => prev.map((m) => (m.id === id ? { ...m, text: clean } : m)));
  }, []);

  const handleDeleteTutorMemory = useCallback((id: string) => {
    setTutorMemories((prev) => prev.filter((m) => m.id !== id));
  }, []);

  const sendMessageToThread = useCallback(
    async ({
      targetThread,
      text,
      attachment,
      contextInfo,
    }: {
      targetThread?: ChatThread;
      text: string;
      attachment?: ChatAttachment;
      contextInfo?: TutorContextInfo | null;
    }) => {
      // A thread created by this click is not in the current render's chatThreads yet.
      const thread = targetThread ?? activeThread;
      if (!thread || tutorSending) return;

      const nowIso = new Date().toISOString();
      const timeLabel = new Date().toLocaleTimeString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
      });

      const isImageAttachment = Boolean(
        attachment && (attachment.kind === 'image' || attachment.mimeType.startsWith('image/'))
      );

      const userMsg: ChatThreadMessage = {
        id: createId('msg'),
        role: 'user',
        content: text,
        timestamp: timeLabel,
        createdAt: nowIso,
        contextLabel: contextInfo?.label,
        attachmentName: attachment?.name,
        attachmentMimeType: attachment?.mimeType,
        attachmentPreviewUrl:
          attachment && isImageAttachment && attachment.data
            ? `data:${attachment.mimeType};base64,${attachment.data}`
            : undefined,
      };

      const isDefaultTitle =
        thread.messages.length === 0 &&
        (thread.title.startsWith('Cuộc trò chuyện mới') ||
          thread.title.startsWith('Góc hỏi đáp'));

      const priorHistory = thread.messages.slice(-8).map((m) => ({
        role: m.role,
        content: m.content,
      }));

      setChatThreads((prev) =>
        prev.map((t) =>
          t.id === thread.id
            ? {
                ...t,
                title: isDefaultTitle ? deriveThreadTitleFromPrompt(text) : t.title,
                updatedAt: nowIso,
                messages: [...t.messages, userMsg],
              }
            : t
        )
      );

      setTutorSending(true);
      setTutorError(null);
      playSendWhoosh();

      try {
        const res = await askAITutor({
          action: 'chat',
          message: text,
          noteTitle: contextInfo?.title || '',
          noteContent: contextInfo?.content || '',
          history: priorHistory,
          longTermMemory: tutorMemories.map((m) => m.text),
          userName: displayUser,
          companionName: displayCompanion,
          model: data.settings.aiModel || DEFAULT_GEMINI_MODEL,
          hintMode: tutorHintMode,
          attachments: attachment
            ? [
                {
                  mimeType: attachment.mimeType,
                  data: attachment.data,
                  fileName: attachment.name,
                  textContent: attachment.textContent,
                },
              ]
            : undefined,
        });

        const replyTime = new Date().toLocaleTimeString('vi-VN', {
          hour: '2-digit',
          minute: '2-digit',
        });

        const reply = res.reply || res.text;
        if (typeof reply !== 'string' || !reply.trim()) {
          throw new Error('Gia sư chưa trả về nội dung. Anh thử gửi lại nhé.');
        }
        const assistantMsg: ChatThreadMessage = {
          id: createId('msg'),
          role: 'assistant',
          content: reply,
          timestamp: replyTime,
          createdAt: new Date().toISOString(),
          usedModel: res.usedModel,
          fallbackUsed: res.fallbackUsed,
          fallbackReason: res.fallbackReason,
          fallbackNotice: res.fallbackNotice,
        };

        setChatThreads((prev) =>
          prev.map((t) =>
            t.id === thread.id
              ? {
                  ...t,
                  updatedAt: new Date().toISOString(),
                  messages: [...t.messages, assistantMsg],
                }
              : t
          )
        );
        playReceiveChime();
        if (
          (!drawerOpenRef.current && activeTabRef.current !== 'tutor') ||
          activeThreadIdRef.current !== thread.id
        ) {
          showToast(`${displayCompanion} đã trả lời xong ✨`, {
            label: 'Xem ngay',
            onClick: () => {
              setActiveThreadId(thread.id);
              setDrawerOpen(true);
            },
          });
        }
      } catch (err) {
        setTutorError(
          err instanceof Error
            ? err.message
            : `${displayCompanion} chưa kết nối được AI lúc này, ${displayUser.toLowerCase()} thử gửi lại nhé.`
        );
      } finally {
        setTutorSending(false);
      }
    },
    [activeThread, data.settings.aiModel, displayCompanion, displayUser, tutorHintMode, tutorMemories, tutorSending]
  );

  // Listen for 1-click "Nhờ Em giải thích ✨" from any CodeBlock in MarkdownRenderer
  const sendMessageRef = useRef(sendMessageToThread);
  sendMessageRef.current = sendMessageToThread;
  const createThreadRef = useRef(handleCreateNewThread);
  createThreadRef.current = handleCreateNewThread;

  useEffect(() => {
    const handleExplainCodeEvent = (e: Event) => {
      const custom = e as CustomEvent<{ code?: string; language?: string }>;
      const code = custom.detail?.code?.trim();
      const language = custom.detail?.language || 'code';
      if (!code) return;

      const newThread = createThreadRef.current('it');
      setDrawerOpen(true);

      const prompt = `Nhờ ${displayCompanion.toLowerCase()} giải thích rõ cơ chế hoạt động, chỉ ra lỗi tiềm ẩn (nếu có) và gợi ý cách tối ưu đoạn mã ${language} này giúp ${displayUser.toLowerCase()} nhé ✨\n\n\`\`\`${language}\n${code}\n\`\`\``;
      const codeContext: TutorContextInfo = {
        id: `code-${Date.now()}`,
        kind: 'code',
        label: `Code Block (${language})`,
        title: `Đoạn mã ${language}`,
        content: `\`\`\`${language}\n${code}\n\`\`\``,
        domain: 'it',
      };

      void sendMessageRef.current({
        targetThread: newThread,
        text: prompt,
        contextInfo: codeContext,
      });
    };

    window.addEventListener('scholaros:explain-code', handleExplainCodeEvent);
    return () => window.removeEventListener('scholaros:explain-code', handleExplainCodeEvent);
  }, [displayCompanion, displayUser]);

  const [requestedFocusAiTrackId, setRequestedFocusAiTrackId] = useState<string | null>(null);
  const [requestedFocusMethodId, setRequestedFocusMethodId] = useState<StudyMethodId | null>(null);

  useEffect(() => {
    const handleOpenFocusMusic = (ev: Event) => {
      const customEv = ev as CustomEvent<{ trackId?: string }>;
      setDrawerOpen(false);
      setActiveTab('focus');
      if (customEv.detail?.trackId) {
        setRequestedFocusAiTrackId(customEv.detail.trackId);
      } else {
        setRequestedFocusAiTrackId('__open__');
      }
    };
    window.addEventListener('scholaros:open-focus-music', handleOpenFocusMusic);
    return () => window.removeEventListener('scholaros:open-focus-music', handleOpenFocusMusic);
  }, []);

  // Track background streaming Tutor replies across drawer close, tab switches, and thread switches.
  useEffect(() => {
    const syncStreams = () => setBgTutorStreams(getActiveTutorStreams());
    syncStreams();
    const unsubState = subscribeTutorStreams(syncStreams);
    const unsubDone = subscribeTutorStreamCompletions((event) => {
      if (event.status === 'done') {
        playReceiveChime();
        const isViewingSameThread =
          (drawerOpenRef.current || activeTabRef.current === 'tutor') &&
          activeThreadIdRef.current === event.threadId;
        if (!isViewingSameThread) {
          showToast(`${event.companionName} đã trả lời xong ✨`, {
            label: 'Xem ngay',
            onClick: () => {
              setActiveThreadId(event.threadId);
              if (activeTabRef.current !== 'tutor') setDrawerOpen(true);
            },
          });
        }
      } else if (event.status === 'error') {
        const isViewingSameThread =
          (drawerOpenRef.current || activeTabRef.current === 'tutor') &&
          activeThreadIdRef.current === event.threadId;
        if (!isViewingSameThread) {
          showToast(`${event.companionName} chưa trả lời được — bấm để thử lại`, {
            label: 'Mở xem',
            onClick: () => {
              setActiveThreadId(event.threadId);
              if (activeTabRef.current !== 'tutor') setDrawerOpen(true);
            },
          });
        }
      }
    });
    return () => {
      unsubState();
      unsubDone();
    };
  }, [showToast]);

  const handleQuickAskToday = useCallback(
    (prompt: string) => {
      const clean = prompt.trim();
      if (!clean) return;
      const targetThread = handleCreateNewThread('it');
      setActiveTab('tutor');
      void sendMessageToThread({
        targetThread,
        text: clean,
        contextInfo: null,
      });
    },
    [handleCreateNewThread, sendMessageToThread]
  );

  const handleSaveReplyToNote = useCallback(
    (replyContent: string, userQuestion?: string, domain: DomainId = 'it') => {
      const today = getTodayDateStr();
      const title = deriveNoteTitleFromReply(replyContent, userQuestion);
      const body = userQuestion
        ? `# ${title}\n\n> **Câu hỏi của ${displayUser}:** ${userQuestion}\n\n${replyContent}\n`
        : `# ${title}\n\n${replyContent}\n`;
      const newNote: Note = {
        id: createId('note'),
        title,
        domain,
        tags: ['hỏi-em', 'gia-sư-ai'],
        content: body,
        pinned: false,
        nextReviewDate: addDaysToDateStr(today, 3),
        reviewIntervalDays: 3,
        createdAt: today,
        updatedAt: today,
      };
      handleSaveNote(newNote, false);
      showToast(
        `${displayCompanion} đã lưu “${title}” vào Sổ tay Tri thức và hẹn đọc lại sau 3 ngày rồi nhé 📝✨`
      );
    },
    [displayCompanion, displayUser, handleSaveNote, showToast]
  );

  const handleCreateFlashcardFromReply = useCallback(
    (replyContent: string, userQuestion?: string, domain: DomainId = 'it') => {
      const draft = deriveFlashcardDraftFromPair(replyContent, userQuestion);
      setQuickCardDraft({
        open: true,
        front: draft.front,
        back: draft.back,
        example: draft.example,
        domain,
      });
    },
    []
  );

  const handleAddExam = useCallback((exam: ExamCountdown) => {
    setExams((prev) => [exam, ...prev]);
  }, []);

  const handleUpdateExam = useCallback((updatedExam: ExamCountdown) => {
    setExams((prev) => prev.map((ex) => (ex.id === updatedExam.id ? updatedExam : ex)));
  }, []);

  const handleResetDefaultExams = useCallback(() => {
    setExams(resetExamsToFinal5Defaults());
    showToast(`${displayCompanion} đã đồng bộ lại đúng 5 môn thi cuối kì chuẩn rồi nhé 📅`);
  }, [displayCompanion, showToast]);

  const handleDeleteExam = useCallback((examId: string) => {
    setExams((prev) => prev.filter((ex) => ex.id !== examId));
  }, []);

  const handleSendWhiteboardToTutor = useCallback(
    (attachment: ChatAttachment) => {
      setPendingDrawerAttachment(attachment);
      setPendingDrawerPrompt(
        `Em xem hình nháp toán ${displayUser.toLowerCase()} vừa vẽ và hướng dẫn ${displayUser.toLowerCase()} giải chi tiết từng bước nhé ✨`
      );
      setDrawerOpen(true);
    },
    [displayUser]
  );

  const handleStartRegionCapture = useCallback(
    (dest: RegionCaptureDestination = 'tutor') => {
      setRegionCaptureDefaultDest(dest);
      setRegionCaptureHideDrawer(false);
      setRegionCaptureActive(true);
    },
    []
  );

  const handleRegionCaptured = useCallback(
    (payload: RegionCapturePayload, destination: RegionCaptureDestination) => {
      setRegionCaptureActive(false);
      setRegionCaptureHideDrawer(false);
      void saveRegionCaptureRecord({ ...payload, destination });
      if (destination === 'math3d') {
        setDrawerOpen(false);
        setPendingMath3DProblemCapture(payload);
        handleNavigateTab('studio3d');
        showToast('Khoanh vùng 3D: Gemini 4 Vision đang đọc đề dựng hình 🧊');
        return;
      }
      if (activeTab === 'tutor') {
        setPendingTutorRegion(payload);
      } else {
        setPendingDrawerRegion(payload);
        setDrawerOpen(true);
      }
      showToast('Đã khoanh vùng — nhập câu hỏi của anh rồi bấm Gửi ✨');
    },
    [activeTab, handleNavigateTab, showToast]
  );

  useEffect(() => {
    if (activeTab !== 'capture' && activeTab !== 'studio3d') {
      lastStudyTabRef.current = activeTab;
    }
  }, [activeTab]);

  const handleConvertRegionTo3D = useCallback(
    (payload: RegionCapturePayload) => {
      setDrawerOpen(false);
      setPendingMath3DProblemCapture(payload);
      handleNavigateTab('studio3d');
    },
    [handleNavigateTab]
  );

  const handleOpenMath3DStudio = useCallback(
    (initialPrompt?: string, initialScene?: Math3DSceneSpec | null) => {
      setDrawerOpen(false);
      setMath3DInitialPrompt(initialPrompt);
      setMath3DInitialScene(initialScene || null);
      handleNavigateTab('studio3d');
    },
    [handleNavigateTab]
  );

  const handleInsertMath3DToTutor = useCallback(
    (scene: Math3DSceneSpec) => {
      if (!activeThread) return;
      const nowIso = nextMonotonicIso();
      const timeLabel = new Date().toLocaleTimeString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
      });
      const msg: ChatThreadMessage = {
        id: createId('m3dmsg'),
        role: 'assistant',
        content: `Mô hình Toán 3D: ${scene.title}`,
        timestamp: timeLabel,
        createdAt: nowIso,
        usedModel: (scene.usedModel as GeminiModelId | undefined) || 'gemini-4-neon',
        mediaKind: 'math3d',
        math3dData: scene,
      };
      updateTutorOverlayThread(activeThread.id, (prev) => [...prev, msg], true);
      if (activeTab !== 'tutor') {
        setDrawerOpen(true);
      }
    },
    [activeThread, activeTab]
  );

  const handleCapture3DSnapshotToTutor = useCallback(
    (snapshot: { imageDataUrl: string; title: string; summaryText: string }) => {
      const base64 = snapshot.imageDataUrl.includes(',')
        ? snapshot.imageDataUrl.split(',')[1] || ''
        : '';
      const payload: RegionCapturePayload = {
        id: createId('reg3d'),
        imageDataUrl: snapshot.imageDataUrl,
        base64,
        mimeType: 'image/png',
        sizeBytes: Math.round((base64.length * 3) / 4),
        width: 800,
        height: 450,
        extractedText: snapshot.summaryText,
        sourceLabel: `Mô hình 3D · ${snapshot.title}`,
        capturedAt: new Date().toISOString(),
      };
      if (activeTab === 'tutor') {
        setPendingTutorRegion(payload);
      } else {
        setPendingDrawerRegion(payload);
        setDrawerOpen(true);
      }
    },
    [activeTab]
  );

  const handleUpsertSubject = useCallback(
    (subj: SubjectItem) => {
      setSubjects((prev) => {
        const exists = prev.some((s) => s.id === subj.id);
        return exists ? prev.map((s) => (s.id === subj.id ? subj : s)) : [subj, ...prev];
      });
      showToast(`${displayCompanion} đã lưu môn “${subj.name}” cho ${displayUser.toLowerCase()} rồi nhé 📚✨`);
    },
    [displayCompanion, displayUser, showToast]
  );

  const handleDeleteSubject = useCallback(
    (subjectId: string) => {
      setSubjects((prev) => prev.filter((s) => s.id !== subjectId));
      showToast(`${displayCompanion} đã xóa môn học khỏi danh sách rồi nhé.`);
    },
    [displayCompanion, showToast]
  );

  const handleToggleCurriculumLesson = useCallback((lessonId: string) => {
    setCompletedCurriculumIds((prev) => {
      const wasDone = prev.includes(lessonId);
      recordCurriculumLessonDate(lessonId, !wasDone, getTodayDateStr());
      return wasDone ? prev.filter((id) => id !== lessonId) : [...prev, lessonId];
    });
    window.setTimeout(() => emitLearningProgressSynced(), 0);
  }, []);

  const handleAskTutorAboutSubject = useCallback(
    (subject: SubjectItem, prompt: string, lessonContext?: LessonTutorContextPayload) => {
      if (tutorSending) {
        setDrawerOpen(true);
        setTutorError('Em đang trả lời câu trước. Anh chờ một chút rồi bấm hỏi lại nhé.');
        return;
      }
      const targetThread = handleCreateNewThread(subject.domain);
      const cleanLessonTitle = lessonContext?.lessonTitle?.trim();
      const cleanLessonSummary = lessonContext?.lessonSummary?.trim();
      const cleanLessonContent = lessonContext?.lessonContent?.trim();

      const ctx: TutorContextInfo = cleanLessonTitle
        ? {
            id: `lesson-${subject.id}-${lessonContext?.lessonId || cleanLessonTitle}`,
            kind: 'subject',
            label: `${subject.code} · ${cleanLessonTitle}`,
            title: `${subject.code} · ${cleanLessonTitle}`,
            content: [
              `Môn học: ${subject.name} (${subject.code})`,
              lessonContext?.chapterTitle ? `Chương: ${lessonContext.chapterTitle}` : '',
              `Bài học: ${cleanLessonTitle}`,
              cleanLessonSummary ? `Tóm tắt bài học:\n${cleanLessonSummary}` : '',
              cleanLessonContent ? `Nội dung trọng tâm:\n${cleanLessonContent.slice(0, 2600)}` : '',
            ]
              .filter(Boolean)
              .join('\n\n'),
            domain: subject.domain,
          }
        : {
            id: `subj-${subject.id}`,
            kind: 'subject',
            label: `${subject.code} · ${subject.name}`,
            title: `${subject.name} (${subject.code})`,
            content: `${subject.instructorOrDesc}\n\n${subject.cheatSheetMarkdown.slice(0, 3000)}`,
            domain: subject.domain,
          };

      setSubjectContext(ctx);
      setDismissedContextId(null);
      setDrawerOpen(true);
      void sendMessageToThread({
        targetThread,
        text: prompt,
        contextInfo: ctx,
      });
    },
    [handleCreateNewThread, sendMessageToThread, tutorSending]
  );

  // Fullscreen Focus Mode renders cleanly without navigation chrome
  if (focusFullscreen && activeTab === 'focus') {
    return (
      <>
        <div
          ref={appShellRef}
          data-profile-hydrated={profileHydrated ? 'true' : 'false'}
          data-chat-hydrated={chatHydrated ? 'true' : 'false'}
          data-media-sync-settled={
            mediaSyncStatus.state === 'clean' && mediaSyncStatus.cleaningCount === 0
              ? 'true'
              : 'false'
          }
          className="min-h-screen bg-[#F7F6F2] dark:bg-[#121211] text-[#1C1917] dark:text-[#F2EFE9]"
        >
        <Suspense fallback={<ViewLoadingFallback />}>
          <FocusModeView
            pomodoro={pomodoro}
            settings={data.settings}
            sessions={data.sessions}
            tasks={data.tasks}
            subjects={subjects}
            scratchpad={data.scratchpad}
            completedLessonsCount={completedCurriculumIds.length}
            isFullscreen
            requestedAiTrackId={requestedFocusAiTrackId}
            onClearRequestedAiTrack={() => setRequestedFocusAiTrackId(null)}
            initialMethodId={requestedFocusMethodId}
            onConsumeInitialMethodId={() => setRequestedFocusMethodId(null)}
            onSaveNote={handleSaveNote}
            onQuickAskTutor={handleQuickAskToday}
            onNavigate={handleNavigateTab}
            onToggleFullscreen={() => setFocusFullscreen(false)}
            onUpdatePomodoro={(patch) => setPomodoro((p) => ({ ...p, ...patch }))}
            onSwitchPhase={handleSwitchPhase}
            onSelectFocusPreset={handleSelectFocusPreset}
            onToggleAutoCycle={handleToggleAutoCycle}
            onSelectAutoCyclePreset={handleSelectAutoCyclePreset}
            onTransitionPrimaryAction={handleTransitionPrimaryAction}
            onTransitionSecondaryAction={handleTransitionSecondaryAction}
            onTransitionStop={handleTransitionStop}
            onAddFiveMinutes={handleAddFiveMinutes}
            onCompleteFlowSession={handleCompleteFlowSession}
            onResetTimer={handleResetTimer}
            onResetCycle={handleResetCycle}
            onIncrementDistraction={handleIncrementDistraction}
            onResetDistraction={handleResetDistraction}
            onMarkTaskDone={handleMarkFocusTaskDone}
            onDismissLastCompleted={handleDismissLastCompleted}
            onChangeScratchpad={(text) =>
              setData((prev) => ({
                ...prev,
                scratchpad: text,
                updatedAt: new Date().toISOString(),
              }))
            }
            onSaveScratchpadToNote={handleSaveScratchpadToNote}
            onLogManualSession={(mins, domain, note) => logSession(mins, domain, note, 'manual')}
          />
        </Suspense>
      </div>
      {externalRestoreBlocking && (
        <div
          role="alertdialog"
          aria-modal="true"
          data-testid="external-restore-lock-overlay"
          className="fixed inset-0 z-[220] bg-[#141312]/55 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="max-w-md w-full rounded-2xl border border-amber-300 dark:border-amber-700/70 bg-[#FFFFFF] dark:bg-[#1C1B19] p-5 shadow-xl space-y-2 text-center">
            <p className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
              Một tab ScholarOS khác đang khôi phục hồ sơ
            </p>
            <p className="text-xs text-[#6B655E] dark:text-[#9B958C] leading-relaxed">
              Tạm khóa chỉnh sửa trong giây lát để bảo toàn dữ liệu và đồng bộ phiên bản mới nhất…
            </p>
          </div>
        </div>
      )}
      </>
    );
  }

  const isTutorViewportLocked = activeTab === 'tutor' || activeTab === 'research';

  return (
    <>
    <div
      ref={appShellRef}
      data-profile-hydrated={profileHydrated ? 'true' : 'false'}
      data-chat-hydrated={chatHydrated ? 'true' : 'false'}
      data-media-sync-settled={
        mediaSyncStatus.state === 'clean' && mediaSyncStatus.cleaningCount === 0 ? 'true' : 'false'
      }
      className="h-[100dvh] md:h-screen overflow-hidden flex bg-[#F7F6F2] dark:bg-[#121211] text-[#1C1917] dark:text-[#F2EFE9]"
    >
      {/* Desktop Left Sidebar — Ultra Collapsible Rail (256px <-> 68px, Ctrl+B) */}
      <aside
        className={`hidden md:flex shrink-0 flex-col h-screen sticky top-0 border-r border-[#E5E2D9] dark:border-[#262623] bg-[#F1EFE9] dark:bg-[#161614] transition-[width] duration-200 ease-out relative z-20 ${
          sidebarCollapsed ? 'w-[68px]' : 'w-[256px]'
        }`}
      >
        {/* Brand Wordmark + Collapse/Expand Toggle */}
        <div
          className={`h-11 shrink-0 flex items-center border-b border-[#E5E2D9] dark:border-[#262623] ${
            sidebarCollapsed ? 'justify-center px-2' : 'justify-between px-4 gap-2'
          }`}
        >
          {!sidebarCollapsed && (
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => handleNavigateTab('today')}
                className="inline-flex items-center gap-2 active:scale-[0.98] transition-transform whitespace-nowrap cursor-pointer min-w-0"
              >
                <img
                  src="/pwa-192x192.png"
                  alt="ScholarOS"
                  className="w-6 h-6 rounded-lg object-cover ring-1 ring-[#D8D3C8] dark:ring-[#3A3732] shadow-xs shrink-0"
                />
                <span className="font-editorial text-lg font-semibold tracking-tight text-[#1C1917] dark:text-[#F2EFE9]">
                  ScholarOS
                </span>
              </button>
              <span className="text-[11px] text-[#6B655E] dark:text-[#9B958C] truncate">
                cùng {displayCompanion}
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              playSoftTap();
              handleToggleSidebar();
            }}
            onMouseEnter={(e) => {
              if (!sidebarCollapsed) return;
              const rect = e.currentTarget.getBoundingClientRect();
              setRailTooltip({ label: 'Mở rộng Sidebar (Ctrl+B)', top: rect.top + rect.height / 2 });
            }}
            onMouseLeave={() => setRailTooltip(null)}
            onFocus={(e) => {
              if (!sidebarCollapsed) return;
              const rect = e.currentTarget.getBoundingClientRect();
              setRailTooltip({ label: 'Mở rộng Sidebar (Ctrl+B)', top: rect.top + rect.height / 2 });
            }}
            onBlur={() => setRailTooltip(null)}
            aria-label={sidebarCollapsed ? 'Mở rộng thanh điều hướng' : 'Thu gọn thanh điều hướng'}
            title={sidebarCollapsed ? 'Mở rộng Sidebar (Ctrl+B)' : 'Thu gọn Sidebar (Ctrl+B)'}
            className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] hover:bg-[#E7E4DC]/80 dark:hover:bg-[#1F1F1C] active:scale-[0.96] transition-all shrink-0 cursor-pointer"
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>
        </div>

        {/* Focused Navigation Shell: 6 primary items + collapsible secondary tools */}
        <nav
          className={`flex-1 min-h-0 overflow-y-auto overscroll-contain ${
            sidebarCollapsed ? 'px-2 py-2 space-y-1.5' : 'px-2.5 py-2 space-y-2'
          }`}
          aria-label="Điều hướng chính"
        >
          {(() => {
            const renderDesktopNavButton = (item: NavItemDef) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              const hasBadgeDot =
                (item.id === 'flashcards' && dueCount > 0) ||
                (item.id === 'quiz' && unresolvedMistakesCount > 0) ||
                (item.id === 'focus' && pomodoro.isRunning);
              const tooltipText =
                item.id === 'flashcards' && dueCount > 0
                  ? `${item.shortLabel} · ${dueCount} thẻ đến hạn`
                  : item.id === 'quiz' && unresolvedMistakesCount > 0
                    ? `${item.shortLabel} · ${unresolvedMistakesCount} lỗi chưa vá`
                    : item.id === 'focus' && pomodoro.isRunning
                      ? `${item.shortLabel} · ${formatSecondsTimer(
                          pomodoro.phase === 'flow'
                            ? pomodoro.elapsedSeconds
                            : pomodoro.secondsLeft
                        )}`
                      : item.shortLabel;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigateTab(item.id)}
                  onMouseEnter={(e) => {
                    if (!sidebarCollapsed) return;
                    const rect = e.currentTarget.getBoundingClientRect();
                    setRailTooltip({ label: tooltipText, top: rect.top + rect.height / 2 });
                  }}
                  onMouseLeave={() => setRailTooltip(null)}
                  onFocus={(e) => {
                    if (!sidebarCollapsed) return;
                    const rect = e.currentTarget.getBoundingClientRect();
                    setRailTooltip({ label: tooltipText, top: rect.top + rect.height / 2 });
                  }}
                  onBlur={() => setRailTooltip(null)}
                  aria-current={active ? 'page' : undefined}
                  aria-label={sidebarCollapsed ? tooltipText : undefined}
                  className={`relative rounded-xl flex items-center text-[13px] leading-[18px] active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer ${
                    sidebarCollapsed
                      ? 'w-10 h-9 mx-auto justify-center'
                      : 'w-full px-2.5 py-1.5 justify-between gap-2'
                  } ${
                    active
                      ? 'bg-[#FFFFFF] dark:bg-[#1A1A18] text-[#1C1917] dark:text-[#F2EFE9] font-medium border border-[#E5E2D9] dark:border-[#2E2D29] shadow-[0_1px_3px_rgba(28,25,23,0.06)] dark:shadow-[0_1px_3px_rgba(0,0,0,0.35)]'
                      : 'border border-transparent text-[#5E5851] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] hover:bg-[#E7E4DC]/65 dark:hover:bg-[#1F1F1C]'
                  }`}
                >
                  <span className={`inline-flex items-center ${sidebarCollapsed ? '' : 'gap-2.5 truncate'}`}>
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        item.id === 'tutor'
                          ? 'text-amber-600 dark:text-amber-400'
                          : item.id === 'research'
                            ? 'text-violet-600 dark:text-violet-400'
                            : item.id === 'voice'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : active
                                ? 'text-[#1C1917] dark:text-[#F2EFE9]'
                                : 'text-[#78716C] dark:text-[#8E887F]'
                      }`}
                    />
                    {!sidebarCollapsed && <span className="truncate">{item.shortLabel}</span>}
                  </span>

                  {sidebarCollapsed && hasBadgeDot && (
                    <span
                      className={`absolute top-1.5 right-1.5 w-2 h-2 rounded-full ${
                        item.id === 'focus'
                          ? 'bg-emerald-500 animate-pulse'
                          : 'bg-amber-500'
                      }`}
                      aria-hidden="true"
                    />
                  )}

                  {!sidebarCollapsed && item.id === 'flashcards' && dueCount > 0 && (
                    <span
                      className={`px-1.5 py-0.5 rounded-md text-[11px] font-sans font-medium tabular-nums ${
                        active
                          ? 'bg-[#F7F6F2] dark:bg-[#262623] text-[#44403C] dark:text-[#D6D3CD]'
                          : 'text-[#6B655E] dark:text-[#9B958C]'
                      }`}
                    >
                      {dueCount}
                    </span>
                  )}
                  {!sidebarCollapsed && item.id === 'quiz' && unresolvedMistakesCount > 0 && (
                    <span
                      className="px-1.5 py-0.5 rounded-md bg-amber-500/12 text-[11px] font-sans font-medium tabular-nums text-[#B45309] dark:text-[#FBBF24]"
                      title={`${unresolvedMistakesCount} lỗ hổng kiến thức cần vá`}
                    >
                      {unresolvedMistakesCount}
                    </span>
                  )}
                  {!sidebarCollapsed && item.id === 'focus' && pomodoro.isRunning && (
                    <span className="px-1.5 py-0.5 rounded-md bg-[#1C1917]/8 dark:bg-[#F2EFE9]/10 text-[11px] font-mono tabular-nums text-[#1C1917] dark:text-[#F2EFE9]">
                      {formatSecondsTimer(
                        pomodoro.phase === 'flow'
                          ? pomodoro.elapsedSeconds
                          : pomodoro.secondsLeft
                      )}
                    </span>
                  )}
                </button>
              );
            };

            const secondaryHasActive = isSecondaryDesktopTab(activeTab);

            return (
              <>
                <div className="space-y-0.5">
                  {!sidebarCollapsed && (
                    <div className="px-2.5 pt-0.5 pb-1 text-[10px] leading-[14px] font-semibold uppercase tracking-wider text-stone-400 dark:text-stone-500 select-none">
                      HỌC TẬP CHÍNH
                    </div>
                  )}
                  {PRIMARY_DESKTOP_ITEMS.map(renderDesktopNavButton)}
                </div>

                <div className="pt-1.5 border-t border-[#E5E2D9] dark:border-[#262623] space-y-0.5">
                  {sidebarCollapsed ? (
                    <button
                      type="button"
                      onClick={() => {
                        playSoftTap();
                        setSecondaryNavOpen((v) => !v);
                      }}
                      onMouseEnter={(e) => {
                        const rect = e.currentTarget.getBoundingClientRect();
                        setRailTooltip({
                          label: secondaryNavOpen
                            ? 'Thu gọn Công cụ & Không gian khác'
                            : 'Mở Công cụ & Không gian khác',
                          top: rect.top + rect.height / 2,
                        });
                      }}
                      onMouseLeave={() => setRailTooltip(null)}
                      onFocus={(e) => {
                        const rect = e.currentTarget.getBoundingClientRect();
                        setRailTooltip({
                          label: secondaryNavOpen
                            ? 'Thu gọn Công cụ & Không gian khác'
                            : 'Mở Công cụ & Không gian khác',
                          top: rect.top + rect.height / 2,
                        });
                      }}
                      onBlur={() => setRailTooltip(null)}
                      aria-expanded={secondaryNavOpen}
                      aria-label="Công cụ & Không gian khác"
                      className={`relative w-10 h-9 mx-auto rounded-xl flex items-center justify-center transition-all cursor-pointer ${
                        secondaryNavOpen || secondaryHasActive
                          ? 'bg-[#FFFFFF] dark:bg-[#1A1A18] text-[#1C1917] dark:text-[#F2EFE9] border border-[#E5E2D9] dark:border-[#2E2D29]'
                          : 'border border-transparent text-[#5E5851] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] hover:bg-[#E7E4DC]/65 dark:hover:bg-[#1F1F1C]'
                      }`}
                    >
                      <LayoutGrid className="w-4 h-4" />
                      {(secondaryHasActive || pomodoro.isRunning) && (
                        <span
                          className={`absolute top-1.5 right-1.5 w-2 h-2 rounded-full ${
                            pomodoro.isRunning ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'
                          }`}
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        playSoftTap();
                        setSecondaryNavOpen((v) => !v);
                      }}
                      aria-expanded={secondaryNavOpen}
                      className={`w-full px-2.5 py-1.5 rounded-xl flex items-center justify-between gap-2 text-[12px] font-medium transition-colors cursor-pointer ${
                        secondaryHasActive
                          ? 'text-[#1C1917] dark:text-[#F2EFE9] bg-[#E7E4DC]/55 dark:bg-[#1F1F1C]'
                          : 'text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] hover:bg-[#E7E4DC]/50 dark:hover:bg-[#1F1F1C]'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2 truncate">
                        <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">Công cụ &amp; Không gian khác</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5 shrink-0">
                        {pomodoro.isRunning && (
                          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" aria-hidden="true" />
                        )}
                        <ChevronDown
                          className={`w-3.5 h-3.5 transition-transform duration-150 ${
                            secondaryNavOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </span>
                    </button>
                  )}

                  {secondaryNavOpen && (
                    <div className="space-y-0.5 pt-0.5">
                      {SECONDARY_TOOLS_ITEMS.map(renderDesktopNavButton)}
                    </div>
                  )}
                </div>
              </>
            );
          })()}
        </nav>

        {/* Quiet Sidebar Footer Utilities + 10-Mood & 6-Pattern Studio Picker */}
        <div ref={moodPopoverRef} className="relative shrink-0 p-2 border-t border-[#E5E2D9] dark:border-[#262623] space-y-1.5">
          {/* Upward Popover: Full 10 Themes + 6 Patterns + Daily Auto-Rotation */}
          {moodPopoverOpen && (
            <div
              role="dialog"
              aria-label="Chọn không gian màu nền và họa tiết"
              className="absolute left-2 bottom-full mb-2 w-[356px] max-w-[calc(100vw-24px)] rounded-2xl border border-[#E2DDD4] dark:border-[#2E3238] bg-[#FFFFFF] dark:bg-[#1C1B19] shadow-2xl p-3.5 space-y-3 z-50"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9] flex items-center gap-1.5">
                    <Palette className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                    <span>Không gian &amp; Họa tiết</span>
                  </p>
                  <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C] truncate">
                    Đang dùng: {MOOD_THEME_MAP[moodTheme].emoji} {MOOD_THEME_MAP[moodTheme].name}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setMoodPopoverOpen(false)}
                  className="p-1 rounded-lg text-[#6B655E] dark:text-[#9B958C] hover:bg-[#F3F1EC] dark:hover:bg-[#262422] cursor-pointer"
                  aria-label="Đóng bảng chọn nền"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="space-y-1.5">
                <p className="text-[10.5px] font-medium text-[#6B655E] dark:text-[#9B958C] flex items-center gap-1">
                  <Sun className="w-3 h-3" />
                  <span>Nền sáng dịu mắt (5)</span>
                </p>
                <div className="grid grid-cols-5 gap-1">
                  {LIGHT_MOOD_THEMES.map((mood) => {
                    const active = moodTheme === mood.id;
                    return (
                      <button
                        key={mood.id}
                        type="button"
                        onClick={() => {
                          playSoftTap();
                          handleSelectMoodTheme(mood.id);
                        }}
                        title={`${mood.emoji} ${mood.name} — ${mood.description}`}
                        aria-pressed={active}
                        className={`py-1.5 px-0.5 rounded-lg border flex flex-col items-center gap-1 transition-all cursor-pointer ${
                          active
                            ? 'border-[#1C1917] dark:border-[#F2EFE9] bg-[#FAF9F6] dark:bg-[#262422] font-semibold'
                            : 'border-[#E6E2DA] dark:border-[#2D2B28] hover:bg-[#FAF9F6] dark:hover:bg-[#23211E]'
                        }`}
                      >
                        <span
                          className="w-5 h-5 rounded-full border flex items-center justify-center"
                          style={{ backgroundColor: mood.swatchBg, borderColor: mood.swatchBorder }}
                          aria-hidden="true"
                        >
                          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: mood.swatchAccent }} />
                        </span>
                        <span className="text-[10.5px] leading-tight text-[#1C1917] dark:text-[#F2EFE9] whitespace-nowrap">
                          {mood.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <p className="text-[10.5px] font-medium text-[#6B655E] dark:text-[#9B958C] flex items-center gap-1">
                  <Moon className="w-3 h-3" />
                  <span>Nền tối học đêm (5)</span>
                </p>
                <div className="grid grid-cols-5 gap-1">
                  {DARK_MOOD_THEMES.map((mood) => {
                    const active = moodTheme === mood.id;
                    return (
                      <button
                        key={mood.id}
                        type="button"
                        onClick={() => {
                          playSoftTap();
                          handleSelectMoodTheme(mood.id);
                        }}
                        title={`${mood.emoji} ${mood.name} — ${mood.description}`}
                        aria-pressed={active}
                        className={`py-1.5 px-0.5 rounded-lg border flex flex-col items-center gap-1 transition-all cursor-pointer ${
                          active
                            ? 'border-[#1C1917] dark:border-[#F2EFE9] bg-[#FAF9F6] dark:bg-[#262422] font-semibold'
                            : 'border-[#E6E2DA] dark:border-[#2D2B28] hover:bg-[#FAF9F6] dark:hover:bg-[#23211E]'
                        }`}
                      >
                        <span
                          className="w-5 h-5 rounded-full border flex items-center justify-center"
                          style={{ backgroundColor: mood.swatchBg, borderColor: mood.swatchBorder }}
                          aria-hidden="true"
                        >
                          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: mood.swatchAccent }} />
                        </span>
                        <span className="text-[10.5px] leading-tight text-[#1C1917] dark:text-[#F2EFE9] whitespace-nowrap">
                          {mood.id === 'espresso' ? 'Cà Phê' : mood.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5 pt-2 border-t border-[#EFECE6] dark:border-[#262422]">
                <p className="text-[10.5px] font-medium text-[#6B655E] dark:text-[#9B958C]">
                  Họa tiết bàn học (6)
                </p>
                <div className="grid grid-cols-3 gap-1">
                  {BG_PATTERNS.map((pat) => {
                    const active = bgPattern === pat.id;
                    return (
                      <button
                        key={pat.id}
                        type="button"
                        onClick={() => {
                          playSoftTap();
                          handleSelectBgPattern(pat.id);
                        }}
                        title={pat.description}
                        aria-pressed={active}
                        className={`py-1.5 px-1.5 rounded-lg border text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                          active
                            ? 'border-[#1C1917] dark:border-[#F2EFE9] bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312]'
                            : 'border-[#E6E2DA] dark:border-[#2D2B28] text-[#6B655E] dark:text-[#9B958C] hover:bg-[#FAF9F6] dark:hover:bg-[#23211E]'
                        }`}
                      >
                        <span className="mr-1" aria-hidden="true">{pat.emoji}</span>
                        <span>{pat.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={handleToggleDailyAutoMood}
                aria-pressed={dailyAutoMood}
                className={`w-full py-2 px-2.5 rounded-xl border text-xs font-medium flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                  dailyAutoMood
                    ? 'border-amber-400/80 dark:border-amber-600/70 bg-amber-50 dark:bg-amber-950/35 text-amber-900 dark:text-amber-200'
                    : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#161514] text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#23211E]'
                }`}
              >
                <span className="inline-flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  <span>Tự đổi nền mỗi ngày</span>
                </span>
                <span className="text-[11px] font-semibold">
                  {dailyAutoMood ? 'Bật' : 'Tắt'}
                </span>
              </button>
            </div>
          )}

          {/* Compact Sidebar Mood Swatch Strip */}
          {sidebarCollapsed ? (
            <div className="flex flex-col items-center py-0.5">
              <button
                type="button"
                onClick={() => {
                  playSoftTap();
                  setMoodPopoverOpen((v) => !v);
                }}
                onMouseEnter={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  setRailTooltip({
                    label: `${MOOD_THEME_MAP[moodTheme].emoji} Nền ${MOOD_THEME_MAP[moodTheme].name} · Họa tiết`,
                    top: rect.top + rect.height / 2,
                  });
                }}
                onMouseLeave={() => setRailTooltip(null)}
                aria-label="Mở bảng chọn 10 nền màu & 6 họa tiết"
                aria-expanded={moodPopoverOpen}
                className="w-9 h-9 rounded-xl border border-[#E5E2D9] dark:border-[#2E3238] bg-[#FFFFFF] dark:bg-[#1C1B19] flex items-center justify-center hover:scale-105 transition-transform cursor-pointer"
              >
                <span
                  className="w-5 h-5 rounded-full border flex items-center justify-center"
                  style={{
                    backgroundColor: MOOD_THEME_MAP[moodTheme].swatchBg,
                    borderColor: MOOD_THEME_MAP[moodTheme].swatchBorder,
                  }}
                >
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: MOOD_THEME_MAP[moodTheme].swatchAccent }}
                  />
                </span>
              </button>
            </div>
          ) : (
            <div
              className="p-1.5 rounded-xl bg-[#EAE8E1]/75 dark:bg-[#0D1320] border border-[#E5E2D9]/80 dark:border-[#243147] space-y-1.5"
              role="group"
              aria-label="Không gian màu sắc tâm trạng"
            >
              <button
                type="button"
                onClick={() => {
                  playSoftTap();
                  setMoodPopoverOpen((v) => !v);
                }}
                aria-expanded={moodPopoverOpen}
                className="w-full px-1 flex items-center justify-between gap-1 text-[10.5px] font-medium text-[#57534E] dark:text-[#C7C2BA] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] transition-colors cursor-pointer"
              >
                <span className="truncate">
                  {MOOD_THEME_MAP[moodTheme].emoji} {MOOD_THEME_MAP[moodTheme].name}
                </span>
                <span className="inline-flex items-center gap-0.5 whitespace-nowrap shrink-0 text-[10px]">
                  <Palette className="w-3 h-3" />
                  <span>10 nền{dailyAutoMood ? ' · Tự' : ''}</span>
                </span>
              </button>

              <div className="grid grid-cols-5 gap-1 px-0.5">
                {MOOD_THEMES.map((mood) => {
                  const active = moodTheme === mood.id;
                  return (
                    <button
                      key={mood.id}
                      type="button"
                      onClick={() => {
                        playSoftTap();
                        handleSelectMoodTheme(mood.id);
                      }}
                      title={`${mood.emoji} ${mood.name} — ${mood.description}`}
                      aria-label={`Không gian ${mood.name}`}
                      aria-pressed={active}
                      className={`h-5 rounded-md border flex items-center justify-center transition-all cursor-pointer ${
                        active
                          ? 'ring-2 ring-[#1C1917]/65 dark:ring-[#F2EFE9]/75 scale-105 border-white dark:border-[#121211]'
                          : 'opacity-85 hover:opacity-100 hover:scale-105'
                      }`}
                      style={{
                        backgroundColor: mood.swatchBg,
                        borderColor: mood.swatchBorder,
                      }}
                    >
                      <span
                        className="w-1.5 h-1.5 rounded-full"
                        style={{ backgroundColor: mood.swatchAccent }}
                        aria-hidden="true"
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className={sidebarCollapsed ? 'flex flex-col items-center gap-1' : 'flex items-center gap-1'}>
            <button
              type="button"
              onClick={() => {
                playSoftTap();
                handleToggleTheme();
              }}
              onMouseEnter={(e) => {
                if (!sidebarCollapsed) return;
                const rect = e.currentTarget.getBoundingClientRect();
                setRailTooltip({
                  label: data.settings.theme === 'light' ? 'Chế độ tối' : 'Chế độ sáng',
                  top: rect.top + rect.height / 2,
                });
              }}
              onMouseLeave={() => setRailTooltip(null)}
              onFocus={(e) => {
                if (!sidebarCollapsed) return;
                const rect = e.currentTarget.getBoundingClientRect();
                setRailTooltip({
                  label: data.settings.theme === 'light' ? 'Chế độ tối' : 'Chế độ sáng',
                  top: rect.top + rect.height / 2,
                });
              }}
              onBlur={() => setRailTooltip(null)}
              aria-label={data.settings.theme === 'light' ? 'Chế độ tối' : 'Chế độ sáng'}
              className={`${
                sidebarCollapsed
                  ? 'w-10 h-8 justify-center'
                  : 'flex-1 px-2.5 py-1.5 gap-2'
              } rounded-xl inline-flex items-center text-xs text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] hover:bg-[#E7E4DC]/65 dark:hover:bg-[#1F1F1C] active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer`}
            >
              {data.settings.theme === 'light' ? (
                <>
                  <Moon className="w-4 h-4 shrink-0" />
                  {!sidebarCollapsed && <span>Chế độ tối</span>}
                </>
              ) : (
                <>
                  <Sun className="w-4 h-4 shrink-0" />
                  {!sidebarCollapsed && <span>Chế độ sáng</span>}
                </>
              )}
            </button>
            {data.settings.privacyLock?.enabled && (
              <button
                type="button"
                onClick={() => {
                  playSoftTap();
                  setIsLocked(true);
                }}
                onMouseEnter={(e) => {
                  if (!sidebarCollapsed) return;
                  const rect = e.currentTarget.getBoundingClientRect();
                  setRailTooltip({ label: 'Khóa màn hình học', top: rect.top + rect.height / 2 });
                }}
                onMouseLeave={() => setRailTooltip(null)}
                onFocus={(e) => {
                  if (!sidebarCollapsed) return;
                  const rect = e.currentTarget.getBoundingClientRect();
                  setRailTooltip({ label: 'Khóa màn hình học', top: rect.top + rect.height / 2 });
                }}
                onBlur={() => setRailTooltip(null)}
                className={`${
                  sidebarCollapsed ? 'w-10 h-9 inline-flex items-center justify-center' : 'p-2'
                } rounded-xl text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] hover:bg-[#E7E4DC]/65 dark:hover:bg-[#1F1F1C] active:scale-[0.98] transition-all cursor-pointer`}
                title={sidebarCollapsed ? undefined : 'Khóa màn hình học'}
                aria-label="Khóa ngay"
              >
                <Lock className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                playSoftTap();
                setSettingsOpen(true);
              }}
              onMouseEnter={(e) => {
                if (!sidebarCollapsed) return;
                const rect = e.currentTarget.getBoundingClientRect();
                setRailTooltip({ label: 'Cài đặt & Sao lưu', top: rect.top + rect.height / 2 });
              }}
              onMouseLeave={() => setRailTooltip(null)}
              onFocus={(e) => {
                if (!sidebarCollapsed) return;
                const rect = e.currentTarget.getBoundingClientRect();
                setRailTooltip({ label: 'Cài đặt & Sao lưu', top: rect.top + rect.height / 2 });
              }}
              onBlur={() => setRailTooltip(null)}
              className={`${
                sidebarCollapsed ? 'w-10 h-9 inline-flex items-center justify-center' : 'p-2'
              } rounded-xl text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] hover:bg-[#E7E4DC]/65 dark:hover:bg-[#1F1F1C] active:scale-[0.98] transition-all cursor-pointer`}
              title={sidebarCollapsed ? undefined : 'Cài đặt & Sao lưu'}
              aria-label="Cài đặt"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Floating Tooltip for 68px Icon Rail — never clipped by overflow-y-auto */}
        {sidebarCollapsed && railTooltip && (
          <div
            role="tooltip"
            style={{ top: railTooltip.top }}
            className="fixed left-[76px] -translate-y-1/2 z-50 pointer-events-none px-2.5 py-1.5 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#121211] text-xs font-medium shadow-lg whitespace-nowrap border border-[#2D2B28]/20 dark:border-[#D8D3C8]/30"
          >
            {railTooltip.label}
          </div>
        )}
      </aside>

      {/* Right Content Shell */}
      <div className="flex-1 min-w-0 h-full min-h-0 flex flex-col overflow-hidden relative">
        {/* Clean Contextual Top Bar — Title + Compact Ctrl+K + Single Primary Hỏi Em CTA */}
        <header className="h-14 shrink-0 px-4 sm:px-6 border-b border-[#E5E2D9] dark:border-[#262623] bg-[#F7F6F2]/92 dark:bg-[#121211]/92 backdrop-blur-sm z-30 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <h1 className="text-sm font-medium text-[#1C1917] dark:text-[#F2EFE9] whitespace-nowrap truncate">
              {activeNavInfo.label}
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {activeTab !== 'focus' && (studyAudio.isPlaying || studyAudio.hasSession) && (
              <div
                className={`hidden xl:inline-flex items-center gap-1 pl-2.5 pr-1 py-1 rounded-full border text-xs transition-colors ${
                  studyAudio.isPlaying
                    ? 'border-amber-300/80 dark:border-amber-700/60 bg-amber-50/85 dark:bg-amber-950/35 text-[#1C1917] dark:text-[#F2EFE9]'
                    : 'border-[#E5E2D9] dark:border-[#2C2B28] bg-[#FFFFFF] dark:bg-[#1A1A18] text-[#6B655E] dark:text-[#9B958C]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    playSoftTap();
                    handleNavigateTab('focus');
                  }}
                  title={`Quay về phòng Focus · ${studyAudio.trackLabel}${studyAudio.hasNature ? ' (+ Âm thanh thiên nhiên)' : ''}`}
                  className="inline-flex items-center gap-1.5 max-w-[120px] sm:max-w-[175px] hover:underline underline-offset-2 cursor-pointer"
                >
                  <span aria-hidden="true" className="shrink-0">
                    🎵
                  </span>
                  <span className="truncate font-medium">{studyAudio.trackLabel}</span>
                  {studyAudio.hasNature && (
                    <span
                      className="hidden sm:inline text-[10px] opacity-80 shrink-0"
                      title="Đang bật lớp âm thanh thiên nhiên"
                    >
                      🌿
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playSoftTap();
                    toggleStudyAudioPlayback();
                  }}
                  aria-label={studyAudio.isPlaying ? 'Tạm dừng nhạc học' : 'Phát tiếp nhạc học'}
                  title={studyAudio.isPlaying ? 'Tạm dừng nhạc học' : 'Phát tiếp nhạc học'}
                  className="w-6 h-6 rounded-full inline-flex items-center justify-center bg-[#1C1917]/8 dark:bg-[#F2EFE9]/12 hover:bg-[#1C1917]/15 dark:hover:bg-[#F2EFE9]/20 text-[#1C1917] dark:text-[#F2EFE9] transition-colors shrink-0 cursor-pointer"
                >
                  {studyAudio.isPlaying ? (
                    <Pause className="w-3 h-3" />
                  ) : (
                    <Play className="w-3 h-3 ml-0.5" />
                  )}
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={handleToggleCelebrationSound}
              aria-label={
                celebrationSoundOn
                  ? 'Tắt âm thanh ăn mừng thành tựu'
                  : 'Bật âm thanh ăn mừng thành tựu'
              }
              title={
                celebrationSoundOn
                  ? 'Âm thanh ăn mừng: Đang bật (bấm để tắt)'
                  : 'Âm thanh ăn mừng: Đang tắt (bấm để bật)'
              }
              className={`hidden sm:inline-flex items-center justify-center w-8 h-8 rounded-lg border transition-all active:scale-[0.98] cursor-pointer ${
                celebrationSoundOn
                  ? 'border-[#E5E2D9] dark:border-[#2C2B28] bg-[#FFFFFF] dark:bg-[#1A1A18] text-[#1C1917] dark:text-[#F2EFE9]'
                  : 'border-[#E5E2D9] dark:border-[#2C2B28] bg-transparent text-[#8A837A] dark:text-[#78716C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
              }`}
            >
              {celebrationSoundOn ? (
                <Volume2 className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <VolumeX className="w-3.5 h-3.5 shrink-0" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                playSoftTap();
                setPaletteOpen(true);
              }}
              aria-label="Tìm nhanh"
              title="Tìm nhanh (Ctrl+K)"
              className="inline-flex items-center justify-center gap-2 min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-[36px] px-2.5 sm:px-3 py-1.5 rounded-lg border border-[#E5E2D9] dark:border-[#2C2B28] bg-[#FFFFFF] dark:bg-[#1A1A18] text-xs text-[#6B655E] dark:text-[#B8C4D6] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] shadow-[0_1px_2px_rgba(28,25,23,0.03)] active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer"
            >
              <Search className="w-4 h-4 sm:w-3.5 sm:h-3.5 shrink-0" />
              <span className="hidden xl:inline">Tìm nhanh</span>
              <kbd className="hidden xl:inline font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#F3F1EC] text-[#44403C] border border-[#E5E2D9] dark:bg-white/10 dark:text-stone-200 dark:border-white/15">
                Ctrl+K
              </kbd>
            </button>

            <button
              type="button"
              onClick={() => {
                playSoftTap();
                handleStartRegionCapture('tutor');
              }}
              aria-label="Khoanh vùng Hỏi Em"
              title="Khoanh vùng chỗ chưa hiểu để hỏi Em (Alt+S)"
              className="hidden sm:inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 min-h-[36px] rounded-lg border border-amber-300/90 dark:border-amber-700/75 bg-amber-50/90 dark:bg-amber-950/55 text-xs font-medium text-amber-950 dark:text-amber-200 hover:bg-amber-100/90 dark:hover:bg-amber-900/60 active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer"
            >
              <Scissors className="w-3.5 h-3.5 text-amber-700 dark:text-amber-300 shrink-0" />
              <span className="hidden lg:inline">Khoanh Hỏi {displayCompanion}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                playSoftTap();
                handleStartRegionCapture('math3d');
              }}
              aria-label="Khoanh vùng 3D"
              title="Khoanh vùng đề Toán dài để dựng hình 3D (Alt+3)"
              className="hidden sm:inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 min-h-[36px] rounded-lg border border-indigo-300/90 dark:border-indigo-700/75 bg-indigo-50/90 dark:bg-indigo-950/55 text-xs font-medium text-indigo-950 dark:text-indigo-200 hover:bg-indigo-100/90 dark:hover:bg-indigo-900/60 active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer"
            >
              <Box className="w-3.5 h-3.5 text-indigo-700 dark:text-indigo-300 shrink-0" />
              <span className="hidden lg:inline">Khoanh 3D</span>
            </button>

            <button
              type="button"
              onClick={() => {
                playSoftTap();
                setDrawerOpen(true);
              }}
              title={`Mở nhanh gia sư ${displayCompanion} (Ctrl+J)`}
              aria-label={`Hỏi ${displayCompanion}`}
              className="inline-flex items-center justify-center gap-1.5 min-w-[44px] min-h-[44px] sm:min-h-[36px] px-3 py-1.5 rounded-lg bg-[#1C1917] text-[#F7F6F2] dark:bg-indigo-600 dark:text-white text-xs font-medium hover:opacity-90 active:scale-[0.98] transition-all whitespace-nowrap cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-400 dark:text-amber-200 shrink-0" />
              <span>Hỏi {displayCompanion}</span>
            </button>
          </div>
        </header>

        {/* Main Active View */}
        <main
          ref={mainScrollRef}
          className={
            isTutorViewportLocked
              ? `scholar-canvas-bg flex-1 min-w-0 min-h-0 overflow-hidden ${
                  activeTab === 'tutor' ? 'pb-[118px]' : 'pb-16'
                } ${dockCollapsed ? 'md:pb-0' : 'md:pb-16'} flex flex-col`
              : `scholar-canvas-bg flex-1 min-w-0 min-h-0 overflow-y-auto overscroll-contain ${
                  activeTab === 'focus'
                    ? 'pb-20 md:pb-8'
                    : dockCollapsed
                      ? 'pb-28 md:pb-16'
                      : 'pb-36 md:pb-28'
                }`
          }
        >
          <div
            key={activeTab}
            className={
              isTutorViewportLocked
                ? 'tab-view-enter flex-1 min-h-0 h-full overflow-hidden flex flex-col'
                : 'tab-view-enter'
            }
          >
          <ViewErrorBoundary
            viewName={activeTab}
            onResetToToday={() => handleNavigateTab('today')}
          >
          <Suspense fallback={<ViewLoadingFallback />}>
          {activeTab === 'today' && (
            <TodayHub
              data={data}
              exams={exams}
              subjects={subjects}
              completedCurriculumIds={completedCurriculumIds}
              onNavigate={handleNavigateTab}
              onOpenSubjectLesson={(subjectId, lessonId) => {
                playSoftTap();
                setSubjectLessonTarget({
                  subjectId,
                  lessonId,
                  subTab: 'lessons',
                  requestKey: Date.now(),
                });
                setActiveTab('subjects');
                mainScrollRef.current?.scrollTo({ top: 0, behavior: 'auto' });
                if (typeof window !== 'undefined') {
                  window.scrollTo({ top: 0, behavior: 'auto' });
                }
              }}
              onStartQuickFocus={() => {
                resumeAudioContext();
                setPomodoro((prev) =>
                  prev.isRunning && prev.phase === 'focus'
                    ? prev
                    : {
                        ...prev,
                        phase: 'focus',
                        autoCyclePresetId: '25-5',
                        focusMinutes: 25,
                        shortBreakMinutes: 5,
                        longBreakMinutes: 15,
                        sessionsPerCycle: 4,
                        totalPhaseSeconds: 25 * 60,
                        secondsLeft: 25 * 60,
                        elapsedSeconds: 0,
                        distractionCount: 0,
                        isRunning: true,
                        pendingTransition: null,
                      }
                );
                handleNavigateTab('focus');
              }}
              onOpenStudyMethods={() => {
                setRequestedFocusMethodId('feynman');
                handleNavigateTab('focus');
              }}
              onOpenExams={() => {
                setPlannerInitialSubTab('exams');
                handleNavigateTab('planner');
              }}
              onOpenNote={handleOpenNote}
              onScheduleNoteReview={handleScheduleNoteReview}
              onToggleTaskDone={handleToggleTaskDone}
              onRateCard={handleRateCard}
              onLogSession={logSession}
              onSaveNote={handleSaveNote}
              onSaveFlashcardsDraft={handleSaveFlashcardsDraft}
              onSaveQuiz={handleSaveQuiz}
              onSaveReflection={handleSaveReflection}
              onQuickAskTutor={handleQuickAskToday}
              onOpenWeeklyReview={() => setWeeklyReviewOpen(true)}
              showOnboardingBanner={
                !onboardingBannerDismissed &&
                data.sessions.length === 0 &&
                completedCurriculumIds.length === 0
              }
              onOpenOnboarding={() => setOnboardingOpen(true)}
              onDismissOnboardingBanner={handleDismissOnboardingBanner}
              moodTheme={moodTheme}
              bgPattern={bgPattern}
              onSelectMoodTheme={handleSelectMoodTheme}
              onSelectBgPattern={handleSelectBgPattern}
            />
          )}

          {activeTab === 'tutor' && activeThread && (
            <TutorWorkspace
              threads={chatThreads}
              activeThread={activeThread}
              onSelectThread={setActiveThreadId}
              onCreateNewThread={handleCreateNewThread}
              onRenameThread={handleRenameThread}
              onChangeThreadDomain={handleChangeThreadDomain}
              onDeleteThread={handleDeleteThread}
              detectedContext={detectedContext}
              contextDismissed={contextDismissed}
              onDismissContext={() =>
                detectedContext && setDismissedContextId(detectedContext.id)
              }
              onRestoreContext={() => setDismissedContextId(null)}
              sending={tutorSending}
              errorMsg={tutorError}
              onClearError={() => setTutorError(null)}
              aiModel={data.settings.aiModel || DEFAULT_GEMINI_MODEL}
              onChangeAiModel={(model) => handleUpdateSettings({ aiModel: model })}
              aiStatus={aiStatus}
              onRefreshAIStatus={refreshAIStatus}
              userName={displayUser}
              companionName={displayCompanion}
              memories={tutorMemories}
              onAddMemory={handleAddTutorMemory}
              onUpdateMemory={handleUpdateTutorMemory}
              onDeleteMemory={handleDeleteTutorMemory}
              onSendMessage={({ text, attachment, includeContext }) =>
                void sendMessageToThread({
                  text,
                  attachment,
                  contextInfo: includeContext ? detectedContext : null,
                })
              }
              hintMode={tutorHintMode}
              onToggleHintMode={handleToggleHintMode}
              onSaveReplyToNote={handleSaveReplyToNote}
              onCreateFlashcardFromReply={handleCreateFlashcardFromReply}
              onStartRegionCapture={() => handleStartRegionCapture('tutor')}
              pendingRegionCapture={pendingTutorRegion}
              onConsumePendingRegionCapture={() => setPendingTutorRegion(null)}
              onOpenMath3DStudio={handleOpenMath3DStudio}
              onConvertRegionTo3D={handleConvertRegionTo3D}
            />
          )}

          {activeTab === 'research' && (
            <DeepResearchView
              subjects={subjects}
              userName={displayUser}
              companionName={displayCompanion}
              onSaveToNote={({ title, content, domain, tags }) => {
                const today = getTodayDateStr();
                const noteId = createId('note');
                const newNote: Note = {
                  id: noteId,
                  title,
                  domain,
                  tags,
                  content,
                  pinned: false,
                  createdAt: today,
                  updatedAt: today,
                  nextReviewDate: addDaysToDateStr(today, 3),
                  reviewIntervalDays: 3,
                };
                handleSaveNote(newNote, false);
                showToast('Đã lưu báo cáo nghiên cứu sâu vào Sổ tay', {
                  label: 'Mở Sổ tay →',
                  onClick: () => handleOpenNote(noteId),
                });
                return noteId;
              }}
              onSaveStudyPackFromReport={handleSaveStudyPackFromResearch}
              onJumpToDeck={(deckId) => {
                setFlashcardInitialDeckId(deckId);
                setActiveTab('flashcards');
              }}
              onJumpToQuiz={(quizId) => {
                setAutoStartQuizId(quizId);
                setActiveTab('quiz');
              }}
            />
          )}

          {activeTab === 'voice' && (
            <VoicePracticeView
              userName={displayUser}
              companionName={displayCompanion}
              customApiKey={data.settings.geminiApiKey}
              initialScenario={voiceInitialScenario}
              onConsumeInitialScenario={() => setVoiceInitialScenario(null)}
              existingMistakes={data.mistakes}
              existingCards={data.cards}
              onSaveImprovementToStudy={handleSaveVoiceImprovementToStudy}
              onSaveToNote={({ title, content, domain, tags }) => {
                const today = getTodayDateStr();
                const noteId = createId('note');
                const newNote: Note = {
                  id: noteId,
                  title,
                  domain,
                  tags,
                  content,
                  pinned: false,
                  createdAt: today,
                  updatedAt: today,
                  nextReviewDate: addDaysToDateStr(today, 3),
                  reviewIntervalDays: 3,
                };
                handleSaveNote(newNote, false);
                showToast('Đã lưu buổi luyện nói vào Sổ tay', {
                  label: 'Mở Sổ tay →',
                  onClick: () => handleOpenNote(noteId),
                });
              }}
              onNotify={showToast}
            />
          )}

          {activeTab === 'subjects' && (
            <SubjectsView
              key={subjectsResetKey}
              subjects={subjects}
              completedCurriculumIds={completedCurriculumIds}
              notes={data.notes}
              library={data.library}
              decks={data.decks}
              cards={data.cards}
              quizzes={data.quizzes}
              mistakes={data.mistakes}
              tasks={data.tasks}
              exams={exams}
              userName={displayUser}
              companionName={displayCompanion}
              initialLessonTarget={subjectLessonTarget}
              onClearInitialLessonTarget={() => setSubjectLessonTarget(null)}
              onUpsertSubject={handleUpsertSubject}
              onDeleteSubject={handleDeleteSubject}
              onToggleCurriculumLesson={handleToggleCurriculumLesson}
              onOpenNote={handleOpenNote}
              onCreateNoteForSubject={(note, openAfter) => handleSaveNote(note, openAfter)}
              onOpenLibraryResource={(resourceId) => {
                setLibraryInitialResourceId(resourceId);
                setActiveTab('library');
              }}
              onAddLibraryResource={handleAddResource}
              onStartDeck={(deckId) => {
                setFlashcardInitialDeckId(deckId);
                setActiveTab('flashcards');
              }}
              onStartQuiz={(quizId) => {
                setAutoStartQuizId(quizId);
                setActiveTab('quiz');
              }}
              onOpenMistakes={jumpToMistakeBank}
              onAddTask={(task) =>
                setData((prev) => ({
                  ...prev,
                  updatedAt: new Date().toISOString(),
                  tasks: [task, ...prev.tasks],
                }))
              }
              onToggleTaskDone={handleToggleTaskDone}
              onAddExam={handleAddExam}
              onDeleteExam={handleDeleteExam}
              onAskTutorAboutSubject={handleAskTutorAboutSubject}
              onActiveContextChange={setSubjectContext}
              onOpenStudyPackImporter={handleOpenStudyPackImporter}
              onSaveMistakesAndCreateFlashcards={handleSaveMistakesAndCreateFlashcards}
              onAddFlashcardsDirect={handleAddFlashcardsDirect}
              onOpenMath3DStudio={(p) => handleOpenMath3DStudio(p)}
            />
          )}

          {activeTab === 'skills' && (
            <SkillsHubView
              userName={displayUser}
              companionName={displayCompanion}
              onAskTutorForSkill={(prompt) => {
                setPendingDrawerPrompt(prompt);
                setDrawerOpen(true);
              }}
              onStartFocusForSkill={(skillName) => {
                handleStartFocus25();
                handleNavigateTab('focus');
                showToast(`Bắt đầu phiên Focus 25p rèn "${skillName}" 🎯`);
              }}
              onOpenStudyPackImporter={() => handleOpenStudyPackImporter()}
              onAddFlashcardsDirect={handleAddFlashcardsDirect}
            />
          )}

          {activeTab === 'notes' && (
            <KnowledgeWorkspace
              notes={data.notes}
              decks={data.decks}
              library={data.library}
              quizzes={data.quizzes}
              selectedNoteId={selectedNoteId}
              userName={displayUser}
              companionName={displayCompanion}
              aiModel={data.settings.aiModel || DEFAULT_GEMINI_MODEL}
              customApiKey={data.settings.geminiApiKey}
              onChangeAiModel={(model) => handleUpdateSettings({ aiModel: model })}
              onSelectNote={setSelectedNoteId}
              onCreateNote={(note) => handleSaveNote(note, false)}
              onUpdateNote={handleUpdateNote}
              onDeleteNote={handleDeleteNote}
              onSaveFlashcardsDraft={handleSaveFlashcardsDraft}
              onNavigate={setActiveTab}
              onSendWhiteboardToTutor={handleSendWhiteboardToTutor}
              openLectureTranscriberKey={lectureTranscriberKey}
              onConsumeOpenLectureTranscriber={() => setLectureTranscriberKey(0)}
              onOpenMath3DStudio={(p) => handleOpenMath3DStudio(p)}
            />
          )}

          {activeTab === 'library' && (
            <LibraryView
              resources={data.library}
              notes={data.notes}
              userName={displayUser}
              companionName={displayCompanion}
              initialSection={libraryInitialSection}
              initialResourceId={libraryInitialResourceId}
              onClearInitialSection={() => setLibraryInitialSection(null)}
              onClearInitialResource={() => setLibraryInitialResourceId(null)}
              onAddResource={handleAddResource}
              onUpdateResource={handleUpdateResource}
              onDeleteResource={handleDeleteResource}
              onCreateNote={(note) => handleSaveNote(note, false)}
              onUpdateNote={handleUpdateNote}
              onOpenNoteInWorkspace={handleOpenNote}
              onInsertIllustrationToNotes={handleInsertIllustrationToNotes}
              onActiveContextChange={setLibraryContext}
              onOpenStudyPackImporter={handleOpenStudyPackImporter}
            />
          )}

          {activeTab === 'google' && (
            <GoogleStudyHub
              notes={data.notes}
              library={data.library}
              decks={data.decks}
              cards={data.cards}
              sessions={data.sessions}
              tasks={data.tasks}
              exams={exams}
              schedule={data.schedule}
              subjects={subjects}
              userName={displayUser}
              companionName={displayCompanion}
              aiModel={data.settings.aiModel || DEFAULT_GEMINI_MODEL}
              onSaveNote={handleSaveNote}
              onNotify={showToast}
            />
          )}

          {activeTab === 'flashcards' && (
            <FlashcardsView
              decks={data.decks}
              cards={data.cards}
              userName={displayUser}
              companionName={displayCompanion}
              unresolvedMistakesCount={unresolvedMistakesCount}
              initialDeckId={flashcardInitialDeckId}
              initialFilter={flashcardInitialFilter}
              onClearInitialDeck={() => setFlashcardInitialDeckId(null)}
              onClearInitialFilter={() => setFlashcardInitialFilter(null)}
              onJumpToMistakes={jumpToMistakeBank}
              onCreateDeck={(deck) =>
                setData((prev) => ({
                  ...prev,
                  updatedAt: new Date().toISOString(),
                  decks: [deck, ...prev.decks],
                }))
              }
              onDeleteDeck={(deckId) =>
                setData((prev) => ({
                  ...prev,
                  updatedAt: new Date().toISOString(),
                  decks: prev.decks.filter((d) => d.id !== deckId),
                  cards: prev.cards.filter((c) => c.deckId !== deckId),
                }))
              }
              onAddCards={(newCards) =>
                setData((prev) => ({
                  ...prev,
                  updatedAt: new Date().toISOString(),
                  cards: [...newCards, ...prev.cards],
                }))
              }
              onDeleteCard={(cardId) =>
                setData((prev) => ({
                  ...prev,
                  updatedAt: new Date().toISOString(),
                  cards: prev.cards.filter((c) => c.id !== cardId),
                }))
              }
              onRateCard={handleRateCard}
              onLogSession={logSession}
              onActiveContextChange={setFlashcardContext}
            />
          )}

          {activeTab === 'quiz' && (
            <QuizView
              quizzes={data.quizzes}
              decks={data.decks}
              cards={data.cards}
              mistakes={data.mistakes}
              subjects={subjects}
              userName={displayUser}
              companionName={displayCompanion}
              autoStartQuizId={autoStartQuizId}
              initialSubTab={quizInitialSubTab}
              onClearAutoStart={() => setAutoStartQuizId(null)}
              onClearInitialSubTab={() => setQuizInitialSubTab(null)}
              onCreateQuiz={(q) => handleSaveQuiz(q, false)}
              onDeleteQuiz={(quizId) =>
                setData((prev) => ({
                  ...prev,
                  updatedAt: new Date().toISOString(),
                  quizzes: prev.quizzes.filter((q) => q.id !== quizId),
                }))
              }
              onRecordAttempt={(quizId: string, attempt: QuizAttempt) => {
                playSuccessChime();
                setData((prev) => ({
                  ...prev,
                  updatedAt: new Date().toISOString(),
                  quizzes: prev.quizzes.map((q) =>
                    q.id === quizId ? { ...q, attempts: [attempt, ...q.attempts] } : q
                  ),
                }));
              }}
              onAddMistakes={handleAddMistakes}
              onToggleResolveMistake={handleToggleResolveMistake}
              onResolveMistakes={handleResolveMistakes}
              onSaveMistakeAnalysis={handleSaveMistakeAnalysis}
              onDeleteMistake={handleDeleteMistake}
              onSyncMistakesToFlashcards={handleSyncMistakesToFlashcards}
              onSaveMistakesAndCreateFlashcards={handleSaveMistakesAndCreateFlashcards}
              onOpenMistakeFlashcards={jumpToMistakeFlashcards}
              onJumpToLesson={handleJumpToSubjectLesson}
              onLogSession={(mins, domain, note, type) => logSession(mins, domain, note, type)}
              onActiveContextChange={setQuizContext}
            />
          )}

          {activeTab === 'focus' && (
            <FocusModeView
              pomodoro={pomodoro}
              settings={data.settings}
              sessions={data.sessions}
              tasks={data.tasks}
              subjects={subjects}
              scratchpad={data.scratchpad}
              completedLessonsCount={completedCurriculumIds.length}
              isFullscreen={false}
              requestedAiTrackId={requestedFocusAiTrackId}
              onClearRequestedAiTrack={() => setRequestedFocusAiTrackId(null)}
              initialMethodId={requestedFocusMethodId}
              onConsumeInitialMethodId={() => setRequestedFocusMethodId(null)}
              onSaveNote={handleSaveNote}
              onQuickAskTutor={handleQuickAskToday}
              onNavigate={handleNavigateTab}
              onToggleFullscreen={() => setFocusFullscreen(true)}
              onUpdatePomodoro={(patch) => setPomodoro((p) => ({ ...p, ...patch }))}
              onSwitchPhase={handleSwitchPhase}
              onSelectFocusPreset={handleSelectFocusPreset}
              onToggleAutoCycle={handleToggleAutoCycle}
              onSelectAutoCyclePreset={handleSelectAutoCyclePreset}
              onTransitionPrimaryAction={handleTransitionPrimaryAction}
              onTransitionSecondaryAction={handleTransitionSecondaryAction}
              onTransitionStop={handleTransitionStop}
              onAddFiveMinutes={handleAddFiveMinutes}
              onCompleteFlowSession={handleCompleteFlowSession}
              onResetTimer={handleResetTimer}
              onResetCycle={handleResetCycle}
              onIncrementDistraction={handleIncrementDistraction}
              onResetDistraction={handleResetDistraction}
              onMarkTaskDone={handleMarkFocusTaskDone}
              onDismissLastCompleted={handleDismissLastCompleted}
              onChangeScratchpad={(text) =>
              setData((prev) => ({
                ...prev,
                scratchpad: text,
                updatedAt: new Date().toISOString(),
              }))
            }
              onSaveScratchpadToNote={handleSaveScratchpadToNote}
              onLogManualSession={(mins, domain, note) => logSession(mins, domain, note, 'manual')}
            />
          )}

          {activeTab === 'planner' && (
            <PlannerView
              tasks={data.tasks}
              goals={data.goals}
              schedule={data.schedule}
              sessions={data.sessions}
              exams={exams}
              subjects={subjects}
              completedLessonIds={completedCurriculumIds}
              decks={data.decks}
              cards={data.cards}
              quizzes={data.quizzes}
              mistakes={data.mistakes}
              userName={displayUser}
              companionName={displayCompanion}
              initialSubTab={plannerInitialSubTab}
              onClearInitialSubTab={() => setPlannerInitialSubTab(null)}
              onOpenWeeklyReview={() => setWeeklyReviewOpen(true)}
              onJumpToMistakes={jumpToMistakeBank}
              onJumpToQuiz={(quizId) => {
                if (quizId) setAutoStartQuizId(quizId);
                setActiveTab('quiz');
              }}
              onJumpToDeck={(deckId) => {
                if (deckId) setFlashcardInitialDeckId(deckId);
                setActiveTab('flashcards');
              }}
              onJumpToSubject={(subjectId, targetSubTab, options) => {
                setSubjectLessonTarget({
                  subjectId,
                  subTab: targetSubTab || 'lessons',
                  cppTopicId: options?.cppTopicId,
                  cppProblemId: options?.cppProblemId,
                  requestKey: Date.now(),
                });
                setActiveTab('subjects');
              }}
              onAddExam={handleAddExam}
              onUpdateExam={handleUpdateExam}
              onResetDefaultExams={handleResetDefaultExams}
              onDeleteExam={handleDeleteExam}
              onAddTask={(task: StudyTask) =>
                setData((prev) => ({
                  ...prev,
                  updatedAt: new Date().toISOString(),
                  tasks: [task, ...prev.tasks],
                }))
              }
              onUpdateTaskStatus={(taskId: string, status: TaskStatus) => {
                if (status === 'done') {
                  playSuccessChime();
                } else {
                  playSoftTap();
                }
                setData((prev) => ({
                  ...prev,
                  updatedAt: new Date().toISOString(),
                  tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, status } : t)),
                }));
              }}
              onDeleteTask={(taskId: string) =>
                setData((prev) => ({
                  ...prev,
                  updatedAt: new Date().toISOString(),
                  tasks: prev.tasks.filter((t) => t.id !== taskId),
                }))
              }
              onAddGoal={(goal: LearningGoal) =>
                setData((prev) => ({
                  ...prev,
                  updatedAt: new Date().toISOString(),
                  goals: [goal, ...prev.goals],
                }))
              }
              onToggleGoalMilestone={(goalId: string, milestoneId: string) =>
                setData((prev) => ({
                  ...prev,
                  updatedAt: new Date().toISOString(),
                  goals: prev.goals.map((g) =>
                    g.id === goalId
                      ? {
                          ...g,
                          milestones: g.milestones.map((m) =>
                            m.id === milestoneId ? { ...m, completed: !m.completed } : m
                          ),
                        }
                      : g
                  ),
                }))
              }
              onDeleteGoal={(goalId: string) =>
                setData((prev) => ({
                  ...prev,
                  updatedAt: new Date().toISOString(),
                  goals: prev.goals.filter((g) => g.id !== goalId),
                }))
              }
              onUpsertScheduleItem={(item: WeeklyScheduleItem) =>
                setData((prev) => {
                  const exists = prev.schedule.some((s) => s.id === item.id);
                  return {
                    ...prev,
                    updatedAt: new Date().toISOString(),
                    schedule: exists
                      ? prev.schedule.map((s) => (s.id === item.id ? item : s))
                      : [...prev.schedule, item],
                  };
                })
              }
              onDeleteScheduleItem={(id: string) =>
                setData((prev) => ({
                  ...prev,
                  updatedAt: new Date().toISOString(),
                  schedule: prev.schedule.filter((s) => s.id !== id),
                }))
              }
              onImportRoadmap={(goal, newTasks, newSchedule) => {
                setData((prev) => ({
                  ...prev,
                  updatedAt: new Date().toISOString(),
                  goals: [goal, ...prev.goals],
                  tasks: [...newTasks, ...prev.tasks],
                  schedule: [
                    ...prev.schedule.filter(
                      (s) => !newSchedule.some((ns) => ns.dayIndex === s.dayIndex && ns.slot === s.slot)
                    ),
                    ...newSchedule,
                  ],
                }));
                showToast(`${displayCompanion} đã đưa lộ trình AI gồm ${newTasks.length} nhiệm vụ vào Kế hoạch rồi nhé ✨`);
              }}
            />
          )}

          {activeTab === 'studio3d' && (
            <Math3DWorkspaceView
              lastStudyTabLabel={
                NAV_ITEMS.find((item) => item.id === lastStudyTabRef.current)?.shortLabel || 'Hôm nay'
              }
              onBackToStudy={() => {
                const target =
                  lastStudyTabRef.current === 'studio3d' || lastStudyTabRef.current === 'capture'
                    ? 'today'
                    : lastStudyTabRef.current;
                handleNavigateTab(target);
              }}
              initialPrompt={math3DInitialPrompt}
              initialScene={math3DInitialScene}
              initialProblemCapture={pendingMath3DProblemCapture}
              onConsumeInitialProblemCapture={() => setPendingMath3DProblemCapture(null)}
              onRequestRegionCaptureFor3D={() => {
                const target =
                  lastStudyTabRef.current === 'studio3d' || lastStudyTabRef.current === 'capture'
                    ? 'today'
                    : lastStudyTabRef.current;
                handleNavigateTab(target);
                window.requestAnimationFrame(() => {
                  window.requestAnimationFrame(() => {
                    handleStartRegionCapture('math3d');
                  });
                });
              }}
              subjectHint={subjectContext?.title}
              aiModel={data.settings.aiModel || DEFAULT_GEMINI_MODEL}
              companionName={displayCompanion}
              onInsertSceneToTutor={handleInsertMath3DToTutor}
              onCaptureSnapshotToTutor={handleCapture3DSnapshotToTutor}
              onSaveSceneToNotes={({ title, content }) => {
                const today = getTodayDateStr();
                const note: Note = {
                  id: createId('note'),
                  title,
                  domain: 'exam',
                  tags: ['toan-3d', 'oxyz'],
                  content,
                  pinned: false,
                  nextReviewDate: addDaysToDateStr(today, 3),
                  reviewIntervalDays: 3,
                  createdAt: today,
                  updatedAt: today,
                };
                handleSaveNote(note, false);
                showToast(`Đã lưu mô hình 3D "${title}" vào Sổ tay Tri thức 📒`);
              }}
            />
          )}

          {activeTab === 'capture' && (
            <RegionCaptureHubView
              lastStudyTabLabel={
                NAV_ITEMS.find((item) => item.id === lastStudyTabRef.current)?.shortLabel || 'Hôm nay'
              }
              companionName={displayCompanion}
              onLaunchCapture={(dest) => {
                const target =
                  lastStudyTabRef.current === 'capture' || lastStudyTabRef.current === 'studio3d'
                    ? 'today'
                    : lastStudyTabRef.current;
                handleNavigateTab(target);
                window.requestAnimationFrame(() => {
                  window.requestAnimationFrame(() => {
                    handleStartRegionCapture(dest);
                  });
                });
              }}
              onSendSavedToTutor={(rec: SavedRegionCaptureRecord) => {
                const target =
                  lastStudyTabRef.current === 'capture' || lastStudyTabRef.current === 'studio3d'
                    ? 'today'
                    : lastStudyTabRef.current;
                if (target === 'tutor') {
                  setPendingTutorRegion(rec);
                  handleNavigateTab('tutor');
                } else {
                  setPendingDrawerRegion(rec);
                  setDrawerOpen(true);
                }
              }}
              onSendSavedToMath3D={(rec: SavedRegionCaptureRecord) => {
                setPendingMath3DProblemCapture(rec);
                handleNavigateTab('studio3d');
              }}
            />
          )}

          {activeTab === 'guide' && (
            <GuideView
              onNavigateTab={handleNavigateTab}
              initialCategory={guideInitialTarget?.category ?? null}
              initialQuery={guideInitialTarget?.query ?? null}
              requestKey={guideInitialTarget?.requestKey}
              onClearInitialTarget={() => setGuideInitialTarget(null)}
            />
          )}
          </Suspense>
          </ViewErrorBoundary>
          </div>
        </main>

        {/* Global Floating Study Dock — live timer, ticking sound, music & 1-tap study utilities */}
        <GlobalStudyDock
          activeTab={activeTab}
          pomodoro={pomodoro}
          scratchpad={data.scratchpad}
          companionName={displayCompanion}
          onTogglePlayPause={() => {
            resumeAudioContext();
            setPomodoro((prev) => ({
              ...prev,
              isRunning: !prev.isRunning,
              pendingTransition: null,
            }));
          }}
          onResetTimer={handleResetTimer}
          onSelectFocusPreset={handleSelectFocusPreset}
          onToggleAutoCycle={handleToggleAutoCycle}
          onSelectAutoCyclePreset={handleSelectAutoCyclePreset}
          onTransitionPrimaryAction={handleTransitionPrimaryAction}
          onTransitionSecondaryAction={handleTransitionSecondaryAction}
          onTransitionStop={handleTransitionStop}
          onChangeScratchpad={(text) =>
              setData((prev) => ({
                ...prev,
                scratchpad: text,
                updatedAt: new Date().toISOString(),
              }))
            }
          onSaveScratchpadToNote={handleSaveScratchpadToNote}
          onOpenFocusFullscreen={() => {
            handleNavigateTab('focus');
            setFocusFullscreen(true);
          }}
          onOpenFocusMusicStudio={() => {
            setFocusFullscreen(false);
            handleNavigateTab('focus');
            window.setTimeout(() => {
              window.dispatchEvent(new CustomEvent(OPEN_FOCUS_MUSIC_EVENT));
            }, 180);
          }}
          onOpenTutorDrawer={() => setDrawerOpen(true)}
          onStartRegionCapture={() => handleStartRegionCapture('tutor')}
          onCollapsedChange={setDockCollapsed}
        />
      </div>

      {/* Mobile "Thêm" Slide-up Sheet */}
      {mobileMoreOpen && (
        <div
          className="md:hidden fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px] flex items-end"
          onClick={() => setMobileMoreOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-h-[82dvh] overflow-y-auto rounded-t-2xl border-t border-[#E5E2D9] dark:border-[#262623] bg-[#F7F6F2] dark:bg-[#121211] p-4 pb-6 space-y-3 shadow-2xl"
          >
            <div className="flex items-center justify-between px-1">
              <span className="text-sm font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                Không gian học &amp; Công cụ ✨
              </span>
              <button
                type="button"
                onClick={() => setMobileMoreOpen(false)}
                className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg text-[#6B655E] dark:text-[#9B958C]"
                aria-label="Đóng menu thêm"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Quick capture & audio strip on mobile */}
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => {
                  playSoftTap();
                  setMobileMoreOpen(false);
                  handleStartRegionCapture('tutor');
                }}
                className="min-h-[44px] px-2.5 py-2 rounded-xl border border-amber-300/90 dark:border-amber-700/75 bg-amber-50/90 dark:bg-amber-950/55 text-xs font-medium text-amber-950 dark:text-amber-200 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Scissors className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Khoanh Hỏi</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  playSoftTap();
                  setMobileMoreOpen(false);
                  handleStartRegionCapture('math3d');
                }}
                className="min-h-[44px] px-2.5 py-2 rounded-xl border border-indigo-300/90 dark:border-indigo-700/75 bg-indigo-50/90 dark:bg-indigo-950/55 text-xs font-medium text-indigo-950 dark:text-indigo-200 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Box className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Khoanh 3D</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  handleToggleCelebrationSound();
                }}
                className="min-h-[44px] px-2.5 py-2 rounded-xl border border-[#E5E2D9] dark:border-[#2C2B28] bg-[#FFFFFF] dark:bg-[#1A1A18] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {celebrationSoundOn ? (
                  <Volume2 className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <VolumeX className="w-3.5 h-3.5 shrink-0" />
                )}
                <span className="truncate">{celebrationSoundOn ? 'Âm bật' : 'Âm tắt'}</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {MOBILE_MORE_NAV.map((item) => {
                const Icon = NAV_ICON_MAP[item.id];
                const active = activeTab === item.id;
                const isRunningFocus = item.id === 'focus' && pomodoro.isRunning;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      handleNavigateTab(item.id);
                      setMobileMoreOpen(false);
                    }}
                    className={`min-h-[48px] px-3.5 py-2.5 rounded-xl border text-left flex items-center justify-between gap-2 text-xs font-medium active:scale-[0.98] transition-transform cursor-pointer ${
                      active
                        ? 'border-[#1C1917] bg-[#1C1917] text-[#F7F6F2] dark:border-[#F2EFE9] dark:bg-[#F2EFE9] dark:text-[#121211]'
                        : 'border-[#E5E2D9] dark:border-[#2C2B28] bg-[#FFFFFF] dark:bg-[#1A1A18] text-[#1C1917] dark:text-[#F2EFE9]'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2 min-w-0">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.shortLabel === 'Toàn diện' ? item.label : item.shortLabel}</span>
                    </span>
                    {isRunningFocus && (
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                    )}
                  </button>
                );
              })}

              {/* 10-Mood Color Spaces & 6 Desk Patterns (Mobile Quick Switcher) */}
              <div className="col-span-2 pt-1 space-y-2">
                <div className="flex items-center justify-between gap-2 px-0.5">
                  <p className="text-[11px] font-medium text-[#6B655E] dark:text-[#9B958C]">
                    Đổi gió · 10 nền &amp; họa tiết
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      playSoftTap();
                      handleToggleDailyAutoMood();
                    }}
                    aria-pressed={dailyAutoMood}
                    className={`px-2 py-0.5 rounded-full border text-[10.5px] font-medium transition-colors cursor-pointer ${
                      dailyAutoMood
                        ? 'border-amber-400/80 dark:border-amber-600/70 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200'
                        : 'border-[#E5E2D9] dark:border-[#2E3238] text-[#6B655E] dark:text-[#9B958C]'
                    }`}
                  >
                    {dailyAutoMood ? '✨ Tự đổi: Bật' : 'Tự đổi/ngày'}
                  </button>
                </div>
                <div className="grid grid-cols-5 gap-1.5">
                  {MOOD_THEMES.map((mood) => {
                    const active = moodTheme === mood.id;
                    return (
                      <button
                        key={mood.id}
                        type="button"
                        onClick={() => {
                          playSoftTap();
                          handleSelectMoodTheme(mood.id);
                        }}
                        aria-pressed={active}
                        className={`min-h-[48px] px-1 py-1.5 rounded-xl border flex flex-col items-center justify-center gap-1 text-center transition-all cursor-pointer ${
                          active
                            ? 'border-[#1C1917] dark:border-[#6079A3] bg-[#FFFFFF] dark:bg-[#22304A] text-[#1C1917] dark:text-[#F1F5F9] font-semibold'
                            : 'border-[#E5E2D9] dark:border-[#243147] bg-[#FFFFFF]/80 dark:bg-[#131B2C] text-[#6B655E] dark:text-[#9AA8BE]'
                        }`}
                      >
                        <span
                          className="w-4 h-4 rounded-full border flex items-center justify-center"
                          style={{ backgroundColor: mood.swatchBg, borderColor: mood.swatchBorder }}
                          aria-hidden="true"
                        >
                          <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: mood.swatchAccent }} />
                        </span>
                        <span className="text-[10px] leading-tight whitespace-nowrap truncate max-w-full">
                          {mood.id === 'espresso' ? 'Cà Phê' : mood.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {BG_PATTERNS.map((pat) => {
                    const active = bgPattern === pat.id;
                    return (
                      <button
                        key={pat.id}
                        type="button"
                        onClick={() => {
                          playSoftTap();
                          handleSelectBgPattern(pat.id);
                        }}
                        aria-pressed={active}
                        className={`min-h-[36px] px-2 py-1 rounded-lg border text-[11px] font-medium whitespace-nowrap cursor-pointer ${
                          active
                            ? 'border-[#1C1917] dark:border-[#F2EFE9] bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312]'
                            : 'border-[#E5E2D9] dark:border-[#243147] bg-[#FFFFFF]/80 dark:bg-[#131B2C] text-[#6B655E] dark:text-[#9AA8BE]'
                        }`}
                      >
                        <span className="mr-1" aria-hidden="true">{pat.emoji}</span>
                        <span>{pat.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  playSoftTap();
                  handleToggleTheme();
                  setMobileMoreOpen(false);
                }}
                className="min-h-[48px] px-3.5 py-2.5 rounded-xl border border-[#E5E2D9] dark:border-[#2C2B28] bg-[#FFFFFF] dark:bg-[#1A1A18] text-left flex items-center gap-2 text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] active:scale-[0.98] transition-transform cursor-pointer"
              >
                {data.settings.theme === 'light' ? (
                  <>
                    <Moon className="w-4 h-4 shrink-0" />
                    <span>Chế độ tối</span>
                  </>
                ) : (
                  <>
                    <Sun className="w-4 h-4 shrink-0" />
                    <span>Chế độ sáng</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  playSoftTap();
                  setMobileMoreOpen(false);
                  setSettingsOpen(true);
                }}
                className="min-h-[48px] px-3.5 py-2.5 rounded-xl border border-[#E5E2D9] dark:border-[#2C2B28] bg-[#FFFFFF] dark:bg-[#1A1A18] text-left flex items-center gap-2 text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] active:scale-[0.98] transition-transform cursor-pointer"
              >
                <Settings className="w-4 h-4 shrink-0" />
                <span>Cài đặt & Sao lưu</span>
              </button>

              {data.settings.privacyLock?.enabled && (
                <button
                  type="button"
                  onClick={() => {
                    playSoftTap();
                    setMobileMoreOpen(false);
                    setIsLocked(true);
                  }}
                  className="min-h-[48px] px-3.5 py-2.5 rounded-xl border border-[#E5E2D9] dark:border-[#2C2B28] bg-[#FFFFFF] dark:bg-[#1A1A18] text-left flex items-center gap-2 text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] active:scale-[0.98] transition-transform cursor-pointer"
                >
                  <Lock className="w-4 h-4 shrink-0" />
                  <span>Khóa màn hình</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Crisp 5-Button Mobile Bottom Navigation Bar (4 primary tabs + Thêm) */}
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-30 h-16 border-t border-[#E5E2D9] dark:border-[#262623] bg-[#F7F6F2]/95 dark:bg-[#121211]/95 backdrop-blur-sm grid grid-cols-5 overflow-x-hidden"
        aria-label="Điều hướng di động"
      >
        {MOBILE_BOTTOM_NAV.map((item) => {
          const Icon = NAV_ICON_MAP[item.id];
          const active = activeTab === item.id;
          const badge =
            item.id === 'quiz' && unresolvedMistakesCount > 0
              ? unresolvedMistakesCount
              : item.id === 'flashcards' && dueCount > 0
                ? dueCount
                : undefined;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                handleNavigateTab(item.id);
                setMobileMoreOpen(false);
              }}
              aria-current={active ? 'page' : undefined}
              className={`relative min-w-0 min-h-[44px] px-1 flex flex-col items-center justify-center gap-1 active:scale-[0.98] transition-all cursor-pointer ${
                active
                  ? 'text-[#1C1917] dark:text-[#F2EFE9] font-semibold'
                  : 'text-[#6B655E] dark:text-[#9B958C]'
              }`}
            >
              <div className="relative">
                <Icon className="w-[18px] h-[18px]" />
                {badge ? (
                  <span className="absolute -top-1.5 -right-2.5 px-1 min-w-[15px] h-[15px] rounded-full bg-amber-600 text-white text-[9px] font-sans font-semibold tabular-nums leading-[15px] text-center">
                    {badge > 99 ? '99+' : badge}
                  </span>
                ) : null}
              </div>
              <span className="text-[10.5px] leading-tight whitespace-nowrap truncate max-w-full">
                {item.shortLabel}
              </span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => {
            playSoftTap();
            setMobileMoreOpen((v) => !v);
          }}
          className={`relative min-w-0 min-h-[44px] px-1 flex flex-col items-center justify-center gap-1 active:scale-[0.98] transition-all cursor-pointer ${
            mobileMoreOpen || isMobileMoreTab(activeTab)
              ? 'text-[#1C1917] dark:text-[#F2EFE9] font-semibold'
              : 'text-[#6B655E] dark:text-[#9B958C]'
          }`}
          aria-expanded={mobileMoreOpen}
          aria-label="Mở thêm chức năng"
        >
          <div className="relative">
            <LayoutGrid className="w-[18px] h-[18px]" />
            {pomodoro.isRunning && (
              <span className="absolute -top-0.5 -right-1.5 w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            )}
          </div>
          <span className="text-[10.5px] leading-tight whitespace-nowrap">Thêm</span>
        </button>
      </nav>

      {/* Right Slide-Over Global AI Tutor Drawer (Lazy-loaded on open) */}
      {drawerOpen && activeThread && (
        <ViewErrorBoundary
          viewName={`Hỏi ${displayCompanion}`}
          onResetToToday={() => setDrawerOpen(false)}
        >
          <Suspense fallback={null}>
            <GlobalTutorDrawer
            open={drawerOpen}
            onClose={() => setDrawerOpen(false)}
            onExpandFullPage={() => {
              setDrawerOpen(false);
              handleNavigateTab('tutor');
            }}
            threads={chatThreads}
            activeThread={activeThread}
            onSelectThread={setActiveThreadId}
            onCreateNewThread={handleCreateNewThread}
            detectedContext={detectedContext}
            contextDismissed={contextDismissed}
            onDismissContext={() =>
              detectedContext && setDismissedContextId(detectedContext.id)
            }
            onRestoreContext={() => setDismissedContextId(null)}
            sending={tutorSending}
            errorMsg={tutorError}
            onClearError={() => setTutorError(null)}
            aiModel={data.settings.aiModel || DEFAULT_GEMINI_MODEL}
            onChangeAiModel={(model) => handleUpdateSettings({ aiModel: model })}
            aiStatus={aiStatus}
            onRefreshAIStatus={refreshAIStatus}
            userName={displayUser}
            companionName={displayCompanion}
            memories={tutorMemories}
            onAddMemory={handleAddTutorMemory}
            onUpdateMemory={handleUpdateTutorMemory}
            onDeleteMemory={handleDeleteTutorMemory}
            onSendMessage={({ text, attachment, includeContext }) =>
              void sendMessageToThread({
                text,
                attachment,
                contextInfo: includeContext ? detectedContext : null,
              })
            }
            hintMode={tutorHintMode}
            onToggleHintMode={handleToggleHintMode}
            onSaveReplyToNote={handleSaveReplyToNote}
            onCreateFlashcardFromReply={handleCreateFlashcardFromReply}
            pendingAttachment={pendingDrawerAttachment}
            pendingPrompt={pendingDrawerPrompt}
            onConsumePendingDraft={() => {
              setPendingDrawerAttachment(null);
              setPendingDrawerPrompt(null);
            }}
            hiddenWhileCapturing={regionCaptureActive && regionCaptureHideDrawer}
            onStartRegionCapture={() => handleStartRegionCapture('tutor')}
            pendingRegionCapture={pendingDrawerRegion}
            onConsumePendingRegionCapture={() => setPendingDrawerRegion(null)}
            onOpenMath3DStudio={handleOpenMath3DStudio}
            onConvertRegionTo3D={handleConvertRegionTo3D}
          />
          </Suspense>
        </ViewErrorBoundary>
      )}

      {/* 1-Click Flashcard Creation Modal from AI Replies (Lazy-loaded on open) */}
      {quickCardDraft.open && (
        <Suspense fallback={null}>
          <QuickFlashcardModal
            open={quickCardDraft.open}
            initialFront={quickCardDraft.front}
            initialBack={quickCardDraft.back}
            initialExample={quickCardDraft.example}
            initialDomain={quickCardDraft.domain}
            decks={data.decks}
            companionName={displayCompanion}
            onClose={() => setQuickCardDraft((prev) => ({ ...prev, open: false }))}
            onSave={handleSaveFlashcardsDraft}
          />
        </Suspense>
      )}

      {/* Global Command Palette Ultra (Ctrl+K, Lazy-loaded on open) */}
      {paletteOpen && (
        <Suspense fallback={null}>
          <CommandPalette
            open={paletteOpen}
            onClose={() => setPaletteOpen(false)}
            data={data}
            subjects={subjects}
            sidebarCollapsed={sidebarCollapsed}
            moodTheme={moodTheme}
            onSelectMoodTheme={handleSelectMoodTheme}
            bgPattern={bgPattern}
            onSelectBgPattern={handleSelectBgPattern}
            dailyAutoMood={dailyAutoMood}
            onToggleDailyAutoMood={handleToggleDailyAutoMood}
            onNavigate={handleNavigateTab}
            onSelectNote={setSelectedNoteId}
            onStartQuiz={(quizId) => {
              setAutoStartQuizId(quizId);
              setActiveTab('quiz');
            }}
            onOpenDeck={(deckId) => {
              setFlashcardInitialDeckId(deckId);
              setActiveTab('flashcards');
            }}
            onOpenMistakes={jumpToMistakeBank}
            onToggleTheme={handleToggleTheme}
            onToggleSidebar={handleToggleSidebar}
            onOpenSettings={() => setSettingsOpen(true)}
            onOpenTutorDrawer={() => setDrawerOpen(true)}
            onOpenStudyPackImporter={() => handleOpenStudyPackImporter()}
            onStartFocus25={handleStartFocus25}
            onOpenStudyMethod={(methodId) => {
              setRequestedFocusMethodId(methodId);
              handleNavigateTab('focus');
            }}
            onOpenLectureTranscriber={() => {
              setActiveTab('notes');
              setLectureTranscriberKey((k) => k + 1);
            }}
            onOpenVoiceEng101={() => {
              setVoiceInitialScenario('eng101_speaking');
              setActiveTab('voice');
            }}
            onDownloadBackup={handleDownloadBackup}
            onOpenPlannerSubTab={(subTab) => {
              setPlannerInitialSubTab(subTab);
              setActiveTab('planner');
            }}
            onOpenSubjectLesson={(subjectId, lessonId) => {
              setSubjectLessonTarget({
                subjectId,
                lessonId,
                subTab: 'lessons',
                requestKey: Date.now(),
              });
              setActiveTab('subjects');
            }}
            onOpenCppProblem={(problemId: string, topicId: CppArenaTopicId) => {
              const cppSubject =
                subjects.find((s) => s.code.toUpperCase() === 'CS101') ||
                subjects.find((s) => s.id === 'subj-cs101') ||
                subjects[0];
              setSubjectLessonTarget({
                subjectId: cppSubject?.id || 'subj-cs101',
                subjectCode: cppSubject?.code || 'CS101',
                subTab: 'cpp_arena',
                cppTopicId: topicId,
                cppProblemId: problemId,
                requestKey: Date.now(),
              });
              setActiveTab('subjects');
            }}
            onOpenGuideTopic={(category, query) => {
              setGuideInitialTarget({
                category,
                query,
                requestKey: Date.now(),
              });
              setActiveTab('guide');
            }}
            onStartRegionCaptureTutor={() => {
              window.requestAnimationFrame(() => {
                window.requestAnimationFrame(() => {
                  handleStartRegionCapture('tutor');
                });
              });
            }}
            onStartRegionCapture3D={() => {
              window.requestAnimationFrame(() => {
                window.requestAnimationFrame(() => {
                  handleStartRegionCapture('math3d');
                });
              });
            }}
          />
        </Suspense>
      )}

      {/* Settings & Sync Modal (Lazy-loaded on open) */}
      {settingsOpen && (
        <Suspense fallback={null}>
          <SettingsModal
            open={settingsOpen}
            onClose={() => setSettingsOpen(false)}
            data={data}
            aiStatus={aiStatus}
            onRefreshAIStatus={refreshAIStatus}
            onUpdateSettings={handleUpdateSettings}
            onImportFullData={(nextData) => {
              const normalized = normalizeScholarData(nextData);
              setData(normalized);
              setSelectedNoteId(normalized.notes[0]?.id || null);
            }}
            onProfileRestored={(restoredData, restoredChatThreads) => {
              preHydrationPendingDataRef.current = null;
              preHydrationImmediateRef.current = false;
              autosaveCoordinatorRef.current?.resetForGenerationChange();
              invalidatePendingChatThreadsPersist();
              invalidatePendingTutorOverlayPersist();
              resetInMemoryChatTombstonesForGeneration();
              setHasPendingDirtyData(false);
              const normalized = normalizeScholarData(restoredData);
              skipAutosaveDataRef.current = normalized;
              autosaveCoordinatorRef.current?.setCommittedBase(normalized, 0);
              setData(normalized);
              setSelectedNoteId(normalized.notes[0]?.id || null);
              setSubjects(loadSubjects());
              setCompletedCurriculumIds(loadCompletedCurriculumIds());
              setExams(loadExams());
              const applyRestoredThreads = (nextThreads: ChatThread[]) => {
                skipRedundantChatCanonicalRef.current = serializeChatThreadsCanonical(nextThreads);
                setChatThreads(nextThreads);
                const restoredActive = loadActiveThreadId();
                setActiveThreadId(
                  restoredActive && nextThreads.some((t) => t.id === restoredActive)
                    ? restoredActive
                    : nextThreads[0]?.id || ''
                );
                setChatHydrated(true);
              };
              if (Array.isArray(restoredChatThreads) && restoredChatThreads.length > 0) {
                applyRestoredThreads(restoredChatThreads);
              } else {
                chatHydratedRef.current = false;
                void hydrateChatThreadsFromIDBStrict()
                  .then((chatSnap) => {
                    if (!chatSnap.ok) {
                      markRecoveryRequired(
                        chatSnap.error ||
                          'Không thể đọc lịch sử trò chuyện sau khi khôi phục. Vui lòng tải lại trang.'
                      );
                      return;
                    }
                    const idbThreads = chatSnap.threads;
                    const nextThreads =
                      idbThreads && idbThreads.length > 0 ? idbThreads : loadChatThreads();
                    applyRestoredThreads(nextThreads);
                    window.setTimeout(() => {
                      chatHydratedRef.current = true;
                    }, 0);
                  })
                  .catch(() => {
                    markRecoveryRequired(
                      'Không thể đọc lịch sử trò chuyện sau khi khôi phục. Vui lòng tải lại trang.'
                    );
                  });
              }
              setTutorMemories(loadTutorMemories());
              setSubjectsResetKey((k) => k + 1);
              showToast(
                `${displayCompanion} đã khôi phục toàn bộ hồ sơ học tập (giữ nguyên Gemini API Key) ✨`
              );
            }}
            onCleanSlateReset={handleCleanSlateReset}
            onOpenOnboarding={() => setOnboardingOpen(true)}
            onLockNow={() => setIsLocked(true)}
            moodTheme={moodTheme}
            onSelectMoodTheme={handleSelectMoodTheme}
            bgPattern={bgPattern}
            onSelectBgPattern={handleSelectBgPattern}
            dailyAutoMood={dailyAutoMood}
            onToggleDailyAutoMood={handleToggleDailyAutoMood}
          />
        </Suspense>
      )}

      {/* Weekly AI Report & Milestones Modal (Lazy-loaded on open) */}
      {weeklyReviewOpen && (
        <Suspense fallback={null}>
          <WeeklyReviewModal
            open={weeklyReviewOpen}
            onClose={() => setWeeklyReviewOpen(false)}
            data={data}
            exams={exams}
            completedCurriculumIds={completedCurriculumIds}
            onSaveNote={handleSaveNote}
          />
        </Suspense>
      )}

      {/* Smart PDF / Slide / Photo / Syllabus → Full Study Pack AI Importer Modal */}
      {studyPackModalOpen && (
        <Suspense fallback={null}>
          <StudyPackImporterModal
            open={studyPackModalOpen}
            onClose={() => setStudyPackModalOpen(false)}
            subjects={subjects}
            initialSubjectId={studyPackInitialSubjectId}
            userName={displayUser}
            companionName={displayCompanion}
            onSaveStudyPack={handleSaveStudyPack}
            onScheduleSpacedReviews={handleScheduleSpacedReviews}
            onOpenSavedLesson={(subjId, lessonId) => {
              setStudyPackModalOpen(false);
              setSubjectLessonTarget({
                subjectId: subjId,
                lessonId,
                requestKey: Date.now(),
              });
              setActiveTab('subjects');
            }}
          />
        </Suspense>
      )}

      {/* 1-Minute Personal Onboarding Wizard (Lazy-loaded on open) */}
      {onboardingOpen && (
        <Suspense fallback={null}>
          <OnboardingWizardModal
            open={onboardingOpen}
            initialUserName={displayUser}
            initialCompanionName={displayCompanion}
            initialDailyTargetMinutes={data.settings.dailyTargetMinutes}
            onClose={() => setOnboardingOpen(false)}
            onComplete={handleCompleteOnboarding}
          />
        </Suspense>
      )}

      {/* Privacy Lock Screen Overlay (Lazy-loaded when locked) */}
      {isLocked && data.settings.privacyLock?.enabled && (
        <Suspense fallback={null}>
          <PrivacyLockScreen
            lockConfig={data.settings.privacyLock}
            userName={displayUser}
            companionName={displayCompanion}
            onUnlock={() => setIsLocked(false)}
          />
        </Suspense>
      )}

      {/* Quiet Toast Feedback */}
      {toastMsg && (
        <div className="fixed bottom-32 md:bottom-20 right-4 sm:right-6 z-[140] pointer-events-none max-w-md">
          <div className="pointer-events-auto px-4 py-3 rounded-xl border border-[#E6E2DA] dark:border-[#34322E] bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium shadow-lg flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400 dark:text-emerald-600" />
            <span className="leading-snug">{toastMsg}</span>
            {toastAction && (
              <button
                type="button"
                onClick={() => {
                  const fn = toastAction.onClick;
                  setToastMsg(null);
                  setToastAction(null);
                  fn();
                }}
                className="ml-1 px-2.5 py-1 rounded-lg bg-[#FAF9F6] text-[#1C1917] dark:bg-[#141312] dark:text-[#F2EFE9] text-[11px] font-semibold whitespace-nowrap hover:opacity-90 transition-opacity shrink-0 cursor-pointer"
              >
                {toastAction.label}
              </button>
            )}
          </div>
        </div>
      )}
      {/* Global Quiet Region Capture ("Khoanh vùng hỏi Em / Vẽ 3D từ đề" - Alt+S, Lazy-loaded on open) */}
      {regionCaptureActive && (
        <Suspense fallback={null}>
          <RegionCaptureOverlay
            open={regionCaptureActive}
            activeTab={activeTab}
            drawerOpen={drawerOpen}
            hideDrawer={regionCaptureHideDrawer}
            defaultDestination={regionCaptureDefaultDest}
            onToggleHideDrawer={() => setRegionCaptureHideDrawer((v) => !v)}
            onCancel={() => {
              setRegionCaptureActive(false);
              setRegionCaptureHideDrawer(false);
            }}
            onCaptured={handleRegionCaptured}
          />
        </Suspense>
      )}

      {/* Global Subtle Floating Indicator while Em keeps replying in the background */}
      {bgTutorStreams.length > 0 && !drawerOpen && activeTab !== 'tutor' && (
        <button
          type="button"
          onClick={() => {
            playSoftTap();
            setActiveThreadId(bgTutorStreams[0].threadId);
            setDrawerOpen(true);
          }}
          className="fixed bottom-20 right-4 z-[85] inline-flex items-center gap-2 px-3.5 py-2 rounded-full border border-amber-300/90 dark:border-amber-700/80 bg-[#FFFFFF]/95 dark:bg-[#1C1B19]/95 backdrop-blur-xs shadow-lg text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-amber-50 dark:hover:bg-amber-950/40 transition-colors cursor-pointer"
          title="Nhấn để mở lại khung Hỏi Em — câu trả lời vẫn đang được tạo ngầm"
        >
          <Loader2 className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 animate-spin shrink-0" />
          <span>
            {bgTutorStreams.length > 1
              ? `${displayCompanion} đang trả lời (${bgTutorStreams.length})...`
              : `${displayCompanion} đang trả lời...`}
          </span>
          <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-300 underline underline-offset-2">
            Mở xem
          </span>
        </button>
      )}

      {/* Global Subtle Celebration Canvas + Warm Toast from Companion */}
      <CelebrationOverlay companionName={displayCompanion} />
    </div>

    {externalRestoreBlocking && (
      <div
        role="alertdialog"
        aria-modal="true"
        data-testid="external-restore-lock-overlay"
        className="fixed inset-0 z-[220] bg-[#141312]/55 backdrop-blur-xs flex items-center justify-center p-4"
      >
        <div className="max-w-md w-full rounded-2xl border border-amber-300 dark:border-amber-700/70 bg-[#FFFFFF] dark:bg-[#1C1B19] p-5 shadow-xl space-y-2 text-center">
          <p className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
            Một tab ScholarOS khác đang khôi phục hồ sơ
          </p>
          <p className="text-xs text-[#6B655E] dark:text-[#9B958C] leading-relaxed">
            Tạm khóa chỉnh sửa trong giây lát để bảo toàn dữ liệu và đồng bộ phiên bản mới nhất…
          </p>
        </div>
      </div>
    )}
    </>
  );
}

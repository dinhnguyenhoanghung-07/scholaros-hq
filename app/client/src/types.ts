export type DomainId = 'it' | 'language' | 'exam' | 'reading';

export interface DomainInfo {
  id: DomainId;
  label: string;
  shortLabel: string;
  icon: string;
}

export const DOMAINS: DomainInfo[] = [
  { id: 'it', label: 'Lập trình & Công nghệ', shortLabel: 'Lập trình', icon: '💻' },
  { id: 'language', label: 'Ngoại ngữ', shortLabel: 'Ngoại ngữ', icon: '🌿' },
  { id: 'exam', label: 'Ôn thi & Chuyên ngành', shortLabel: 'Ôn thi', icon: '📖' },
  { id: 'reading', label: 'Đọc sách & Tự học', shortLabel: 'Đọc sách', icon: '☕' },
];

export const DOMAIN_MAP: Record<DomainId, DomainInfo> = {
  it: DOMAINS[0],
  language: DOMAINS[1],
  exam: DOMAINS[2],
  reading: DOMAINS[3],
};

export const DOMAIN_TINTS: Record<
  DomainId,
  { badge: string; dot: string; subtleBg: string }
> = {
  it: {
    badge:
      'bg-indigo-50/90 text-indigo-700 border-indigo-200/80 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800/60',
    dot: 'bg-indigo-500 dark:bg-indigo-400',
    subtleBg: 'bg-indigo-50/50 dark:bg-indigo-950/20',
  },
  language: {
    badge:
      'bg-emerald-50/90 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60',
    dot: 'bg-emerald-500 dark:bg-emerald-400',
    subtleBg: 'bg-emerald-50/50 dark:bg-emerald-950/20',
  },
  exam: {
    badge:
      'bg-amber-50/90 text-amber-800 border-amber-200/80 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60',
    dot: 'bg-amber-500 dark:bg-amber-400',
    subtleBg: 'bg-amber-50/50 dark:bg-amber-950/20',
  },
  reading: {
    badge:
      'bg-rose-50/90 text-rose-700 border-rose-200/80 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/60',
    dot: 'bg-rose-500 dark:bg-rose-400',
    subtleBg: 'bg-rose-50/50 dark:bg-rose-950/20',
  },
};

export type ActiveTab =
  | 'today'
  | 'tutor'
  | 'research'
  | 'voice'
  | 'subjects'
  | 'skills'
  | 'notes'
  | 'library'
  | 'google'
  | 'flashcards'
  | 'quiz'
  | 'focus'
  | 'planner'
  | 'studio3d'
  | 'capture'
  | 'guide';

export interface Note {
  id: string;
  title: string;
  domain: DomainId;
  tags: string[];
  content: string;
  pinned: boolean;
  // Incremental Reading spaced re-review fields
  nextReviewDate?: string; // YYYY-MM-DD
  reviewIntervalDays?: number;
  subjectId?: string;
  createdAt: string;
  updatedAt: string;
}

export type LibraryResourceType = 'book' | 'pdf' | 'video' | 'doc';
export type LibraryStatus = 'studying' | 'paused' | 'completed';

export interface LibraryResource {
  id: string;
  title: string;
  authorOrSource: string;
  type: LibraryResourceType;
  domain: DomainId;
  status: LibraryStatus;
  progressCurrent: number;
  progressTotal: number;
  unitLabel: string; // e.g., 'trang', 'bài', 'chương'
  url?: string;
  textContent?: string;
  linkedNoteId?: string;
  subjectId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Flashcard {
  id: string;
  deckId: string;
  front: string;
  back: string;
  ipa?: string;
  example?: string;
  tags?: string[];
  sourceMistakeId?: string;
  // Full SM-2 Spaced Repetition fields
  interval: number; // days
  easeFactor: number; // default 2.5
  repetitions: number;
  lapses: number;
  nextReview: string; // YYYY-MM-DD
  lastReviewed?: string;
}

export interface FlashcardDeck {
  id: string;
  title: string;
  description: string;
  domain: DomainId;
  isLanguageDeck?: boolean;
  speechLang?: string;
  studyDomain?: 'language' | 'code' | 'concept';
  subjectId?: string;
  createdAt: string;
}

export type QuizQuestionType = 'single' | 'multiple' | 'fill_blank' | 'code_output';

export interface QuizQuestion {
  id: string;
  type?: QuizQuestionType; // defaults to 'single'
  question: string;
  options: string[];
  correctIndex: number;
  correctIndices?: number[]; // for 'multiple'
  acceptedAnswers?: string[]; // for 'fill_blank' or text-based 'code_output'
  codeSnippet?: string; // for 'code_output'
  codeLanguage?: string;
  explanation: string;
}

export interface QuizAttempt {
  id: string;
  completedAt: string;
  score: number;
  total: number;
  durationSeconds: number;
}

export interface Quiz {
  id: string;
  title: string;
  domain: DomainId;
  timeLimitMinutes: number;
  questions: QuizQuestion[];
  attempts: QuizAttempt[];
  subjectId?: string;
  createdAt: string;
}

export interface MistakeItem {
  id: string;
  source: 'quiz' | 'flashcard';
  sourceId: string;
  sourceTitle: string;
  domain: DomainId;
  prompt: string;
  userWrongAnswer?: string;
  correctAnswer: string;
  explanation?: string;
  lapseCount: number;
  createdAt: string;
  resolved: boolean;
  aiAnalysis?: string;
  linkedCardId?: string;
}

export type CodeLanguage = 'cpp' | 'python' | 'javascript';

export interface CodeTestCase {
  input: string;
  expectedOutput: string;
  label?: string;
}

export type CodeVerdict = 'AC' | 'WA' | 'CE' | 'RE' | 'TLE';

export interface CodeTestCaseResult {
  index: number;
  label: string;
  input: string;
  expectedOutput: string;
  actualOutput: string;
  stderr?: string;
  status: CodeVerdict;
  timeMs: number;
}

export interface CodeRunResponse {
  language: CodeLanguage;
  compiled: boolean;
  compileError?: string;
  stdout?: string;
  stderr?: string;
  status: CodeVerdict;
  timeMs: number;
  testResults?: CodeTestCaseResult[];
  passed?: number;
  total?: number;
  verified?: boolean;
  verifiedSuiteHash?: string | null;
  engine?: string;
}

export interface TutorMemoryItem {
  id: string;
  text: string;
  createdAt: string;
}

export type TaskStatus = 'todo' | 'in_progress' | 'done';
export type TaskPriority = 'high' | 'medium' | 'low';

export interface StudyTask {
  id: string;
  title: string;
  domain: DomainId;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate?: string; // YYYY-MM-DD
  estimatedMinutes?: number;
  subjectId?: string;
  tags?: string[];
  dedupeKey?: string;
  createdAt: string;
}

export interface GoalMilestone {
  id: string;
  title: string;
  completed: boolean;
}

export interface LearningGoal {
  id: string;
  title: string;
  domain: DomainId;
  deadline: string; // YYYY-MM-DD
  dailyMinutes: number;
  milestones: GoalMilestone[];
  createdAt: string;
}

export type ScheduleSlot = 'morning' | 'afternoon' | 'evening';

export interface WeeklyScheduleItem {
  id: string;
  dayIndex: number; // 0 = Thứ 2 ... 6 = Chủ nhật
  slot: ScheduleSlot;
  topic: string;
  domain: DomainId;
  minutes: number;
}

export interface StudySession {
  id: string;
  date: string; // YYYY-MM-DD
  minutes: number;
  domain: DomainId;
  note: string;
  type: 'pomodoro' | 'micro_review' | 'quiz' | 'manual';
  plannedSeconds?: number;
  timerElapsedSeconds?: number;
  activeStudySeconds?: number;
  createdAt: string;
}

export interface DailyReflection {
  id: string;
  date: string; // YYYY-MM-DD
  highlight: string; // Hôm nay anh tâm đắc điều gì nhất?
  blocker: string; // Còn vướng chỗ nào?
  tomorrowPriority: string; // Ngày mai ưu tiên gì?
  aiEncouragement?: string;
  createdAt: string;
}

export interface CloudSyncConfig {
  supabaseUrl: string;
  supabaseAnonKey: string;
  syncKey: string;
  autoSync?: boolean;
  lastSyncedAt?: string;
}

export type AIProviderId = 'google';

export type ConcreteGeminiModelId =
  | 'gemini-helium'
  | 'gemini-4-neon'
  | 'gemini-4-carbon';

export type GeminiModelId = 'auto' | ConcreteGeminiModelId;

export type AIModelId = GeminiModelId;

export type UsedAIModelId = GeminiModelId;

export type TutorMode = 'feynman' | 'socratic' | 'cpp-review' | 'exam-cram';

export interface WebSearchSource {
  title: string;
  uri: string;
}

export interface PastedImageData {
  mimeType: string;
  data: string;
  name?: string;
}

export type AIFallbackReason =
  | 'gemini_quota_fallback'
  | 'gemini_unavailable_fallback';

export const DEFAULT_GEMINI_MODEL: GeminiModelId = 'gemini-4-neon';

export type AIModelSpeedTag = 'Siêu nhanh' | 'Cân bằng' | 'Chuyên sâu';

export type AIModelRoleTag =
  | 'Khuyên dùng'
  | 'Nhanh nhất'
  | 'Cân bằng'
  | 'Suy luận sâu nhất';

export interface AIModelDefinition {
  id: GeminiModelId;
  provider: AIProviderId;
  label: string;
  shortLabel: string;
  badgeTag: string;
  speedTag: AIModelSpeedTag;
  roleTag: AIModelRoleTag;
  roleBadge: string;
  shortTagline: string;
  purpose: string;
  bestFor: string;
  description: string;
}

export const GEMINI_MODELS: AIModelDefinition[] = [
  {
    id: 'auto',
    provider: 'google',
    label: 'Auto ✨ · Tự động chọn thông minh',
    shortLabel: 'Auto ✨',
    badgeTag: 'Auto ✨',
    speedTag: 'Cân bằng',
    roleTag: 'Khuyên dùng',
    roleBadge: 'Khuyên dùng',
    shortTagline:
      'Tự chọn Helium (siêu nhanh) · Neon (cân bằng) · Carbon (suy luận sâu nhất)',
    purpose:
      'Tự chọn Helium (siêu nhanh) · Neon (cân bằng) · Carbon (suy luận sâu nhất)',
    bestFor:
      'Tự chọn Helium (siêu nhanh) · Neon (cân bằng) · Carbon (suy luận sâu nhất)',
    description:
      'Auto ✨ · Tự động chọn thông minh giữa 3 model Google Gemini mới nhất',
  },
  {
    id: 'gemini-helium',
    provider: 'google',
    label: 'Gemini Helium',
    shortLabel: 'Helium',
    badgeTag: 'Helium',
    speedTag: 'Siêu nhanh',
    roleTag: 'Nhanh nhất',
    roleBadge: '⚡ Nhanh nhất',
    shortTagline:
      'Thế hệ mới thay thế Hydrogen — hỏi nhanh định nghĩa, dịch tiếng Anh, tóm tắt & tác vụ hằng ngày siêu tốc, tiết kiệm token.',
    purpose:
      '⚡ Nhanh nhất · Thế hệ mới thay thế Hydrogen — hỏi nhanh định nghĩa, dịch tiếng Anh, tóm tắt & tác vụ hằng ngày siêu tốc.',
    bestFor:
      'Hỏi nhanh định nghĩa, dịch tiếng Anh, tóm tắt & tác vụ hằng ngày siêu tốc, tiết kiệm token.',
    description:
      '⚡ Nhanh nhất · Thế hệ mới thay thế Hydrogen — hỏi nhanh định nghĩa, dịch tiếng Anh, tóm tắt & tác vụ hằng ngày siêu tốc.',
  },
  {
    id: 'gemini-4-neon',
    provider: 'google',
    label: 'Gemini 4 Neon',
    shortLabel: '4 Neon',
    badgeTag: '4 Neon',
    speedTag: 'Cân bằng',
    roleTag: 'Cân bằng',
    roleBadge: '⚖️ Cân bằng',
    shortTagline:
      'Cân bằng giữa Helium và Carbon — học bài Feynman/Socratic, viết code & hoàn thành tác vụ mượt mà.',
    purpose:
      '⚖️ Cân bằng · Cân bằng giữa Helium và Carbon — học bài Feynman/Socratic, viết code & hoàn thành tác vụ mượt mà.',
    bestFor:
      'Cân bằng giữa Helium và Carbon — học bài Feynman/Socratic, viết code & hoàn thành tác vụ mượt mà.',
    description:
      '⚖️ Cân bằng · Cân bằng giữa Helium và Carbon — học bài Feynman/Socratic, viết code & hoàn thành tác vụ mượt mà.',
  },
  {
    id: 'gemini-4-carbon',
    provider: 'google',
    label: 'Gemini 4 Carbon',
    shortLabel: '4 Carbon',
    badgeTag: '4 Carbon',
    speedTag: 'Chuyên sâu',
    roleTag: 'Suy luận sâu nhất',
    roleBadge: '🧠 Suy luận sâu nhất',
    shortTagline:
      'Model mạnh nhất của Google — giải Toán khó, debug C++ phức tạp, chứng minh & phân tích ảnh đề thi.',
    purpose:
      '🧠 Suy luận sâu nhất · Model mạnh nhất của Google — giải Toán khó, debug C++ phức tạp, chứng minh & phân tích ảnh đề thi.',
    bestFor:
      'Model mạnh nhất của Google — giải Toán khó, debug C++ phức tạp, chứng minh & phân tích ảnh đề thi.',
    description:
      '🧠 Suy luận sâu nhất · Model mạnh nhất của Google — giải Toán khó, debug C++ phức tạp, chứng minh & phân tích ảnh đề thi.',
  },
];

export const AI_PROVIDER_GROUPS: Array<{
  id: AIProviderId;
  label: string;
  models: AIModelDefinition[];
}> = [
  {
    id: 'google',
    label: 'Google Gemini (Helium & Gemini 4)',
    models: GEMINI_MODELS,
  },
];

const VALID_AI_MODEL_SET = new Set<string>(GEMINI_MODELS.map((m) => m.id));

export function normalizeGeminiModelId(value: unknown): GeminiModelId {
  if (typeof value === 'string') {
    const trimmed = value.trim();
    const lower = trimmed.toLowerCase();
    if (
      lower === 'gemini-4-argon' ||
      lower === 'gemini-4-hydrogen' ||
      lower === 'gemini-4-helium'
    ) {
      return 'gemini-helium';
    }
    if (VALID_AI_MODEL_SET.has(trimmed)) {
      return trimmed as GeminiModelId;
    }
  }
  return DEFAULT_GEMINI_MODEL;
}

export function getGeminiModelShortLabel(model?: UsedAIModelId | string): string {
  const normalized = normalizeGeminiModelId(model);
  const found = GEMINI_MODELS.find((m) => m.id === normalized);
  return found ? found.shortLabel : '4 Neon';
}

export function getAIModelDefinition(model?: UsedAIModelId | string): AIModelDefinition {
  const normalized = normalizeGeminiModelId(model);
  return GEMINI_MODELS.find((m) => m.id === normalized) || GEMINI_MODELS[0];
}

export type FontSizeScale = 'small' | 'medium' | 'large';
export type HeadingStylePreference = 'editorial' | 'modern';

export interface PrivacyLockConfig {
  enabled: boolean;
  salt: string;
  pinHash: string;
  autoLockOnLoad: boolean;
}

export interface AppSettings {
  theme: 'light' | 'dark';
  fontSize?: FontSizeScale; // default 'medium'
  headingStyle?: HeadingStylePreference; // default 'editorial' (Lora)
  dailyTargetMinutes: number;
  pomodoroMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  userName: string; // default "Anh"
  companionName: string; // default "Em"
  aiModel: GeminiModelId; // default "gemini-4-neon"
  geminiApiKey?: string; // optional client-entered Gemini API key
  privacyLock?: PrivacyLockConfig;
  cloudSync: CloudSyncConfig;
}

export interface ScholarData {
  version: number;
  updatedAt: string;
  notes: Note[];
  library: LibraryResource[];
  decks: FlashcardDeck[];
  cards: Flashcard[];
  quizzes: Quiz[];
  mistakes: MistakeItem[];
  tasks: StudyTask[];
  goals: LearningGoal[];
  schedule: WeeklyScheduleItem[];
  sessions: StudySession[];
  reflections: DailyReflection[];
  scratchpad: string;
  settings: AppSettings;
}

export type SM2Rating = 1 | 2 | 3 | 4; // 1=Quên, 2=Khó, 3=Tốt, 4=Dễ

export type VideoAspectRatio = '16:9' | '9:16';
export type VideoResolution = '360p' | '720p' | '1080p';
export type VideoDurationSeconds = 5 | 8 | 10;

export interface GeneratedVideoVersion {
  id: string;
  videoUrl: string;
  interactionId?: string;
  model: string;
  prompt: string;
  duration: string;
  durationSeconds: number;
  resolution: VideoResolution;
  aspectRatio: VideoAspectRatio;
  feedback?: string;
  createdAt?: string;
}

export interface TutorMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  usedModel?: UsedAIModelId;
  resolvedModel?: string;
  routingReason?: string;
  sources?: WebSearchSource[];
  pastedImages?: string[];
  tutorMode?: TutorMode;
  fallbackUsed?: boolean;
  fallbackReason?: AIFallbackReason;
  fallbackNotice?: string;
  illustrationUrl?: string;
  illustrationCaption?: string;
  illustrationModel?: string;
  videoUrl?: string;
  videoInteractionId?: string;
  videoModel?: string;
  videoDuration?: string;
  videoResolution?: VideoResolution;
  videoAspectRatio?: VideoAspectRatio;
  videoPrompt?: string;
}

export interface LanguageCoachFeedback {
  isNatural: boolean;
  verdict: string;
  corrected: string;
  grammarNotes: string[];
  alternatives: string[];
}

export interface RoleplayTurn {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  correction?: string;
  naturalAlternative?: string;
  warmNote?: string;
}

export interface TutorContextInfo {
  id: string;
  kind: 'note' | 'library' | 'flashcard' | 'quiz' | 'today' | 'code' | 'curriculum' | 'subject';
  label: string;
  title: string;
  content: string;
  domain?: DomainId;
}

export interface ChatAttachment {
  name: string;
  mimeType: string;
  data: string; // base64 without data: prefix
  kind?: 'image' | 'pdf' | 'text';
  textContent?: string;
}

export interface ChatIllustrationVersion {
  id: string;
  imageUrl: string;
  caption: string;
  model: string;
  prompt: string;
  userPrompt?: string;
  aspectRatio?: '16:9' | '1:1' | '4:3';
  tone?: 'light' | 'dark';
  feedback?: string;
  createdAt?: string;
}

export interface ChatIllustrationItem {
  id: string;
  topic: string;
  versions: ChatIllustrationVersion[];
  activeIndex: number;
  createdAt?: string;
  savedVersionIds?: string[];
  revising?: boolean;
  revisionError?: string | null;
}

export interface ChatVideoItem {
  id: string;
  topic: string;
  versions: GeneratedVideoVersion[];
  activeIndex: number;
  createdAt?: string;
  revising?: boolean;
  revisionError?: string | null;
}

export interface ChatMusicTrack {
  id: string;
  title: string;
  prompt: string;
  mode: 'full' | 'clip';
  model: string;
  instrumentalOnly: boolean;
  audioBase64: string;
  mimeType: string;
  description?: string;
  interactionId?: string;
  source?: 'focus' | 'tutor';
  createdAt: number;
}

export type ChatMessageMediaKind = 'illustration' | 'video' | 'music' | 'math3d';

export interface Math3DPoint {
  id: string;
  label: string;
  coords: [number, number, number];
  color?: string;
}

export interface Math3DSegment {
  from: string;
  to: string;
  dashed?: boolean;
  color?: string;
  thickness?: number;
  label?: string;
}

export interface Math3DFace {
  pointIds: string[];
  color?: string;
  opacity?: number;
  isCrossSection?: boolean;
  label?: string;
}

export interface Math3DVector {
  from: [number, number, number];
  to: [number, number, number];
  label?: string;
  color?: string;
}

export interface Math3DSphere {
  center: [number, number, number];
  radius: number;
  color?: string;
  label?: string;
}

export interface Math3DPlane {
  normal: [number, number, number];
  d: number; // ax + by + cz + d = 0
  size?: number;
  color?: string;
  opacity?: number;
  label?: string;
}

export interface Math3DSurface {
  expression: string; // z = f(x, y, t)
  xRange?: [number, number];
  yRange?: [number, number];
  resolution?: number;
  color?: string;
  wireframe?: boolean;
  label?: string;
}

export interface Math3DSceneSpec {
  id: string;
  title: string;
  category?: 'solid-geometry' | 'oxyz-analytic' | 'surface-function' | 'vector';
  prompt: string;
  summary?: string;
  keyFormulas?: string[];
  axisBounds?: number;
  showAxes?: boolean;
  showGrid?: boolean;
  points: Math3DPoint[];
  segments: Math3DSegment[];
  faces: Math3DFace[];
  vectors?: Math3DVector[];
  spheres?: Math3DSphere[];
  planes?: Math3DPlane[];
  surface?: Math3DSurface;
  sliderParam?: {
    label: string;
    min: number;
    max: number;
    step: number;
    initial: number;
    unit?: string;
  };
  usedModel?: string;
  createdAt?: string;
}

export interface RegionCapturePayload {
  id: string;
  imageDataUrl: string;
  base64: string;
  mimeType: string;
  sizeBytes: number;
  width: number;
  height: number;
  extractedText: string;
  sourceLabel: string;
  capturedAt: string;
}

export interface SavedRegionCaptureRecord extends RegionCapturePayload {
  destination: 'tutor' | 'math3d';
}

export interface ChatThreadMessage extends TutorMessage {
  createdAt: string;
  contextLabel?: string;
  attachmentName?: string;
  attachmentMimeType?: string;
  attachmentPreviewUrl?: string;
  mediaKind?: ChatMessageMediaKind;
  illustrationData?: ChatIllustrationItem;
  videoData?: ChatVideoItem;
  musicData?: ChatMusicTrack;
  math3dData?: Math3DSceneSpec;
  regionCaptureSnippet?: {
    sourceLabel: string;
    extractedText: string;
  };
}

export type ChatSubjectFilter = DomainId | 'general';

export interface ChatThread {
  id: string;
  title: string;
  domain: ChatSubjectFilter;
  createdAt: string;
  updatedAt: string;
  messages: ChatThreadMessage[];
}

export interface GpaCourse {
  id: string;
  name: string;
  credits: number;
  score10: number;
}

export interface ExamCountdown {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  time?: string; // HH:mm
  room?: string;
  format?: string;
  courseCode?: string;
  readiness?: number; // 0..100
  isFinalExam?: boolean;
  targetScore?: string;
  domain?: DomainId;
  subjectId?: string;
}

export interface MindmapNode {
  id: string;
  label: string;
  collapsed?: boolean;
  color?: string;
  children: MindmapNode[];
}

export interface MindmapDocument {
  id: string;
  title: string;
  domain: DomainId;
  updatedAt: string;
  root: MindmapNode;
}

export interface SubjectCustomLesson {
  id: string;
  title: string;
  summary: string;
  theoryMarkdown: string;
  estimatedMinutes: number;
  completed: boolean;
  createdAt: string;
}

export type SubjectColorToken = 'indigo' | 'amber' | 'emerald' | 'rose' | 'slate' | 'violet';

export interface SubjectItem {
  id: string;
  name: string;
  code: string;
  credits: number;
  targetGrade: string;
  instructorOrDesc: string;
  domain: DomainId;
  colorToken: SubjectColorToken;
  icon: string;
  curriculumTrackId?: 'cpp' | 'calculus' | 'discrete' | 'toeic' | 'web' | 'self';
  cheatSheetMarkdown: string;
  customLessons: SubjectCustomLesson[];
  matchKeywords: string[];
  createdAt: string;
}

export type SkillCategory =
  | 'communication'
  | 'thinking'
  | 'productivity'
  | 'tech-tools'
  | 'career'
  | 'other';

export interface SkillMilestone {
  id: string;
  title: string;
  note?: string;
  completed: boolean;
  createdAt: string;
}

export interface SkillTrack {
  id: string;
  name: string;
  category: SkillCategory;
  targetOutcome: string;
  description: string;
  icon: string;
  colorToken: SubjectColorToken;
  milestones: SkillMilestone[];
  practiceLog: string;
  createdAt: string;
  updatedAt: string;
}

export type VoiceCoachScenario =
  | 'eng101_speaking'
  | 'project_defense'
  | 'feynman_oral'
  | 'free_qa';

export type VoiceAudioModel = 'gemini-helium' | 'gemini-4-neon';

export interface VoiceCoachImprovement {
  said: string;
  better: string;
  why: string;
}

export interface VoiceCoachFeedback {
  pronunciationScore: number;
  grammarScore: number;
  contentScore: number;
  strengths: string[];
  improvements: VoiceCoachImprovement[];
}

export interface VoiceCoachResponse {
  transcript: string;
  reply: string;
  followUpQuestion: string;
  feedback: VoiceCoachFeedback;
  usedModel?: VoiceAudioModel;
}

export interface VoicePracticeTurn {
  id: string;
  timestamp: string;
  durationSeconds: number;
  model: VoiceAudioModel;
  transcript: string;
  reply: string;
  followUpQuestion: string;
  feedback: VoiceCoachFeedback;
}

export interface VoiceRubricCriterion {
  id: string;
  name: string;
  score10: number; // 0.0 .. 10.0
  weightLabel: string;
  assessment: string;
}

export interface VoiceRubricActionItem {
  title: string;
  detail: string;
}

export interface VoiceRubricReport {
  id: string;
  generatedAt: string;
  usedModel: string;
  turnsEvaluated: number;
  overallScore10: number; // 0.0 .. 10.0
  gradeLabel: string;
  criteria: VoiceRubricCriterion[];
  committeeVerdict: string;
  actionItems: VoiceRubricActionItem[];
}

export interface VoicePracticeSession {
  id: string;
  scenario: VoiceCoachScenario;
  topic: string;
  createdAt: string;
  updatedAt: string;
  turns: VoicePracticeTurn[];
  rubric?: VoiceRubricReport;
}

export interface LectureTranscribeFlashcard {
  front: string;
  back: string;
  hint: string;
}

export interface LectureTranscribeResponse {
  transcript: string;
  summaryMarkdown: string;
  keyTakeaways: string[];
  flashcards: LectureTranscribeFlashcard[];
  usedModel?: VoiceAudioModel;
}


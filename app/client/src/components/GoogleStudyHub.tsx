import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookMarked,
  BookOpen,
  Calendar,
  CalendarPlus,
  Check,
  CheckSquare,
  Clock,
  Copy,
  Download,
  ExternalLink,
  Eye,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  GraduationCap,
  Headphones,
  HelpCircle,
  Languages,
  LayoutGrid,
  Link2,
  Loader2,
  Mail,
  Maximize2,
  MessageSquareText,
  Minimize2,
  NotebookPen,
  Pause,
  Play,
  Plus,
  Presentation,
  RotateCcw,
  School,
  Search,
  Send,
  SkipBack,
  SkipForward,
  Sparkles,
  Square,
  StickyNote,
  Terminal,
  Trash2,
  Video,
  X,
  Layers,
} from 'lucide-react';
import {
  DOMAIN_MAP,
  DomainId,
  ExamCountdown,
  Flashcard,
  FlashcardDeck,
  GeminiModelId,
  LibraryResource,
  Note,
  StudySession,
  StudyTask,
  SubjectItem,
  WeeklyScheduleItem,
  getGeminiModelShortLabel,
} from '../types';
import { askAITutor } from '../services/aiClient';
import { createId } from '../utils/helpers';
import { getDaysUntilDate, loadGpaCourses, score10ToGrade } from '../utils/plannerToolsStorage';
import { addDaysToDateStr, getTodayDateStr } from '../utils/sm2';
import {
  CustomGoogleAppLink,
  GoogleDocKind,
  PodcastTurn,
  SavedGoogleLink,
  buildFlashcardsCsv,
  buildGoogleCalendarTemplateUrl,
  buildGpaCsv,
  buildSemesterIcs,
  buildStudySessionsCsv,
  detectGoogleDocKind,
  getGoogleDocKindLabel,
  isValidGoogleWorkspaceUrl,
  isValidHttpUrl,
  loadCustomGoogleAppLinks,
  loadSavedGoogleLinks,
  markDefaultGoogleLinkDismissed,
  parsePodcastScript,
  saveCustomGoogleAppLinks,
  saveGoogleLinks,
  toGooglePreviewUrl,
  triggerTextDownload,
} from '../utils/googleHubUtils';
import { MarkdownRenderer } from './MarkdownRenderer';

export interface GoogleStudyHubProps {
  notes: Note[];
  library: LibraryResource[];
  decks: FlashcardDeck[];
  cards: Flashcard[];
  sessions: StudySession[];
  tasks: StudyTask[];
  exams: ExamCountdown[];
  schedule: WeeklyScheduleItem[];
  subjects: SubjectItem[];
  userName: string;
  companionName: string;
  aiModel: GeminiModelId;
  onSaveNote: (note: Note, openAfter?: boolean) => void;
  onNotify: (message: string) => void;
}

type HubSectionTab = 'ecosystem' | 'docs' | 'notebook' | 'export';
type StudioMode = 'audio' | 'guide' | 'faq' | 'timeline' | 'qa';
type GoogleAppGroupId = 'docs_notes' | 'research_code' | 'calendar_class';
type GoogleAppGroupFilter = 'all' | GoogleAppGroupId;

interface QaEntry {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  usedModelLabel?: string;
}

interface GoogleEcosystemApp {
  id: string;
  name: string;
  group: GoogleAppGroupId;
  url: string;
  domainLabel: string;
  purpose: string;
  scholarIntegration: string;
  icon: React.FC<{ className?: string }>;
  iconBoxClass: string;
  supportsPreviewKind?: GoogleDocKind;
  linkPlaceholder: string;
}

const GOOGLE_APP_GROUPS: Array<{
  id: GoogleAppGroupId;
  shortLabel: string;
  title: string;
  subtitle: string;
}> = [
  {
    id: 'docs_notes',
    shortLabel: 'Tài liệu & Ghi chép',
    title: 'Tài liệu & Ghi chép cốt lõi',
    subtitle: 'Soạn thảo, tổng hợp giáo trình AI, quản lý bảng điểm và lưu trữ đồng bộ mọi môn học.',
  },
  {
    id: 'research_code',
    shortLabel: 'Tra cứu & Code',
    title: 'Tra cứu, Lập trình & Nghiên cứu',
    subtitle: 'Tìm nguồn học thuật uy tín, chạy Python/AI trên cloud và dịch nhanh tài liệu chuyên ngành.',
  },
  {
    id: 'calendar_class',
    shortLabel: 'Lịch & Lớp học',
    title: 'Lịch trình, Ghi chú nhanh & Lớp học',
    subtitle: 'Xếp lịch thi, ghi chú chớp nhoáng, quản lý bài tập lớp học phần và họp nhóm trực tuyến.',
  },
];

const GOOGLE_ECOSYSTEM_APPS: GoogleEcosystemApp[] = [
  // Group 1: Tài liệu & Ghi chép cốt lõi (6)
  {
    id: 'gemini_app',
    name: '💎 Gemini App & Gems',
    group: 'docs_notes',
    url: 'https://gemini.google.com/',
    domainLabel: 'gemini.google.com',
    purpose:
      'Dùng gói Gemini Pro lập đề cương, soạn lộ trình Toán/TOEIC & đọc PDF dài miễn phí theo gói, rồi dán vào Nhập tài liệu AI trên ScholarOS.',
    scholarIntegration: 'Soạn giáo trình Toán / TOEIC bằng Gemini Pro rồi nhập 1 chạm vào ScholarOS.',
    icon: Sparkles,
    iconBoxClass:
      'bg-indigo-50 text-indigo-700 border-indigo-200/90 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-800/70',
    linkPlaceholder: 'https://gemini.google.com/gem/... hoặc /app/...',
  },
  {
    id: 'notebooklm',
    name: 'NotebookLM',
    group: 'docs_notes',
    url: 'https://notebooklm.google.com/',
    domainLabel: 'notebooklm.google.com',
    purpose:
      'Tải giáo trình PDF/slide dài để AI tóm tắt bám sát nguồn gốc, hỏi đáp không bịa đặt và tạo Audio Podcast ôn bài.',
    scholarIntegration: 'Đọc nhanh tài liệu dày trước khi ghi chép vào Sổ tay.',
    icon: NotebookPen,
    iconBoxClass:
      'bg-violet-50 text-violet-700 border-violet-200/90 dark:bg-violet-950/50 dark:text-violet-300 dark:border-violet-800/70',
    linkPlaceholder: 'https://notebooklm.google.com/notebook/...',
  },
  {
    id: 'docs',
    name: 'Google Docs',
    group: 'docs_notes',
    url: 'https://docs.google.com/document/u/0/',
    domainLabel: 'docs.google.com',
    purpose:
      'Soạn tiểu luận, báo cáo thí nghiệm, ghi chép bài giảng dài và làm bài nhóm trực tiếp.',
    scholarIntegration: 'Gắn link file Docs để xem nhúng /preview ngay tại đây.',
    icon: FileText,
    iconBoxClass:
      'bg-blue-50 text-blue-700 border-blue-200/90 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800/70',
    supportsPreviewKind: 'docs',
    linkPlaceholder: 'https://docs.google.com/document/d/.../edit',
  },
  {
    id: 'sheets',
    name: 'Google Sheets',
    group: 'docs_notes',
    url: 'https://docs.google.com/spreadsheets/u/0/',
    domainLabel: 'sheets.google.com',
    purpose:
      'Theo dõi bảng điểm GPA, tiến độ môn học, bảng dữ liệu thực hành và tính toán công thức.',
    scholarIntegration: 'Xuất bảng điểm/nhật ký học .csv từ ScholarOS sang Sheets.',
    icon: FileSpreadsheet,
    iconBoxClass:
      'bg-emerald-50 text-emerald-700 border-emerald-200/90 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/70',
    supportsPreviewKind: 'sheets',
    linkPlaceholder: 'https://docs.google.com/spreadsheets/d/.../edit',
  },
  {
    id: 'slides',
    name: 'Google Slides',
    group: 'docs_notes',
    url: 'https://docs.google.com/presentation/u/0/',
    domainLabel: 'slides.google.com',
    purpose:
      'Thiết kế slide thuyết trình đồ án, báo cáo nhóm và trình bày kiến thức trực quan.',
    scholarIntegration: 'Nhờ Hỏi Em lập dàn ý rồi trình bày nhanh trên Slides.',
    icon: Presentation,
    iconBoxClass:
      'bg-amber-50 text-amber-700 border-amber-200/90 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/70',
    supportsPreviewKind: 'slides',
    linkPlaceholder: 'https://docs.google.com/presentation/d/.../edit',
  },
  {
    id: 'drive',
    name: 'Google Drive',
    group: 'docs_notes',
    url: 'https://drive.google.com/drive/my-drive',
    domainLabel: 'drive.google.com',
    purpose:
      'Lưu trữ tập trung giáo trình PDF, đề thi cũ, bài tập và đồng bộ mọi thiết bị.',
    scholarIntegration: 'Gắn link thư mục từng môn (CS101, MATH101, WEB202...) để mở 1 chạm.',
    icon: FolderOpen,
    iconBoxClass:
      'bg-sky-50 text-sky-700 border-sky-200/90 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800/70',
    supportsPreviewKind: 'drive',
    linkPlaceholder: 'https://drive.google.com/file/d/... hoặc /drive/folders/...',
  },

  // Group 2: Tra cứu, Lập trình & Nghiên cứu (3)
  {
    id: 'scholar',
    name: 'Google Scholar',
    group: 'research_code',
    url: 'https://scholar.google.com/',
    domainLabel: 'scholar.google.com',
    purpose:
      'Tìm bài báo khoa học, giáo trình học thuật uy tín và lấy trích dẫn chuẩn (APA/IEEE) cho tiểu luận, đồ án.',
    scholarIntegration: 'Lưu nguồn tin cậy vào Sổ tay và Tài liệu.',
    icon: GraduationCap,
    iconBoxClass:
      'bg-indigo-50 text-indigo-700 border-indigo-200/90 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-800/70',
    linkPlaceholder: 'https://scholar.google.com/scholar?q=...',
  },
  {
    id: 'colab',
    name: 'Google Colab',
    group: 'research_code',
    url: 'https://colab.research.google.com/',
    domainLabel: 'colab.research.google.com',
    purpose:
      'Chạy code Python, khoa học dữ liệu và AI trực tiếp trên cloud Google (có GPU miễn phí), không cần cài nặng máy.',
    scholarIntegration: 'Mở notebook thực hành song song với bài học.',
    icon: Terminal,
    iconBoxClass:
      'bg-orange-50 text-orange-700 border-orange-200/90 dark:bg-orange-950/50 dark:text-orange-300 dark:border-orange-800/70',
    linkPlaceholder: 'https://colab.research.google.com/drive/...',
  },
  {
    id: 'translate',
    name: 'Google Translate',
    group: 'research_code',
    url: 'https://translate.google.com/',
    domainLabel: 'translate.google.com',
    purpose:
      'Dịch nhanh thuật ngữ chuyên ngành, tài liệu tiếng Anh và luyện nghe phát âm.',
    scholarIntegration: 'Đọc tài liệu ENG101, CS101, WEB202 nhanh hơn.',
    icon: Languages,
    iconBoxClass:
      'bg-cyan-50 text-cyan-700 border-cyan-200/90 dark:bg-cyan-950/50 dark:text-cyan-300 dark:border-cyan-800/70',
    linkPlaceholder: 'https://translate.google.com/?sl=en&tl=vi',
  },

  // Group 3: Lịch trình, Ghi chú nhanh & Lớp học (6)
  {
    id: 'calendar',
    name: 'Google Calendar',
    group: 'calendar_class',
    url: 'https://calendar.google.com/',
    domainLabel: 'calendar.google.com',
    purpose:
      'Xếp thời khóa biểu, lịch thi cuối kỳ và nhắc deadline bài tập tự động về điện thoại.',
    scholarIntegration: 'Xuất lịch ôn thi .ics từ Lịch trình sang Calendar bằng 1 nút.',
    icon: Calendar,
    iconBoxClass:
      'bg-blue-50 text-blue-700 border-blue-200/90 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800/70',
    linkPlaceholder: 'https://calendar.google.com/calendar/u/0/r',
  },
  {
    id: 'keep',
    name: 'Google Keep',
    group: 'calendar_class',
    url: 'https://keep.google.com/',
    domainLabel: 'keep.google.com',
    purpose:
      'Ghi chú siêu nhanh công thức, ý tưởng chợt lóe, ảnh chụp bảng và checklist ngắn trong vài giây.',
    scholarIntegration: 'Ghi nhanh trên lớp rồi cuối ngày hệ thống lại vào Sổ tay.',
    icon: StickyNote,
    iconBoxClass:
      'bg-yellow-50 text-yellow-700 border-yellow-200/90 dark:bg-yellow-950/50 dark:text-yellow-300 dark:border-yellow-800/70',
    linkPlaceholder: 'https://keep.google.com/#label/...',
  },
  {
    id: 'tasks',
    name: 'Google Tasks',
    group: 'calendar_class',
    url: 'https://tasks.google.com/',
    domainLabel: 'tasks.google.com',
    purpose:
      'Quản lý danh sách việc cần làm gọn nhẹ, đồng bộ thẳng với Gmail và Google Calendar.',
    scholarIntegration: 'Nhắc các đầu việc gấp ngay trên điện thoại.',
    icon: CheckSquare,
    iconBoxClass:
      'bg-sky-50 text-sky-700 border-sky-200/90 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800/70',
    linkPlaceholder: 'https://tasks.google.com/tasks/',
  },
  {
    id: 'classroom',
    name: 'Google Classroom',
    group: 'calendar_class',
    url: 'https://classroom.google.com/',
    domainLabel: 'classroom.google.com',
    purpose:
      'Nhận đề bài tập từ giảng viên, nộp bài đúng hạn và xem thông báo lớp học phần.',
    scholarIntegration: 'Cập nhật deadline từ Classroom vào kế hoạch ôn thi.',
    icon: School,
    iconBoxClass:
      'bg-green-50 text-green-700 border-green-200/90 dark:bg-green-950/50 dark:text-green-300 dark:border-green-800/70',
    linkPlaceholder: 'https://classroom.google.com/c/...',
  },
  {
    id: 'gmail',
    name: 'Gmail',
    group: 'calendar_class',
    url: 'https://mail.google.com/',
    domainLabel: 'mail.google.com',
    purpose:
      'Trao đổi học tập với giảng viên, nhận thông báo từ trường/khoa và tài liệu nhóm.',
    scholarIntegration: 'Theo dõi lịch học bù, lịch thi cập nhật từ trường.',
    icon: Mail,
    iconBoxClass:
      'bg-rose-50 text-rose-700 border-rose-200/90 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/70',
    linkPlaceholder: 'https://mail.google.com/mail/u/0/#inbox',
  },
  {
    id: 'meet',
    name: 'Google Meet',
    group: 'calendar_class',
    url: 'https://meet.google.com/',
    domainLabel: 'meet.google.com',
    purpose:
      'Họp nhóm đồ án, học nhóm trực tuyến, chia sẻ màn hình sửa code và học online.',
    scholarIntegration: 'Mở phòng học nhóm nhanh khi cần thảo luận bài khó.',
    icon: Video,
    iconBoxClass:
      'bg-teal-50 text-teal-700 border-teal-200/90 dark:bg-teal-950/50 dark:text-teal-300 dark:border-teal-800/70',
    linkPlaceholder: 'https://meet.google.com/xxx-xxxx-xxx',
  },
];

const QUICK_LAUNCH_APPS: Array<{
  id: string;
  label: string;
  hint: string;
  href: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'docs', label: 'Docs mới', hint: 'docs.new', href: 'https://docs.new', icon: FileText },
  { id: 'sheets', label: 'Sheets mới', hint: 'sheets.new', href: 'https://sheets.new', icon: FileSpreadsheet },
  { id: 'slides', label: 'Slides mới', hint: 'slides.new', href: 'https://slides.new', icon: Presentation },
  { id: 'drive', label: 'Google Drive', hint: 'drive.google.com', href: 'https://drive.google.com/drive/my-drive', icon: FolderOpen },
  { id: 'keep', label: 'Google Keep', hint: 'keep.google.com', href: 'https://keep.google.com/', icon: StickyNote },
  { id: 'tasks', label: 'Google Tasks', hint: 'tasks.google.com', href: 'https://tasks.google.com/', icon: CheckSquare },
];

const PLAYBACK_SPEEDS = [0.85, 1, 1.15, 1.3, 1.5] as const;

export const GoogleStudyHub: React.FC<GoogleStudyHubProps> = ({
  notes,
  library,
  decks,
  cards,
  sessions,
  tasks,
  exams,
  schedule,
  subjects,
  userName,
  companionName,
  aiModel,
  onSaveNote,
  onNotify,
}) => {
  const [sectionTab, setSectionTab] = useState<HubSectionTab>('ecosystem');

  // ============================================================================
  // TAB 0: GOOGLE ECOSYSTEM (14 APPS IN 3 GROUPS + CUSTOM LINKS IN localStorage)
  // ============================================================================
  const [ecosystemGroupFilter, setEcosystemGroupFilter] = useState<GoogleAppGroupFilter>('all');
  const [ecosystemSearch, setEcosystemSearch] = useState('');
  const [customAppLinks, setCustomAppLinks] = useState<Record<string, CustomGoogleAppLink>>(() =>
    loadCustomGoogleAppLinks()
  );
  const [editingCustomAppId, setEditingCustomAppId] = useState<string | null>(null);
  const [customLinkUrlDraft, setCustomLinkUrlDraft] = useState('');
  const [customLinkLabelDraft, setCustomLinkLabelDraft] = useState('');
  const [customLinkError, setCustomLinkError] = useState<string | null>(null);

  useEffect(() => {
    saveCustomGoogleAppLinks(customAppLinks);
  }, [customAppLinks]);

  // ============================================================================
  // TAB 1: NOTEBOOK STUDIO (NotebookLM-style)
  // ============================================================================
  const [selectedNoteIds, setSelectedNoteIds] = useState<string[]>(() =>
    notes.slice(0, Math.min(2, notes.length)).map((n) => n.id)
  );
  const [selectedLibraryIds, setSelectedLibraryIds] = useState<string[]>([]);
  const [pastedTitle, setPastedTitle] = useState('');
  const [pastedText, setPastedText] = useState('');
  const [sourceQuery, setSourceQuery] = useState('');
  const [studioMode, setStudioMode] = useState<StudioMode>('audio');

  const [generatingMode, setGeneratingMode] = useState<StudioMode | null>(null);
  const [studioError, setStudioError] = useState<string | null>(null);

  const [podcastRaw, setPodcastRaw] = useState('');
  const [podcastTurns, setPodcastTurns] = useState<PodcastTurn[]>([]);
  const [podcastModelLabel, setPodcastModelLabel] = useState<string | null>(null);

  const [guideMarkdown, setGuideMarkdown] = useState('');
  const [guideModelLabel, setGuideModelLabel] = useState<string | null>(null);

  const [faqMarkdown, setFaqMarkdown] = useState('');
  const [faqModelLabel, setFaqModelLabel] = useState<string | null>(null);

  const [timelineMarkdown, setTimelineMarkdown] = useState('');
  const [timelineModelLabel, setTimelineModelLabel] = useState<string | null>(null);

  const [qaMessages, setQaMessages] = useState<QaEntry[]>([]);
  const [qaInput, setQaInput] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Web Speech API TTS Player state for Audio Overview
  const ttsSupported =
    typeof window !== 'undefined' &&
    typeof window.speechSynthesis !== 'undefined' &&
    typeof SpeechSynthesisUtterance !== 'undefined';

  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [currentTurnIdx, setCurrentTurnIdx] = useState(0);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const playbackSessionRef = useRef(0);
  const playbackRateRef = useRef(playbackRate);
  playbackRateRef.current = playbackRate;
  const turnsRef = useRef(podcastTurns);
  turnsRef.current = podcastTurns;

  const stopSpeech = useCallback(() => {
    playbackSessionRef.current += 1;
    setIsPlaying(false);
    setIsPaused(false);
    if (ttsSupported) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore browser speech synthesis cancel exceptions
      }
    }
  }, [ttsSupported]);

  useEffect(() => {
    return () => {
      stopSpeech();
    };
  }, [stopSpeech]);

  const speakTurnAt = useCallback(
    (index: number) => {
      if (!ttsSupported) return;
      const list = turnsRef.current;
      if (index < 0 || index >= list.length) {
        stopSpeech();
        setCurrentTurnIdx(0);
        return;
      }

      const sessionId = ++playbackSessionRef.current;
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }

      const turn = list[index];
      setCurrentTurnIdx(index);
      setIsPlaying(true);
      setIsPaused(false);

      try {
        const utterance = new SpeechSynthesisUtterance(turn.text);
        utterance.lang = 'vi-VN';
        utterance.rate = playbackRateRef.current;
        utterance.pitch = turn.speaker === 'companion' ? 1.08 : 0.92;

        const voices = window.speechSynthesis.getVoices?.() || [];
        const viVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('vi'));
        if (viVoices.length > 0) {
          utterance.voice =
            turn.speaker === 'companion'
              ? viVoices[0]
              : viVoices[viVoices.length > 1 ? 1 : 0];
        }

        utterance.onend = () => {
          if (playbackSessionRef.current !== sessionId) return;
          if (index + 1 < turnsRef.current.length) {
            speakTurnAt(index + 1);
          } else {
            setIsPlaying(false);
            setIsPaused(false);
          }
        };

        utterance.onerror = (event) => {
          if (playbackSessionRef.current !== sessionId) return;
          const errCode = (event as SpeechSynthesisErrorEvent).error;
          if (errCode === 'canceled' || errCode === 'interrupted') return;
          setIsPlaying(false);
          setIsPaused(false);
        };

        window.speechSynthesis.speak(utterance);
      } catch {
        setIsPlaying(false);
        setIsPaused(false);
      }
    },
    [ttsSupported, stopSpeech]
  );

  const handleTogglePlayPause = useCallback(() => {
    if (!ttsSupported || podcastTurns.length === 0) return;

    if (isPlaying && !isPaused) {
      try {
        window.speechSynthesis.pause();
        setIsPaused(true);
      } catch {
        stopSpeech();
      }
      return;
    }

    if (isPlaying && isPaused) {
      try {
        window.speechSynthesis.resume();
        setIsPaused(false);
      } catch {
        speakTurnAt(currentTurnIdx);
      }
      return;
    }

    const startIdx = currentTurnIdx >= podcastTurns.length ? 0 : currentTurnIdx;
    speakTurnAt(startIdx);
  }, [ttsSupported, podcastTurns.length, isPlaying, isPaused, currentTurnIdx, speakTurnAt, stopSpeech]);

  const handleChangeSpeed = useCallback(
    (speed: number) => {
      setPlaybackRate(speed);
      playbackRateRef.current = speed;
      if (isPlaying && !isPaused) {
        speakTurnAt(currentTurnIdx);
      }
    },
    [isPlaying, isPaused, currentTurnIdx, speakTurnAt]
  );

  // Filter & build combined source context
  const filteredNotes = useMemo(() => {
    const q = sourceQuery.trim().toLowerCase();
    if (!q) return notes;
    return notes.filter(
      (n) =>
        n.title.toLowerCase().includes(q) ||
        n.tags.some((t) => t.toLowerCase().includes(q)) ||
        DOMAIN_MAP[n.domain].label.toLowerCase().includes(q)
    );
  }, [notes, sourceQuery]);

  const filteredLibrary = useMemo(() => {
    const q = sourceQuery.trim().toLowerCase();
    if (!q) return library;
    return library.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.authorOrSource.toLowerCase().includes(q) ||
        DOMAIN_MAP[item.domain].label.toLowerCase().includes(q)
    );
  }, [library, sourceQuery]);

  const selectedSourcesPayload = useMemo(() => {
    const chunks: Array<{ title: string; kind: string; content: string; domain: DomainId }> = [];

    for (const id of selectedNoteIds) {
      const note = notes.find((n) => n.id === id);
      if (!note) continue;
      chunks.push({
        title: note.title,
        kind: 'Ghi chú',
        content: note.content,
        domain: note.domain,
      });
    }

    for (const id of selectedLibraryIds) {
      const item = library.find((r) => r.id === id);
      if (!item) continue;
      const body = item.textContent?.trim()
        ? item.textContent.trim()
        : `Tài liệu: ${item.title} (${item.authorOrSource}). Tiến độ: ${item.progressCurrent}/${item.progressTotal} ${item.unitLabel}.${item.url ? ` Liên kết: ${item.url}` : ''}`;
      chunks.push({
        title: item.title,
        kind: 'Thư viện',
        content: body,
        domain: item.domain,
      });
    }

    if (pastedText.trim()) {
      chunks.push({
        title: pastedTitle.trim() || 'Đoạn văn bản dán trực tiếp',
        kind: 'Văn bản dán',
        content: pastedText.trim(),
        domain: 'exam',
      });
    }

    const combinedText = chunks
      .map((c, idx) => `=== NGUỒN ${idx + 1}: [${c.kind}] ${c.title} ===\n${c.content}`)
      .join('\n\n')
      .slice(0, 28000);

    const primaryDomain: DomainId = chunks[0]?.domain || 'exam';
    const titleSummary =
      chunks.length === 0
        ? 'Chưa chọn nguồn'
        : chunks.length === 1
          ? chunks[0].title
          : `${chunks[0].title} (+${chunks.length - 1} nguồn khác)`;

    return {
      count: chunks.length,
      charCount: combinedText.length,
      chunks,
      combinedText,
      titleSummary,
      primaryDomain,
    };
  }, [selectedNoteIds, selectedLibraryIds, notes, library, pastedTitle, pastedText]);

  const toggleNoteSelection = (id: string) => {
    setSelectedNoteIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleLibrarySelection = (id: string) => {
    setSelectedLibraryIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSelectAllSources = () => {
    setSelectedNoteIds(notes.map((n) => n.id));
    setSelectedLibraryIds(library.map((r) => r.id));
  };

  const handleClearAllSources = () => {
    setSelectedNoteIds([]);
    setSelectedLibraryIds([]);
    setPastedText('');
    setPastedTitle('');
  };

  const handleCopyText = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1800);
      onNotify('Đã sao chép nội dung vào khay nhớ tạm.');
    } catch {
      onNotify('Không truy cập được clipboard trên trình duyệt này.');
    }
  };

  const handleSaveOutputAsNote = (titlePrefix: string, content: string) => {
    if (!content.trim()) return;
    const today = getTodayDateStr();
    const note: Note = {
      id: createId('note'),
      title: `${titlePrefix}: ${selectedSourcesPayload.titleSummary}`.slice(0, 120),
      domain: selectedSourcesPayload.primaryDomain,
      tags: ['notebook-studio', 'tong-hop'],
      content,
      pinned: false,
      nextReviewDate: addDaysToDateStr(today, 3),
      reviewIntervalDays: 3,
      createdAt: today,
      updatedAt: today,
    };
    onSaveNote(note, false);
    onNotify(`Đã lưu “${note.title}” vào Sổ tay Tri thức.`);
  };

  const handleGenerateStudioArtifact = async (mode: Exclude<StudioMode, 'qa'>) => {
    if (selectedSourcesPayload.count === 0) {
      setStudioError('Hãy chọn ít nhất 1 ghi chú, tài liệu thư viện hoặc dán văn bản ở cột bên trái trước nhé.');
      return;
    }

    setStudioError(null);
    setGeneratingMode(mode);
    if (mode === 'audio') {
      stopSpeech();
    }

    const prompts: Record<Exclude<StudioMode, 'qa'>, string> = {
      audio: `Hãy tạo một kịch bản **Audio Overview (Podcast học tập kiểu NotebookLM)** tự nhiên, súc tích và sâu sắc dựa CHÍNH XÁC trên các nguồn tài liệu đã cung cấp.
Đây là cuộc trò chuyện giảng bài ấm áp, dễ hiểu giữa **${userName}** (người học đặt câu hỏi sắc sảo, liên hệ thực tế) và **${companionName}** (người giảng giải mạch lạc, dùng ví dụ ẩn dụ dễ nhớ, chốt ý trọng tâm).

QUY TẮC ĐỊNH DẠNG BẮT BUỘC:
- Viết từ 10 đến 14 lượt thoại luân phiên, mỗi lượt thoại nằm trên MỘT dòng riêng bắt đầu chính xác bằng \`${companionName}:\` hoặc \`${userName}:\`.
- Không dùng markdown heading, không dùng bảng, không viết mã code dài trong lời thoại để máy đọc TTS phát âm tự nhiên mượt mà.
- Mở đầu chào ngắn gọn vào thẳng chủ đề, giữa bài đi sâu phân tích 2–3 khái niệm cốt lõi kèm ví dụ, và kết thúc bằng 1 câu chốt ôn tập dễ nhớ.`,

      guide: `Hãy biên soạn một **Đề cương tổng hợp (Study Guide)** chuẩn học thuật, bám sát 100% các nguồn tài liệu đã chọn.
Trình bày bằng Markdown rõ ràng gồm:
## 1. Mục tiêu cần nắm vững
(3–5 gạch đầu dòng cụ thể)
## 2. Hệ thống hóa kiến thức cốt lõi
(Tóm lược mạch lạc các định nghĩa, cơ chế, công thức hoặc luận điểm chính; ghi chú tên nguồn tương ứng)
## 3. Điểm dễ nhầm lẫn & Mẹo ghi nhớ nhanh
(So sánh hoặc lưu ý quan trọng khi làm bài)
## 4. Câu hỏi tự kiểm tra (5 câu)
(5 câu hỏi ôn tập ngắn kèm gợi ý trả lời ngắn gọn ở cuối)`,

      faq: `Hãy biên soạn bộ **FAQ (Câu hỏi thường gặp & Giải đáp sâu)** dựa chặt chẽ trên các nguồn tài liệu đã chọn.
Trình bày bằng Markdown gồm 6 đến 8 cặp câu hỏi hay gặp nhất khi học và ôn thi nội dung này:
- Mỗi câu hỏi dùng tiêu đề \`### Câu X: ...\`
- Phần giải đáp đi thẳng vào bản chất, rõ ràng, có ví dụ minh họa hoặc dẫn chiếu từ nguồn tài liệu đã cung cấp.`,

      timeline: `Hãy xây dựng một **Timeline (Dòng thời gian / Trình tự tiến triển kiến thức)** súc tích, mạch lạc dựa chặt chẽ trên các nguồn tài liệu đã chọn.
Trình bày bằng Markdown rõ ràng:
- Sắp xếp theo trình tự thời gian, giai đoạn phát triển, hoặc luồng bước thực thi từ nền tảng đến nâng cao (6 đến 10 mốc).
- Mỗi mốc dùng tiêu đề \`### Mốc X: [Tên mốc / Giai đoạn]\` kèm 2–3 gạch đầu dòng nêu sự kiện/khái niệm chính, nguyên nhân–kết quả và tên nguồn tham chiếu.`,
    };

    try {
      const res = await askAITutor({
        noteTitle: `Notebook Studio · ${selectedSourcesPayload.titleSummary}`,
        noteContent: selectedSourcesPayload.combinedText,
        action: 'chat',
        message: prompts[mode],
        userName,
        companionName,
        model: aiModel,
      });

      const modelLabel = res.usedModel ? getGeminiModelShortLabel(res.usedModel) : getGeminiModelShortLabel(aiModel);

      if (mode === 'audio') {
        setPodcastRaw(res.reply);
        const parsed = parsePodcastScript(res.reply, userName, companionName);
        setPodcastTurns(parsed);
        setCurrentTurnIdx(0);
        setPodcastModelLabel(modelLabel);
      } else if (mode === 'guide') {
        setGuideMarkdown(res.reply);
        setGuideModelLabel(modelLabel);
      } else if (mode === 'faq') {
        setFaqMarkdown(res.reply);
        setFaqModelLabel(modelLabel);
      } else {
        setTimelineMarkdown(res.reply);
        setTimelineModelLabel(modelLabel);
      }
    } catch (err) {
      setStudioError(
        err instanceof Error ? err.message : 'Chưa thể tạo nội dung từ AI lúc này. Thử lại sau giây lát nhé.'
      );
    } finally {
      setGeneratingMode(null);
    }
  };

  const handleSendQa = async (overrideQuestion?: string) => {
    const question = (overrideQuestion ?? qaInput).trim();
    if (!question) return;
    if (selectedSourcesPayload.count === 0) {
      setStudioError('Hãy chọn ít nhất 1 nguồn tài liệu ở cột bên trái để hỏi đáp bám sát nguồn.');
      return;
    }

    setStudioError(null);
    const userMsg: QaEntry = { id: createId('qa'), role: 'user', content: question };
    const nextHistory = [...qaMessages, userMsg];
    setQaMessages(nextHistory);
    if (!overrideQuestion) setQaInput('');
    setGeneratingMode('qa');

    try {
      const res = await askAITutor({
        noteTitle: `Notebook Q&A · ${selectedSourcesPayload.titleSummary}`,
        noteContent: selectedSourcesPayload.combinedText,
        action: 'chat',
        message: `Chỉ trả lời bám sát các NGUỒN TÀI LIỆU đã cung cấp phía trên. Trích dẫn tên nguồn theo dạng [Nguồn: tên tài liệu] cho từng ý quan trọng. Nếu chi tiết nào không có trong nguồn đã chọn, hãy nói rõ điều đó thay vì suy đoán.\n\nCâu hỏi: ${question}`,
        history: qaMessages.slice(-6).map((m) => ({ role: m.role, content: m.content })),
        userName,
        companionName,
        model: aiModel,
      });

      const modelLabel = res.usedModel ? getGeminiModelShortLabel(res.usedModel) : getGeminiModelShortLabel(aiModel);
      setQaMessages((prev) => [
        ...prev,
        {
          id: createId('qa'),
          role: 'assistant',
          content: res.reply,
          usedModelLabel: modelLabel,
        },
      ]);
    } catch (err) {
      setStudioError(
        err instanceof Error ? err.message : 'Không kết nối được với gia sư AI lúc này.'
      );
    } finally {
      setGeneratingMode(null);
    }
  };

  // ============================================================================
  // TAB 2: DOCS · SHEETS · SLIDES (localStorage + /preview inline viewer)
  // ============================================================================
  const [savedLinks, setSavedLinks] = useState<SavedGoogleLink[]>(() => loadSavedGoogleLinks());
  const [selectedLinkId, setSelectedLinkId] = useState<string | null>(() => {
    const initial = loadSavedGoogleLinks();
    return initial[0]?.id ?? null;
  });
  const [showAddLinkForm, setShowAddLinkForm] = useState(false);
  const [linkTitle, setLinkTitle] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [linkKind, setLinkKind] = useState<GoogleDocKind>('docs');
  const [linkSubjectId, setLinkSubjectId] = useState<string>('');
  const [linkNote, setLinkNote] = useState('');
  const [linkFormError, setLinkFormError] = useState<string | null>(null);

  const [docFilterSubject, setDocFilterSubject] = useState<string>('all');
  const [docFilterKind, setDocFilterKind] = useState<'all' | GoogleDocKind>('all');
  const [docSearchQuery, setDocSearchQuery] = useState('');
  const [viewerExpanded, setViewerExpanded] = useState(false);

  useEffect(() => {
    saveGoogleLinks(savedLinks);
  }, [savedLinks]);

  const filteredEcosystemApps = useMemo(() => {
    const q = ecosystemSearch.trim().toLowerCase();
    return GOOGLE_ECOSYSTEM_APPS.filter((app) => {
      if (ecosystemGroupFilter !== 'all' && app.group !== ecosystemGroupFilter) return false;
      if (!q) return true;
      const custom = customAppLinks[app.id];
      return (
        app.name.toLowerCase().includes(q) ||
        app.purpose.toLowerCase().includes(q) ||
        app.scholarIntegration.toLowerCase().includes(q) ||
        app.domainLabel.toLowerCase().includes(q) ||
        (custom?.label || '').toLowerCase().includes(q)
      );
    });
  }, [ecosystemGroupFilter, ecosystemSearch, customAppLinks]);

  const visibleEcosystemGroups = useMemo(() => {
    return GOOGLE_APP_GROUPS.map((group) => ({
      ...group,
      apps: filteredEcosystemApps.filter((a) => a.group === group.id),
    })).filter((g) => g.apps.length > 0);
  }, [filteredEcosystemApps]);

  const handleOpenCustomLinkEditor = (app: GoogleEcosystemApp) => {
    if (editingCustomAppId === app.id) {
      setEditingCustomAppId(null);
      setCustomLinkError(null);
      return;
    }
    const existing = customAppLinks[app.id];
    setEditingCustomAppId(app.id);
    setCustomLinkUrlDraft(existing?.url || '');
    setCustomLinkLabelDraft(existing?.label || '');
    setCustomLinkError(null);
  };

  const handleSaveCustomAppLink = (app: GoogleEcosystemApp, e: React.FormEvent) => {
    e.preventDefault();
    const cleanUrl = customLinkUrlDraft.trim();
    if (!cleanUrl || !isValidHttpUrl(cleanUrl)) {
      setCustomLinkError('Hãy dán đường dẫn hợp lệ bắt đầu bằng https:// hoặc http://.');
      return;
    }
    const cleanLabel = customLinkLabelDraft.trim();
    setCustomAppLinks((prev) => ({
      ...prev,
      [app.id]: {
        url: cleanUrl,
        label: cleanLabel || undefined,
        updatedAt: getTodayDateStr(),
      },
    }));
    setEditingCustomAppId(null);
    setCustomLinkError(null);
    onNotify(`Đã lưu link riêng cho ${app.name}.`);
  };

  const handleRemoveCustomAppLink = (app: GoogleEcosystemApp) => {
    setCustomAppLinks((prev) => {
      const next = { ...prev };
      delete next[app.id];
      return next;
    });
    if (editingCustomAppId === app.id) {
      setEditingCustomAppId(null);
    }
    onNotify(`Đã gỡ link riêng của ${app.name}.`);
  };

  const handleOpenInPreviewViewer = (url: string, fallbackTitle: string) => {
    const normalized = url.trim();
    const existing = savedLinks.find((l) => l.url.trim() === normalized);
    if (existing) {
      setSelectedLinkId(existing.id);
      setSectionTab('docs');
      return;
    }
    const kind = detectGoogleDocKind(normalized);
    const newItem: SavedGoogleLink = {
      id: createId('gdoc'),
      title: fallbackTitle || `${getGoogleDocKindLabel(kind)} (${getTodayDateStr()})`,
      url: normalized,
      kind,
      subjectId: '',
      note: 'Mở xem nhúng từ Hệ sinh thái Google',
      createdAt: getTodayDateStr(),
    };
    setSavedLinks((prev) => [newItem, ...prev]);
    setSelectedLinkId(newItem.id);
    setSectionTab('docs');
    onNotify(`Đang mở xem nhúng /preview: ${newItem.title}`);
  };

  const subjectMap = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects]);

  const filteredLinks = useMemo(() => {
    const q = docSearchQuery.trim().toLowerCase();
    return savedLinks.filter((item) => {
      if (docFilterSubject !== 'all' && item.subjectId !== docFilterSubject) return false;
      if (docFilterKind !== 'all' && item.kind !== docFilterKind) return false;
      if (q) {
        const subjName = subjectMap.get(item.subjectId)?.name.toLowerCase() || '';
        return (
          item.title.toLowerCase().includes(q) ||
          (item.note || '').toLowerCase().includes(q) ||
          subjName.includes(q)
        );
      }
      return true;
    });
  }, [savedLinks, docFilterSubject, docFilterKind, docSearchQuery, subjectMap]);

  const selectedLink = useMemo(
    () => savedLinks.find((l) => l.id === selectedLinkId) || null,
    [savedLinks, selectedLinkId]
  );

  const selectedLinkPreviewUrl = useMemo(
    () => (selectedLink ? toGooglePreviewUrl(selectedLink.url) : null),
    [selectedLink]
  );

  const liveDraftPreviewUrl = useMemo(() => toGooglePreviewUrl(linkUrl), [linkUrl]);

  const handleLinkUrlChange = (value: string) => {
    setLinkUrl(value);
    setLinkFormError(null);
    if (value.trim()) {
      setLinkKind(detectGoogleDocKind(value));
    }
  };

  const handleAddGoogleLink = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUrl = linkUrl.trim();
    const cleanTitle = linkTitle.trim();

    if (!cleanUrl || !isValidGoogleWorkspaceUrl(cleanUrl)) {
      setLinkFormError('Hãy dán đường dẫn hợp lệ từ docs.google.com hoặc drive.google.com.');
      return;
    }

    const finalTitle = cleanTitle || `${getGoogleDocKindLabel(linkKind)} (${getTodayDateStr()})`;
    const newItem: SavedGoogleLink = {
      id: createId('gdoc'),
      title: finalTitle,
      url: cleanUrl,
      kind: linkKind,
      subjectId: linkSubjectId,
      note: linkNote.trim() || undefined,
      createdAt: getTodayDateStr(),
    };

    setSavedLinks((prev) => [newItem, ...prev]);
    setSelectedLinkId(newItem.id);
    setLinkTitle('');
    setLinkUrl('');
    setLinkNote('');
    setLinkFormError(null);
    setShowAddLinkForm(false);
    onNotify(`Đã lưu “${newItem.title}” và mở xem trước.`);
  };

  const handleDeleteGoogleLink = (id: string) => {
    markDefaultGoogleLinkDismissed(id);
    setSavedLinks((prev) => {
      const next = prev.filter((l) => l.id !== id);
      if (selectedLinkId === id) {
        setSelectedLinkId(next[0]?.id ?? null);
      }
      return next;
    });
    onNotify('Đã gỡ liên kết khỏi danh sách.');
  };

  // ============================================================================
  // TAB 3: XUẤT SHEETS (.CSV UTF-8 BOM) & LỊCH / TASKS (.ICS + GOOGLE CALENDAR)
  // ============================================================================
  const [calendarFilter, setCalendarFilter] = useState<'all' | 'exams' | 'tasks'>('all');
  const [icsIncludeExams, setIcsIncludeExams] = useState(true);
  const [icsIncludeTasks, setIcsIncludeTasks] = useState(true);
  const [icsIncludeSchedule, setIcsIncludeSchedule] = useState(true);

  const gpaCourses = useMemo(() => loadGpaCourses(), [sectionTab]);

  const gpaSummary = useMemo(() => {
    let totalCredits = 0;
    let weighted4 = 0;
    for (const c of gpaCourses) {
      totalCredits += c.credits;
      weighted4 += score10ToGrade(c.score10).gpa4 * c.credits;
    }
    return {
      count: gpaCourses.length,
      totalCredits,
      gpa4: totalCredits > 0 ? weighted4 / totalCredits : 0,
    };
  }, [gpaCourses]);

  const totalSessionMinutes = useMemo(
    () => sessions.reduce((acc, s) => acc + (s.minutes || 0), 0),
    [sessions]
  );

  const upcomingItems = useMemo(() => {
    const today = getTodayDateStr();
    const list: Array<{
      id: string;
      kind: 'exam' | 'task';
      title: string;
      date: string;
      daysLeft: number;
      domainLabel: string;
      subjectName?: string;
      extraMeta?: string;
      calendarUrl: string;
    }> = [];

    for (const exam of exams) {
      const daysLeft = getDaysUntilDate(exam.date, today);
      const subj = exam.subjectId ? subjectMap.get(exam.subjectId) : undefined;
      const domainLabel = exam.domain ? DOMAIN_MAP[exam.domain]?.shortLabel : 'Kỳ thi';
      const details = [
        `Kỳ thi từ ScholarOS (${domainLabel})`,
        subj ? `Môn học: ${subj.name}` : '',
        exam.targetScore ? `Mục tiêu: ${exam.targetScore}` : '',
      ]
        .filter(Boolean)
        .join('\n');

      list.push({
        id: `exam-${exam.id}`,
        kind: 'exam',
        title: exam.title,
        date: exam.date,
        daysLeft,
        domainLabel,
        subjectName: subj?.name,
        extraMeta: exam.targetScore ? `Mục tiêu ${exam.targetScore}` : undefined,
        calendarUrl: buildGoogleCalendarTemplateUrl({
          title: `[Kỳ thi] ${exam.title}`,
          date: exam.date,
          details,
        }),
      });
    }

    for (const task of tasks) {
      if (task.status === 'done') continue;
      const effectiveDate = task.dueDate && /^\d{4}-\d{2}-\d{2}$/.test(task.dueDate) ? task.dueDate : today;
      const daysLeft = getDaysUntilDate(effectiveDate, today);
      const subj = task.subjectId ? subjectMap.get(task.subjectId) : undefined;
      const domainLabel = DOMAIN_MAP[task.domain]?.shortLabel || task.domain;
      const priorityText =
        task.priority === 'high' ? 'Ưu tiên cao' : task.priority === 'medium' ? 'Ưu tiên vừa' : 'Ưu tiên thấp';

      list.push({
        id: `task-${task.id}`,
        kind: 'task',
        title: task.title,
        date: effectiveDate,
        daysLeft,
        domainLabel,
        subjectName: subj?.name,
        extraMeta: task.estimatedMinutes
          ? `${priorityText} · ${task.estimatedMinutes} phút`
          : priorityText,
        calendarUrl: buildGoogleCalendarTemplateUrl({
          title: `[Nhiệm vụ] ${task.title}`,
          date: effectiveDate,
          durationMinutes: task.estimatedMinutes || 45,
          startHour: 19,
          details: `Nhiệm vụ học tập từ ScholarOS · ${domainLabel}${subj ? ` · ${subj.name}` : ''}\n${priorityText}`,
        }),
      });
    }

    return list
      .filter((item) => {
        if (calendarFilter === 'exams') return item.kind === 'exam';
        if (calendarFilter === 'tasks') return item.kind === 'task';
        return true;
      })
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [exams, tasks, subjectMap, calendarFilter]);

  const activeTasksWithDueCount = useMemo(
    () => tasks.filter((t) => t.status !== 'done' && t.dueDate).length,
    [tasks]
  );

  const handleDownloadGpaCsv = () => {
    const csv = buildGpaCsv(gpaCourses);
    triggerTextDownload(csv, `scholaros-gpa-${getTodayDateStr()}.csv`, 'text/csv;charset=utf-8;');
    onNotify(`Đã xuất bảng điểm GPA (${gpaCourses.length} môn) định dạng CSV UTF-8 BOM.`);
  };

  const handleDownloadFlashcardsCsv = () => {
    const csv = buildFlashcardsCsv(cards, decks);
    triggerTextDownload(csv, `scholaros-flashcards-${getTodayDateStr()}.csv`, 'text/csv;charset=utf-8;');
    onNotify(`Đã xuất ${cards.length} thẻ Flashcard SM-2 định dạng CSV UTF-8 BOM.`);
  };

  const handleDownloadSessionsCsv = () => {
    const csv = buildStudySessionsCsv(sessions);
    triggerTextDownload(csv, `scholaros-study-sessions-${getTodayDateStr()}.csv`, 'text/csv;charset=utf-8;');
    onNotify(`Đã xuất ${sessions.length} phiên học tập định dạng CSV UTF-8 BOM.`);
  };

  const handleDownloadSemesterIcs = () => {
    if (!icsIncludeExams && !icsIncludeTasks && !icsIncludeSchedule) {
      onNotify('Hãy chọn ít nhất 1 mục (Kỳ thi, Nhiệm vụ hoặc Lịch học tuần) để xuất tệp .ics.');
      return;
    }
    const ics = buildSemesterIcs({
      exams,
      tasks,
      schedule,
      includeExams: icsIncludeExams,
      includeTasks: icsIncludeTasks,
      includeSchedule: icsIncludeSchedule,
      semesterWeeks: 16,
    });
    triggerTextDownload(
      ics,
      `scholaros-semester-${getTodayDateStr()}.ics`,
      'text/calendar;charset=utf-8;'
    );
    onNotify('Đã tải tệp lịch cả học kỳ (.ics) — có thể nhập thẳng vào Google Calendar hoặc Apple Calendar.');
  };

  const renderDocIcon = (kind: GoogleDocKind, className = 'w-4 h-4') => {
    if (kind === 'sheets') return <FileSpreadsheet className={`${className} text-emerald-700 dark:text-emerald-400`} />;
    if (kind === 'slides') return <Presentation className={`${className} text-amber-700 dark:text-amber-400`} />;
    if (kind === 'docs') return <FileText className={`${className} text-blue-700 dark:text-blue-400`} />;
    return <FolderOpen className={`${className} text-[#6B655E] dark:text-[#9B958C]`} />;
  };

  const formatCountdown = (daysLeft: number) => {
    if (daysLeft === 0) return 'Hôm nay';
    if (daysLeft === 1) return 'Ngày mai';
    if (daysLeft > 1) return `Còn ${daysLeft} ngày`;
    return `Đã qua ${Math.abs(daysLeft)} ngày`;
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Editorial Hub Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E5E2D9] dark:border-[#262623]">
        <div className="space-y-1.5 min-w-0">
          <h1 className="font-editorial text-2xl sm:text-3xl font-medium tracking-tight text-[#1C1917] dark:text-[#F2EFE9]">
            Google &amp; Notebook
          </h1>
          <p className="text-sm text-[#6B655E] dark:text-[#9B958C] max-w-2xl">
            Hệ sinh thái {GOOGLE_ECOSYSTEM_APPS.length} công cụ Google học tập kèm mục đích sử dụng rõ ràng, nhúng Docs/Sheets/Slides trực tiếp, Notebook Studio và xuất dữ liệu sang Sheets &amp; Calendar.
          </p>
        </div>

        <a
          href="https://notebooklm.google.com/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 min-h-[40px] px-4 py-2 rounded-xl border border-[#E5E2D9] dark:border-[#2E2D29] bg-[#FFFFFF] dark:bg-[#1A1A18] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F] transition-colors whitespace-nowrap shrink-0"
        >
          <span>Mở Google NotebookLM</span>
          <ExternalLink className="w-3.5 h-3.5 opacity-70" />
        </a>
      </div>

      {/* 4 Neat Segmented Tabs */}
      <div
        role="tablist"
        aria-label="Phân khu Google & Notebook"
        className="flex flex-wrap sm:inline-flex items-center gap-1 p-1 rounded-xl border border-[#E5E2D9] dark:border-[#262623] bg-[#EFECE6] dark:bg-[#1A1917] max-w-full"
      >
        {(
          [
            {
              id: 'ecosystem' as HubSectionTab,
              label: `Hệ sinh thái Google (${GOOGLE_ECOSYSTEM_APPS.length})`,
              icon: LayoutGrid,
            },
            { id: 'docs' as HubSectionTab, label: `Docs · Sheets · Slides (${savedLinks.length})`, icon: FileText },
            { id: 'notebook' as HubSectionTab, label: 'Notebook Studio', icon: Headphones },
            { id: 'export' as HubSectionTab, label: 'Xuất Sheets & Lịch / Tasks', icon: Calendar },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = sectionTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                if (sectionTab === 'notebook' && tab.id !== 'notebook') {
                  stopSpeech();
                }
                setSectionTab(tab.id);
              }}
              className={`min-h-[38px] px-3 sm:px-3.5 py-2 rounded-lg inline-flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-[#FFFFFF] dark:bg-[#121211] text-[#1C1917] dark:text-[#F2EFE9] shadow-[0_1px_2px_rgba(28,25,23,0.06)]'
                  : 'text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ==================================================================== */}
      {/* TAB 0: HỆ SINH THÁI GOOGLE ĐẦY ĐỦ (3 NHÓM · 14 CÔNG CỤ)              */}
      {/* ==================================================================== */}
      {sectionTab === 'ecosystem' && (
        <div className="space-y-6">
          {/* Quick Pinned Saved Files Strip (1-tap jump to /preview) */}
          {savedLinks.length > 0 && (
            <section className="rounded-2xl border border-[#E5E2D9] dark:border-[#262623] bg-[#FFFFFF] dark:bg-[#1A1A18] p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                    Tài liệu Google đang gắn xem nhúng ({savedLinks.length})
                  </h2>
                  <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C]">
                    Mở nhanh trực tiếp trong khung xem nhúng /preview mà không cần rời ScholarOS.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSectionTab('docs')}
                  className="text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] underline underline-offset-4 hover:opacity-80 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Quản lý &amp; thêm tài liệu →
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {savedLinks.slice(0, 6).map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border border-[#EFECE6] dark:border-[#262522] bg-[#FAF9F6] dark:bg-[#141312] min-w-0"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedLinkId(item.id);
                        setSectionTab('docs');
                      }}
                      className="flex items-center gap-2.5 min-w-0 flex-1 text-left group cursor-pointer"
                    >
                      <span className="shrink-0">{renderDocIcon(item.kind)}</span>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] group-hover:underline truncate">
                          {item.title}
                        </p>
                        <p className="text-[11px] text-[#8A837A] truncate">
                          {getGoogleDocKindLabel(item.kind)} · Xem nhúng /preview
                        </p>
                      </div>
                    </button>
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Mở tab mới"
                      aria-label={`Mở ${item.title} trong tab mới`}
                      className="p-1.5 rounded-lg text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] hover:bg-[#EFECE6] dark:hover:bg-[#24221F] shrink-0 transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Filter Bar: 4 Group Filters + Quick Search */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div
              role="group"
              aria-label="Lọc nhóm công cụ Google"
              className="flex flex-wrap items-center gap-1.5"
            >
              {(
                [
                  { id: 'all' as GoogleAppGroupFilter, label: 'Tất cả', count: GOOGLE_ECOSYSTEM_APPS.length },
                  {
                    id: 'docs_notes' as GoogleAppGroupFilter,
                    label: 'Tài liệu & Ghi chép',
                    count: GOOGLE_ECOSYSTEM_APPS.filter((a) => a.group === 'docs_notes').length,
                  },
                  {
                    id: 'research_code' as GoogleAppGroupFilter,
                    label: 'Tra cứu & Code',
                    count: GOOGLE_ECOSYSTEM_APPS.filter((a) => a.group === 'research_code').length,
                  },
                  {
                    id: 'calendar_class' as GoogleAppGroupFilter,
                    label: 'Lịch & Lớp học',
                    count: GOOGLE_ECOSYSTEM_APPS.filter((a) => a.group === 'calendar_class').length,
                  },
                ] as const
              ).map((opt) => {
                const active = ecosystemGroupFilter === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setEcosystemGroupFilter(opt.id)}
                    className={`min-h-[36px] px-3 py-1.5 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'border-[#1C1917] bg-[#1C1917] text-[#F7F6F2] dark:border-[#F2EFE9] dark:bg-[#F2EFE9] dark:text-[#121211]'
                        : 'border-[#E5E2D9] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1A1A18] text-[#57534E] dark:text-[#C7C2BA] hover:border-[#1C1917] dark:hover:border-[#F2EFE9] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
                    }`}
                  >
                    <span>{opt.label}</span>
                    <span className={`font-mono text-[11px] tabular-nums ${active ? 'opacity-80' : 'opacity-65'}`}>
                      {opt.count}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="relative w-full md:w-72 shrink-0">
              <Search className="w-3.5 h-3.5 text-[#8A837A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={ecosystemSearch}
                onChange={(e) => setEcosystemSearch(e.target.value)}
                placeholder="Tìm nhanh công cụ hoặc mục đích..."
                aria-label="Tìm nhanh công cụ Google"
                className="w-full min-h-[38px] pl-9 pr-8 py-1.5 rounded-xl border border-[#E5E2D9] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1A1A18] text-xs text-[#1C1917] dark:text-[#F2EFE9] placeholder:text-[#8A837A] focus:outline-none focus:border-[#1C1917] dark:focus:border-[#F2EFE9]"
              />
              {ecosystemSearch && (
                <button
                  type="button"
                  onClick={() => setEcosystemSearch('')}
                  aria-label="Xóa từ khóa tìm kiếm"
                  className="p-1 text-[#8A837A] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Grouped 14 Google Apps Grid */}
          {visibleEcosystemGroups.length === 0 ? (
            <div className="rounded-2xl border border-[#E5E2D9] dark:border-[#262623] bg-[#FFFFFF] dark:bg-[#1A1A18] py-12 px-6 text-center space-y-2.5">
              <Search className="w-6 h-6 mx-auto text-[#8A837A] stroke-[1.5]" />
              <p className="text-sm font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                Không tìm thấy công cụ Google nào khớp “{ecosystemSearch}”.
              </p>
              <button
                type="button"
                onClick={() => {
                  setEcosystemSearch('');
                  setEcosystemGroupFilter('all');
                }}
                className="min-h-[36px] px-3.5 py-1.5 rounded-xl border border-[#E5E2D9] dark:border-[#2D2B28] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F] cursor-pointer"
              >
                Hiện lại toàn bộ {GOOGLE_ECOSYSTEM_APPS.length} công cụ
              </button>
            </div>
          ) : (
            <div className="space-y-8">
              {visibleEcosystemGroups.map((group) => (
                <section key={group.id} className="space-y-3.5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2 border-b border-[#EFECE6] dark:border-[#262522]">
                    <div className="min-w-0">
                      <h2 className="font-editorial text-lg sm:text-xl font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                        {group.title}
                      </h2>
                      <p className="text-xs text-[#6B655E] dark:text-[#9B958C] mt-0.5">
                        {group.subtitle}
                      </p>
                    </div>
                    <span className="text-xs font-mono tabular-nums text-[#8A837A] shrink-0">
                      {group.apps.length} công cụ
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {group.apps.map((app) => {
                      const Icon = app.icon;
                      const custom = customAppLinks[app.id];
                      const isEditing = editingCustomAppId === app.id;
                      const customPreviewUrl = custom ? toGooglePreviewUrl(custom.url) : null;
                      const matchedSavedDoc = app.supportsPreviewKind
                        ? savedLinks.find((l) => l.kind === app.supportsPreviewKind && toGooglePreviewUrl(l.url))
                        : undefined;
                      const openHref = custom?.url || app.url;

                      return (
                        <article
                          key={app.id}
                          className="rounded-2xl border border-[#E5E2D9] dark:border-[#262623] bg-[#FFFFFF] dark:bg-[#1A1A18] p-4 sm:p-5 flex flex-col justify-between gap-3.5 min-w-0 transition-colors hover:border-[#CFC9BC] dark:hover:border-[#3A3833]"
                        >
                          <div className="space-y-3 min-w-0">
                            {/* App Header: Colored Icon + Name */}
                            <div className="flex items-start gap-3 min-w-0">
                              <div
                                className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${app.iconBoxClass}`}
                              >
                                <Icon className="w-5 h-5" />
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-2">
                                  <h3 className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9] truncate">
                                    {app.name}
                                  </h3>
                                  {custom && (
                                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md border border-emerald-300/80 dark:border-emerald-800/70 bg-emerald-50/80 dark:bg-emerald-950/40 text-[10px] font-medium text-emerald-800 dark:text-emerald-300 whitespace-nowrap shrink-0">
                                      <Link2 className="w-2.5 h-2.5" />
                                      <span>Đã gắn link</span>
                                    </span>
                                  )}
                                </div>
                                <p className="text-[11px] font-mono text-[#8A837A] truncate mt-0.5">
                                  {app.domainLabel}
                                </p>
                              </div>
                            </div>

                            {/* Mục đích sử dụng block */}
                            <div className="rounded-xl border border-[#EFECE6] dark:border-[#262522] bg-[#FAF9F6] dark:bg-[#141312] px-3 py-2.5 space-y-1">
                              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#6B655E] dark:text-[#9B958C]">
                                Mục đích sử dụng
                              </p>
                              <p className="text-xs leading-relaxed text-[#1C1917] dark:text-[#E7E3DC]">
                                {app.purpose}
                              </p>
                            </div>

                            {/* Kết hợp ScholarOS line */}
                            <p className="text-[11px] leading-relaxed text-[#57534E] dark:text-[#A8A29E]">
                              <span className="font-semibold text-[#1C1917] dark:text-[#E5E0D8]">
                                Kết hợp ScholarOS:{' '}
                              </span>
                              {app.scholarIntegration}
                            </p>

                            {/* Saved Custom Link Preview Chip */}
                            {custom && !isEditing && (
                              <div className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border border-[#E5E2D9] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[11px] min-w-0">
                                <div className="min-w-0 flex-1">
                                  <p className="font-medium text-[#1C1917] dark:text-[#F2EFE9] truncate">
                                    {custom.label || 'Link cá nhân đã lưu'}
                                  </p>
                                  <p className="font-mono text-[10px] text-[#8A837A] truncate">
                                    {custom.url}
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveCustomAppLink(app)}
                                  title="Gỡ link riêng"
                                  aria-label={`Gỡ link riêng của ${app.name}`}
                                  className="p-1 rounded-md text-[#8A837A] hover:text-red-600 dark:hover:text-red-400 shrink-0 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}

                            {/* Inline Custom Link Attachment Form */}
                            {isEditing && (
                              <form
                                onSubmit={(e) => handleSaveCustomAppLink(app, e)}
                                className="p-3 rounded-xl border border-[#DFD9CE] dark:border-[#322F2A] bg-[#FAF9F6] dark:bg-[#141312] space-y-2"
                              >
                                <input
                                  type="url"
                                  required
                                  value={customLinkUrlDraft}
                                  onChange={(e) => {
                                    setCustomLinkUrlDraft(e.target.value);
                                    setCustomLinkError(null);
                                  }}
                                  placeholder={app.linkPlaceholder}
                                  aria-label={`Đường dẫn cá nhân cho ${app.name}`}
                                  className="w-full min-h-[36px] px-2.5 py-1.5 rounded-lg border border-[#E5E2D9] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-xs text-[#1C1917] dark:text-[#F2EFE9] placeholder:text-[#8A837A] focus:outline-none focus:border-[#1C1917] dark:focus:border-[#F2EFE9]"
                                />
                                <input
                                  type="text"
                                  value={customLinkLabelDraft}
                                  onChange={(e) => setCustomLinkLabelDraft(e.target.value)}
                                  placeholder="Nhãn gợi nhớ (VD: Thư mục CS101, Lớp Toán...)"
                                  aria-label={`Nhãn gợi nhớ cho ${app.name}`}
                                  className="w-full min-h-[34px] px-2.5 py-1 rounded-lg border border-[#E5E2D9] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-xs text-[#1C1917] dark:text-[#F2EFE9] placeholder:text-[#8A837A] focus:outline-none focus:border-[#1C1917] dark:focus:border-[#F2EFE9]"
                                />
                                {customLinkError && (
                                  <p className="text-[11px] text-red-700 dark:text-red-400">
                                    {customLinkError}
                                  </p>
                                )}
                                <div className="flex items-center justify-end gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingCustomAppId(null);
                                      setCustomLinkError(null);
                                    }}
                                    className="px-2.5 py-1 rounded-lg text-[11px] text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
                                  >
                                    Hủy
                                  </button>
                                  <button
                                    type="submit"
                                    className="px-3 py-1 rounded-lg bg-[#1C1917] text-[#F7F6F2] dark:bg-[#F2EFE9] dark:text-[#121211] text-[11px] font-medium hover:opacity-90 cursor-pointer"
                                  >
                                    Lưu link
                                  </button>
                                </div>
                              </form>
                            )}
                          </div>

                          {/* Card Action Buttons */}
                          <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#EFECE6] dark:border-[#262522]">
                            <a
                              href={openHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[#1C1917] text-[#F7F6F2] dark:bg-[#F2EFE9] dark:text-[#121211] text-xs font-medium inline-flex items-center gap-1.5 hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
                            >
                              <span>Mở</span>
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>

                            <button
                              type="button"
                              onClick={() => handleOpenCustomLinkEditor(app)}
                              className={`min-h-[36px] px-3 py-1.5 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                                isEditing
                                  ? 'border-[#1C1917] dark:border-[#F2EFE9] bg-[#F3F1EC] dark:bg-[#24221F] text-[#1C1917] dark:text-[#F2EFE9]'
                                  : 'border-[#E5E2D9] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#44403C] dark:text-[#D6D1C8] hover:border-[#1C1917] dark:hover:border-[#F2EFE9] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
                              }`}
                            >
                              <Link2 className="w-3.5 h-3.5" />
                              <span>{custom ? 'Đổi link riêng' : 'Gắn link riêng'}</span>
                            </button>

                            {customPreviewUrl ? (
                              <button
                                type="button"
                                onClick={() =>
                                  handleOpenInPreviewViewer(
                                    custom.url,
                                    custom.label || `${app.name} cá nhân`
                                  )
                                }
                                className="min-h-[36px] px-2.5 py-1.5 rounded-xl border border-blue-300/80 dark:border-blue-800/70 bg-blue-50/75 dark:bg-blue-950/35 text-xs font-medium text-blue-800 dark:text-blue-200 hover:bg-blue-100/80 dark:hover:bg-blue-900/45 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                                title="Xem nhúng trực tiếp /preview ngay trong ScholarOS"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span>Xem nhúng</span>
                              </button>
                            ) : matchedSavedDoc ? (
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedLinkId(matchedSavedDoc.id);
                                  setSectionTab('docs');
                                }}
                                className="min-h-[36px] px-2.5 py-1.5 rounded-xl border border-[#E5E2D9] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1E1D1B] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                                title={`Mở xem nhúng /preview: ${matchedSavedDoc.title}`}
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span>Xem nhúng</span>
                              </button>
                            ) : null}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 1: NOTEBOOK STUDIO                                               */}
      {/* ==================================================================== */}
      {sectionTab === 'notebook' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Multi-Source Selector + Paste Text */}
          <section className="lg:col-span-4 rounded-2xl border border-[#E5E2D9] dark:border-[#262623] bg-[#FFFFFF] dark:bg-[#1A1A18] p-5 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-editorial text-lg font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                  Nguồn tài liệu
                </h2>
                <p className="text-xs text-[#6B655E] dark:text-[#9B958C] tabular-nums mt-0.5">
                  {selectedSourcesPayload.count} nguồn đã chọn · {selectedSourcesPayload.charCount.toLocaleString('vi-VN')} ký tự
                </p>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={handleSelectAllSources}
                  className="text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] underline underline-offset-4 cursor-pointer whitespace-nowrap"
                >
                  Chọn hết
                </button>
                <span className="text-[#D6D1C8] dark:text-[#3A3733]" aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={handleClearAllSources}
                  className="text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] underline underline-offset-4 cursor-pointer whitespace-nowrap"
                >
                  Bỏ chọn
                </button>
              </div>
            </div>

            {/* Source Search */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#8A837A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={sourceQuery}
                onChange={(e) => setSourceQuery(e.target.value)}
                placeholder="Lọc ghi chú hoặc tài liệu thư viện..."
                className="w-full min-h-[40px] pl-9 pr-3 py-2 rounded-xl border border-[#E5E2D9] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-xs text-[#1C1917] dark:text-[#F2EFE9] placeholder:text-[#8A837A] focus:outline-none focus:border-[#1C1917] dark:focus:border-[#F2EFE9]"
              />
            </div>

            {/* Unified Scrollable Source List */}
            <div className="max-h-[300px] overflow-y-auto pr-1 space-y-4">
              {/* Notes Group */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-medium text-[#6B655E] dark:text-[#9B958C]">
                  <span className="inline-flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Sổ tay Tri thức</span>
                  </span>
                  <span className="font-mono tabular-nums">{filteredNotes.length}</span>
                </div>
                {filteredNotes.length === 0 ? (
                  <p className="text-xs text-[#8A837A] py-2">Không có ghi chú phù hợp.</p>
                ) : (
                  <div className="divide-y divide-[#EFECE6] dark:divide-[#262522]">
                    {filteredNotes.map((note) => {
                      const checked = selectedNoteIds.includes(note.id);
                      return (
                        <label
                          key={note.id}
                          className="flex items-start gap-2.5 py-2.5 cursor-pointer group"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleNoteSelection(note.id)}
                            className="mt-0.5 w-4 h-4 rounded accent-[#1C1917] dark:accent-[#F2EFE9] shrink-0 cursor-pointer"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] group-hover:underline underline-offset-2 truncate">
                              {note.title}
                            </p>
                            <p className="text-[11px] text-[#8A837A] dark:text-[#9B958C] tabular-nums">
                              {DOMAIN_MAP[note.domain].shortLabel} · {note.content.length.toLocaleString('vi-VN')} ký tự
                            </p>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Library Group */}
              <div className="space-y-1.5 pt-2 border-t border-[#EFECE6] dark:border-[#262522]">
                <div className="flex items-center justify-between text-xs font-medium text-[#6B655E] dark:text-[#9B958C]">
                  <span className="inline-flex items-center gap-1.5">
                    <BookMarked className="w-3.5 h-3.5" />
                    <span>Thư viện tài liệu</span>
                  </span>
                  <span className="font-mono tabular-nums">{filteredLibrary.length}</span>
                </div>
                {filteredLibrary.length === 0 ? (
                  <p className="text-xs text-[#8A837A] py-2">Chưa có tài liệu thư viện nào khớp.</p>
                ) : (
                  <div className="divide-y divide-[#EFECE6] dark:divide-[#262522]">
                    {filteredLibrary.map((res) => {
                      const checked = selectedLibraryIds.includes(res.id);
                      return (
                        <label
                          key={res.id}
                          className="flex items-start gap-2.5 py-2.5 cursor-pointer group"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleLibrarySelection(res.id)}
                            className="mt-0.5 w-4 h-4 rounded accent-[#1C1917] dark:accent-[#F2EFE9] shrink-0 cursor-pointer"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] group-hover:underline underline-offset-2 truncate">
                              {res.title}
                            </p>
                            <p className="text-[11px] text-[#8A837A] dark:text-[#9B958C] truncate">
                              {DOMAIN_MAP[res.domain].shortLabel} · {res.authorOrSource}
                            </p>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Paste Raw Text Source */}
            <div className="pt-4 border-t border-[#E5E2D9] dark:border-[#262623] space-y-2.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="notebook-paste-text"
                  className="text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9]"
                >
                  Hoặc dán văn bản nguồn trực tiếp
                </label>
                {pastedText.trim().length > 0 && (
                  <span className="text-[11px] font-mono tabular-nums text-[#6B655E] dark:text-[#9B958C]">
                    {pastedText.trim().length.toLocaleString('vi-VN')} ký tự
                  </span>
                )}
              </div>
              <input
                type="text"
                value={pastedTitle}
                onChange={(e) => setPastedTitle(e.target.value)}
                placeholder="Tiêu đề đoạn dán (không bắt buộc)"
                className="w-full min-h-[38px] px-3 py-1.5 rounded-xl border border-[#E5E2D9] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-xs text-[#1C1917] dark:text-[#F2EFE9] placeholder:text-[#8A837A] focus:outline-none focus:border-[#1C1917] dark:focus:border-[#F2EFE9]"
              />
              <textarea
                id="notebook-paste-text"
                rows={4}
                value={pastedText}
                onChange={(e) => setPastedText(e.target.value)}
                placeholder="Dán nội dung bài giảng, chương sách, slide hoặc ghi chép để tổng hợp cùng các nguồn đã chọn..."
                className="w-full px-3 py-2.5 rounded-xl border border-[#E5E2D9] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-xs leading-relaxed text-[#1C1917] dark:text-[#F2EFE9] placeholder:text-[#8A837A] focus:outline-none focus:border-[#1C1917] dark:focus:border-[#F2EFE9] resize-y"
              />
            </div>
          </section>

          {/* Right Column: Studio Mode Bar & Generated Output */}
          <section className="lg:col-span-8 rounded-2xl border border-[#E5E2D9] dark:border-[#262623] bg-[#FFFFFF] dark:bg-[#1A1A18] p-5 sm:p-6 space-y-5 min-w-0">
            {/* 5 Studio Mode Switcher */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#EFECE6] dark:border-[#262522]">
              <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#F3F1EC] dark:bg-[#141312] border border-[#E5E2D9] dark:border-[#262623]">
                {(
                  [
                    { id: 'audio' as StudioMode, label: 'Audio Overview', icon: Headphones },
                    { id: 'guide' as StudioMode, label: 'Study Guide', icon: BookOpen },
                    { id: 'faq' as StudioMode, label: 'FAQ', icon: HelpCircle },
                    { id: 'timeline' as StudioMode, label: 'Timeline', icon: Clock },
                    { id: 'qa' as StudioMode, label: 'Hỏi đáp nguồn', icon: MessageSquareText },
                  ] as const
                ).map((mode) => {
                  const Icon = mode.icon;
                  const active = studioMode === mode.id;
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => {
                        setStudioMode(mode.id);
                        setStudioError(null);
                      }}
                      className={`min-h-[38px] px-3 py-1.5 rounded-lg inline-flex items-center gap-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-[#FFFFFF] dark:bg-[#1F1E1C] text-[#1C1917] dark:text-[#F2EFE9] shadow-xs'
                          : 'text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span>{mode.label}</span>
                    </button>
                  );
                })}
              </div>

              {studioMode !== 'qa' && (
                <button
                  type="button"
                  disabled={generatingMode !== null || selectedSourcesPayload.count === 0}
                  onClick={() => void handleGenerateStudioArtifact(studioMode)}
                  className="inline-flex items-center justify-center gap-2 min-h-[40px] px-4 py-2 rounded-xl bg-[#1C1917] text-[#F7F6F2] dark:bg-[#F2EFE9] dark:text-[#121211] text-xs font-medium hover:opacity-90 disabled:opacity-45 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {generatingMode === studioMode ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {generatingMode === studioMode
                      ? 'Đang tổng hợp...'
                      : studioMode === 'audio'
                        ? podcastTurns.length > 0
                          ? 'Tạo lại Podcast'
                          : 'Tạo Audio Overview'
                        : studioMode === 'guide'
                          ? guideMarkdown
                            ? 'Tạo lại Study Guide'
                            : 'Tạo Study Guide'
                          : studioMode === 'faq'
                            ? faqMarkdown
                              ? 'Tạo lại FAQ'
                              : 'Tạo bộ FAQ'
                            : timelineMarkdown
                              ? 'Tạo lại Timeline'
                              : 'Tạo Timeline'}
                  </span>
                </button>
              )}
            </div>

            {studioError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 p-3.5 rounded-xl border border-amber-300/70 dark:border-amber-800/60 bg-amber-50/70 dark:bg-amber-950/30 text-xs text-amber-900 dark:text-amber-200"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{studioError}</span>
              </div>
            )}

            {/* MODE 1: AUDIO OVERVIEW (PODCAST + TTS PLAYER) */}
            {studioMode === 'audio' && (
              <div className="space-y-5">
                {generatingMode === 'audio' ? (
                  <div className="py-12 space-y-3 text-center">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto text-[#6B655E] dark:text-[#9B958C]" />
                    <p className="text-sm font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                      {companionName} đang soạn kịch bản Podcast giảng bài cùng {userName}...
                    </p>
                    <p className="text-xs text-[#6B655E] dark:text-[#9B958C]">
                      Tổng hợp từ {selectedSourcesPayload.count} nguồn tài liệu đã chọn.
                    </p>
                  </div>
                ) : podcastTurns.length === 0 ? (
                  <div className="py-12 text-center space-y-3 max-w-md mx-auto">
                    <Headphones className="w-8 h-8 mx-auto text-[#8A837A] stroke-[1.5]" />
                    <h3 className="font-editorial text-lg font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                      Audio Overview · Podcast giữa {userName} &amp; {companionName}
                    </h3>
                    <p className="text-xs leading-relaxed text-[#6B655E] dark:text-[#9B958C]">
                      Chọn nhiều ghi chú hoặc tài liệu ở cột trái rồi nhấn <strong>Tạo Audio Overview</strong>. Hệ thống sẽ tạo cuộc hội thoại giảng bài tự nhiên và đọc thành tiếng bằng trình phát TTS có điều chỉnh tốc độ.
                    </p>
                  </div>
                ) : (
                  <>
                    {/* Clean Single-Surface TTS Player Controls */}
                    <div className="p-4 rounded-xl border border-[#E5E2D9] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] space-y-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="space-y-0.5 min-w-0">
                          <p className="text-sm font-medium text-[#1C1917] dark:text-[#F2EFE9] truncate">
                            Podcast giảng bài · {selectedSourcesPayload.titleSummary}
                          </p>
                          <p className="text-xs text-[#6B655E] dark:text-[#9B958C] tabular-nums">
                            {isPlaying
                              ? isPaused
                                ? `Tạm dừng ở lượt ${currentTurnIdx + 1}/${podcastTurns.length}`
                                : `Đang đọc: ${podcastTurns[currentTurnIdx]?.speakerName || companionName} · Lượt ${currentTurnIdx + 1}/${podcastTurns.length}`
                              : `Sẵn sàng phát · ${podcastTurns.length} lượt thoại`}
                            {podcastModelLabel ? ` · ${podcastModelLabel}` : ''}
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => void handleCopyText(podcastRaw, 'podcast')}
                            className="min-h-[36px] px-2.5 py-1.5 rounded-lg border border-[#E5E2D9] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1A1A18] text-xs text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                          >
                            {copiedId === 'podcast' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                            <span>{copiedId === 'podcast' ? 'Đã chép' : 'Sao chép'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSaveOutputAsNote('Podcast Audio Overview', podcastRaw)}
                            className="min-h-[36px] px-2.5 py-1.5 rounded-lg border border-[#E5E2D9] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1A1A18] text-xs text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                          >
                            <BookOpen className="w-3.5 h-3.5" />
                            <span>Lưu Sổ tay</span>
                          </button>
                        </div>
                      </div>

                      {/* Progress Bar */}
                      <div className="h-1.5 w-full rounded-full bg-[#E5E2D9] dark:bg-[#2A2825] overflow-hidden">
                        <div
                          className="h-full bg-[#1C1917] dark:bg-[#F2EFE9] transition-transform duration-200 origin-left"
                          style={{
                            transform: `scaleX(${
                              podcastTurns.length > 0
                                ? Math.min(1, (currentTurnIdx + (isPlaying ? 1 : 0)) / podcastTurns.length)
                                : 0
                            })`,
                          }}
                        />
                      </div>

                      {/* Transport & Speed Controls */}
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={!ttsSupported || currentTurnIdx === 0}
                            onClick={() => speakTurnAt(Math.max(0, currentTurnIdx - 1))}
                            className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg border border-[#E5E2D9] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1A1A18] text-[#1C1917] dark:text-[#F2EFE9] disabled:opacity-40 cursor-pointer"
                            aria-label="Lượt trước"
                            title="Lượt trước"
                          >
                            <SkipBack className="w-4 h-4" />
                          </button>

                          <button
                            type="button"
                            disabled={!ttsSupported}
                            onClick={handleTogglePlayPause}
                            className="min-h-[40px] px-4 py-2 rounded-lg bg-[#1C1917] text-[#F7F6F2] dark:bg-[#F2EFE9] dark:text-[#121211] text-xs font-medium inline-flex items-center gap-2 hover:opacity-90 disabled:opacity-40 whitespace-nowrap cursor-pointer"
                          >
                            {isPlaying && !isPaused ? (
                              <>
                                <Pause className="w-4 h-4" />
                                <span>Tạm dừng</span>
                              </>
                            ) : (
                              <>
                                <Play className="w-4 h-4 fill-current" />
                                <span>{isPaused ? 'Tiếp tục nghe' : 'Phát Podcast'}</span>
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            disabled={!ttsSupported || (!isPlaying && !isPaused)}
                            onClick={() => {
                              stopSpeech();
                              setCurrentTurnIdx(0);
                            }}
                            className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg border border-[#E5E2D9] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1A1A18] text-[#1C1917] dark:text-[#F2EFE9] disabled:opacity-40 cursor-pointer"
                            aria-label="Dừng phát"
                            title="Dừng phát"
                          >
                            <Square className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            disabled={!ttsSupported || currentTurnIdx >= podcastTurns.length - 1}
                            onClick={() => speakTurnAt(Math.min(podcastTurns.length - 1, currentTurnIdx + 1))}
                            className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg border border-[#E5E2D9] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1A1A18] text-[#1C1917] dark:text-[#F2EFE9] disabled:opacity-40 cursor-pointer"
                            aria-label="Lượt tiếp theo"
                            title="Lượt tiếp theo"
                          >
                            <SkipForward className="w-4 h-4" />
                          </button>
                        </div>

                        {/* Speed Selector */}
                        <div className="flex items-center gap-1">
                          <span className="text-[11px] text-[#6B655E] dark:text-[#9B958C] mr-1">Tốc độ</span>
                          {PLAYBACK_SPEEDS.map((speed) => (
                            <button
                              key={speed}
                              type="button"
                              onClick={() => handleChangeSpeed(speed)}
                              className={`min-h-[34px] px-2 py-1 rounded-md text-xs font-mono tabular-nums transition-colors cursor-pointer whitespace-nowrap ${
                                playbackRate === speed
                                  ? 'bg-[#1C1917] text-[#F7F6F2] dark:bg-[#F2EFE9] dark:text-[#121211] font-medium'
                                  : 'text-[#6B655E] dark:text-[#9B958C] hover:bg-[#EAE6DE] dark:hover:bg-[#262522]'
                              }`}
                            >
                              {speed}×
                            </button>
                          ))}
                        </div>
                      </div>

                      {!ttsSupported && (
                        <p className="text-xs text-amber-800 dark:text-amber-300">
                          Trình duyệt hiện tại không hỗ trợ Web Speech API TTS — bạn vẫn có thể đọc toàn bộ kịch bản Podcast bên dưới.
                        </p>
                      )}
                    </div>

                    {/* Interactive Dialogue Script */}
                    <div className="space-y-2 max-h-[460px] overflow-y-auto pr-1">
                      {podcastTurns.map((turn, idx) => {
                        const active = idx === currentTurnIdx && (isPlaying || isPaused);
                        return (
                          <button
                            key={turn.id}
                            type="button"
                            onClick={() => {
                              if (ttsSupported) {
                                speakTurnAt(idx);
                              } else {
                                setCurrentTurnIdx(idx);
                              }
                            }}
                            className={`w-full text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                              active
                                ? 'border-[#1C1917] dark:border-[#F2EFE9] bg-[#F3F1EC] dark:bg-[#24221F]'
                                : 'border-[#EFECE6] dark:border-[#262522] bg-transparent hover:bg-[#FAF9F6] dark:hover:bg-[#1E1D1B]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 mb-1">
                              <span
                                className={`text-xs font-semibold ${
                                  turn.speaker === 'companion'
                                    ? 'text-amber-800 dark:text-amber-300'
                                    : 'text-[#1C1917] dark:text-[#F2EFE9]'
                                }`}
                              >
                                {turn.speakerName}
                              </span>
                              <span className="text-[11px] font-mono tabular-nums text-[#8A837A]">
                                {String(idx + 1).padStart(2, '0')}
                              </span>
                            </div>
                            <p className="text-sm leading-relaxed text-[#292524] dark:text-[#E5E0D8]">
                              {turn.text}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            )}

            {/* MODE 2: STUDY GUIDE (ĐỀ CƯƠNG TỔNG HỢP) */}
            {studioMode === 'guide' && (
              <div className="space-y-4">
                {generatingMode === 'guide' ? (
                  <div className="py-12 space-y-3 text-center">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto text-[#6B655E] dark:text-[#9B958C]" />
                    <p className="text-sm font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                      Đang tổng hợp Đề cương ôn tập từ {selectedSourcesPayload.count} nguồn...
                    </p>
                  </div>
                ) : !guideMarkdown ? (
                  <div className="py-12 text-center space-y-3 max-w-md mx-auto">
                    <BookOpen className="w-8 h-8 mx-auto text-[#8A837A] stroke-[1.5]" />
                    <h3 className="font-editorial text-lg font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                      Đề cương tổng hợp (Study Guide)
                    </h3>
                    <p className="text-xs leading-relaxed text-[#6B655E] dark:text-[#9B958C]">
                      Hệ thống hóa mục tiêu học, khái niệm trọng tâm, lỗi dễ nhầm và 5 câu hỏi tự kiểm tra từ các nguồn đã chọn.
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#EFECE6] dark:border-[#262522]">
                      <span className="text-xs text-[#6B655E] dark:text-[#9B958C]">
                        Đề cương tổng hợp · {selectedSourcesPayload.count} nguồn
                        {guideModelLabel ? ` · ${guideModelLabel}` : ''}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void handleCopyText(guideMarkdown, 'guide')}
                          className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[#E5E2D9] dark:border-[#2D2B28] text-xs text-[#1C1917] dark:text-[#F2EFE9] inline-flex items-center gap-1.5 hover:bg-[#F3F1EC] dark:hover:bg-[#24221F] cursor-pointer whitespace-nowrap"
                        >
                          {copiedId === 'guide' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>{copiedId === 'guide' ? 'Đã chép' : 'Sao chép'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSaveOutputAsNote('Đề cương tổng hợp', guideMarkdown)}
                          className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[#E5E2D9] dark:border-[#2D2B28] text-xs text-[#1C1917] dark:text-[#F2EFE9] inline-flex items-center gap-1.5 hover:bg-[#F3F1EC] dark:hover:bg-[#24221F] cursor-pointer whitespace-nowrap"
                        >
                          <BookOpen className="w-3.5 h-3.5" />
                          <span>Lưu vào Sổ tay</span>
                        </button>
                      </div>
                    </div>
                    <div className="max-h-[540px] overflow-y-auto pr-2">
                      <MarkdownRenderer content={guideMarkdown} />
                    </div>
                  </>
                )}
              </div>
            )}

            {/* MODE 3: FAQ */}
            {studioMode === 'faq' && (
              <div className="space-y-4">
                {generatingMode === 'faq' ? (
                  <div className="py-12 space-y-3 text-center">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto text-[#6B655E] dark:text-[#9B958C]" />
                    <p className="text-sm font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                      Đang biên soạn bộ câu hỏi FAQ bám sát tài liệu...
                    </p>
                  </div>
                ) : !faqMarkdown ? (
                  <div className="py-12 text-center space-y-3 max-w-md mx-auto">
                    <HelpCircle className="w-8 h-8 mx-auto text-[#8A837A] stroke-[1.5]" />
                    <h3 className="font-editorial text-lg font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                      Câu hỏi thường gặp (FAQ)
                    </h3>
                    <p className="text-xs leading-relaxed text-[#6B655E] dark:text-[#9B958C]">
                      Tự động rút ra 6–8 câu hỏi cốt lõi và bẫy thường gặp từ các nguồn bạn chọn kèm lời giải đáp rõ ràng.
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#EFECE6] dark:border-[#262522]">
                      <span className="text-xs text-[#6B655E] dark:text-[#9B958C]">
                        Bộ FAQ theo nguồn · {selectedSourcesPayload.count} nguồn
                        {faqModelLabel ? ` · ${faqModelLabel}` : ''}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void handleCopyText(faqMarkdown, 'faq')}
                          className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[#E5E2D9] dark:border-[#2D2B28] text-xs text-[#1C1917] dark:text-[#F2EFE9] inline-flex items-center gap-1.5 hover:bg-[#F3F1EC] dark:hover:bg-[#24221F] cursor-pointer whitespace-nowrap"
                        >
                          {copiedId === 'faq' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>{copiedId === 'faq' ? 'Đã chép' : 'Sao chép'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSaveOutputAsNote('FAQ Ôn tập', faqMarkdown)}
                          className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[#E5E2D9] dark:border-[#2D2B28] text-xs text-[#1C1917] dark:text-[#F2EFE9] inline-flex items-center gap-1.5 hover:bg-[#F3F1EC] dark:hover:bg-[#24221F] cursor-pointer whitespace-nowrap"
                        >
                          <BookOpen className="w-3.5 h-3.5" />
                          <span>Lưu vào Sổ tay</span>
                        </button>
                      </div>
                    </div>
                    <div className="max-h-[540px] overflow-y-auto pr-2">
                      <MarkdownRenderer content={faqMarkdown} />
                    </div>
                  </>
                )}
              </div>
            )}

            {/* MODE 3b: TIMELINE */}
            {studioMode === 'timeline' && (
              <div className="space-y-4">
                {generatingMode === 'timeline' ? (
                  <div className="py-12 space-y-3 text-center">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto text-[#6B655E] dark:text-[#9B958C]" />
                    <p className="text-sm font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                      Đang sắp xếp Timeline dòng thời gian &amp; tiến trình kiến thức...
                    </p>
                  </div>
                ) : !timelineMarkdown ? (
                  <div className="py-12 text-center space-y-3 max-w-md mx-auto">
                    <Clock className="w-8 h-8 mx-auto text-[#8A837A] stroke-[1.5]" />
                    <h3 className="font-editorial text-lg font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                      Timeline (Dòng thời gian &amp; Trình tự kiến thức)
                    </h3>
                    <p className="text-xs leading-relaxed text-[#6B655E] dark:text-[#9B958C]">
                      Sắp xếp các mốc lịch sử, giai đoạn phát triển hoặc chuỗi bước giải thuật thành dòng thời gian trực quan bám sát nguồn tài liệu.
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#EFECE6] dark:border-[#262522]">
                      <span className="text-xs text-[#6B655E] dark:text-[#9B958C]">
                        Timeline theo nguồn · {selectedSourcesPayload.count} nguồn
                        {timelineModelLabel ? ` · ${timelineModelLabel}` : ''}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void handleCopyText(timelineMarkdown, 'timeline')}
                          className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[#E5E2D9] dark:border-[#2D2B28] text-xs text-[#1C1917] dark:text-[#F2EFE9] inline-flex items-center gap-1.5 hover:bg-[#F3F1EC] dark:hover:bg-[#24221F] cursor-pointer whitespace-nowrap"
                        >
                          {copiedId === 'timeline' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>{copiedId === 'timeline' ? 'Đã chép' : 'Sao chép'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSaveOutputAsNote('Timeline Kiến thức', timelineMarkdown)}
                          className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[#E5E2D9] dark:border-[#2D2B28] text-xs text-[#1C1917] dark:text-[#F2EFE9] inline-flex items-center gap-1.5 hover:bg-[#F3F1EC] dark:hover:bg-[#24221F] cursor-pointer whitespace-nowrap"
                        >
                          <BookOpen className="w-3.5 h-3.5" />
                          <span>Lưu vào Sổ tay</span>
                        </button>
                      </div>
                    </div>
                    <div className="max-h-[540px] overflow-y-auto pr-2">
                      <MarkdownRenderer content={timelineMarkdown} />
                    </div>
                  </>
                )}
              </div>
            )}

            {/* MODE 4: SOURCE-GROUNDED Q&A */}
            {studioMode === 'qa' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2 text-xs text-[#6B655E] dark:text-[#9B958C]">
                  <span>
                    Trả lời chỉ bám sát {selectedSourcesPayload.count} nguồn đã chọn và ghi rõ trích dẫn [Nguồn: ...].
                  </span>
                  {qaMessages.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setQaMessages([])}
                      className="inline-flex items-center gap-1 hover:text-[#1C1917] dark:hover:text-[#F2EFE9] whitespace-nowrap cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Làm mới</span>
                    </button>
                  )}
                </div>

                {qaMessages.length === 0 ? (
                  <div className="py-8 space-y-4">
                    <p className="text-xs text-[#6B655E] dark:text-[#9B958C]">Gợi ý câu hỏi nhanh theo nguồn:</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {[
                        'Tóm tắt 5 ý quan trọng nhất và mối liên hệ giữa các nguồn đã chọn.',
                        'Những khái niệm nào dễ gây nhầm lẫn nhất trong tài liệu này?',
                        'Lập bảng so sánh các khái niệm chính có trong nguồn tài liệu.',
                        'Gợi ý 3 câu hỏi tự luận trọng tâm bám sát tài liệu để mình tự ôn.',
                      ].map((prompt) => (
                        <button
                          key={prompt}
                          type="button"
                          disabled={generatingMode !== null || selectedSourcesPayload.count === 0}
                          onClick={() => void handleSendQa(prompt)}
                          className="text-left p-3 rounded-xl border border-[#E5E2D9] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-xs leading-relaxed text-[#1C1917] dark:text-[#F2EFE9] hover:border-[#1C1917] dark:hover:border-[#F2EFE9] disabled:opacity-45 transition-colors cursor-pointer"
                        >
                          {prompt}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4 max-h-[420px] overflow-y-auto pr-1">
                    {qaMessages.map((msg) => (
                      <div
                        key={msg.id}
                        className={`p-4 rounded-xl border ${
                          msg.role === 'user'
                            ? 'border-[#E5E2D9] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312]'
                            : 'border-[#EFECE6] dark:border-[#262522] bg-[#FFFFFF] dark:bg-[#1A1A18]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1.5 text-xs">
                          <span className="font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                            {msg.role === 'user' ? userName : companionName}
                          </span>
                          {msg.usedModelLabel && (
                            <span className="text-[11px] text-[#8A837A]">{msg.usedModelLabel}</span>
                          )}
                        </div>
                        {msg.role === 'user' ? (
                          <p className="text-sm text-[#1C1917] dark:text-[#F2EFE9] leading-relaxed">{msg.content}</p>
                        ) : (
                          <MarkdownRenderer content={msg.content} compact />
                        )}
                      </div>
                    ))}
                    {generatingMode === 'qa' && (
                      <div className="flex items-center gap-2 text-xs text-[#6B655E] dark:text-[#9B958C] px-2">
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Đang đối chiếu các nguồn tài liệu...</span>
                      </div>
                    )}
                  </div>
                )}

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void handleSendQa();
                  }}
                  className="flex items-center gap-2 pt-2 border-t border-[#EFECE6] dark:border-[#262522]"
                >
                  <input
                    type="text"
                    value={qaInput}
                    onChange={(e) => setQaInput(e.target.value)}
                    placeholder="Đặt câu hỏi bám sát các nguồn đã chọn..."
                    className="flex-1 min-h-[42px] px-3.5 py-2 rounded-xl border border-[#E5E2D9] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-sm text-[#1C1917] dark:text-[#F2EFE9] placeholder:text-[#8A837A] focus:outline-none focus:border-[#1C1917] dark:focus:border-[#F2EFE9]"
                  />
                  <button
                    type="submit"
                    disabled={generatingMode !== null || !qaInput.trim() || selectedSourcesPayload.count === 0}
                    className="min-h-[42px] px-4 py-2 rounded-xl bg-[#1C1917] text-[#F7F6F2] dark:bg-[#F2EFE9] dark:text-[#121211] text-xs font-medium inline-flex items-center gap-1.5 hover:opacity-90 disabled:opacity-45 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Gửi hỏi</span>
                  </button>
                </form>
              </div>
            )}
          </section>
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 2: DOCS · SHEETS · SLIDES                                        */}
      {/* ==================================================================== */}
      {sectionTab === 'docs' && (
        <div className="space-y-6">
          {/* 1-Click Quick Launch Strip */}
          <section className="rounded-2xl border border-[#E5E2D9] dark:border-[#262623] bg-[#FFFFFF] dark:bg-[#1A1A18] p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xs font-semibold text-[#6B655E] dark:text-[#9B958C]">
                Khởi tạo &amp; mở nhanh Google Workspace
              </h2>
              <span className="text-[11px] text-[#8A837A] hidden sm:inline">
                Mở tab mới trình duyệt · 1 chạm
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              {QUICK_LAUNCH_APPS.map((app) => {
                const Icon = app.icon;
                return (
                  <a
                    key={app.id}
                    href={app.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group min-h-[48px] px-3 py-2.5 rounded-xl border border-[#E5E2D9] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] hover:border-[#1C1917] dark:hover:border-[#F2EFE9] transition-colors flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Icon className="w-4 h-4 shrink-0 text-[#5E5851] dark:text-[#A8A29E] group-hover:text-[#1C1917] dark:group-hover:text-[#F2EFE9]" />
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] truncate">
                          {app.label}
                        </p>
                        <p className="text-[10px] font-mono text-[#8A837A] truncate">{app.hint}</p>
                      </div>
                    </div>
                    <ExternalLink className="w-3 h-3 shrink-0 text-[#8A837A] opacity-60 group-hover:opacity-100" />
                  </a>
                );
              })}
            </div>
          </section>

          {/* Split Workspace: Saved Links Library + Inline /preview Viewer */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Saved Links Column */}
            <section className="lg:col-span-4 rounded-2xl border border-[#E5E2D9] dark:border-[#262623] bg-[#FFFFFF] dark:bg-[#1A1A18] p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-editorial text-lg font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                    Tài liệu đã lưu
                  </h2>
                  <p className="text-xs text-[#6B655E] dark:text-[#9B958C] tabular-nums">
                    {savedLinks.length} liên kết · Lưu cục bộ
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowAddLinkForm((v) => !v);
                    setLinkFormError(null);
                  }}
                  className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#1C1917] text-[#F7F6F2] dark:bg-[#F2EFE9] dark:text-[#121211] text-xs font-medium inline-flex items-center gap-1.5 hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{showAddLinkForm ? 'Đóng' : 'Lưu liên kết'}</span>
                </button>
              </div>

              {/* Add Link Form */}
              {showAddLinkForm && (
                <form
                  onSubmit={handleAddGoogleLink}
                  className="pt-3 border-t border-[#EFECE6] dark:border-[#262522] space-y-3"
                >
                  <div className="space-y-1">
                    <label htmlFor="gdoc-url" className="text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                      Đường dẫn Google Docs / Sheets / Slides / Drive
                    </label>
                    <input
                      id="gdoc-url"
                      type="url"
                      required
                      value={linkUrl}
                      onChange={(e) => handleLinkUrlChange(e.target.value)}
                      placeholder="https://docs.google.com/document/d/.../edit"
                      className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-[#E5E2D9] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-xs text-[#1C1917] dark:text-[#F2EFE9] placeholder:text-[#8A837A] focus:outline-none focus:border-[#1C1917] dark:focus:border-[#F2EFE9]"
                    />
                    {linkUrl.trim() && (
                      <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C]">
                        {liveDraftPreviewUrl
                          ? `Tự nhận diện ${getGoogleDocKindLabel(linkKind)} · Chuyển sang /preview khi xem nhúng.`
                          : 'Chưa nhận dạng được ID tài liệu Google chuẩn — vẫn kiểm tra kỹ đường dẫn nhé.'}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="gdoc-title" className="text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                      Tên hiển thị
                    </label>
                    <input
                      id="gdoc-title"
                      type="text"
                      value={linkTitle}
                      onChange={(e) => setLinkTitle(e.target.value)}
                      placeholder="VD: Slide Tuần 5 · Cây nhị phân tìm kiếm"
                      className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-[#E5E2D9] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-xs text-[#1C1917] dark:text-[#F2EFE9] placeholder:text-[#8A837A] focus:outline-none focus:border-[#1C1917] dark:focus:border-[#F2EFE9]"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="space-y-1">
                      <label htmlFor="gdoc-subject" className="text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                        Gắn môn học
                      </label>
                      <select
                        id="gdoc-subject"
                        value={linkSubjectId}
                        onChange={(e) => setLinkSubjectId(e.target.value)}
                        className="w-full min-h-[40px] px-2.5 py-2 rounded-xl border border-[#E5E2D9] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-xs text-[#1C1917] dark:text-[#F2EFE9]"
                      >
                        <option value="">Chung / Khác</option>
                        {subjects.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label htmlFor="gdoc-kind" className="text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                        Loại tệp
                      </label>
                      <select
                        id="gdoc-kind"
                        value={linkKind}
                        onChange={(e) => setLinkKind(e.target.value as GoogleDocKind)}
                        className="w-full min-h-[40px] px-2.5 py-2 rounded-xl border border-[#E5E2D9] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-xs text-[#1C1917] dark:text-[#F2EFE9]"
                      >
                        <option value="docs">Google Docs</option>
                        <option value="sheets">Google Sheets</option>
                        <option value="slides">Google Slides</option>
                        <option value="drive">Google Drive</option>
                      </select>
                    </div>
                  </div>

                  <input
                    type="text"
                    value={linkNote}
                    onChange={(e) => setLinkNote(e.target.value)}
                    placeholder="Ghi chú ngắn (không bắt buộc)"
                    className="w-full min-h-[38px] px-3 py-1.5 rounded-xl border border-[#E5E2D9] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-xs text-[#1C1917] dark:text-[#F2EFE9] placeholder:text-[#8A837A]"
                  />

                  {linkFormError && (
                    <p className="text-xs text-red-700 dark:text-red-400">{linkFormError}</p>
                  )}

                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setShowAddLinkForm(false);
                        setLinkFormError(null);
                      }}
                      className="min-h-[38px] px-3 py-1.5 rounded-lg text-xs text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
                    >
                      Hủy
                    </button>
                    <button
                      type="submit"
                      className="min-h-[38px] px-4 py-1.5 rounded-lg bg-[#1C1917] text-[#F7F6F2] dark:bg-[#F2EFE9] dark:text-[#121211] text-xs font-medium hover:opacity-90 cursor-pointer"
                    >
                      Lưu &amp; Xem nhúng
                    </button>
                  </div>
                </form>
              )}

              {/* Filters */}
              <div className="space-y-2.5 pt-2 border-t border-[#EFECE6] dark:border-[#262522]">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[#8A837A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={docSearchQuery}
                    onChange={(e) => setDocSearchQuery(e.target.value)}
                    placeholder="Tìm tài liệu đã lưu..."
                    className="w-full min-h-[38px] pl-9 pr-3 py-1.5 rounded-xl border border-[#E5E2D9] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-xs text-[#1C1917] dark:text-[#F2EFE9] placeholder:text-[#8A837A] focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label="Lọc theo môn học"
                    value={docFilterSubject}
                    onChange={(e) => setDocFilterSubject(e.target.value)}
                    className="flex-1 min-w-[120px] min-h-[36px] px-2.5 py-1.5 rounded-lg border border-[#E5E2D9] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-xs text-[#1C1917] dark:text-[#F2EFE9]"
                  >
                    <option value="all">Tất cả môn học</option>
                    <option value="">Chung / Khác</option>
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>

                  <div className="inline-flex items-center gap-0.5 p-0.5 rounded-lg bg-[#F3F1EC] dark:bg-[#141312] border border-[#E5E2D9] dark:border-[#262623]">
                    {(
                      [
                        { id: 'all', label: 'Tất cả' },
                        { id: 'docs', label: 'Docs' },
                        { id: 'sheets', label: 'Sheets' },
                        { id: 'slides', label: 'Slides' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setDocFilterKind(opt.id)}
                        className={`px-2 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                          docFilterKind === opt.id
                            ? 'bg-[#FFFFFF] dark:bg-[#1F1E1C] text-[#1C1917] dark:text-[#F2EFE9] shadow-2xs'
                            : 'text-[#6B655E] dark:text-[#9B958C]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Saved Links List */}
              {filteredLinks.length === 0 ? (
                <div className="py-8 text-center space-y-2.5">
                  <Link2 className="w-6 h-6 mx-auto text-[#8A837A] stroke-[1.5]" />
                  <p className="text-xs text-[#6B655E] dark:text-[#9B958C]">
                    {savedLinks.length === 0
                      ? 'Chưa có liên kết Google Docs, Sheets hay Slides nào được lưu.'
                      : 'Không tìm thấy liên kết nào khớp bộ lọc.'}
                  </p>
                  {savedLinks.length === 0 && !showAddLinkForm && (
                    <button
                      type="button"
                      onClick={() => setShowAddLinkForm(true)}
                      className="min-h-[38px] px-3.5 py-1.5 rounded-lg border border-[#E5E2D9] dark:border-[#2D2B28] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F] cursor-pointer"
                    >
                      Thêm liên kết đầu tiên
                    </button>
                  )}
                </div>
              ) : (
                <div className="divide-y divide-[#EFECE6] dark:divide-[#262522] max-h-[460px] overflow-y-auto pr-1">
                  {filteredLinks.map((item) => {
                    const active = item.id === selectedLinkId;
                    const subj = subjectMap.get(item.subjectId);
                    return (
                      <div
                        key={item.id}
                        className={`py-2.5 px-2.5 -mx-2.5 rounded-xl flex items-start justify-between gap-2 transition-colors ${
                          active ? 'bg-[#F3F1EC] dark:bg-[#24221F]' : 'hover:bg-[#FAF9F6] dark:hover:bg-[#1E1D1B]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedLinkId(item.id)}
                          className="flex-1 min-w-0 text-left flex items-start gap-2.5 cursor-pointer"
                        >
                          <span className="mt-0.5 shrink-0">{renderDocIcon(item.kind)}</span>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] truncate">
                              {item.title}
                            </p>
                            <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C] truncate">
                              {getGoogleDocKindLabel(item.kind)} · {subj ? subj.name : 'Chung'} · {item.createdAt}
                            </p>
                            {item.note && (
                              <p className="text-[11px] text-[#8A837A] truncate mt-0.5">{item.note}</p>
                            )}
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteGoogleLink(item.id)}
                          aria-label={`Xóa ${item.title}`}
                          title="Xóa liên kết"
                          className="min-w-[32px] min-h-[32px] inline-flex items-center justify-center rounded-lg text-[#8A837A] hover:text-red-600 dark:hover:text-red-400 cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Embedded Preview Pane */}
            <section className="lg:col-span-8 rounded-2xl border border-[#E5E2D9] dark:border-[#262623] bg-[#FFFFFF] dark:bg-[#1A1A18] overflow-hidden">
              {selectedLink ? (
                <>
                  <div className="px-5 py-3.5 border-b border-[#E5E2D9] dark:border-[#262623] flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {renderDocIcon(selectedLink.kind, 'w-4 h-4 shrink-0')}
                      <div className="min-w-0">
                        <h3 className="text-sm font-medium text-[#1C1917] dark:text-[#F2EFE9] truncate">
                          {selectedLink.title}
                        </h3>
                        <p className="text-[11px] text-[#6B655E] dark:text-[#9B958C] truncate">
                          {getGoogleDocKindLabel(selectedLink.kind)} · {subjectMap.get(selectedLink.subjectId)?.name || 'Chung / Khác'} · Chế độ xem nhúng /preview
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => void handleCopyText(selectedLink.url, `link-${selectedLink.id}`)}
                        className="min-h-[36px] px-2.5 py-1.5 rounded-lg border border-[#E5E2D9] dark:border-[#2D2B28] text-xs text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                      >
                        {copiedId === `link-${selectedLink.id}` ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>Sao chép</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setViewerExpanded((v) => !v)}
                        className="min-h-[36px] px-2.5 py-1.5 rounded-lg border border-[#E5E2D9] dark:border-[#2D2B28] text-xs text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                        title={viewerExpanded ? 'Thu gọn khung xem' : 'Mở rộng khung xem'}
                      >
                        {viewerExpanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                        <span className="hidden sm:inline">{viewerExpanded ? 'Thu gọn' : 'Mở rộng'}</span>
                      </button>

                      <a
                        href={selectedLink.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#1C1917] text-[#F7F6F2] dark:bg-[#F2EFE9] dark:text-[#121211] text-xs font-medium inline-flex items-center gap-1.5 hover:opacity-90 whitespace-nowrap"
                      >
                        <span>Mở tab mới</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>

                  {selectedLinkPreviewUrl ? (
                    <div className="bg-[#F7F6F2] dark:bg-[#121211]">
                      <iframe
                        key={selectedLinkPreviewUrl}
                        src={selectedLinkPreviewUrl}
                        title={selectedLink.title}
                        referrerPolicy="no-referrer"
                        allowFullScreen
                        className={`w-full border-0 bg-white ${viewerExpanded ? 'h-[780px]' : 'h-[560px]'}`}
                      />
                    </div>
                  ) : (
                    <div className="p-10 text-center space-y-3">
                      <p className="text-sm font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                        Liên kết này không hỗ trợ tự chuyển sang /preview.
                      </p>
                      <p className="text-xs text-[#6B655E] dark:text-[#9B958C]">
                        Bạn vẫn có thể mở trực tiếp trên Google Workspace bằng nút bên dưới.
                      </p>
                      <a
                        href={selectedLink.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-xl bg-[#1C1917] text-[#F7F6F2] dark:bg-[#F2EFE9] dark:text-[#121211] text-xs font-medium"
                      >
                        <span>Mở trên Google</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  )}

                  <div className="px-5 py-2.5 border-t border-[#EFECE6] dark:border-[#262522] bg-[#FAF9F6] dark:bg-[#141312] text-[11px] text-[#6B655E] dark:text-[#9B958C]">
                    Nếu tệp đặt quyền riêng tư cần đăng nhập hoặc bạn muốn chỉnh sửa trực tiếp, nhấn <strong>Mở tab mới</strong> ở góc trên.
                  </div>
                </>
              ) : (
                <div className="py-20 px-6 text-center space-y-3 max-w-md mx-auto">
                  <FileText className="w-8 h-8 mx-auto text-[#8A837A] stroke-[1.5]" />
                  <h3 className="font-editorial text-lg font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                    Trình xem nhúng Google Docs · Sheets · Slides
                  </h3>
                  <p className="text-xs leading-relaxed text-[#6B655E] dark:text-[#9B958C]">
                    Dán bất kỳ liên kết chia sẻ nào từ Google Docs, Sheets, Slides hoặc Drive để gắn theo môn học. ScholarOS tự động chuyển đổi sang đường dẫn <code className="font-mono">/preview</code> giúp bạn đọc tài liệu gọn gàng ngay trong ứng dụng.
                  </p>
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => setShowAddLinkForm(true)}
                      className="min-h-[40px] px-4 py-2 rounded-xl bg-[#1C1917] text-[#F7F6F2] dark:bg-[#F2EFE9] dark:text-[#121211] text-xs font-medium inline-flex items-center gap-1.5 hover:opacity-90 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Lưu liên kết Google đầu tiên</span>
                    </button>
                  </div>
                </div>
              )}
            </section>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 3: XUẤT SHEETS (.CSV UTF-8 BOM) & LỊCH / TASKS (.ICS + G-CAL)    */}
      {/* ==================================================================== */}
      {sectionTab === 'export' && (
        <div className="space-y-8">
          {/* Section A: UTF-8 BOM CSV Exports for Google Sheets */}
          <section className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
              <div>
                <h2 className="font-editorial text-xl font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                  Xuất CSV cho Google Sheets (UTF-8 BOM)
                </h2>
                <p className="text-xs text-[#6B655E] dark:text-[#9B958C] mt-0.5">
                  Tệp .csv có kèm chữ ký UTF-8 BOM giữ nguyên dấu tiếng Việt khi nhập vào Google Sheets hoặc Excel.
                </p>
              </div>
              <a
                href="https://sheets.new"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] underline underline-offset-4 hover:opacity-80 whitespace-nowrap shrink-0"
              >
                <span>Mở Google Sheets mới</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* GPA CSV */}
              <div className="rounded-2xl border border-[#E5E2D9] dark:border-[#262623] bg-[#FFFFFF] dark:bg-[#1A1A18] p-5 flex flex-col justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                      Bảng điểm GPA
                    </h3>
                    <FileSpreadsheet className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                  </div>
                  <p className="text-xs text-[#6B655E] dark:text-[#9B958C] font-mono tabular-nums">
                    {gpaSummary.count} môn · {gpaSummary.totalCredits} TC · GPA {gpaSummary.gpa4.toFixed(2)}/4.0
                  </p>
                  <p className="text-xs text-[#8A837A] leading-relaxed">
                    Gồm cột Môn học, Số tín chỉ, Điểm hệ 10, Điểm chữ, Điểm hệ 4 và dòng tổng kết tích lũy.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleDownloadGpaCsv}
                  className="w-full min-h-[40px] px-4 py-2 rounded-xl border border-[#E5E2D9] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:border-[#1C1917] dark:hover:border-[#F2EFE9] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Tải GPA (.csv)</span>
                </button>
              </div>

              {/* Flashcards CSV */}
              <div className="rounded-2xl border border-[#E5E2D9] dark:border-[#262623] bg-[#FFFFFF] dark:bg-[#1A1A18] p-5 flex flex-col justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                      Kho Flashcard SM-2
                    </h3>
                    <Layers className="w-4 h-4 text-indigo-700 dark:text-indigo-400 shrink-0" />
                  </div>
                  <p className="text-xs text-[#6B655E] dark:text-[#9B958C] font-mono tabular-nums">
                    {cards.length} thẻ · {decks.length} bộ thẻ
                  </p>
                  <p className="text-xs text-[#8A837A] leading-relaxed">
                    Xuất đầy đủ Mặt trước, Mặt sau, phiên âm IPA, ví dụ, hệ số dễ (EF) và ngày ôn tiếp theo.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleDownloadFlashcardsCsv}
                  className="w-full min-h-[40px] px-4 py-2 rounded-xl border border-[#E5E2D9] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:border-[#1C1917] dark:hover:border-[#F2EFE9] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Tải Flashcards (.csv)</span>
                </button>
              </div>

              {/* Study Sessions CSV */}
              <div className="rounded-2xl border border-[#E5E2D9] dark:border-[#262623] bg-[#FFFFFF] dark:bg-[#1A1A18] p-5 flex flex-col justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                      Nhật ký Phiên học
                    </h3>
                    <Calendar className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" />
                  </div>
                  <p className="text-xs text-[#6B655E] dark:text-[#9B958C] font-mono tabular-nums">
                    {sessions.length} phiên · {totalSessionMinutes.toLocaleString('vi-VN')} phút
                  </p>
                  <p className="text-xs text-[#8A837A] leading-relaxed">
                    Thống kê Ngày học, Lĩnh vực, Loại phiên (Pomodoro/Quiz/Ôn thẻ), Thời lượng và Ghi chú.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleDownloadSessionsCsv}
                  className="w-full min-h-[40px] px-4 py-2 rounded-xl border border-[#E5E2D9] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:border-[#1C1917] dark:hover:border-[#F2EFE9] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Tải Phiên học (.csv)</span>
                </button>
              </div>
            </div>
          </section>

          {/* Section B: Full-Semester .ics Export + Upcoming Exams & Tasks with + Google Calendar */}
          <section className="rounded-2xl border border-[#E5E2D9] dark:border-[#262623] bg-[#FFFFFF] dark:bg-[#1A1A18] p-5 sm:p-6 space-y-5">
            {/* Full-Semester .ics Bar */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-[#EFECE6] dark:border-[#262522]">
              <div className="space-y-1">
                <h2 className="font-editorial text-xl font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                  Lịch thi, Nhiệm vụ &amp; Tải lịch học kỳ (.ics)
                </h2>
                <p className="text-xs text-[#6B655E] dark:text-[#9B958C]">
                  Thêm từng sự kiện vào Google Calendar bằng 1 chạm hoặc tải trọn bộ lịch học kỳ (.ics) có nhắc trước 1 ngày.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="flex flex-wrap items-center gap-3 text-xs text-[#6B655E] dark:text-[#9B958C]">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={icsIncludeExams}
                      onChange={(e) => setIcsIncludeExams(e.target.checked)}
                      className="accent-[#1C1917] dark:accent-[#F2EFE9] cursor-pointer"
                    />
                    <span className="tabular-nums">Kỳ thi ({exams.length})</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={icsIncludeTasks}
                      onChange={(e) => setIcsIncludeTasks(e.target.checked)}
                      className="accent-[#1C1917] dark:accent-[#F2EFE9] cursor-pointer"
                    />
                    <span className="tabular-nums">Nhiệm vụ ({activeTasksWithDueCount})</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={icsIncludeSchedule}
                      onChange={(e) => setIcsIncludeSchedule(e.target.checked)}
                      className="accent-[#1C1917] dark:accent-[#F2EFE9] cursor-pointer"
                    />
                    <span className="tabular-nums">Lịch tuần ×16t ({schedule.length})</span>
                  </label>
                </div>

                <button
                  type="button"
                  onClick={handleDownloadSemesterIcs}
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-[#1C1917] text-[#F7F6F2] dark:bg-[#F2EFE9] dark:text-[#121211] text-xs font-medium inline-flex items-center gap-2 hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Tải lịch học kỳ (.ics)</span>
                </button>
              </div>
            </div>

            {/* Filter Strip */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#F3F1EC] dark:bg-[#141312] border border-[#E5E2D9] dark:border-[#262623]">
                {(
                  [
                    { id: 'all', label: 'Tất cả' },
                    { id: 'exams', label: `Kỳ thi (${exams.length})` },
                    {
                      id: 'tasks',
                      label: `Nhiệm vụ mở (${tasks.filter((t) => t.status !== 'done').length})`,
                    },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setCalendarFilter(opt.id)}
                    className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      calendarFilter === opt.id
                        ? 'bg-[#FFFFFF] dark:bg-[#1F1E1C] text-[#1C1917] dark:text-[#F2EFE9] shadow-2xs'
                        : 'text-[#6B655E] dark:text-[#9B958C]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <span className="text-xs text-[#6B655E] dark:text-[#9B958C] font-mono tabular-nums">
                {upcomingItems.length} mục sắp tới
              </span>
            </div>

            {/* Upcoming Exams & Tasks Table/List */}
            {upcomingItems.length === 0 ? (
              <div className="py-10 text-center space-y-2">
                <Calendar className="w-6 h-6 mx-auto text-[#8A837A] stroke-[1.5]" />
                <p className="text-xs text-[#6B655E] dark:text-[#9B958C]">
                  Hiện chưa có kỳ thi hay nhiệm vụ mở nào trong danh sách này.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#EFECE6] dark:divide-[#262522]">
                {upcomingItems.map((item) => {
                  const isUrgent = item.daysLeft >= 0 && item.daysLeft <= 3;
                  const isPast = item.daysLeft < 0;
                  return (
                    <div
                      key={item.id}
                      className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                            {item.title}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#6B655E] dark:text-[#9B958C]">
                          <span
                            className={
                              item.kind === 'exam'
                                ? 'font-medium text-amber-800 dark:text-amber-300'
                                : 'font-medium text-[#44403C] dark:text-[#D6D3CD]'
                            }
                          >
                            {item.kind === 'exam' ? 'Kỳ thi' : 'Nhiệm vụ'}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">{item.date}</span>
                          <span aria-hidden="true">·</span>
                          <span
                            className={`tabular-nums ${
                              isUrgent
                                ? 'text-amber-700 dark:text-amber-400 font-medium'
                                : isPast
                                  ? 'text-[#8A837A]'
                                  : ''
                            }`}
                          >
                            {formatCountdown(item.daysLeft)}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{item.subjectName || item.domainLabel}</span>
                          {item.extraMeta && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{item.extraMeta}</span>
                            </>
                          )}
                        </div>
                      </div>

                      <a
                        href={item.calendarUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-xl border border-[#E5E2D9] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:border-[#1C1917] dark:hover:border-[#F2EFE9] transition-colors whitespace-nowrap shrink-0 self-start sm:self-center"
                      >
                        <CalendarPlus className="w-3.5 h-3.5 shrink-0" />
                        <span>+ Google Calendar</span>
                      </a>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};

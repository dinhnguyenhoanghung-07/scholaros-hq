import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BookMarked,
  BookOpen,
  Box,
  Calculator,
  CalendarClock,
  CalendarRange,
  Code2,
  Compass,
  Download,
  FileAudio,
  FileText,
  FileUp,
  Flame,
  GraduationCap,
  HelpCircle,
  Layers,
  LifeBuoy,
  MessageCircleHeart,
  Mic,
  Microscope,
  Moon,
  Notebook,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Scissors,
  Search,
  Settings,
  ShieldAlert,
  Sparkles,
  Sun,
  Timer,
} from 'lucide-react';
import {
  ActiveTab,
  DOMAIN_MAP,
  ScholarData,
  SubjectItem,
} from '../types';
import {
  CPP_ARENA_PROBLEMS,
  CPP_ARENA_TOPIC_MAP,
  CppArenaProblem,
  CppArenaTopicId,
} from '../data/cppPracticeArenaData';
import { CURRICULUM_LESSONS, CURRICULUM_TRACKS } from '../data/curriculumData';
import { GUIDE_CATEGORIES, type GuideCategoryId } from '../data/userGuideData';
import { loadCustomLessons } from '../utils/customStudyPackStorage';
import { isCardDue } from '../utils/sm2';
import { BG_PATTERNS, BgPatternId, MOOD_THEMES, MoodThemeId } from '../utils/moodTheme';
import { STUDY_METHODS, type StudyMethodId } from '../data/studyMethodsData';

export interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  data: ScholarData;
  subjects: SubjectItem[];
  sidebarCollapsed: boolean;
  moodTheme?: MoodThemeId;
  onSelectMoodTheme?: (mood: MoodThemeId) => void;
  bgPattern?: BgPatternId;
  onSelectBgPattern?: (pattern: BgPatternId) => void;
  dailyAutoMood?: boolean;
  onToggleDailyAutoMood?: () => void;
  onNavigate: (tab: ActiveTab) => void;
  onSelectNote: (noteId: string) => void;
  onStartQuiz: (quizId: string) => void;
  onOpenDeck: (deckId: string) => void;
  onOpenMistakes: () => void;
  onToggleTheme: () => void;
  onToggleSidebar: () => void;
  onOpenSettings: () => void;
  onOpenTutorDrawer: () => void;
  onOpenStudyPackImporter: () => void;
  onStartFocus25: () => void;
  onOpenStudyMethod?: (methodId: StudyMethodId) => void;
  onOpenLectureTranscriber: () => void;
  onOpenVoiceEng101: () => void;
  onDownloadBackup: () => void;
  onOpenPlannerSubTab: (subTab: 'analytics' | 'exams' | 'gpa') => void;
  onOpenSubjectLesson: (subjectId: string, lessonId?: string) => void;
  onOpenCppProblem: (problemId: string, topicId: CppArenaTopicId) => void;
  onOpenGuideTopic?: (category: GuideCategoryId | 'all', query?: string) => void;
  onStartRegionCaptureTutor?: () => void;
  onStartRegionCapture3D?: () => void;
}

interface PaletteItem {
  id: string;
  group: string;
  title: string;
  description: string;
  shortcut?: string;
  keywords?: string;
  icon: React.FC<{ className?: string }>;
  onSelect: () => void;
}

const CPP_ARENA_STORAGE_KEY = 'scholaros_cpp_arena_v1';

const DIFFICULTY_LABEL: Record<string, string> = {
  easy: 'Cơ bản',
  medium: 'Trung bình',
  hard: 'Nâng cao',
};

const TRACK_DEFAULT_SUBJECT_ID: Record<string, string> = {
  cpp: 'subj-cs101',
  calculus: 'subj-math101',
  discrete: 'subj-math201',
};

function normalizeSearchText(input: string): string {
  return (input || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/\s+/g, ' ')
    .trim();
}

function matchesAllTokens(haystack: string, tokens: string[]): boolean {
  if (tokens.length === 0) return true;
  const norm = normalizeSearchText(haystack);
  return tokens.every((tok) => norm.includes(tok));
}

function loadCppArenaLocalExtras(): {
  solvedIds: Set<string>;
  aiProblems: CppArenaProblem[];
} {
  if (typeof window === 'undefined') {
    return { solvedIds: new Set(), aiProblems: [] };
  }
  try {
    const raw = window.localStorage.getItem(CPP_ARENA_STORAGE_KEY);
    if (!raw) return { solvedIds: new Set(), aiProblems: [] };
    const parsed = JSON.parse(raw) as {
      solvedIds?: unknown;
      aiProblems?: unknown;
    };
    const solvedIds = new Set<string>(
      Array.isArray(parsed.solvedIds)
        ? parsed.solvedIds.filter((x): x is string => typeof x === 'string')
        : []
    );
    const aiProblems = Array.isArray(parsed.aiProblems)
      ? parsed.aiProblems.filter(
          (p): p is CppArenaProblem =>
            Boolean(
              p &&
                typeof p === 'object' &&
                typeof (p as CppArenaProblem).id === 'string' &&
                typeof (p as CppArenaProblem).title === 'string'
            )
        )
      : [];
    return { solvedIds, aiProblems };
  } catch {
    return { solvedIds: new Set(), aiProblems: [] };
  }
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  onClose,
  data,
  subjects,
  sidebarCollapsed,
  moodTheme = 'paper',
  onSelectMoodTheme,
  bgPattern = 'clean',
  onSelectBgPattern,
  dailyAutoMood = false,
  onToggleDailyAutoMood,
  onNavigate,
  onSelectNote,
  onStartQuiz,
  onOpenDeck,
  onOpenMistakes,
  onToggleTheme,
  onToggleSidebar,
  onOpenSettings,
  onOpenTutorDrawer,
  onOpenStudyPackImporter,
  onStartFocus25,
  onOpenStudyMethod,
  onOpenLectureTranscriber,
  onOpenVoiceEng101,
  onDownloadBackup,
  onOpenPlannerSubTab,
  onOpenSubjectLesson,
  onOpenCppProblem,
  onOpenGuideTopic,
  onStartRegionCaptureTutor,
  onStartRegionCapture3D,
}) => {
  const [query, setQuery] = useState('');
  const [selectedIdx, setSelectedIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setSelectedIdx(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  // Refresh dynamic localStorage records whenever palette opens
  const dynamicSnapshot = useMemo(() => {
    if (!open) {
      return {
        customLessons: [],
        solvedCppIds: new Set<string>(),
        aiCppProblems: [] as CppArenaProblem[],
      };
    }
    const { solvedIds, aiProblems } = loadCppArenaLocalExtras();
    return {
      customLessons: loadCustomLessons(),
      solvedCppIds: solvedIds,
      aiCppProblems: aiProblems,
    };
  }, [open]);

  const dueCardsCount = useMemo(
    () => data.cards.filter((c) => isCardDue(c)).length,
    [data.cards]
  );

  const unresolvedMistakesCount = useMemo(
    () => data.mistakes.filter((m) => !m.resolved).length,
    [data.mistakes]
  );

  const companionName = (data.settings.companionName || 'Em').trim() || 'Em';

  const quickCommands = useMemo<PaletteItem[]>(() => {
    const isLight = data.settings.theme === 'light';
    return [
      ...(onStartRegionCaptureTutor
        ? [
            {
              id: 'cmd-capture-tutor',
              group: 'Lệnh nhanh',
              title: `Khoanh vùng Hỏi ${companionName} (Chụp màn hình hỏi ngay)`,
              description: `Kéo khung hoặc khoanh tròn chỗ đang thắc mắc -> gắn sẵn ảnh & công thức vào Hỏi ${companionName}`,
              shortcut: 'Alt+S',
              keywords: 'khoanh vung hoi em chup man hinh thac mac cat anh alt+s',
              icon: Scissors,
              onSelect: () => {
                onClose();
                onStartRegionCaptureTutor();
              },
            },
          ]
        : []),
      ...(onStartRegionCapture3D
        ? [
            {
              id: 'cmd-capture-3d',
              group: 'Lệnh nhanh',
              title: 'Khoanh vùng 3D (Đọc đề Toán dựng hình 360°)',
              description: 'Khoanh thẳng đề bài Toán Oxyz/Hình học dài để Gemini 4 Vision dựng mô hình 3D xoay 360°',
              shortcut: 'Alt+3',
              keywords: 'khoanh vung 3d doc de toan oxyz gemini 4 vision alt+3',
              icon: Box,
              onSelect: () => {
                onClose();
                onStartRegionCapture3D();
              },
            },
          ]
        : []),
      {
        id: 'cmd-focus-25',
        group: 'Lệnh nhanh',
        title: 'Bắt đầu Focus 25 phút',
        description: 'Bật ngay đồng hồ Pomodoro 25 phút và chuyển sang phòng tập trung',
        keywords: 'pomodoro focus 25p hen gio tap trung',
        icon: Timer,
        onSelect: () => {
          onClose();
          onStartFocus25();
        },
      },
      ...(onOpenStudyMethod
        ? STUDY_METHODS.map((method) => ({
            id: `cmd-method-${method.id}`,
            group: 'Phương pháp học',
            title: `${method.emoji} ${method.name}`,
            description: method.tagline,
            keywords: `phuong phap hoc ${method.shortLabel} ${method.name} ${method.bestFor} ${method.category === 'rhythm' ? 'pomodoro nhip thoi gian' : method.category === 'active_tool' ? 'active recall ghi chep' : 'chien luoc on thi'}`,
            icon: method.category === 'rhythm' ? Timer : BookOpen,
            onSelect: () => {
              onClose();
              onOpenStudyMethod(method.id);
            },
          }))
        : []),
      {
        id: 'cmd-import-pdf',
        group: 'Lệnh nhanh',
        title: 'Nhập PDF / Slide bằng AI',
        description: 'Tạo bài học KaTeX, sơ đồ tư duy, thẻ nhớ SM-2 và Quiz từ tài liệu',
        keywords: 'nhap pdf slide docx pptx anh de cuong ai study pack',
        icon: FileUp,
        onSelect: () => {
          onClose();
          onOpenStudyPackImporter();
        },
      },
      {
        id: 'cmd-transcribe-lecture',
        group: 'Lệnh nhanh',
        title: 'Chép lời bài giảng (Audio AI)',
        description: 'Tải file ghi âm hoặc thu âm trực tiếp để Gemini 4 chép lời & tóm tắt',
        keywords: 'chep loi bai giang audio ghi am mp3 wav transcript',
        icon: FileAudio,
        onSelect: () => {
          onClose();
          onOpenLectureTranscriber();
        },
      },
      {
        id: 'cmd-voice-eng101',
        group: 'Lệnh nhanh',
        title: 'Luyện nói ENG101 / TOEIC',
        description: 'Mở kịch bản luyện nói tiếng Anh TOEIC, chấm phát âm và sửa câu tự nhiên',
        keywords: 'luyen noi eng101 toeic speaking tieng anh cong so voice',
        icon: Mic,
        onSelect: () => {
          onClose();
          onOpenVoiceEng101();
        },
      },
      {
        id: 'cmd-backup-json',
        group: 'Lệnh nhanh',
        title: 'Tải sao lưu .scholaros.json',
        description: 'Xuất bản sao lưu dữ liệu học tập về máy (tự ẩn API key & mã PIN)',
        keywords: 'sao luu backup json export tai ve du lieu',
        icon: Download,
        onSelect: () => {
          onClose();
          onDownloadBackup();
        },
      },
      {
        id: 'cmd-toggle-theme',
        group: 'Lệnh nhanh',
        title: isLight ? 'Đổi sang Đêm Sao (Chế độ tối)' : 'Đổi sang Chế độ sáng dịu mắt',
        description: 'Chuyển nhanh chế độ hiển thị Sáng / Tối bảo vệ mắt',
        keywords: 'dark mode light mode sang toi giao dien theme dem sao',
        icon: isLight ? Moon : Sun,
        onSelect: () => {
          onToggleTheme();
          onClose();
        },
      },
      ...(onSelectMoodTheme
        ? MOOD_THEMES.map((mood) => ({
            id: `cmd-mood-${mood.id}`,
            group: 'Không gian màu sắc',
            title: `${mood.emoji} Nền ${mood.name}${moodTheme === mood.id ? ' (Đang dùng)' : ''}`,
            description: mood.description,
            keywords: `mood mau sac doi gio khong gian theme nen ${mood.name} ${mood.description} ${mood.id}`,
            icon: mood.isDark ? Moon : Palette,
            onSelect: () => {
              onSelectMoodTheme(mood.id);
              onClose();
            },
          }))
        : []),
      ...(onSelectBgPattern
        ? BG_PATTERNS.map((pat) => ({
            id: `cmd-bg-pattern-${pat.id}`,
            group: 'Họa tiết bàn học',
            title: `${pat.emoji} Họa tiết nền ${pat.name}${bgPattern === pat.id ? ' (Đang dùng)' : ''}`,
            description: pat.description,
            keywords: `hoa tiet nen pattern background giay cham bi o ly ke ngang anh diu giay co ${pat.name} ${pat.id}`,
            icon: Palette,
            onSelect: () => {
              onSelectBgPattern(pat.id);
              onClose();
            },
          }))
        : []),
      ...(onToggleDailyAutoMood
        ? [
            {
              id: 'cmd-toggle-daily-auto-mood',
              group: 'Không gian màu sắc',
              title: dailyAutoMood
                ? 'Tắt tự đổi nền mỗi ngày'
                : 'Bật tự đổi nền mỗi ngày ✨',
              description: 'Mỗi ngày mới ScholarOS tự xoay sang một tông nền dịu mắt (giữ nguyên nhóm Sáng/Tối)',
              keywords: 'tu doi nen moi ngay auto daily theme rotation',
              icon: Palette,
              onSelect: () => {
                onToggleDailyAutoMood();
                onClose();
              },
            },
          ]
        : []),
      {
        id: 'cmd-toggle-sidebar',
        group: 'Lệnh nhanh',
        title: sidebarCollapsed ? 'Mở rộng Sidebar (256px)' : 'Thu gọn Sidebar (68px)',
        description: 'Chuyển giữa thanh điều hướng đầy đủ và thanh icon gọn có tooltip',
        shortcut: 'Ctrl+B',
        keywords: 'thu gon mo rong sidebar rail menu trai ctrl+b',
        icon: sidebarCollapsed ? PanelLeftOpen : PanelLeftClose,
        onSelect: () => {
          onToggleSidebar();
          onClose();
        },
      },
    ];
  }, [
    data.settings.theme,
    moodTheme,
    onSelectMoodTheme,
    bgPattern,
    onSelectBgPattern,
    dailyAutoMood,
    onToggleDailyAutoMood,
    sidebarCollapsed,
    onClose,
    onStartFocus25,
    onOpenStudyMethod,
    onOpenStudyPackImporter,
    onOpenLectureTranscriber,
    onOpenVoiceEng101,
    onDownloadBackup,
    onToggleTheme,
    onToggleSidebar,
  ]);

  const workspaceItems = useMemo<PaletteItem[]>(() => {
    const go = (tab: ActiveTab) => () => {
      onNavigate(tab);
      onClose();
    };
    return [
      {
        id: 'ws-today',
        group: 'Không gian học tập',
        title: 'Trang chủ hôm nay',
        description: 'Ưu tiên học tập, thẻ đến hạn và nhịp học trong ngày',
        keywords: 'today hom nay trang chu dashboard',
        icon: Compass,
        onSelect: go('today'),
      },
      {
        id: 'ws-subjects',
        group: 'Không gian học tập',
        title: 'Giáo trình & Lộ trình',
        description: `${subjects.length} giáo trình · CS101 C++, ENG101 TOEIC, Toán, bài PDF và Phòng luyện C++`,
        keywords: 'giao trinh mon hoc cs101 math101 web202 eng101 self01 subjects',
        icon: GraduationCap,
        onSelect: go('subjects'),
      },
      {
        id: 'ws-skills',
        group: 'Không gian học tập',
        title: 'Phát triển toàn diện',
        description: '2 Phần (Kỹ năng & Kiến thức nền tảng) + Thử thách 7 ngày + Mục tiêu cá nhân',
        keywords: 'phat trien toan dien ky nang kien thuc nen tang tu duy phan bien tai chinh triet hoc lich su tam ly kinh te thue skills',
        icon: Award,
        onSelect: go('skills'),
      },
      {
        id: 'ws-tutor',
        group: 'Không gian học tập',
        title: `Hỏi ${companionName} · Gia sư đồng hành`,
        description: 'Chat nhiều luồng theo môn học kèm trí nhớ dài hạn và giải thích code',
        keywords: 'hoi em gia su ai chat tutor',
        icon: MessageCircleHeart,
        onSelect: go('tutor'),
      },
      {
        id: 'ws-research',
        group: 'Không gian học tập',
        title: 'Nghiên cứu sâu · Deep Research',
        description: 'Tổng hợp báo cáo học thuật có trích dẫn & tạo Thẻ SM-2, Quiz tức thì',
        keywords: 'nghien cuu sau deep research bao cao trich dan',
        icon: Microscope,
        onSelect: go('research'),
      },
      {
        id: 'ws-voice',
        group: 'Không gian học tập',
        title: 'Luyện nói & Vấn đáp',
        description: 'ENG101 Speaking, bảo vệ đồ án, vấn đáp Feynman và lưu lỗi sai',
        keywords: 'luyen noi van dap voice practice phat am speaking',
        icon: Mic,
        onSelect: go('voice'),
      },
      {
        id: 'ws-notes',
        group: 'Không gian học tập',
        title: 'Sổ tay Tri thức',
        description: `${data.notes.length} ghi chú Markdown, KaTeX, Wiki Link, Mindmap & Bảng trắng Toán`,
        keywords: 'so tay tri thuc notes ghi chu markdown mindmap whiteboard',
        icon: BookOpen,
        onSelect: go('notes'),
      },
      {
        id: 'ws-library',
        group: 'Không gian học tập',
        title: 'Thư viện & Đọc tách đôi',
        description: `${data.library.length} tài liệu sách, PDF, video bài giảng & đọc song song`,
        keywords: 'thu vien sach pdf split reader library',
        icon: BookMarked,
        onSelect: go('library'),
      },
      {
        id: 'ws-google',
        group: 'Không gian học tập',
        title: 'Google & Notebook Studio',
        description: 'Audio Overview, liên kết Docs/Sheets/Slides và xuất lịch .ics',
        keywords: 'google notebook studio docs sheets slides audio overview',
        icon: Notebook,
        onSelect: go('google'),
      },
      {
        id: 'ws-flashcards',
        group: 'Không gian học tập',
        title: 'Flashcard SM-2',
        description: `${data.decks.length} bộ thẻ · ${data.cards.length} thẻ nhớ (${dueCardsCount} thẻ đến hạn ôn)`,
        keywords: 'flashcard the nho sm2 on tap lap lai ngat quang',
        icon: Layers,
        onSelect: go('flashcards'),
      },
      {
        id: 'ws-quiz',
        group: 'Không gian học tập',
        title: 'Quiz & Sổ lỗi sai',
        description: `${data.quizzes.length} đề tự luyện · ${unresolvedMistakesCount} lỗ hổng kiến thức cần vá`,
        keywords: 'quiz trac nghiem so loi sai va lo hong mistake bank',
        icon: HelpCircle,
        onSelect: go('quiz'),
      },
      {
        id: 'ws-focus',
        group: 'Không gian học tập',
        title: 'Tập trung Pomodoro',
        description: 'Đồng hồ học sâu, giấy nháp nhanh và nhạc tập trung không lời',
        keywords: 'focus tap trung pomodoro nhac hoc',
        icon: Timer,
        onSelect: go('focus'),
      },
      {
        id: 'ws-planner',
        group: 'Không gian học tập',
        title: 'Lộ trình & Kế hoạch',
        description: 'Nhiệm vụ, mục tiêu, thời khóa biểu tuần và tổng kết học tập',
        keywords: 'lo trinh ke hoach planner task goal schedule',
        icon: CalendarRange,
        onSelect: go('planner'),
      },
      {
        id: 'ws-heatmap-365',
        group: 'Không gian học tập',
        title: 'Nhiệt học 365 & Phân tích điểm yếu',
        description: 'Biểu đồ nhiệt 365 ngày, Top 3 ưu tiên và tiến độ 11 chặng C++',
        keywords: 'nhiet hoc 365 heatmap phan tich thong ke analytics diem yeu',
        icon: Flame,
        onSelect: () => {
          onClose();
          onOpenPlannerSubTab('analytics');
        },
      },
      {
        id: 'ws-exams',
        group: 'Không gian học tập',
        title: 'Lịch thi & Đếm ngược',
        description: 'Theo dõi lịch thi cuối kì và độ sẵn sàng từng môn học',
        keywords: 'lich thi dem nguoc exam countdown cuoi ki',
        icon: CalendarClock,
        onSelect: () => {
          onClose();
          onOpenPlannerSubTab('exams');
        },
      },
      {
        id: 'ws-gpa',
        group: 'Không gian học tập',
        title: 'Tính điểm GPA & Tín chỉ',
        description: 'Tính GPA hệ 4, học bổng và mô phỏng điểm cần đạt từng môn',
        keywords: 'gpa tinh diem tin chi hoc ky thang 4',
        icon: Calculator,
        onSelect: () => {
          onClose();
          onOpenPlannerSubTab('gpa');
        },
      },
      {
        id: 'ws-studio3d',
        group: 'Không gian học tập',
        title: 'Không gian AI 3D · Hình Học 3D & Genie 4',
        description: 'Xưởng Toán 3D xoay 360°, Oxyz, nét đứt, mặt cong z = f(x, y) & Google Genie 4 Lab',
        keywords: 'khong gian 3d toan 3d oxyz genie 4 studio3d hinh hoc khong gian',
        icon: Box,
        onSelect: go('studio3d'),
      },
      {
        id: 'ws-capture',
        group: 'Không gian học tập',
        title: 'Không gian Khoanh vùng · Khoanh vùng 3D & Hỏi Em',
        description: 'Mở kho vùng đã khoanh, Khoanh vùng Hỏi Em (Alt+S) hoặc Khoanh vùng 3D đọc đề Toán (Alt+3)',
        keywords: 'khoanh vung khoanh vung 3d alt+s alt+3 chup vung doc de 3d',
        icon: Scissors,
        onSelect: go('capture'),
      },
      {
        id: 'ws-guide',
        group: 'Không gian học tập',
        title: 'Hướng dẫn sử dụng · Cẩm nang ScholarOS',
        description: '7 nhóm hướng dẫn thực chiến, bảng chọn AI Gemini 4, phím tắt, FAQ & cập nhật',
        keywords: 'huong dan cam nang guide faq phim tat changelog bat dau nhanh',
        icon: LifeBuoy,
        onSelect: go('guide'),
      },
    ];
  }, [
    subjects.length,
    companionName,
    data.notes.length,
    data.library.length,
    data.decks.length,
    data.cards.length,
    data.quizzes.length,
    dueCardsCount,
    unresolvedMistakesCount,
    onNavigate,
    onClose,
    onOpenPlannerSubTab,
  ]);

  const items = useMemo<PaletteItem[]>(() => {
    const rawQ = query.trim();
    const normQ = normalizeSearchText(rawQ);
    const tokens = normQ ? normQ.split(' ').filter(Boolean) : [];

    // Empty query: clean grouped 7 Quick Commands + 12 Workspaces (+ Nhiệt học 365, Lịch thi, GPA)
    if (tokens.length === 0) {
      return [...quickCommands, ...workspaceItems];
    }

    const results: PaletteItem[] = [];

    // 1. Matching Quick Commands + Utility Actions
    const extraUtilities: PaletteItem[] = [
      {
        id: 'util-tutor-drawer',
        group: 'Lệnh nhanh',
        title: `Mở cửa sổ nổi Hỏi ${companionName}`,
        description: 'Hỏi đáp tức thì kèm ngữ cảnh trang đang mở',
        shortcut: 'Ctrl+J',
        keywords: 'hoi em cua so noi drawer ctrl+j',
        icon: Sparkles,
        onSelect: () => {
          onClose();
          onOpenTutorDrawer();
        },
      },
      {
        id: 'util-mistakes',
        group: 'Lệnh nhanh',
        title: 'Mở Sổ lỗi sai (Vá lỗ hổng)',
        description: `${unresolvedMistakesCount} câu chưa vá · Đồng bộ thẻ nhớ SM-2`,
        keywords: 'so loi sai mistake bank va lo hong',
        icon: ShieldAlert,
        onSelect: () => {
          onClose();
          onOpenMistakes();
        },
      },
      {
        id: 'util-settings',
        group: 'Lệnh nhanh',
        title: 'Cài đặt, AI Model & Sao lưu',
        description: 'Tùy chỉnh giao diện, cỡ chữ, Gemini API, mã PIN và Cloud Sync',
        keywords: 'cai dat settings api key pin sync',
        icon: Settings,
        onSelect: () => {
          onClose();
          onOpenSettings();
        },
      },
    ];

    [...quickCommands, ...extraUtilities].forEach((item) => {
      if (matchesAllTokens(`${item.title} ${item.description} ${item.keywords || ''}`, tokens)) {
        results.push(item);
      }
    });

    // 2. Matching Workspaces
    workspaceItems.forEach((item) => {
      if (matchesAllTokens(`${item.title} ${item.description} ${item.keywords || ''}`, tokens)) {
        results.push(item);
      }
    });

    // 3. Matching Subjects (real subjects including SELF01 & custom added)
    const subjectMatches: PaletteItem[] = [];
    for (const subj of subjects) {
      if (
        matchesAllTokens(
          `${subj.code} ${subj.name} ${subj.instructorOrDesc} ${DOMAIN_MAP[subj.domain].label}`,
          tokens
        )
      ) {
        subjectMatches.push({
          id: `subj-${subj.id}`,
          group: 'Giáo trình',
          title: `${subj.code} · ${subj.name}`,
          description: `${DOMAIN_MAP[subj.domain].shortLabel} · ${subj.credits} tín chỉ`,
          icon: GraduationCap,
          onSelect: () => {
            onClose();
            onOpenSubjectLesson(subj.id);
          },
        });
      }
    }
    results.push(...subjectMatches.slice(0, 5));

    // 4. Deep search: 45+ C++ Practice Arena problems (+ user AI C++ problems)
    const allCppProblems = [...CPP_ARENA_PROBLEMS, ...dynamicSnapshot.aiCppProblems];
    const cppMatches: PaletteItem[] = [];
    for (const prob of allCppProblems) {
      const topicMeta = CPP_ARENA_TOPIC_MAP[prob.topic];
      const stageText = topicMeta
        ? `${topicMeta.stageLabel} · ${topicMeta.shortLabel}`
        : prob.topic;
      const diffText = DIFFICULTY_LABEL[prob.difficulty] || prob.difficulty;
      const orderPrefix = prob.order ? `Bài ${prob.order}: ` : prob.isAiGenerated ? 'AI: ' : '';
      const haystack = `${orderPrefix}${prob.title} ${stageText} ${diffText} c++ cpp ${prob.statement.slice(0, 180)}`;
      if (matchesAllTokens(haystack, tokens)) {
        const isSolved = dynamicSnapshot.solvedCppIds.has(prob.id);
        cppMatches.push({
          id: `cpp-${prob.id}`,
          group: 'Phòng luyện C++ (45+ bài)',
          title: `${orderPrefix}${prob.title}`,
          description: `${stageText} · ${diffText}${isSolved ? ' · Đã AC' : ''}`,
          icon: Code2,
          onSelect: () => {
            onClose();
            onOpenCppProblem(prob.id, prob.topic);
          },
        });
      }
      if (cppMatches.length >= 10) break;
    }
    results.push(...cppMatches);

    // 5. Deep search: Built-in CS101 / Curriculum Lessons + Custom Imported PDF/Slide Lessons
    const lessonMatches: PaletteItem[] = [];
    const trackMap = new Map(CURRICULUM_TRACKS.map((t) => [t.id, t]));
    for (const lesson of CURRICULUM_LESSONS) {
      const track = trackMap.get(lesson.trackId);
      const subjectId = TRACK_DEFAULT_SUBJECT_ID[lesson.trackId] || 'subj-cs101';
      const subjectObj = subjects.find((s) => s.id === subjectId);
      const subjectLabel = subjectObj ? `${subjectObj.code} · ${subjectObj.name}` : track?.shortLabel || 'Giáo trình';
      const haystack = `${lesson.title} ${lesson.chapterTitle || ''} ${lesson.summary} ${lesson.quickSummary || ''} ${subjectLabel}`;
      if (matchesAllTokens(haystack, tokens)) {
        lessonMatches.push({
          id: `cur-${lesson.id}`,
          group: 'Bài học & Giáo trình',
          title: lesson.title,
          description: `${subjectLabel}${lesson.chapterTitle ? ` · ${lesson.chapterTitle}` : ''}`,
          icon: GraduationCap,
          onSelect: () => {
            onClose();
            onOpenSubjectLesson(subjectId, lesson.id);
          },
        });
      }
      if (lessonMatches.length >= 6) break;
    }

    for (const custom of dynamicSnapshot.customLessons) {
      const subjectObj = subjects.find((s) => s.id === custom.subjectId);
      const subjectLabel = subjectObj
        ? `${subjectObj.code} · ${subjectObj.name}`
        : custom.subjectName || 'Bài nhập PDF/Slide';
      const haystack = `${custom.title} ${custom.chapterLabel || ''} ${custom.summary} ${(custom.keyConcepts || []).join(' ')} ${custom.sourceFileName || ''} ${subjectLabel} pdf slide`;
      if (matchesAllTokens(haystack, tokens)) {
        lessonMatches.push({
          id: `custom-lesson-${custom.id}`,
          group: 'Bài học & Giáo trình',
          title: custom.title,
          description: `${subjectLabel} · Bài nhập AI${custom.sourceFileName ? ` · ${custom.sourceFileName}` : ''}`,
          icon: FileUp,
          onSelect: () => {
            onClose();
            onOpenSubjectLesson(custom.subjectId, custom.id);
          },
        });
      }
      if (lessonMatches.length >= 10) break;
    }
    results.push(...lessonMatches);

    // 6. Deep search: Notebook Notes
    const noteMatches: PaletteItem[] = [];
    for (const note of data.notes) {
      const haystack = `${note.title} ${note.tags.join(' ')} ${note.content.slice(0, 400)}`;
      if (matchesAllTokens(haystack, tokens)) {
        noteMatches.push({
          id: `note-${note.id}`,
          group: 'Ghi chú Sổ tay',
          title: note.title,
          description: `${DOMAIN_MAP[note.domain].shortLabel}${note.tags.length ? ` · #${note.tags.slice(0, 2).join(' #')}` : ''}`,
          icon: FileText,
          onSelect: () => {
            onSelectNote(note.id);
            onNavigate('notes');
            onClose();
          },
        });
      }
      if (noteMatches.length >= 6) break;
    }
    results.push(...noteMatches);

    // 7. Deep search: SM-2 Flashcard Decks & Individual SM-2 Cards
    const deckMap = new Map(data.decks.map((d) => [d.id, d]));
    const cardCountByDeck = new Map<string, number>();
    for (const c of data.cards) {
      cardCountByDeck.set(c.deckId, (cardCountByDeck.get(c.deckId) || 0) + 1);
    }

    const flashcardMatches: PaletteItem[] = [];
    for (const deck of data.decks) {
      if (matchesAllTokens(`${deck.title} ${deck.description} sm2 flashcard`, tokens)) {
        flashcardMatches.push({
          id: `deck-${deck.id}`,
          group: 'Thẻ nhớ SM-2',
          title: deck.title,
          description: `Bộ thẻ · ${DOMAIN_MAP[deck.domain].shortLabel} · ${cardCountByDeck.get(deck.id) || 0} thẻ`,
          icon: Layers,
          onSelect: () => {
            onOpenDeck(deck.id);
            onClose();
          },
        });
      }
      if (flashcardMatches.length >= 4) break;
    }

    for (const card of data.cards) {
      const deck = deckMap.get(card.deckId);
      const haystack = `${card.front} ${card.back} ${card.example || ''} ${(card.tags || []).join(' ')} ${deck?.title || ''}`;
      if (matchesAllTokens(haystack, tokens)) {
        flashcardMatches.push({
          id: `card-${card.id}`,
          group: 'Thẻ nhớ SM-2',
          title: card.front,
          description: `${deck?.title || 'Thẻ SM-2'} · ${card.back.replace(/\s+/g, ' ').slice(0, 80)}`,
          icon: Layers,
          onSelect: () => {
            onOpenDeck(card.deckId);
            onClose();
          },
        });
      }
      if (flashcardMatches.length >= 10) break;
    }
    results.push(...flashcardMatches);

    // 8. Quizzes & Library
    const extraMatches: PaletteItem[] = [];
    for (const quiz of data.quizzes) {
      if (matchesAllTokens(`${quiz.title} quiz`, tokens)) {
        extraMatches.push({
          id: `quiz-${quiz.id}`,
          group: 'Quiz & Thư viện',
          title: quiz.title,
          description: `Quiz · ${DOMAIN_MAP[quiz.domain].shortLabel} · ${quiz.questions.length} câu`,
          icon: HelpCircle,
          onSelect: () => {
            onStartQuiz(quiz.id);
            onClose();
          },
        });
      }
      if (extraMatches.length >= 4) break;
    }

    for (const res of data.library || []) {
      if (matchesAllTokens(`${res.title} ${res.authorOrSource}`, tokens)) {
        extraMatches.push({
          id: `lib-${res.id}`,
          group: 'Quiz & Thư viện',
          title: res.title,
          description: `Thư viện · ${DOMAIN_MAP[res.domain].shortLabel} · ${res.progressCurrent}/${res.progressTotal} ${res.unitLabel}`,
          icon: BookMarked,
          onSelect: () => {
            onNavigate('library');
            onClose();
          },
        });
      }
      if (extraMatches.length >= 7) break;
    }
    results.push(...extraMatches);

    // 9. Deep search: Cẩm nang Hướng dẫn (tự động cập nhật từ userGuideData.ts)
    const guideMatches: PaletteItem[] = [];
    for (const cat of GUIDE_CATEGORIES) {
      for (const item of cat.items) {
        const haystack = `${cat.title} ${cat.shortTitle} ${item.title} ${item.summary} ${item.keywords.join(' ')} huong dan cam nang`;
        if (matchesAllTokens(haystack, tokens)) {
          guideMatches.push({
            id: `guide-${item.id}`,
            group: 'Cẩm nang Hướng dẫn',
            title: item.title,
            description: `${cat.order}. ${cat.shortTitle} · ${item.summary.slice(0, 78)}`,
            icon: LifeBuoy,
            onSelect: () => {
              onClose();
              if (onOpenGuideTopic) {
                onOpenGuideTopic(cat.id);
              } else {
                onNavigate('guide');
              }
            },
          });
        }
        if (guideMatches.length >= 6) break;
      }
      if (guideMatches.length >= 6) break;
    }
    results.push(...guideMatches);

    return results.slice(0, 32);
  }, [
    query,
    quickCommands,
    workspaceItems,
    companionName,
    unresolvedMistakesCount,
    subjects,
    dynamicSnapshot,
    data.notes,
    data.decks,
    data.cards,
    data.quizzes,
    data.library,
    onClose,
    onOpenTutorDrawer,
    onOpenMistakes,
    onOpenSettings,
    onOpenSubjectLesson,
    onOpenCppProblem,
    onSelectNote,
    onNavigate,
    onOpenDeck,
    onStartQuiz,
    onOpenGuideTopic,
    onStartRegionCaptureTutor,
    onStartRegionCapture3D,
  ]);

  // Group items preserving order while tracking flat index for keyboard nav
  const groupedSections = useMemo(() => {
    const sections: Array<{ group: string; items: Array<{ item: PaletteItem; flatIndex: number }> }> = [];
    const sectionMap = new Map<string, number>();

    items.forEach((item, flatIndex) => {
      const existingIdx = sectionMap.get(item.group);
      if (existingIdx !== undefined) {
        sections[existingIdx].items.push({ item, flatIndex });
      } else {
        sectionMap.set(item.group, sections.length);
        sections.push({ group: item.group, items: [{ item, flatIndex }] });
      }
    });
    return sections;
  }, [items]);

  useEffect(() => {
    setSelectedIdx(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const el = itemRefs.current[selectedIdx];
    if (el) {
      el.scrollIntoView({ block: 'nearest' });
    }
  }, [selectedIdx, open]);

  useEffect(() => {
    if (!open) return;
    const onGlobalKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onGlobalKey);
    return () => window.removeEventListener('keydown', onGlobalKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIdx((prev) => (items.length ? (prev + 1) % items.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIdx((prev) => (items.length ? (prev - 1 + items.length) % items.length : 0));
    } else if (e.key === 'Enter' && items[selectedIdx]) {
      e.preventDefault();
      items[selectedIdx].onSelect();
    }
  };

  const totalCppCount = CPP_ARENA_PROBLEMS.length + dynamicSnapshot.aiCppProblems.length;
  const totalLessonCount = CURRICULUM_LESSONS.length + dynamicSnapshot.customLessons.length;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-start justify-center pt-[8vh] sm:pt-[10vh] p-3 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Bảng lệnh tìm kiếm sâu Ultra"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
        className="w-full max-w-2xl rounded-2xl border border-[#E5E2D9] dark:border-[#2C2B28] bg-[#FAF9F6] dark:bg-[#161614] shadow-2xl overflow-hidden flex flex-col max-h-[80vh]"
      >
        {/* Search Input Header */}
        <div className="px-4 py-3.5 border-b border-[#E5E2D9] dark:border-[#262623] flex items-center gap-3 shrink-0">
          <Search className="w-4 h-4 text-[#6B655E] dark:text-[#9B958C] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm bài C++, bài học, ghi chú, thẻ SM-2, không gian hoặc lệnh nhanh..."
            className="flex-1 min-w-0 bg-transparent text-sm text-[#1C1917] dark:text-[#F2EFE9] placeholder:text-[#8A837A] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              className="text-[11px] text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] px-1.5 py-0.5 rounded cursor-pointer"
            >
              Xóa
            </button>
          )}
          <kbd className="text-[11px] font-mono text-[#8A837A] shrink-0">ESC</kbd>
        </div>

        {/* 1-Click Quick Capture Strip inside Search */}
        {(onStartRegionCaptureTutor || onStartRegionCapture3D) && (
          <div className="px-4 py-2.5 border-b border-[#E5E2D9] dark:border-[#262623] bg-[#F3F1EC]/75 dark:bg-[#1C1B19] flex flex-wrap items-center gap-2 shrink-0">
            <span className="text-[11px] font-semibold text-[#57534E] dark:text-[#A8A29E]">
              Thắc mắc khúc đang xem?
            </span>
            {onStartRegionCaptureTutor && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onStartRegionCaptureTutor();
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-amber-300 dark:border-amber-700/70 bg-[#FFFBEB] dark:bg-[#261E10] text-[11px] font-semibold text-amber-950 dark:text-amber-200 hover:bg-amber-100/80 dark:hover:bg-amber-950/60 cursor-pointer"
              >
                <Scissors className="w-3 h-3" />
                <span>Khoanh vùng Hỏi {companionName}</span>
                <kbd className="font-mono text-[10px] opacity-75">Alt+S</kbd>
              </button>
            )}
            {onStartRegionCapture3D && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onStartRegionCapture3D();
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-indigo-300 dark:border-indigo-700/70 bg-indigo-50 dark:bg-indigo-950/50 text-[11px] font-semibold text-indigo-900 dark:text-indigo-200 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 cursor-pointer"
              >
                <Box className="w-3 h-3" />
                <span>Khoanh vùng 3D</span>
                <kbd className="font-mono text-[10px] opacity-75">Alt+3</kbd>
              </button>
            )}
          </div>
        )}

        {/* Results List — Clean 2-line rows grouped by category */}
        <div className="flex-1 min-h-0 overflow-y-auto p-2.5 space-y-4">
          {items.length === 0 ? (
            <div className="py-12 px-4 text-center space-y-1.5">
              <p className="text-sm font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                Không tìm thấy kết quả khớp với “{query}”
              </p>
              <p className="text-xs text-[#6B655E] dark:text-[#9B958C]">
                Thử gõ tên bài C++ (vd: Kadane, số nguyên tố), giáo trình, kỹ năng, tiêu đề ghi chú hoặc lệnh như Focus, PDF, GPA.
              </p>
            </div>
          ) : (
            groupedSections.map((section) => (
              <div key={section.group} className="space-y-1">
                <div className="px-3 pt-1 pb-0.5 flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#8A837A] dark:text-[#7F7A72]">
                    {section.group}
                  </span>
                  <span className="text-[10px] font-mono tabular-nums text-[#9B958C] dark:text-[#6B655E]">
                    {section.items.length}
                  </span>
                </div>

                <div className="space-y-0.5">
                  {section.items.map(({ item, flatIndex }) => {
                    const Icon = item.icon;
                    const active = flatIndex === selectedIdx;
                    return (
                      <button
                        key={item.id}
                        ref={(el) => {
                          itemRefs.current[flatIndex] = el;
                        }}
                        type="button"
                        onMouseEnter={() => setSelectedIdx(flatIndex)}
                        onClick={item.onSelect}
                        className={`w-full text-left px-3 py-2.5 rounded-xl flex items-start gap-3 transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#121211]'
                            : 'text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#EFECE6] dark:hover:bg-[#22211E]'
                        }`}
                      >
                        <Icon
                          className={`w-4 h-4 shrink-0 mt-0.5 ${
                            active ? 'opacity-90' : 'text-[#6B655E] dark:text-[#9B958C]'
                          }`}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="text-sm font-medium leading-snug break-words">
                              {item.title}
                            </span>
                            {item.shortcut && (
                              <kbd
                                className={`text-[10px] font-mono shrink-0 ${
                                  active ? 'opacity-75' : 'text-[#8A837A]'
                                }`}
                              >
                                {item.shortcut}
                              </kbd>
                            )}
                          </div>
                          <p
                            className={`text-xs leading-snug mt-0.5 line-clamp-1 ${
                              active
                                ? 'text-[#FAF9F6]/75 dark:text-[#121211]/70'
                                : 'text-[#6B655E] dark:text-[#9B958C]'
                            }`}
                          >
                            {item.description}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Quiet Search Index Footer */}
        <div className="px-4 py-2.5 border-t border-[#E5E2D9] dark:border-[#262623] bg-[#F3F1EC] dark:bg-[#1C1B19] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#6B655E] dark:text-[#9B958C] shrink-0">
          <span className="tabular-nums">
            {query.trim()
              ? `${items.length} kết quả khớp`
              : `Gõ để tìm sâu: ${totalCppCount} bài C++ · ${totalLessonCount} bài học · ${data.notes.length} ghi chú · ${data.cards.length} thẻ SM-2`}
          </span>
          <span className="hidden sm:inline font-mono text-[10px] text-[#8A837A]">
            ↑↓ chọn · Enter mở · Esc đóng
          </span>
        </div>
      </div>
    </div>
  );
};

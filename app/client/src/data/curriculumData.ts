import { CodeLanguage, CodeTestCase, DomainId } from '../types';
import { CPP_PART1_LESSONS } from './cppPart1Data';
import { CPP_PART2_LESSONS } from './cppPart2Data';
import { TOEIC_CURRICULUM_LESSONS } from './toeicCurriculumData';
import {
  SELF01_CURRICULUM_LESSONS,
  WEB202_CURRICULUM_LESSONS,
} from './otherSubjectsRoadmapData';

export type CurriculumTrackId =
  | 'cpp'
  | 'calculus'
  | 'discrete'
  | 'toeic'
  | 'web'
  | 'self';

export type ExerciseDifficulty = 'easy' | 'medium' | 'hard';

export interface CurriculumMcqExercise {
  partLabel?: string;
  passage?: string;
  options: [string, string, string, string];
  correctIndex: number;
  optionExplanations: [string, string, string, string];
  takeaway?: string;
}

export interface CurriculumMindmapNode {
  label: string;
  children: string[];
}

export interface CurriculumExercise {
  id: string;
  difficulty: ExerciseDifficulty;
  title: string;
  prompt: string;
  hint: string;
  solutionMarkdown: string;
  codeExercise?: {
    language: CodeLanguage;
    starterCode: string;
    sampleSolution: string;
    testCases: CodeTestCase[];
  };
  mcqExercise?: CurriculumMcqExercise;
}

export interface WorkedExample {
  title: string;
  scenario: string;
  code: string;
  input?: string;
  output: string;
  explanation: string;
}

export interface CurriculumLesson {
  id: string;
  trackId: CurriculumTrackId;
  order: number;
  title: string;
  summary: string;
  estimatedMinutes: number;
  theoryMarkdown: string;
  exercises: CurriculumExercise[];
  chapterId?: string;
  chapterTitle?: string;
  chapterLabel?: string;
  chapterAccent?: 'indigo' | 'teal' | 'violet' | 'amber' | 'rose';
  difficulty?: 'Cơ bản' | 'Trung bình' | 'Nâng cao';
  quickSummary?: string;
  diagramId?: string;
  visualCaption?: string;
  illustrationPrompt?: string;
  comparisonTable?: { title: string; headers: string[]; rows: string[][] };
  commonPitfalls?: string[];
  workedExamples?: WorkedExample[];
  mindmapNodes?: CurriculumMindmapNode[];
}

export interface CurriculumTrack {
  id: CurriculumTrackId;
  label: string;
  shortLabel: string;
  icon: string;
  domain: DomainId;
  description: string;
}

export const CURRICULUM_TRACKS: CurriculumTrack[] = [
  {
    id: 'cpp',
    label: 'Lập trình C++ bài bản',
    shortLabel: 'C++ (GCC 17)',
    icon: '💻',
    domain: 'it',
    description:
      '10 bài học chuẩn lộ trình 5 chặng từ Nền tảng C++, Điều khiển luồng, Hàm & Đệ quy, Mảng 1D/2D Toàn tập đến Chuỗi ký tự, Con trỏ & STL — có trình biên dịch g++ chấm test case thật.',
  },
  {
    id: 'toeic',
    label: 'Tiếng Anh TOEIC (0 → 800+)',
    shortLabel: 'TOEIC 0 → 800+',
    icon: '🌿',
    domain: 'language',
    description:
      'Lộ trình 4 chặng · 12 bài học chuyên sâu từ Mất gốc (0) → 450 → 650 → 750 → 800+ TOEIC kèm phân tích bẫy A/B/C/D, sơ đồ tư duy và bài trắc nghiệm tự chấm ngay trong bài.',
  },
  {
    id: 'web',
    label: 'Lập trình Web & Hệ thống',
    shortLabel: 'WEB202',
    icon: '🌐',
    domain: 'it',
    description:
      '4 chặng · 8 bài cốt lõi từ HTML5/CSS3, JavaScript Event Loop, TypeScript & React Hooks đến REST API/Bảo mật OWASP và PostgreSQL B-Tree Index.',
  },
  {
    id: 'self',
    label: 'Đọc sách & Phương pháp học sâu',
    shortLabel: 'SELF01',
    icon: '☕',
    domain: 'reading',
    description:
      '3 chặng · 5 bài nền tảng về Feynman & Active Recall, Spaced Repetition SM-2, Cornell/Zettelkasten, Deep Work 90 phút và Đọc sách phân tích & Thói quen 1%.',
  },
  {
    id: 'calculus',
    label: 'Toán Cao Cấp',
    shortLabel: 'Toán Cao Cấp',
    icon: '∫',
    domain: 'exam',
    description:
      'Không gian giáo trình mở — để trống sẵn sàng để anh tự nhập PDF / Slide / Đề cương AI theo đúng chương trình học trên lớp.',
  },
  {
    id: 'discrete',
    label: 'Toán Rời Rạc',
    shortLabel: 'Toán Rời Rạc',
    icon: '🕸️',
    domain: 'exam',
    description:
      'Không gian giáo trình mở — để trống sẵn sàng để anh tự nhập PDF / Slide / Đề cương AI theo đúng chương trình học trên lớp.',
  },
];

export const CURRICULUM_LESSONS: CurriculumLesson[] = [
  // ==================== TRACK 1: C++ (10 BÀI — 5 CHẶNG, BẢO TOÀN 100%) ====================
  ...CPP_PART1_LESSONS,
  ...CPP_PART2_LESSONS,

  // ==================== TRACK 2: ENG101 · TIẾNG ANH TOEIC 0 -> 800+ (12 BÀI — 4 CHẶNG) ====================
  ...TOEIC_CURRICULUM_LESSONS,

  // ==================== TRACK 3: WEB202 · LẬP TRÌNH WEB & HỆ THỐNG (8 BÀI — 4 CHẶNG) ====================
  ...WEB202_CURRICULUM_LESSONS,

  // ==================== TRACK 4: SELF01 · ĐỌC SÁCH & PHƯƠNG PHÁP HỌC SÂU (5 BÀI — 3 CHẶNG) ====================
  ...SELF01_CURRICULUM_LESSONS,

  // ==================== MATH101 (calculus) & MATH201 (discrete): 0 BÀI MẶC ĐỊNH ====================
  // Giữ trống có chủ đích để người dùng tự nạp bài học bằng "📄 Nhập PDF / Đề cương AI" hoặc thêm thủ công.
];

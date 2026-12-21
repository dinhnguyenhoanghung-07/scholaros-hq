import { CodeLanguage, CodeTestCase, DomainId } from '../types';
import { CPP_PART1_LESSONS } from './cppPart1Data';
import { CPP_PART2_LESSONS } from './cppPart2Data';
import {
  CPP_LESSON_QUIZ_SUPPLEMENTS,
  CPP_V2_EXTRA_LESSONS,
} from './cppCurriculumV2Expansion';
import { CPP_V3_FOUNDATION_LESSONS } from './cppV3FoundationData';
import { CPP_B1_LESSONS } from './cppPhaB1Data';
import { TOEIC_CURRICULUM_LESSONS } from './toeicCurriculumData';
import {
  TOEIC_LESSON_EXTRA_MCQS,
  TOEIC_STAGE_CHECKPOINT_LESSONS,
} from './toeicCurriculumV2Expansion';
import { TOEIC_V3_FOUNDATION_LESSONS } from './toeicV3FoundationData';
import { TOEIC_B1_BRIDGE_LESSONS } from './toeicPhaB1BridgeLessons';
import {
  SELF01_CURRICULUM_LESSONS,
  WEB202_CURRICULUM_LESSONS,
} from './otherSubjectsRoadmapData';
import { CALCULUS_CURRICULUM_LESSONS } from './calculusCurriculumData';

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
      '12 bài học V2 theo 6 chặng (Nền tảng → STL → Hash unordered_map → Quay lui, Memo & DP; OOP tách sang CS102): 38 quiz bẫy WA/TLE/RE + 36 bài code chấm g++ -O2.',
  },
  {
    id: 'toeic',
    label: 'Tiếng Anh TOEIC (0 → 800+)',
    shortLabel: 'TOEIC 0 → 800+',
    icon: '🌿',
    domain: 'language',
    description:
      'Lộ trình 4 chặng V2 · 12 bài chuyên sâu + 4 bài Kiểm tra qua Chặng (450 / 650 / 750 / 800+): tổng 111 câu trắc nghiệm tự chấm, phân tích bẫy A/B/C/D & đồng bộ SM-2.',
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
    label: 'Toán Cao Cấp (6 chương C01–C06 · Mục tiêu 9+)',
    shortLabel: 'Toán Cao Cấp',
    icon: '∫',
    domain: 'exam',
    description:
      '16 bài cốt lõi phủ đủ 38 mục sách (C01 Lượng giác → C02 1 biến → C03 2 biến → C04 TP kép → C05 PTVP & Newton [GV bổ sung] → C06 Ma trận & 6.9.6), kèm 64 quiz bẫy, barem tự luận 2đ & mẹo Casio fx-880BTG PLUS.',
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

const CPP_LESSONS_WITH_QUIZZES: CurriculumLesson[] = [
  ...CPP_PART1_LESSONS,
  ...CPP_PART2_LESSONS,
].map((lesson) => {
  const extraQuizzes = CPP_LESSON_QUIZ_SUPPLEMENTS[lesson.id];
  if (!extraQuizzes || extraQuizzes.length === 0) return lesson;
  return {
    ...lesson,
    exercises: [...extraQuizzes, ...lesson.exercises],
  };
});

const TOEIC_LESSONS_EXPANDED: CurriculumLesson[] = TOEIC_CURRICULUM_LESSONS.map((lesson) => {
  const extra = TOEIC_LESSON_EXTRA_MCQS[lesson.id];
  if (!extra || extra.length === 0) return lesson;
  return {
    ...lesson,
    exercises: [...lesson.exercises, ...extra],
  };
});

const ALL_CPP_ORDERED_LESSONS: CurriculumLesson[] = [
  ...CPP_V3_FOUNDATION_LESSONS,
  ...CPP_B1_LESSONS,
  ...CPP_LESSONS_WITH_QUIZZES,
  ...CPP_V2_EXTRA_LESSONS,
].sort((a, b) => a.order - b.order);

const TOEIC_BY_CHAPTER_ORDERED: CurriculumLesson[] = (() => {
  const result: CurriculumLesson[] = [
    ...TOEIC_V3_FOUNDATION_LESSONS,
    ...TOEIC_B1_BRIDGE_LESSONS,
  ].sort((a, b) => a.order - b.order);
  const chapterOrder = ['toeic-ch1', 'toeic-ch2', 'toeic-ch3', 'toeic-ch4'];
  for (const chId of chapterOrder) {
    const base = TOEIC_LESSONS_EXPANDED.filter((l) => l.chapterId === chId).sort(
      (a, b) => a.order - b.order
    );
    const checks = TOEIC_STAGE_CHECKPOINT_LESSONS.filter((c) => c.chapterId === chId);
    result.push(...base, ...checks);
  }
  const seen = new Set(result.map((l) => l.id));
  for (const leftover of [...TOEIC_LESSONS_EXPANDED, ...TOEIC_STAGE_CHECKPOINT_LESSONS]) {
    if (!seen.has(leftover.id)) result.push(leftover);
  }
  return result;
})();

export const CURRICULUM_LESSONS: CurriculumLesson[] = [
  // ==================== TRACK 1: C++ V3 (CHẶNG 0 + 12 BÀI V2 + 2 BÀI ĐỆM) ====================
  ...ALL_CPP_ORDERED_LESSONS,

  // ==================== TRACK 2: ENG101 · TOEIC 0 -> 800+ V3 (CHẶNG 0 + 12 BÀI V2 + 4 CHECKPOINT ĐÚNG CHẶNG) ====================
  ...TOEIC_BY_CHAPTER_ORDERED,

  // ==================== TRACK 3: WEB202 · LẬP TRÌNH WEB & HỆ THỐNG (8 BÀI — 4 CHẶNG) ====================
  ...WEB202_CURRICULUM_LESSONS,

  // ==================== TRACK 4: SELF01 · ĐỌC SÁCH & PHƯƠNG PHÁP HỌC SÂU (5 BÀI — 3 CHẶNG) ====================
  ...SELF01_CURRICULUM_LESSONS,

  // ==================== TRACK 5: MATH101 · TOÁN CAO CẤP (16 BÀI — 6 CHƯƠNG C01–C06 · 38 MỤC) ====================
  ...CALCULUS_CURRICULUM_LESSONS,

  // ==================== MATH201 (discrete): 0 BÀI MẶC ĐỊNH ====================
  // Giữ trống có chủ đích để người dùng tự nạp bài học bằng "Nhập PDF / Đề cương AI" hoặc thêm thủ công.
];

import type { CurriculumTrackId } from './curriculumData';

export type ExamChapterActionKind =
  | 'cpp_curated_exam'
  | 'cpp_bridge_mode'
  | 'cpp_arena'
  | 'math_studio'
  | 'discrete_studio'
  | 'toeic_studio'
  | 'subtab';

export interface SubjectExamChapterItem {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  kind: 'synthesis' | 'exam' | 'lab';
  action: ExamChapterActionKind;
  /** Target exam ID, studio tab, or subTab depending on `action`. */
  targetTab?: string;
  targetId?: string;
}

export interface SubjectExamChapterGroup {
  chapterTitle: string;
  chapterBadge: string;
  examCount: number;
  helperText: string;
  items: SubjectExamChapterItem[];
}

const CPP_EXAM_CHAPTER: SubjectExamChapterGroup = {
  chapterTitle: 'Chương Tổng hợp & Thi thử (C++)',
  chapterBadge: '4 đề · 60p',
  examCount: 4,
  helperText: 'Đề chuẩn ưu tiên Mảng 1D/2D & Hàm (tự chấm + rubric + code mẫu).',
  items: [
    {
      id: 'cs101-synth-sheet',
      badge: 'TH',
      title: 'Tổng hợp C++ trọng tâm & Bẫy WA/TLE/RE',
      subtitle: 'Bảng công thức, STL, mẫu code & checklist phòng thi',
      kind: 'synthesis',
      action: 'subtab',
      targetTab: 'cheatsheet',
    },
    {
      id: 'cs101-exam-01',
      badge: 'Đ1',
      title: 'Đề 01 · Mảng 1D & Hàm cơ bản (60p · 10đ)',
      subtitle: 'Cực trị (bẫy toàn âm), nguyên tố, chính phương, tìm kiếm',
      kind: 'exam',
      action: 'cpp_curated_exam',
      targetId: 'cpp-exam-01',
    },
    {
      id: 'cs101-exam-02',
      badge: 'Đ2',
      title: 'Đề 02 · Mảng 1D: Lọc, Tần suất & Kadane (60p · 10đ)',
      subtitle: 'Đếm tần suất, lọc mảng & đoạn con tổng lớn nhất',
      kind: 'exam',
      action: 'cpp_curated_exam',
      targetId: 'cpp-exam-02',
    },
    {
      id: 'cs101-exam-03',
      badge: 'Đ3',
      title: 'Đề 03 · Mảng 2D / Ma trận & Suy biến (60p · 10đ)',
      subtitle: 'Đường chéo, biên, cộng/xoay & kiểm tra trường hợp biên',
      kind: 'exam',
      action: 'cpp_curated_exam',
      targetId: 'cpp-exam-03',
    },
    {
      id: 'cs101-exam-04',
      badge: 'Đ4',
      title: 'Đề 04 · Tổng hợp: Prefix Sum, Xoay & Chuỗi (60p · 10đ)',
      subtitle: 'Tổng tiền tố, xoay ma trận & xử lý chuỗi tổng lực',
      kind: 'exam',
      action: 'cpp_curated_exam',
      targetId: 'cpp-exam-04',
    },
    {
      id: 'cs101-bridge-arena',
      badge: 'LT',
      title: 'Cầu nối N01–N20 & Phòng luyện 70 bài (Arena)',
      subtitle: '22 bài cầu nối học kỳ + 70 bài gốc có test ẩn',
      kind: 'lab',
      action: 'cpp_arena',
    },
  ],
};

const CALCULUS_EXAM_CHAPTER: SubjectExamChapterGroup = {
  chapterTitle: 'Chương Tổng hợp & Thi thử (K26)',
  chapterBadge: '4 đề · K26',
  examCount: 4,
  helperText: '1 đề mẫu gốc K26-001 + 3 đề song song kèm đáp án & tự luận có barem.',
  items: [
    {
      id: 'calc-synth-formulas',
      badge: 'TH',
      title: 'Tổng hợp công thức C01–C06 & Mẹo Casio FX-880',
      subtitle: 'Tra cứu nhanh lượng giác, đạo hàm, tích phân, PTVP, ma trận',
      kind: 'synthesis',
      action: 'math_studio',
      targetTab: 'formulas',
    },
    {
      id: 'calc-exam-01',
      badge: 'Đ1',
      title: 'Đề mẫu gốc K26-001 (Cao Thắng)',
      subtitle: 'Trắc nghiệm + Tự luận đúng cấu trúc đề mẫu',
      kind: 'exam',
      action: 'math_studio',
      targetTab: 'k26_exam',
      targetId: 'k26-001',
    },
    {
      id: 'calc-exam-02',
      badge: 'Đ2',
      title: 'Đề 02 · Cơ bản bám sát (K26-002)',
      subtitle: 'Củng cố RAD, đạo hàm hợp, tích phân kép, PTVP',
      kind: 'exam',
      action: 'math_studio',
      targetTab: 'k26_exam',
      targetId: 'k26-002',
    },
    {
      id: 'calc-exam-03',
      badge: 'Đ3',
      title: 'Đề 03 · Chuẩn thi thật (K26-003)',
      subtitle: 'Mức độ tương đương thi cuối kỳ K26 bấm giờ',
      kind: 'exam',
      action: 'math_studio',
      targetTab: 'k26_exam',
      targetId: 'k26-003',
    },
    {
      id: 'calc-exam-04',
      badge: 'Đ4',
      title: 'Đề 04 · Nâng nhẹ & bẫy hay sai (K26-004)',
      subtitle: 'Tập trung các bẫy mất điểm thường gặp',
      kind: 'exam',
      action: 'math_studio',
      targetTab: 'k26_exam',
      targetId: 'k26-004',
    },
    {
      id: 'calc-essays-lab',
      badge: 'TL',
      title: 'Bộ bài Tự luận trọng tâm & Lab 2D',
      subtitle: 'Luyện trình bày tự luận kèm barem chấm chi tiết',
      kind: 'lab',
      action: 'math_studio',
      targetTab: 'essays',
    },
  ],
};

const DISCRETE_EXAM_CHAPTER: SubjectExamChapterGroup = {
  chapterTitle: 'Chương Tổng hợp & Thi thử (K26)',
  chapterBadge: '4 đề · 90p',
  examCount: 4,
  helperText: '4 đề tự luận 90 phút kèm rubric từng ý nhỏ & lời giải chi tiết.',
  items: [
    {
      id: 'disc-synth-7q',
      badge: 'TH',
      title: 'Tổng hợp 7 dạng bài & Bấm Casio FX-880',
      subtitle: 'Logic, suy diễn, tập hợp, phép đếm, xác suất, đồ thị',
      kind: 'synthesis',
      action: 'discrete_studio',
      targetTab: 'casio_7q',
    },
    {
      id: 'disc-exam-01',
      badge: 'Đ1',
      title: 'Đề mẫu gốc K26 (DeThiMau01)',
      subtitle: '4 câu · thang 10 · bấm giờ 90 phút',
      kind: 'exam',
      action: 'discrete_studio',
      targetTab: 'k26_exam',
      targetId: 'trr-k26-01',
    },
    {
      id: 'disc-exam-02',
      badge: 'Đ2',
      title: 'Đề 02 · Cơ bản bám sát (K26-02)',
      subtitle: 'Tương đương logic, MT, phép đếm & Bayes cơ bản',
      kind: 'exam',
      action: 'discrete_studio',
      targetTab: 'k26_exam',
      targetId: 'trr-k26-02',
    },
    {
      id: 'disc-exam-03',
      badge: 'Đ3',
      title: 'Đề 03 · Chuẩn thi thật (K26-03)',
      subtitle: 'Cấu trúc chuẩn thi giữa/cuối kỳ có barem từng ý',
      kind: 'exam',
      action: 'discrete_studio',
      targetTab: 'k26_exam',
      targetId: 'trr-k26-03',
    },
    {
      id: 'disc-exam-04',
      badge: 'Đ4',
      title: 'Đề 04 · Nâng nhẹ & bẫy hay sai (K26-04)',
      subtitle: 'Soi kỹ bẫy đếm bù, phần bù, BFS/DFS & Dijkstra',
      kind: 'exam',
      action: 'discrete_studio',
      targetTab: 'k26_exam',
      targetId: 'trr-k26-04',
    },
    {
      id: 'disc-graph-lab',
      badge: 'LT',
      title: 'Lab kiểm chứng Logic, Đếm & Đồ thị',
      subtitle: 'Tự kiểm chứng BFS/DFS, Euler/Hamilton & Dijkstra',
      kind: 'lab',
      action: 'discrete_studio',
      targetTab: 'graph',
    },
  ],
};

const TOEIC_EXAM_CHAPTER: SubjectExamChapterGroup = {
  chapterTitle: 'Chương Tổng hợp & Thi thử (TOEIC)',
  chapterBadge: '4 đề · P1–7',
  examCount: 4,
  helperText: 'Kho 4 đề Mini-Test bấm giờ + 75 câu Đọc + 144 từ vựng SM-2.',
  items: [
    {
      id: 'toeic-synth-vocab',
      badge: 'TH',
      title: 'Tổng hợp 8 Pack Từ vựng (144 từ) & Ngữ pháp',
      subtitle: 'Ôn trọn bộ từ vựng công sở cốt lõi & đẩy thẳng sang SM-2',
      kind: 'synthesis',
      action: 'toeic_studio',
      targetTab: 'learn',
    },
    {
      id: 'toeic-exam-01',
      badge: 'Đ1',
      title: 'Diagnostic · Mini-Test 01 (14 câu · 25p)',
      subtitle: 'Kiểm tra nhanh đủ 7 Part cho người mới bắt đầu',
      kind: 'exam',
      action: 'toeic_studio',
      targetTab: 'exam',
      targetId: 'toeic-mini-test-01',
    },
    {
      id: 'toeic-exam-02',
      badge: 'Đ2',
      title: 'Mini-Test B1 #1 · Văn phòng & Nhân sự (28 câu)',
      subtitle: 'Part 2 ba đáp án + Part 3/4 nghe cụm + Part 5–7 (20p)',
      kind: 'exam',
      action: 'toeic_studio',
      targetTab: 'exam',
      targetId: 'toeic-mt-b1-01',
    },
    {
      id: 'toeic-exam-03',
      badge: 'Đ3',
      title: 'Mini-Test B1 #2 · Tài chính & Kho vận (28 câu)',
      subtitle: 'Bẫy đồng âm, đơn kép Part 7 & hóa đơn vận chuyển (20p)',
      kind: 'exam',
      action: 'toeic_studio',
      targetTab: 'exam',
      targetId: 'toeic-mt-b1-02',
    },
    {
      id: 'toeic-exam-04',
      badge: 'Đ4',
      title: 'Checkpoint B1 Tổng hợp (40 câu · 30p)',
      subtitle: 'Đánh giá tổng lực 0 → 550+ đủ 7 Part Listening & Reading',
      kind: 'exam',
      action: 'toeic_studio',
      targetTab: 'exam',
      targetId: 'toeic-cp-b1-01',
    },
    {
      id: 'toeic-reading-bank',
      badge: 'ĐC',
      title: 'Luyện đọc Part 5 · 6 · 7 (75 câu) & Nghe (30 bộ)',
      subtitle: 'Chữa chi tiết bẫy từ loại, giới từ & paraphrase',
      kind: 'lab',
      action: 'toeic_studio',
      targetTab: 'reading',
    },
  ],
};

function buildGenericExamChapter(subjectLabel: string): SubjectExamChapterGroup {
  return {
    chapterTitle: `Chương Tổng hợp & Ôn tập`,
    chapterBadge: 'Ôn thi',
    examCount: 0,
    helperText: `Tổng hợp kiến thức trọng tâm, thẻ SM-2 và Quiz tự kiểm tra môn ${subjectLabel}.`,
    items: [
      {
        id: 'gen-synth-cheatsheet',
        badge: 'TH',
        title: 'Tổng hợp trọng tâm & Bảng tóm tắt',
        subtitle: 'Xem nhanh ý cốt lõi toàn môn trước khi làm bài',
        kind: 'synthesis',
        action: 'subtab',
        targetTab: 'cheatsheet',
      },
      {
        id: 'gen-synth-practice',
        badge: 'QT',
        title: 'Thẻ nhớ SM-2 & Bài kiểm tra Quiz tổng hợp',
        subtitle: 'Ôn thẻ đến hạn và tự kiểm tra kiến thức cả môn',
        kind: 'exam',
        action: 'subtab',
        targetTab: 'practice',
      },
      {
        id: 'gen-synth-tasks',
        badge: 'LT',
        title: 'Nhiệm vụ ôn tập & Lịch thi môn này',
        subtitle: 'Theo dõi mốc deadline, đếm ngược và danh sách việc cần xong',
        kind: 'lab',
        action: 'subtab',
        targetTab: 'tasks',
      },
    ],
  };
}

export function getSubjectExamChapter(
  trackId: CurriculumTrackId | undefined,
  subjectCode: string,
  subjectName: string
): SubjectExamChapterGroup {
  const code = (subjectCode || '').trim().toUpperCase();
  if (trackId === 'cpp' || code === 'CS101') return CPP_EXAM_CHAPTER;
  if (trackId === 'calculus' || code === 'MATH101') return CALCULUS_EXAM_CHAPTER;
  if (trackId === 'discrete' || code === 'MATH201') return DISCRETE_EXAM_CHAPTER;
  if (trackId === 'toeic' || code.includes('TOEIC') || code === 'ENG101') {
    return TOEIC_EXAM_CHAPTER;
  }
  return buildGenericExamChapter(code || subjectName);
}

export const ALL_CORE_EXAM_CHAPTERS: readonly SubjectExamChapterGroup[] = [
  CPP_EXAM_CHAPTER,
  CALCULUS_EXAM_CHAPTER,
  DISCRETE_EXAM_CHAPTER,
  TOEIC_EXAM_CHAPTER,
];

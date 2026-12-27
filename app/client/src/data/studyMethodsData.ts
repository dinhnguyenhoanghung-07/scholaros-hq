import type { ActiveTab, DomainId } from '../types';

export type StudyMethodCategory = 'rhythm' | 'active_tool' | 'strategy';

export type StudyMethodId =
  | 'pomodoro-25-5'
  | 'desktime-52-17'
  | 'ultradian-90-20'
  | 'flowtime'
  | 'five-minute-rule'
  | 'feynman'
  | 'blurting'
  | 'cornell'
  | 'sq3r'
  | 'sm2'
  | 'interleaving'
  | 'error-log';

export interface StudyMethodTimerPreset {
  mode: 'countdown' | 'flow';
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  sessionsPerCycle: number;
  autoCycleEnabled: boolean;
}

export interface StudyMethodDef {
  id: StudyMethodId;
  category: StudyMethodCategory;
  name: string;
  shortLabel: string;
  emoji: string;
  tagline: string;
  bestFor: string;
  steps: string[];
  timerPreset?: StudyMethodTimerPreset;
  interactiveTool?: 'feynman' | 'blurting' | 'cornell' | 'sq3r' | 'interleaving';
  targetTab?: ActiveTab;
  targetLabel?: string;
}

export const STUDY_METHODS: readonly StudyMethodDef[] = [
  // === 1. NHỊP THỜI GIAN (5) ===
  {
    id: 'pomodoro-25-5',
    category: 'rhythm',
    name: 'Pomodoro Cổ điển (25 / 5)',
    shortLabel: '25/5',
    emoji: '🍅',
    tagline: '25 phút học tập trung · 5 phút nghỉ ngắn · sau 4 phiên nghỉ dài 15 phút.',
    bestFor: 'Ôn từ vựng TOEIC, làm Quiz, dọn thẻ SM-2, học bài đều mỗi ngày.',
    steps: [
      'Chọn đúng 1 mục tiêu duy nhất cho phiên 25 phút.',
      'Bấm bắt đầu — tạm gác điện thoại, không mở tab giải trí.',
      'Hết chuông đứng dậy vươn vai / uống nước 5 phút rồi quay lại.',
    ],
    timerPreset: {
      mode: 'countdown',
      focusMinutes: 25,
      shortBreakMinutes: 5,
      longBreakMinutes: 15,
      sessionsPerCycle: 4,
      autoCycleEnabled: true,
    },
  },
  {
    id: 'desktime-52-17',
    category: 'rhythm',
    name: 'Nhịp 52 / 17 (DeskTime)',
    shortLabel: '52/17',
    emoji: '⚡',
    tagline: '52 phút làm việc cường độ cao · 17 phút nghỉ trọn vẹn tách khỏi màn hình.',
    bestFor: 'Code bài C++ dài, giải trọn 1 đề thi thử Toán / Mảng.',
    steps: [
      'Dành 52 phút liên tục cho 1 bài khó, không ngắt quãng giữa chừng.',
      'Nghỉ 17 phút rời hẳn màn hình (nhìn xa, đi bộ nhẹ, uống nước).',
      'Lặp lại 2 chu kỳ rồi nghỉ dài 25 phút.',
    ],
    timerPreset: {
      mode: 'countdown',
      focusMinutes: 52,
      shortBreakMinutes: 17,
      longBreakMinutes: 25,
      sessionsPerCycle: 2,
      autoCycleEnabled: true,
    },
  },
  {
    id: 'ultradian-90-20',
    category: 'rhythm',
    name: 'Ultradian 90 / 20 (Deep Work)',
    shortLabel: '90/20',
    emoji: '🧠',
    tagline: 'Bám sát chu kỳ sinh học tỉnh táo 90 phút của não bộ rồi nghỉ sâu 20 phút.',
    bestFor: 'Chuyên đề khó cần độ sâu: Quy hoạch động, PTVP, Đồ thị, thi thử thật.',
    steps: [
      'Dọn sạch xao nhãng và chuẩn bị sẵn tài liệu + giấy nháp trước khi bấm.',
      'Đi sâu 90 phút liên tục cho đúng một chủ đề lớn.',
      'Nghỉ sâu 20 phút (ngủ ngắn/thở 4-4-4) để não củng cố trí nhớ.',
    ],
    timerPreset: {
      mode: 'countdown',
      focusMinutes: 90,
      shortBreakMinutes: 20,
      longBreakMinutes: 30,
      sessionsPerCycle: 2,
      autoCycleEnabled: true,
    },
  },
  {
    id: 'flowtime',
    category: 'rhythm',
    name: 'Flowtime (Đếm xuôi tự do)',
    shortLabel: 'Flow',
    emoji: '🌊',
    tagline: 'Không đặt chuông cắt ngang — ghi nhận thời gian thật khi anh đang "vào form".',
    bestFor: 'Lúc đang debug hăng say hoặc làm dự án web mà không muốn bị đứt mạch.',
    steps: [
      'Bấm bắt đầu đếm xuôi và làm liên tục tới khi thấy đầu bắt đầu mỏi.',
      'Bấm Kết thúc & Lưu phiên khi dừng — nghỉ ~1/5 thời gian vừa học.',
      'Ví dụ học 40p liên tục thì nghỉ khoảng 8 phút.',
    ],
    timerPreset: {
      mode: 'flow',
      focusMinutes: 25,
      shortBreakMinutes: 5,
      longBreakMinutes: 15,
      sessionsPerCycle: 4,
      autoCycleEnabled: false,
    },
  },
  {
    id: 'five-minute-rule',
    category: 'rhythm',
    name: 'Quy tắc 5 Phút (Vượt trì hoãn)',
    shortLabel: '5p',
    emoji: '🚀',
    tagline: 'Chỉ cam kết ngồi mở bài đúng 5 phút đầu để đánh tan lực ì (hiệu ứng Zeigarnik).',
    bestFor: 'Những lúc hơi lười, mệt hoặc bài khó nhìn thôi đã ngại bắt đầu.',
    steps: [
      'Hứa với bản thân: chỉ học đúng 5 phút, xong được quyền nghỉ.',
      'Mở đúng 1 bài hoặc gõ đúng 5 dòng đầu tiên.',
      'Sau 5 phút, nếu thấy vào guồng thì bấm +5p hoặc chuyển sang Pomodoro 25/5!',
    ],
    timerPreset: {
      mode: 'countdown',
      focusMinutes: 5,
      shortBreakMinutes: 2,
      longBreakMinutes: 10,
      sessionsPerCycle: 4,
      autoCycleEnabled: false,
    },
  },

  // === 2. CÔNG CỤ TƯƠNG TÁC TRỰC TIẾP (4) ===
  {
    id: 'feynman',
    category: 'active_tool',
    name: 'Kỹ thuật Feynman (4 bước)',
    shortLabel: 'Feynman',
    emoji: '💡',
    tagline: 'Giải thích lại khái niệm khó bằng lời đơn giản để tự phát hiện chỗ hiểu mờ.',
    bestFor: 'Con trỏ C++, Tích phân kép, Quy nạp, Định lý Bayes.',
    steps: [
      'Ghi tên chủ đề / định lý muốn kiểm tra.',
      'Tự giải thích bằng lời đời thường như dạy người mới.',
      'Ghi lại chính xác đoạn nào mình bị khựng hoặc nói vòng vo.',
      'Lưu vào Sổ tay hoặc nhờ Em soi lỗ hổng ngay.',
    ],
    interactiveTool: 'feynman',
  },
  {
    id: 'blurting',
    category: 'active_tool',
    name: 'Blurting (Viết xả trí nhớ)',
    shortLabel: 'Blurting',
    emoji: '✍️',
    tagline: 'Đặt đồng hồ 2–5 phút, gấp sách và viết ra MỌI THỨ anh nhớ được về chủ đề đó.',
    bestFor: 'Ôn nhanh trước giờ kiểm tra, kiểm chứng thực sự nhớ bao nhiêu %.',
    steps: [
      'Đặt 2, 3 hoặc 5 phút rồi bấm bắt đầu.',
      'Gõ liên tục tất cả công thức, định nghĩa, bẫy hay quên — đừng nhìn sách.',
      'Hết giờ lưu bản nháp vào Sổ tay hoặc nhờ Em chỉ chỗ còn sót.',
    ],
    interactiveTool: 'blurting',
  },
  {
    id: 'cornell',
    category: 'active_tool',
    name: 'Ghi chép Cornell (3 vùng)',
    shortLabel: 'Cornell',
    emoji: '📐',
    tagline: 'Chia trang ghi chép thành 3 vùng: Câu hỏi gợi nhớ · Ghi chú chính · Tóm tắt.',
    bestFor: 'Học bài giảng mới, tổng hợp chương Toán / C++ / Lý thuyết.',
    steps: [
      'Cột trái ghi từ khóa hoặc câu hỏi tự kiểm (dùng để che cột phải ôn lại!).',
      'Cột phải ghi ý chính, ví dụ ngắn gọn và công thức.',
      'Đáy trang đúc kết lại 2–3 dòng bản chất nhất rồi xuất sang Sổ tay.',
    ],
    interactiveTool: 'cornell',
  },
  {
    id: 'sq3r',
    category: 'active_tool',
    name: 'SQ3R (Đọc sâu tài liệu)',
    shortLabel: 'SQ3R',
    emoji: '📖',
    tagline: '5 bước đọc chủ động: Lướt → Đặt câu hỏi → Đọc kỹ → Tự kể lại → Ôn lại.',
    bestFor: 'Đọc giáo trình dày, slide môn học, tài liệu tiếng Anh / TOEIC Part 7.',
    steps: [
      'Survey (Lướt mục lục/tiêu đề) & Question (Biến tiêu đề thành câu hỏi).',
      'Read (Đọc để tìm câu trả lời) & Recite (Tự diễn đạt không nhìn lại).',
      'Review (Chốt 3 ý đắt giá nhất và lưu vào Sổ tay).',
    ],
    interactiveTool: 'sq3r',
  },

  // === 3. CHIẾN LƯỢC ÔN THI & KẾT NỐI SCHOLAROS (3) ===
  {
    id: 'interleaving',
    category: 'strategy',
    name: 'Học xen kẽ (Interleaving)',
    shortLabel: 'Xen kẽ',
    emoji: '🔀',
    tagline: 'Trộn 3 môn/kỹ năng trong 3 khối 15 phút để não rèn phản xạ nhận diện dạng bài.',
    bestFor: 'Giai đoạn ôn thi tổng hợp (C++ + Toán + TOEIC cùng tuần).',
    steps: [
      'Bấm Trộn lịch để nhận bộ 3 khối 15 phút xen kẽ.',
      'Làm xong 15p môn 1 đổi ngay sang môn 2 để tránh học vẹt theo khuôn.',
      'Hết 45p ghi lại dạng bài nào chuyển qua bị khựng nhất.',
    ],
    interactiveTool: 'interleaving',
  },
  {
    id: 'sm2',
    category: 'strategy',
    name: 'Lặp lại ngắt quãng (SM-2)',
    shortLabel: 'SM-2',
    emoji: '🔁',
    tagline: 'Ôn lại đúng ngay trước khoảnh khắc sắp quên để nhớ lâu với ít công nhất.',
    bestFor: 'Từ vựng TOEIC, công thức Toán, cú pháp & độ phức tạp C++.',
    steps: [
      'Mỗi sáng mở kho thẻ đến hạn trước khi học bài mới.',
      'Chấm thật lòng theo mức độ nhớ (Quên / Khó / Tốt / Dễ).',
      'Để thuật toán SM-2 tự tính ngày ôn lại tối ưu (1 → 3 → 7 → 21 ngày).',
    ],
    targetTab: 'flashcards',
    targetLabel: 'Mở kho thẻ SM-2',
  },
  {
    id: 'error-log',
    category: 'strategy',
    name: 'Học từ Lỗi sai (Error-Driven)',
    shortLabel: 'Lỗi sai',
    emoji: '🩺',
    tagline: 'Tập trung vá đúng những câu từng sai/mất điểm thay vì làm đi làm lại phần đã biết.',
    bestFor: 'Tăng điểm nhanh nhất trước kỳ thi 1–2 tuần.',
    steps: [
      'Mỗi khi sai Quiz, WA/TLE C++ hoặc hụt barem Toán, bấm Lưu vào SM-2.',
      'Mỗi ngày dành 5–10 phút giải thích lại VÌ SAO mình bị bẫy.',
      'Đánh dấu hoàn thành chỉ khi tự làm lại đúng mà không xem gợi ý.',
    ],
    targetTab: 'quiz',
    targetLabel: 'Mở Sổ lỗi sai',
  },
] as const;

export const STUDY_METHOD_RHYTHMS: readonly StudyMethodDef[] = STUDY_METHODS.filter(
  (m) => m.category === 'rhythm'
);

export const INTERLEAVING_BLOCK_POOL: ReadonlyArray<{
  domain: DomainId;
  emoji: string;
  label: string;
  prompt: string;
}> = [
  { domain: 'it', emoji: '💻', label: 'C++ Thực hành', prompt: 'Giải hoặc dry-run 1 bài Mảng / Hàm.' },
  { domain: 'it', emoji: '🐞', label: 'C++ Debug', prompt: 'Rà 1 lỗi cũ WA/TLE hoặc đọc code mẫu.' },
  { domain: 'exam', emoji: '📐', label: 'Toán Cao Cấp', prompt: 'Tự làm 1 ý PTVP / Tích phân kép không nhìn đáp án.' },
  { domain: 'exam', emoji: '🕸️', label: 'Toán Rời Rạc', prompt: 'Ôn 1 bài Đếm / Bayes / Duyệt đồ thị.' },
  { domain: 'language', emoji: '🌐', label: 'TOEIC Từ vựng', prompt: 'Lật nhanh 10 thẻ từ vựng SM-2.' },
  { domain: 'language', emoji: '🎧', label: 'TOEIC Nghe/Đọc', prompt: 'Làm 5 câu Part 5 hoặc 1 đoạn nghe ngắn.' },
];

export function generateInterleavingPlan(seed: number): Array<{
  domain: DomainId;
  emoji: string;
  label: string;
  prompt: string;
  minutes: number;
}> {
  // Always pick 1 from each distinct domain ('it', 'exam', 'language') for genuine interleaving
  const byDomain: Record<DomainId, typeof INTERLEAVING_BLOCK_POOL[number][]> = {
    it: [],
    exam: [],
    language: [],
    reading: [],
  };
  for (const item of INTERLEAVING_BLOCK_POOL) {
    byDomain[item.domain].push(item);
  }
  const s = Math.abs(Math.floor(seed));
  const picks = [
    byDomain.it[s % byDomain.it.length],
    byDomain.exam[(s >> 1) % byDomain.exam.length],
    byDomain.language[(s >> 2) % byDomain.language.length],
  ];
  // Rotate starting domain based on seed
  const shift = s % 3;
  return [0, 1, 2].map((i) => ({ ...picks[(i + shift) % 3], minutes: 15 }));
}

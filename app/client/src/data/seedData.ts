import { DEFAULT_GEMINI_MODEL, ScholarData, DomainId, ExamCountdown } from '../types';

export const DEFAULT_FINAL_EXAMS: ReadonlyArray<ExamCountdown> = [
  {
    id: 'exam-final-cs101',
    courseCode: 'CS101',
    subjectId: 'subj-cpp',
    title: 'Lập trình C++ & Thuật toán',
    date: '2026-12-16',
    time: '08:00',
    room: 'PM-204',
    format: 'Thực hành C++17 & Trắc nghiệm (90p)',
    targetScore: '9.0+ / 10',
    readiness: 0,
    isFinalExam: true,
    domain: 'it',
  },
  {
    id: 'exam-final-math101',
    courseCode: 'MATH101',
    subjectId: 'subj-calculus',
    title: 'Toán Cao Cấp (C01–C06)',
    date: '2027-01-18',
    time: '08:00',
    room: 'B2-301',
    format: 'Trắc nghiệm + Tự luận (Mẫu K26-001: 75p · 10 TN + 4 TL)',
    targetScore: '9.0+ / 10',
    readiness: 0,
    isFinalExam: true,
    domain: 'exam',
  },
  {
    id: 'exam-final-math201',
    courseCode: 'MATH201',
    subjectId: 'subj-discrete',
    title: 'Toán Rời Rạc (C01–C03)',
    date: '2027-01-22',
    time: '13:30',
    room: 'C1-205',
    format: 'Tự luận (chờ xác nhận thời lượng)',
    targetScore: '9.0+ / 10',
    readiness: 0,
    isFinalExam: true,
    domain: 'exam',
  },
  {
    id: 'exam-final-web202',
    courseCode: 'WEB202',
    subjectId: 'subj-web',
    title: 'Phát triển Web hiện đại',
    date: '2026-12-25',
    time: '09:00',
    room: 'Lab CNTT-102',
    format: 'Bảo vệ Đồ án & Vấn đáp (45p)',
    targetScore: '9.5 / 10',
    readiness: 0,
    isFinalExam: true,
    domain: 'it',
  },
  {
    id: 'exam-final-eng101',
    courseCode: 'ENG101',
    subjectId: 'subj-english',
    title: 'Tiếng Anh TOEIC (0 → 800+)',
    date: '2026-12-28',
    time: '08:00',
    room: 'A3-402',
    format: 'Listening (45p) · Reading (75p) — 200 câu',
    targetScore: '800+ TOEIC',
    readiness: 0,
    isFinalExam: true,
    domain: 'language',
  },
];

export function createSeedFinalExams(): ExamCountdown[] {
  return DEFAULT_FINAL_EXAMS.map((exam) => ({ ...exam }));
}

export interface NoteTemplate {
  id: string;
  label: string;
  description: string;
  defaultDomain: DomainId;
  defaultTags: string[];
  title: string;
  content: string;
}

export const NOTE_TEMPLATES: NoteTemplate[] = [
  {
    id: 'code-snippet',
    label: 'Code Snippet & Chạy thử 💻',
    description: 'Lưu mẫu mã nguồn JavaScript/HTML có thể bấm Chạy thử ngay trong sổ tay',
    defaultDomain: 'it',
    defaultTags: ['code', 'javascript'],
    title: 'Mẫu giải thuật / Pattern mới',
    content: `# Tên mẫu kỹ thuật / Thuật toán

## Bài toán cần giải quyết
Mô tả ngắn gọn ngữ cảnh sử dụng và lý do anh chọn giải pháp này. Liên kết tới [[Kiến trúc Event Loop & Microtask trong JavaScript]].

## Mã nguồn mẫu (bấm Chạy thử ngay bên dưới)
\`\`\`javascript
function deduplicate(items) {
  const seen = new Set();
  return items.filter((item) => {
    if (seen.has(item)) return false;
    seen.add(item);
    return true;
  });
}

console.log('Kết quả lọc trùng:', deduplicate(['ts', 'sql', 'ts', 'react', 'sql']));
\`\`\`

## Độ phức tạp & Đánh đổi
| Tiêu chí | Giá trị | Ghi chú |
| --- | --- | --- |
| Thời gian (Time) | O(n) | Duyệt tuyến tính một lần |
| Bộ nhớ (Space) | O(n) | Lưu tập hợp phần tử duy nhất |

## Tự kiểm tra cùng em
- [ ] Đã chạy thử với trường hợp biên (mảng rỗng, dữ liệu lớn)
- [ ] Có thể giải thích lại trôi chảy mà không cần nhìn code
`,
  },
  {
    id: 'blank',
    label: 'Ghi chú trống 🌿',
    description: 'Trang giấy trắng tối giản cho ý tưởng tự do của anh',
    defaultDomain: 'it',
    defaultTags: ['ghi-chép'],
    title: 'Ghi chú chưa đặt tên',
    content: '# Tiêu đề ghi chú\n\nViết suy nghĩ hoặc kiến thức mới tại đây...\n\n- [ ] Điểm anh muốn kiểm chứng lại\n',
  },
  {
    id: 'vocab-table',
    label: 'Bảng từ vựng & Ngữ cảnh ✨',
    description: 'Tổng hợp từ vựng, collocation và câu tự đặt để em chấm sửa',
    defaultDomain: 'language',
    defaultTags: ['từ-vựng', 'toeic'],
    title: 'Bộ từ vựng & Collocations TOEIC mới',
    content: `# Bộ từ vựng theo chủ đề

## Bảng từ trọng tâm
| Từ / Cụm từ | Nghĩa tiếng Việt | Collocation / Ghi chú | Câu ví dụ |
| --- | --- | --- | --- |
| Ubiquitous (adj) | Phổ biến khắp nơi | become ubiquitous | Smartphones have become ubiquitous in daily study. |
| Mitigate (v) | Giảm thiểu (rủi ro) | mitigate the impact of | Clear routines help mitigate procrastination. |
| Nuanced (adj) | Tinh tế, nhiều sắc thái | a nuanced understanding | Reading slowly builds a nuanced perspective. |

## Thực hành đặt câu
- [ ] Đặt 3 câu thực tế gắn với công việc lập trình của anh
- [ ] Đọc to thành tiếng để luyện phản xạ phát âm
`,
  },
  {
    id: 'cornell-feynman',
    label: 'Tóm tắt sách Cornell / Feynman 📖',
    description: 'Ghi chép đọc sâu: Câu hỏi gợi mở, luận điểm và diễn đạt lại',
    defaultDomain: 'reading',
    defaultTags: ['đọc-sách', 'feynman'],
    title: 'Tóm tắt sách: Tên tác phẩm',
    content: `# Tên sách — Tác giả

## 1. Câu hỏi trung tâm (Cornell Cues)
- Tác giả đang cố giải quyết vấn đề cốt lõi nào?
- Mô hình tư duy nào của anh bị thách thức sau chương này?

## 2. Luận điểm chính
1. **Nguyên lý thứ nhất**: Tóm gọn ý chính bằng ngôn ngữ của chính anh.
2. **Bằng chứng hoặc câu chuyện tiêu biểu**: Ghi lại ví dụ giúp nhớ lâu nhất.

## 3. Diễn giải kiểu Feynman
> Nếu giải thích ý tưởng quan trọng nhất của chương này trong 3 câu cho một người mới, anh sẽ nói: ...

## 4. Hành động áp dụng trong tuần này
- [ ] Chọn 1 thói quen nhỏ để thử nghiệm trong 7 ngày tới
- [ ] Trích xuất 3 thẻ Flashcard từ các khái niệm đắt giá
`,
  },
];

export function createSeedData(): ScholarData {
  const nowIso = new Date().toISOString();

  return {
    version: 2,
    updatedAt: nowIso,
    notes: [],
    library: [],
    decks: [],
    cards: [],
    quizzes: [],
    mistakes: [],
    tasks: [],
    goals: [],
    schedule: [],
    sessions: [],
    reflections: [],
    scratchpad: '',
    settings: {
      theme: 'light',
      fontSize: 'medium',
      dailyTargetMinutes: 60,
      pomodoroMinutes: 25,
      shortBreakMinutes: 5,
      longBreakMinutes: 15,
      userName: 'Anh',
      companionName: 'Em',
      aiModel: DEFAULT_GEMINI_MODEL,
      geminiApiKey: '',
      cloudSync: {
        supabaseUrl: '',
        supabaseAnonKey: '',
        syncKey: '',
        autoSync: false,
      },
    },
  };
}

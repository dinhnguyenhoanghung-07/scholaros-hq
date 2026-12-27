import { ActiveTab, DomainId } from '../types';
import { getTodayDateStr } from '../utils/sm2';

export type DiscoveryCategory = 'cpp' | 'math' | 'english' | 'brain' | 'story';

export interface DailyDiscoveryQuiz {
  question: string;
  options: [string, string, string];
  correctIndex: 0 | 1 | 2;
  explanation: string;
}

export interface DailyDiscoveryItem {
  id: string;
  category: DiscoveryCategory;
  categoryLabel: string;
  categoryEmoji: string;
  domain: DomainId;
  title: string;
  fact: string;
  takeaway: string;
  quiz: DailyDiscoveryQuiz;
  actionLabel: string;
  targetTab: ActiveTab;
}

export interface DailyDiscoveryState {
  seenDates: string[];
  answeredByDate: Record<string, { id: string; chosen: number; correct: boolean }>;
  savedIds: string[];
  savedCardIds: string[];
}

export const DAILY_DISCOVERY_STORAGE_KEY = 'scholaros_daily_discovery_v1';

/**
 * 35 curated, verified Vietnamese daily discoveries interleaved across 5 categories
 * (C++ · Toán · Tiếng Anh TOEIC · Khoa học Tự học · Chuyện Khoa học)
 * so consecutive calendar days always introduce a fresh topic.
 */
export const DAILY_DISCOVERIES: readonly DailyDiscoveryItem[] = [
  // Cycle 1
  {
    id: 'disc-01',
    category: 'cpp',
    categoryLabel: 'C++ & Thuật toán',
    categoryEmoji: '💻',
    domain: 'it',
    title: 'Mẹo bit kiểm tra lũy thừa của 2 trong O(1)',
    fact: 'Trong biểu diễn nhị phân, mọi số lũy thừa của 2 (1, 2, 4, 8, 16…) chỉ có đúng một bit 1 duy nhất. Vì vậy phép n & (n - 1) sẽ xóa bit 1 đó và trả về 0 ngay tức thì mà không cần vòng lặp hay logarit.',
    takeaway: 'Kiểm tra nhanh trong C++: bool isPow2 = (n > 0) && ((n & (n - 1)) == 0);',
    quiz: {
      question: 'Biểu thức (12 & 11) trong C++ cho kết quả bao nhiêu?',
      options: ['0', '8', '4'],
      correctIndex: 1,
      explanation: '12 là 1100, 11 là 1011. AND từng bit thu được 1000 tức 8 (khác 0 nên 12 không phải lũy thừa của 2).',
    },
    actionLabel: 'Mở Phòng luyện C++',
    targetTab: 'subjects',
  },
  {
    id: 'disc-02',
    category: 'math',
    categoryLabel: 'Toán Cao Cấp',
    categoryEmoji: '∑',
    domain: 'exam',
    title: 'Đồng nhất thức đẹp nhất toán học: e^(iπ) + 1 = 0',
    fact: 'Công thức Euler e^(ix) = cos(x) + i·sin(x) nối trực tiếp hàm mũ với lượng giác trên mặt phẳng phức. Khi thay x = π, cos(π) = −1 và sin(π) = 0, gom trọn 5 hằng số nền tảng e, i, π, 1, 0 vào đúng một phương trình.',
    takeaway: 'Rất hữu ích khi nhớ công thức góc nhân đôi và biến đổi số phức dạng mũ.',
    quiz: {
      question: 'Giá trị của e^(i·π/2) là số nào?',
      options: ['−1', 'i', '1'],
      correctIndex: 1,
      explanation: 'Thay x = π/2 vào cos(x) + i·sin(x) ta được 0 + i·1 = i.',
    },
    actionLabel: 'Mở Giáo trình Toán',
    targetTab: 'subjects',
  },
  {
    id: 'disc-03',
    category: 'english',
    categoryLabel: 'Mẹo TOEIC',
    categoryEmoji: '🌐',
    domain: 'language',
    title: 'Bẫy kinh điển: look forward to + V-ing',
    fact: 'Nhiều thí sinh TOEIC mất điểm vì thấy chữ "to" liền chọn động từ nguyên mẫu. Thực tế trong cụm "look forward to", từ "to" là giới từ nên sau nó bắt buộc phải là danh từ hoặc V-ing.',
    takeaway: 'Nhớ cụm mẫu: "I look forward to hearing from you soon."',
    quiz: {
      question: 'Chọn đáp án đúng: "We look forward to ___ you at the summit."',
      options: ['meet', 'meeting', 'met'],
      correctIndex: 1,
      explanation: 'Sau giới từ "to" trong cụm look forward to luôn dùng V-ing → meeting.',
    },
    actionLabel: 'Ôn Flashcard TOEIC',
    targetTab: 'flashcards',
  },
  {
    id: 'disc-04',
    category: 'brain',
    categoryLabel: 'Khoa học Học tập',
    categoryEmoji: '🧠',
    domain: 'reading',
    title: 'Hiệu ứng Kiểm tra (Testing Effect)',
    fact: 'Các nghiên cứu khoa học thần kinh chỉ ra rằng tự gấp tài liệu lại và cố gắng nhớ ra (Active Recall) giúp ghi nhớ sâu vượt trội so với đọc lại nhiều lần hay tô dạ quang kín trang giấy.',
    takeaway: 'Đọc 10 phút rồi dành 2 phút tự hỏi lại luôn hiệu quả hơn đọc lại 30 phút.',
    quiz: {
      question: 'Cách nào giúp khóa kiến thức dài hạn tốt nhất sau khi đọc bài?',
      options: ['Đọc lại 3 lần liên tiếp', 'Gấp vở và tự viết lại ý chính', 'Tô vàng toàn bộ đoạn văn'],
      correctIndex: 1,
      explanation: 'Việc chủ động truy xuất trí nhớ (Active Recall) ép não củng cố đường dẫn thần kinh bền vững hơn nhiều.',
    },
    actionLabel: 'Ôn Thẻ SM-2',
    targetTab: 'flashcards',
  },
  {
    id: 'disc-05',
    category: 'story',
    categoryLabel: 'Chuyện Khoa học',
    categoryEmoji: '✨',
    domain: 'exam',
    title: 'Cách Gauss tính tổng 1 + 2 + … + 100 trong vài giây',
    fact: 'Theo giai thoại nổi tiếng, khi mới học tiểu học, Carl Friedrich Gauss được thầy yêu cầu cộng từ 1 đến 100 để ngồi yên. Thay vì cộng dần, cậu ghép 50 cặp (1+100), (2+99)… mỗi cặp bằng 101 rồi nhân nhanh ra 5050.',
    takeaway: 'Trước một bài toán lặp nặng nề, dừng 30 giây tìm đối xứng thường mở ra lời giải O(1).',
    quiz: {
      question: 'Áp dụng công thức Gauss n(n+1)/2, tổng 1 + 2 + … + 20 bằng bao nhiêu?',
      options: ['200', '210', '220'],
      correctIndex: 1,
      explanation: '20 × 21 / 2 = 210.',
    },
    actionLabel: 'Khám phá Sổ tay',
    targetTab: 'notes',
  },

  // Cycle 2
  {
    id: 'disc-06',
    category: 'cpp',
    categoryLabel: 'C++ & Thuật toán',
    categoryEmoji: '💻',
    domain: 'it',
    title: 'Cache Locality: Duyệt theo hàng nhanh hơn duyệt theo cột',
    fact: 'Trong C++, mảng 2D int a[N][M] được lưu liên tiếp theo từng hàng (row-major). Khi đọc a[i][j], CPU nạp cả một cụm bộ nhớ lân cận (cache line 64 byte), nên duyệt theo hàng liên tục tận dụng bộ đệm cực nhanh.',
    takeaway: 'Với ma trận lớn, đặt vòng lặp hàng (i) ở ngoài và vòng cột (j) ở trong.',
    quiz: {
      question: 'Với mảng int a[2000][2000] trong C++, cách duyệt nào thân thiện với CPU cache hơn?',
      options: ['for (i) for (j) a[i][j]', 'for (j) for (i) a[i][j]', 'Giống hệt nhau'],
      correctIndex: 0,
      explanation: 'Duyệt liên tiếp theo hàng (j ở vòng trong) khớp đúng cách C++ xếp mảng 2D trong RAM.',
    },
    actionLabel: 'Vào Phòng luyện C++',
    targetTab: 'subjects',
  },
  {
    id: 'disc-07',
    category: 'math',
    categoryLabel: 'Toán Rời Rạc',
    categoryEmoji: '∑',
    domain: 'exam',
    title: 'Nghịch lý sinh nhật: Chỉ 23 người đã > 50% trùng ngày sinh',
    fact: 'Trực giác thường nghĩ cần gần 183 người, nhưng thực chất có tới 23 × 22 / 2 = 253 cặp đôi để so sánh. Xác suất không có cặp nào trùng nhau giảm rất nhanh và chỉ cần 23 người là xác suất trùng vượt 50,7%.',
    takeaway: 'Trong lập trình, hiện tượng này chính là lý do bảng băm (hash collision) xảy ra sớm hơn ta tưởng.',
    quiz: {
      question: 'Trong nhóm 23 người, có bao nhiêu cặp đôi khác nhau để so sánh ngày sinh?',
      options: ['23 cặp', '115 cặp', '253 cặp'],
      correctIndex: 2,
      explanation: 'Số cặp là tổ hợp C(23, 2) = 23 × 22 / 2 = 253 cặp.',
    },
    actionLabel: 'Mở Toán Rời Rạc',
    targetTab: 'subjects',
  },
  {
    id: 'disc-08',
    category: 'english',
    categoryLabel: 'Mẹo TOEIC',
    categoryEmoji: '🌐',
    domain: 'language',
    title: 'Phân biệt siêu nhanh: affect (V) vs effect (N)',
    fact: 'Trong đa số câu TOEIC Part 5, "affect" đóng vai trò động từ nghĩa là tác động/ảnh hưởng đến điều gì đó, còn "effect" là danh từ chỉ sự ảnh hưởng hoặc kết quả (hay đi sau have an / take / side).',
    takeaway: 'Mẹo nhớ: A = Action (affect, động từ) · E = End result (effect, danh từ).',
    quiz: {
      question: 'Chọn từ đúng: "The new policy will strongly ___ small businesses."',
      options: ['affect', 'effect', 'effective'],
      correctIndex: 0,
      explanation: 'Sau "will strongly" cần động từ nguyên mẫu → affect.',
    },
    actionLabel: 'Luyện Quiz nhanh',
    targetTab: 'quiz',
  },
  {
    id: 'disc-09',
    category: 'brain',
    categoryLabel: 'Khoa học Học tập',
    categoryEmoji: '🧠',
    domain: 'reading',
    title: 'Hiệu ứng Zeigarnik: Chỉ cần mở đầu 2 phút',
    fact: 'Nhà tâm lý học Bluma Zeigarnik nhận thấy bộ não luôn nhớ dai các công việc còn dang dở. Vì vậy khi đã chịu ngồi vào mở tài liệu và viết dòng đầu tiên trong 2 phút, lực ì trì hoãn tự nhiên tan biến rất nhanh.',
    takeaway: 'Đừng đặt mục tiêu "xong hết chương" — hãy đặt mục tiêu "mở đúng bài và đọc 2 phút".',
    quiz: {
      question: 'Theo hiệu ứng Zeigarnik, bước khó nhất khi muốn học là gì?',
      options: ['Tổng kết cuối buổi', 'Bắt đầu 2 phút đầu tiên', 'Đổi bút màu đẹp'],
      correctIndex: 1,
      explanation: 'Khi việc học đã chuyển sang trạng thái "đang dở", não tự nhiên muốn tiếp tục cho trọn vẹn.',
    },
    actionLabel: 'Bật Focus 25p',
    targetTab: 'focus',
  },
  {
    id: 'disc-10',
    category: 'story',
    categoryLabel: 'Chuyện Khoa học',
    categoryEmoji: '✨',
    domain: 'it',
    title: 'Nguồn gốc của từ "Algorithm" và "Algebra"',
    fact: 'Thuật ngữ "Algorithm" (thuật toán) bắt nguồn từ tên Latinh hóa Algoritmi của nhà toán học Ba Tư thế kỷ IX Muhammad ibn Musa al-Khwarizmi. Tên tác phẩm al-Jabr của ông cũng chính là gốc của từ "Algebra" (đại số).',
    takeaway: 'Một người làm khoa học tốt không chỉ giải bài, mà còn đặt ra quy trình rõ ràng để ai cũng làm lại được.',
    quiz: {
      question: 'Từ "Algorithm" bắt nguồn từ tên của học giả thế kỷ IX nào?',
      options: ['Euclid', 'Al-Khwarizmi', 'Pythagoras'],
      correctIndex: 1,
      explanation: 'Tên Latinh của Al-Khwarizmi là "Algoritmi", từ đó hình thành từ "Algorithm".',
    },
    actionLabel: 'Mở Nghiên cứu sâu',
    targetTab: 'research',
  },

  // Cycle 3
  {
    id: 'disc-11',
    category: 'cpp',
    categoryLabel: 'C++ & Thuật toán',
    categoryEmoji: '💻',
    domain: 'it',
    title: 'lower_bound và upper_bound đếm tần suất trong O(log n)',
    fact: 'Trên vector đã sắp xếp, lower_bound trả về iterator đầu tiên ≥ x, còn upper_bound trả về iterator đầu tiên > x. Hiệu (upper_bound − lower_bound) cho ra đúng số lần x xuất hiện mà không cần duyệt tuyến tính.',
    takeaway: 'Mẹo gọn: int cnt = upper_bound(all(v), x) - lower_bound(all(v), x);',
    quiz: {
      question: 'Với mảng v = {1, 2, 2, 2, 5}, giá trị *upper_bound(v.begin(), v.end(), 2) là gì?',
      options: ['2', '5', '1'],
      correctIndex: 1,
      explanation: 'upper_bound tìm phần tử ĐẦU TIÊN lớn hơn hẳn 2 → chính là 5.',
    },
    actionLabel: 'Vào Phòng luyện C++',
    targetTab: 'subjects',
  },
  {
    id: 'disc-12',
    category: 'math',
    categoryLabel: 'Toán Cao Cấp',
    categoryEmoji: '∑',
    domain: 'exam',
    title: 'Nghịch lý chuỗi điều hòa: 1 + 1/2 + 1/3 + … tiến ra vô cực!',
    fact: 'Mặc dù số hạng 1/n tiến dần về 0 khi n lớn, tổng chuỗi điều hòa vẫn phân kỳ ra +∞. Chứng minh rất gọn của Nicole Oresme: nhóm 1/3+1/4 > 1/2, 1/5+…+1/8 > 1/2, cứ thế vô hạn khối mỗi khối ≥ 1/2.',
    takeaway: 'Điều kiện lim a_n = 0 chỉ là điều kiện CẦN, tuyệt đối không đủ để kết luận chuỗi hội tụ!',
    quiz: {
      question: 'Chuỗi Σ(1/n) khi n chạy từ 1 đến +∞ có kết quả thế nào?',
      options: ['Hội tụ về 2', 'Hội tụ về π', 'Phân kỳ ra +∞'],
      correctIndex: 2,
      explanation: 'Mặc dù 1/n → 0, tổng các số hạng vẫn tăng mãi không bị chặn trên.',
    },
    actionLabel: 'Mở Giải tích',
    targetTab: 'subjects',
  },
  {
    id: 'disc-13',
    category: 'english',
    categoryLabel: 'Mẹo TOEIC',
    categoryEmoji: '🌐',
    domain: 'language',
    title: 'Đừng nhầm hard (chăm chỉ) với hardly (hầu như không)',
    fact: '"Hardly" không phải dạng trạng từ của "hard". Nó là từ mang nghĩa phủ định "hầu như không", nên câu "She hardly studies" trái nghĩa hoàn toàn với "She studies hard".',
    takeaway: 'Cẩn thận bẫy phủ định kép: không dùng not chung với hardly.',
    quiz: {
      question: 'Câu "I could hardly hear the speaker." có nghĩa là gì?',
      options: ['Tôi nghe rất rõ', 'Tôi hầu như không nghe được', 'Tôi nghe chăm chú'],
      correctIndex: 1,
      explanation: '"hardly" mang nghĩa "hầu như không / rất khó để".',
    },
    actionLabel: 'Luyện nói phản xạ',
    targetTab: 'voice',
  },
  {
    id: 'disc-14',
    category: 'brain',
    categoryLabel: 'Khoa học Học tập',
    categoryEmoji: '🧠',
    domain: 'reading',
    title: 'Học xen kẽ (Interleaving) giúp nhạy bén nhận diện dạng bài',
    fact: 'Thay vì làm liền 30 bài cùng một công thức, xen kẽ C++, Toán và Tiếng Anh trong tuần ép bộ não liên tục phân biệt "bài này dùng công cụ nào?". Kết quả vào phòng thi cao hơn rõ rệt khi đề không ghi sẵn tên chương.',
    takeaway: 'Mỗi ngày chạm nhẹ 2 môn khác nhau thường giữ phong độ vững hơn cày kiệt 1 môn.',
    quiz: {
      question: 'Lợi thế lớn nhất của học xen kẽ (Interleaving) trong phòng thi là gì?',
      options: ['Giúp nhận diện đúng dạng bài', 'Học nhanh hơn gấp 10 lần', 'Không cần ngủ vẫn nhớ'],
      correctIndex: 0,
      explanation: 'Xen kẽ rèn kỹ năng chọn đúng phương pháp thay vì lặp lại máy móc một khuôn mẫu.',
    },
    actionLabel: 'Xem Kế hoạch tuần',
    targetTab: 'planner',
  },
  {
    id: 'disc-15',
    category: 'story',
    categoryLabel: 'Chuyện Khoa học',
    categoryEmoji: '✨',
    domain: 'it',
    title: 'Con bọ máy tính "Bug" có thật năm 1947',
    fact: 'Khi máy tính rơ-le Harvard Mark II chạy sai, nhóm của nữ kỹ sư tiên phong Grace Hopper mở tủ máy và phát hiện một con bướm đêm kẹt giữa các tiếp điểm. Họ dán nó vào sổ nhật ký với dòng chữ "First actual case of bug being found".',
    takeaway: 'Lỗi luôn có nguyên nhân vật lý/logic cụ thể — kiên nhẫn mở "tủ máy" kiểm tra là ra.',
    quiz: {
      question: 'Con vật nào đã thực sự mắc kẹt trong máy Harvard Mark II năm 1947?',
      options: ['Một con kiến', 'Một con bướm đêm', 'Một con nhện'],
      correctIndex: 1,
      explanation: 'Đó là một con bướm đêm (moth) được dán lưu lại trong sổ log của nhóm Grace Hopper.',
    },
    actionLabel: 'Mở Thư viện',
    targetTab: 'library',
  },

  // Cycle 4
  {
    id: 'disc-16',
    category: 'cpp',
    categoryLabel: 'C++ & Thuật toán',
    categoryEmoji: '💻',
    domain: 'it',
    title: 'Vì sao nên viết left + (right - left) / 2?',
    fact: 'Trong Binary Search, biểu thức quen thuộc (left + right) / 2 có thể bị tràn số int nếu left và right đều vượt 1 tỷ (tổng vượt 2.147.483.647). Viết left + (right - left) / 2 luôn cho đúng điểm giữa mà an toàn tuyệt đối.',
    takeaway: 'Tạo phản xạ gõ an toàn ngay từ những bài mảng đầu tiên.',
    quiz: {
      question: 'Với int left = 1_500_000_000, right = 1_800_000_000, cách tính mid nào an toàn?',
      options: ['(left + right) / 2', 'left + (right - left) / 2', '(left * 2 + right) / 3'],
      correctIndex: 1,
      explanation: 'left + right = 3,3 tỷ vượt trần int 32-bit có dấu (~2,14 tỷ), gây tràn số âm.',
    },
    actionLabel: 'Vào Phòng luyện C++',
    targetTab: 'subjects',
  },
  {
    id: 'disc-17',
    category: 'math',
    categoryLabel: 'Toán Rời Rạc',
    categoryEmoji: '∑',
    domain: 'exam',
    title: 'Nguyên lý chuồng bồ câu (Dirichlet) nhỏ mà có võ',
    fact: 'Nếu nhốt n + 1 con bồ câu vào n cái chuồng, chắc chắn có ít nhất một chuồng chứa từ 2 con trở lên. Dù phát biểu nghe hiển nhiên, nguyên lý này giải gọn hàng loạt bài chứng minh tổ hợp khó.',
    takeaway: 'Trong bất kỳ nhóm 13 người nào cũng luôn có ít nhất 2 người sinh cùng tháng.',
    quiz: {
      question: 'Cần lấy tối thiểu bao nhiêu tất từ ngăn kéo có 3 màu (đen, trắng, xám) để chắc chắn có 1 đôi cùng màu?',
      options: ['2 chiếc', '3 chiếc', '4 chiếc'],
      correctIndex: 2,
      explanation: 'Có 3 màu (3 chuồng) nên cần 3 + 1 = 4 chiếc tất để chắc chắn có 1 cặp trùng màu.',
    },
    actionLabel: 'Mở Toán Rời Rạc',
    targetTab: 'subjects',
  },
  {
    id: 'disc-18',
    category: 'english',
    categoryLabel: 'Mẹo TOEIC',
    categoryEmoji: '🌐',
    domain: 'language',
    title: 'Phân biệt rõ rise (tự tăng) và raise (làm tăng)',
    fact: '"Rise – rose – risen" là nội động từ nên đứng một mình không cần tân ngữ (ví dụ: prices rose). Ngược lại, "raise – raised – raised" là ngoại động từ, bắt buộc tác động lên một tân ngữ (ví dụ: raise the price).',
    takeaway: 'Sau chỗ trống có danh từ làm tân ngữ → ưu tiên raise.',
    quiz: {
      question: 'Chọn đáp án đúng: "The company decided to ___ salaries by 8%."',
      options: ['rise', 'raise', 'arose'],
      correctIndex: 1,
      explanation: 'Có tân ngữ "salaries" phía sau nên phải dùng ngoại động từ raise.',
    },
    actionLabel: 'Ôn Flashcard TOEIC',
    targetTab: 'flashcards',
  },
  {
    id: 'disc-19',
    category: 'brain',
    categoryLabel: 'Khoa học Học tập',
    categoryEmoji: '🧠',
    domain: 'reading',
    title: 'Giấc ngủ chính là nút "Save" của trí nhớ',
    fact: 'Khi ngủ sâu, hồi hải mã (hippocampus) phát lại nhanh những gì anh vừa học trong ngày để chuyển sang vỏ não lưu trữ lâu dài. Thức trắng ôn thi làm giảm mạnh khả năng suy luận và gợi nhớ sáng hôm sau.',
    takeaway: 'Ôn nhẹ 15 phút trước khi ngủ rồi ngủ đủ 7–8 tiếng cho hiệu suất sáng hôm sau cực tốt.',
    quiz: {
      question: 'Giai đoạn nào não chuyển mạnh ký ức mới từ ngắn hạn sang dài hạn?',
      options: ['Khi lướt mạng xã hội', 'Khi ngủ đủ và sâu', 'Khi uống nhiều cà phê'],
      correctIndex: 1,
      explanation: 'Trong giấc ngủ sâu, não thực hiện quá trình memory consolidation (củng cố trí nhớ).',
    },
    actionLabel: 'Mở Focus giữ nhịp',
    targetTab: 'focus',
  },
  {
    id: 'disc-20',
    category: 'story',
    categoryLabel: 'Chuyện Khoa học',
    categoryEmoji: '✨',
    domain: 'it',
    title: 'Thuật toán Dijkstra được nghĩ ra trong 20 phút uống cà phê',
    fact: 'Năm 1956, Edsger Dijkstra cùng vợ ngồi ở quán cà phê tại Amsterdam. Muốn giới thiệu khả năng của máy tính mới cho công chúng, ông tự tìm đường ngắn nhất từ Rotterdam đến Groningen và nghĩ ra thuật toán kinh điển chỉ trong ~20 phút, không cần giấy bút.',
    takeaway: 'Đôi khi một buổi đi dạo hay nghỉ 15 phút lại gỡ ra ý tưởng mà ngồi gồng cả giờ không thấy.',
    quiz: {
      question: 'Thuật toán Dijkstra giải quyết bài toán cốt lõi nào trên đồ thị?',
      options: ['Sắp xếp mảng', 'Tìm đường đi ngắn nhất (trọng số ≥ 0)', 'Mã hóa văn bản'],
      correctIndex: 1,
      explanation: 'Dijkstra tìm đường đi ngắn nhất từ một đỉnh nguồn tới các đỉnh khác khi cạnh không âm.',
    },
    actionLabel: 'Mở Giáo trình C++',
    targetTab: 'subjects',
  },

  // Cycle 5
  {
    id: 'disc-21',
    category: 'cpp',
    categoryLabel: 'C++ & Thuật toán',
    categoryEmoji: '💻',
    domain: 'it',
    title: 'Tối ưu nhập/xuất C++: tránh std::endl trong vòng lặp lớn',
    fact: 'Mỗi lần in std::endl, C++ không chỉ xuống dòng mà còn ép flush (xả) toàn bộ bộ đệm ra màn hình/file ngay lập tức. Khi in hàng trăm nghìn dòng, đổi std::endl sang \'\\n\' kèm tắt đồng bộ stdio giúp chương trình chạy nhanh hơn nhiều lần.',
    takeaway: 'Thêm đầu hàm main(): ios::sync_with_stdio(false); cin.tie(nullptr);',
    quiz: {
      question: 'Điểm khác biệt chính khiến std::endl chậm hơn \'\\n\' là gì?',
      options: ['std::endl in 2 ký tự trống', 'std::endl ép flush buffer mỗi lần gọi', 'std::endl chuyển sang chữ thường'],
      correctIndex: 1,
      explanation: 'Ép flush liên tục gây tốn rất nhiều thao tác I/O khi dữ liệu lớn.',
    },
    actionLabel: 'Vào Phòng luyện C++',
    targetTab: 'subjects',
  },
  {
    id: 'disc-22',
    category: 'math',
    categoryLabel: 'Toán Cao Cấp',
    categoryEmoji: '∑',
    domain: 'exam',
    title: 'Định lý Lagrange và câu chuyện bắn tốc độ trên cao tốc',
    fact: 'Định lý Giá trị trung bình (Lagrange) nói rằng nếu hàm liên tục trên [a, b] và khả vi trên (a, b), luôn có một thời điểm c mà đạo hàm f\'(c) đúng bằng tốc độ trung bình (f(b)−f(a))/(b−a). Nghĩa là đi 120 km trong 1 giờ thì chắc chắn từng chạy đúng 120 km/h!',
    takeaway: 'Mọi định lý Giải tích đều trở nên rất dễ nhớ khi gắn với một hình ảnh vật lý trực quan.',
    quiz: {
      question: 'Nếu một ô tô đi 180 km đúng trong 2 giờ, định lý Lagrange đảm bảo điều gì?',
      options: ['Xe luôn chạy đều 90 km/h', 'Có ít nhất 1 lúc vận tốc tức thời đúng 90 km/h', 'Xe không bao giờ dừng'],
      correctIndex: 1,
      explanation: 'Vận tốc trung bình là 180/2 = 90 km/h nên chắc chắn có ít nhất 1 thời điểm f\'(c) = 90.',
    },
    actionLabel: 'Mở Giải tích',
    targetTab: 'subjects',
  },
  {
    id: 'disc-23',
    category: 'english',
    categoryLabel: 'Mẹo TOEIC',
    categoryEmoji: '🌐',
    domain: 'language',
    title: 'Phân biệt used to + V và be used to + V-ing',
    fact: '"Used to + V" diễn tả thói quen trong quá khứ nay đã dừng. Khi có động từ "be" hoặc "get" đứng trước ("be used to + V-ing"), nó chuyển hẳn sang nghĩa "đã/đang quen với việc gì đó".',
    takeaway: 'So sánh: "I used to wake up late" (đã từng) vs "I am used to waking up early" (đã quen).',
    quiz: {
      question: 'Chọn đáp án đúng: "She is used to ___ in a fast-paced team."',
      options: ['work', 'working', 'worked'],
      correctIndex: 1,
      explanation: 'Cấu trúc "be used to + V-ing" nghĩa là quen với việc gì → working.',
    },
    actionLabel: 'Luyện Quiz nhanh',
    targetTab: 'quiz',
  },
  {
    id: 'disc-24',
    category: 'brain',
    categoryLabel: 'Khoa học Học tập',
    categoryEmoji: '🧠',
    domain: 'reading',
    title: 'Kỹ thuật Feynman: Nói đơn giản mới là hiểu sâu',
    fact: 'Nhà vật lý Richard Feynman tin rằng nếu anh không thể giải thích một ý tưởng phức tạp bằng ngôn từ đời thường cho người mới hiểu, thì chính mình vẫn còn chỗ hiểu mờ. Cứ chỗ nào lúng túng, quay lại đúng chỗ đó gỡ là vững nhất.',
    takeaway: 'Sau mỗi bài học, thử tóm gọn bản chất bài trong đúng 2–3 câu dễ hiểu.',
    quiz: {
      question: 'Dấu hiệu rõ nhất cho thấy anh đã hiểu sâu một khái niệm theo Feynman là gì?',
      options: ['Thuộc nguyên văn định nghĩa dài', 'Giải thích được đơn giản bằng lời của mình', 'Chép lại toàn bộ slide'],
      correctIndex: 1,
      explanation: 'Chuyển hóa được sang ngôn ngữ đơn giản chứng tỏ anh nắm trọn bản chất liên kết.',
    },
    actionLabel: 'Thử Hỏi Em Feynman',
    targetTab: 'tutor',
  },
  {
    id: 'disc-25',
    category: 'story',
    categoryLabel: 'Chuyện Khoa học',
    categoryEmoji: '✨',
    domain: 'exam',
    title: 'Euler & 7 cây cầu Königsberg khai sinh Lý thuyết Đồ thị',
    fact: 'Năm 1736, người dân Königsberg đố nhau có thể đi qua đúng 7 cây cầu mỗi cầu một lần duy nhất không. Leonhard Euler bỏ qua mọi chi tiết đường sá, chỉ giữ lại 4 vùng đất (đỉnh) và 7 cây cầu (cạnh) — từ đó khai sinh ngành Lý thuyết Đồ thị.',
    takeaway: 'Trừu tượng hóa đúng chi tiết cần thiết là chìa khóa giải quyết bài toán hệ thống phức tạp.',
    quiz: {
      question: 'Điều kiện để đồ thị vô hướng liên thông có chu trình Euler (qua mỗi cạnh đúng 1 lần và về chỗ cũ)?',
      options: ['Mọi đỉnh đều có bậc chẵn', 'Mọi đỉnh đều có bậc lẻ', 'Đồ thị không có chu trình'],
      correctIndex: 0,
      explanation: 'Đi vào 1 cạnh phải đi ra 1 cạnh khác nên mọi đỉnh đều cần bậc chẵn.',
    },
    actionLabel: 'Mở Toán Rời Rạc',
    targetTab: 'subjects',
  },

  // Cycle 6
  {
    id: 'disc-26',
    category: 'cpp',
    categoryLabel: 'C++ & Thuật toán',
    categoryEmoji: '💻',
    domain: 'it',
    title: 'Truyền tham chiếu hằng (const T&) để tránh copy O(n)',
    fact: 'Nếu viết hàm int sum(vector<int> v), mỗi lần gọi hàm C++ phải sao chép toàn bộ mảng sang vùng nhớ mới. Chỉ cần đổi sang const vector<int>& v, hàm chạy ngay lập tức với chi phí truyền O(1) mà vẫn khóa an toàn không sửa mảng gốc.',
    takeaway: 'Mặc định dùng const T& cho vector, string hoặc struct lớn khi hàm chỉ đọc.',
    quiz: {
      question: 'Khai báo tham số nào vừa tránh copy vector vừa ngăn hàm vô tình sửa dữ liệu gốc?',
      options: ['vector<int> v', 'vector<int>& v', 'const vector<int>& v'],
      correctIndex: 2,
      explanation: 'Tham chiếu (&) tránh copy, thêm const đảm bảo chỉ đọc không bị sửa nhầm.',
    },
    actionLabel: 'Vào Phòng luyện C++',
    targetTab: 'subjects',
  },
  {
    id: 'disc-27',
    category: 'math',
    categoryLabel: 'Toán Rời Rạc',
    categoryEmoji: '∑',
    domain: 'exam',
    title: 'Bổ đề bắt tay: Số đỉnh bậc lẻ luôn luôn chẵn',
    fact: 'Mỗi cạnh của đồ thị vô hướng nối 2 đầu mút nên tổng bậc của tất cả các đỉnh luôn bằng 2|E| (một số chẵn). Vì tổng là số chẵn, số lượng các đỉnh có bậc lẻ bắt buộc phải là một số chẵn (0, 2, 4…).',
    takeaway: 'Không thể nào tồn tại một đồ thị vô hướng có đúng 3 đỉnh bậc lẻ.',
    quiz: {
      question: 'Một đồ thị vô hướng có 9 cạnh thì tổng bậc của tất cả các đỉnh bằng bao nhiêu?',
      options: ['9', '18', '27'],
      correctIndex: 1,
      explanation: 'Theo Handshaking Lemma: Σ deg(v) = 2|E| = 2 × 9 = 18.',
    },
    actionLabel: 'Mở Toán Rời Rạc',
    targetTab: 'subjects',
  },
  {
    id: 'disc-28',
    category: 'english',
    categoryLabel: 'Mẹo TOEIC',
    categoryEmoji: '🌐',
    domain: 'language',
    title: 'Không bao giờ có "despite of"!',
    fact: 'Cặp "despite" và "in spite of" đồng nghĩa với nhau (đều đi kèm danh từ/cụm danh từ/V-ing). Còn "although / even though" phải đi cùng một mệnh đề đầy đủ S + V.',
    takeaway: 'Thấy "despite of" trong câu sửa lỗi thì loại ngay lập tức.',
    quiz: {
      question: 'Chọn đáp án đúng: "___ the heavy rain, the outdoor concert started on time."',
      options: ['Although', 'Despite', 'Despite of'],
      correctIndex: 1,
      explanation: '"the heavy rain" là cụm danh từ nên dùng Despite (không thêm "of").',
    },
    actionLabel: 'Ôn Flashcard TOEIC',
    targetTab: 'flashcards',
  },
  {
    id: 'disc-29',
    category: 'brain',
    categoryLabel: 'Khoa học Học tập',
    categoryEmoji: '🧠',
    domain: 'reading',
    title: 'Đường cong quên lãng & Sức mạnh của SM-2',
    fact: 'Não quên nhanh nhất ngay trong 24–48 giờ đầu nếu không nhắc lại. Khi ôn đúng khoảnh khắc "gần quên", khoảng cách ôn tiếp theo sẽ giãn dần từ 1 ngày → 3 ngày → 1 tuần → 1 tháng mà vẫn nhớ rất chắc.',
    takeaway: 'Vài phút ôn thẻ SM-2 đều mỗi ngày tiết kiệm hàng giờ học lại trước kỳ thi.',
    quiz: {
      question: 'Thời điểm tối ưu nhất để ôn lại một thẻ kiến thức cũ là khi nào?',
      options: ['Ngay 5 giây sau khi đọc', 'Ngay trước khi não sắp quên nó', 'Sau 1 năm không đụng tới'],
      correctIndex: 1,
      explanation: 'Gợi nhớ ngay trước ngưỡng quên buộc não tăng mạnh độ bền lưu trữ.',
    },
    actionLabel: 'Mở kho SM-2',
    targetTab: 'flashcards',
  },
  {
    id: 'disc-30',
    category: 'story',
    categoryLabel: 'Chuyện Khoa học',
    categoryEmoji: '✨',
    domain: 'it',
    title: 'Ada Lovelace và chương trình máy tính đầu tiên (1843)',
    fact: 'Gần một thế kỷ trước khi máy tính điện tử ra đời, Ada Lovelace đã viết thuật toán tính dãy số Bernoulli cho máy cơ học Analytical Engine của Charles Babbage — và nhìn xa hơn khi dự đoán máy có thể xử lý cả ký hiệu, âm nhạc chứ không chỉ con số.',
    takeaway: 'Tư duy trừu tượng luôn đi trước công cụ hàng thập kỷ.',
    quiz: {
      question: 'Thuật toán nổi tiếng Ada Lovelace viết năm 1843 tính dãy số nào?',
      options: ['Số Bernoulli', 'Số Fibonacci', 'Số nguyên tố Mersenne'],
      correctIndex: 0,
      explanation: 'Ghi chú G của Ada Lovelace mô tả thuật toán tính các số Bernoulli.',
    },
    actionLabel: 'Mở Sổ tay',
    targetTab: 'notes',
  },

  // Cycle 7
  {
    id: 'disc-31',
    category: 'cpp',
    categoryLabel: 'C++ & Thuật toán',
    categoryEmoji: '💻',
    domain: 'it',
    title: 'Chọn giữa unordered_map và map trong C++',
    fact: 'std::unordered_map dùng bảng băm cho tốc độ tra cứu trung bình O(1) nhưng không giữ thứ tự khóa. std::map dùng cây đỏ-đen nên luôn đảm bảo O(log n) ổn định và tự động sắp xếp khóa tăng dần.',
    takeaway: 'Cần thứ tự hoặc sợ test case anti-hash → dùng std::map.',
    quiz: {
      question: 'Khi cần duyệt toàn bộ cặp (key, value) theo thứ tự key tăng dần, nên chọn cấu trúc nào?',
      options: ['std::unordered_map', 'std::map', 'std::queue'],
      correctIndex: 1,
      explanation: 'std::map duy trì cây tìm kiếm cân bằng nên luôn duyệt theo thứ tự key tăng dần.',
    },
    actionLabel: 'Vào Phòng luyện C++',
    targetTab: 'subjects',
  },
  {
    id: 'disc-32',
    category: 'math',
    categoryLabel: 'Toán Cao Cấp',
    categoryEmoji: '∑',
    domain: 'exam',
    title: 'Bẫy quy tắc L\'Hôpital: Phải kiểm tra dạng vô định trước!',
    fact: 'Nhiều sinh viên đạo hàm tử và mẫu ngay khi thấy phân số trong giới hạn. Tuy nhiên quy tắc L\'Hôpital chỉ hợp lệ cho dạng 0/0 hoặc ∞/∞; dùng khi mẫu khác 0 sẽ cho kết quả sai hoàn toàn.',
    takeaway: 'Luôn thế thử x → x0 trước khi quyết định có dùng L\'Hôpital hay không.',
    quiz: {
      question: 'Quy tắc L\'Hôpital áp dụng trực tiếp được cho dạng giới hạn nào?',
      options: ['0/0 hoặc ∞/∞', '0/1', '1/0'],
      correctIndex: 0,
      explanation: 'Chỉ dạng vô định 0/0 hoặc ∞/∞ mới thỏa điều kiện trực tiếp của L\'Hôpital.',
    },
    actionLabel: 'Mở Giải tích',
    targetTab: 'subjects',
  },
  {
    id: 'disc-33',
    category: 'english',
    categoryLabel: 'Mẹo TOEIC',
    categoryEmoji: '🌐',
    domain: 'language',
    title: 'Nhớ nhanh: remember to V vs remember V-ing',
    fact: '"Remember to do" nghĩa là nhớ phải làm một việc sắp tới (chưa làm). Còn "remember doing" là nhớ lại kỷ niệm đã xảy ra trong quá khứ (đã làm rồi).',
    takeaway: '"Remember to submit the report" (nhớ nộp) vs "I remember submitting it" (nhớ đã nộp rồi).',
    quiz: {
      question: 'Chọn đáp án đúng: "Please remember ___ off the lights before you leave."',
      options: ['turn', 'to turn', 'turning'],
      correctIndex: 1,
      explanation: 'Đây là lời nhắc một việc chưa làm → remember to turn.',
    },
    actionLabel: 'Luyện Quiz nhanh',
    targetTab: 'quiz',
  },
  {
    id: 'disc-34',
    category: 'brain',
    categoryLabel: 'Khoa học Học tập',
    categoryEmoji: '🧠',
    domain: 'reading',
    title: 'Đoán trước khi xem đáp án giúp nhớ sâu hơn (kể cả đoán sai)',
    fact: 'Theo Generation Effect, khi anh cố gắng tự đưa ra dự đoán trước rồi mới xem lời giải chuẩn, não sẽ gắn kết mạnh hơn với đáp án đúng — ngay cả khi dự đoán ban đầu bị sai!',
    takeaway: 'Đừng vội mở lời giải ngay; cứ thử đoán nhanh 10 giây trước rồi hãy đối chiếu.',
    quiz: {
      question: 'Điều gì xảy ra khi anh đoán sai một câu nhưng ngay sau đó xem giải thích?',
      options: ['Làm trí nhớ tệ đi', 'Giúp nhớ đáp án đúng sâu hơn đọc thụ động', 'Không ảnh hưởng gì'],
      correctIndex: 1,
      explanation: 'Sai số dự đoán (prediction error) kích thích não chú ý và cập nhật kiến thức chính xác hơn.',
    },
    actionLabel: 'Mở Quiz & Lỗi sai',
    targetTab: 'quiz',
  },
  {
    id: 'disc-35',
    category: 'story',
    categoryLabel: 'Chuyện Khoa học',
    categoryEmoji: '✨',
    domain: 'reading',
    title: 'Nguyên lý 80/20 (Pareto) trong hành trình tự học',
    fact: 'Không phải mọi chương sách đều có trọng lượng ngang nhau. Thông thường khoảng 20% khái niệm cốt lõi (vòng lặp, hàm, mảng; đạo hàm, tích phân; cấu trúc câu chính) tạo nên tới 80% năng lực giải bài thực tế.',
    takeaway: 'Học thật chắc phần gốc trước khi chạy theo mẹo vặt hay đề quá xa.',
    quiz: {
      question: 'Theo tư duy 80/20, chiến lược ôn thi thông minh nhất là gì?',
      options: ['Học đều mọi mẹo hiếm gặp', 'Nắm chắc 20% kiến thức nền xuất hiện nhiều nhất', 'Chỉ đọc tóm tắt mục lục'],
      correctIndex: 1,
      explanation: 'Nền tảng vững giải quyết phần lớn bài tập và tạo bàn đạp học tiếp phần nâng cao nhanh hơn.',
    },
    actionLabel: 'Xem Toàn diện',
    targetTab: 'skills',
  },
] as const;

export function getDailyDiscoveryIndex(dateStr: string = getTodayDateStr()): number {
  const m = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) {
    const utcDay = Math.floor(
      Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) / 86_400_000
    );
    return Math.abs(utcDay) % DAILY_DISCOVERIES.length;
  }
  let hash = 0;
  for (let i = 0; i < dateStr.length; i++) {
    hash = (hash * 31 + dateStr.charCodeAt(i)) >>> 0;
  }
  return hash % DAILY_DISCOVERIES.length;
}

export function loadDailyDiscoveryState(): DailyDiscoveryState {
  const empty: DailyDiscoveryState = {
    seenDates: [],
    answeredByDate: {},
    savedIds: [],
    savedCardIds: [],
  };
  if (typeof window === 'undefined') return empty;
  try {
    const raw = window.localStorage.getItem(DAILY_DISCOVERY_STORAGE_KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return empty;
    const seenDates = Array.isArray(parsed.seenDates)
      ? parsed.seenDates.filter((d: unknown): d is string => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d))
      : [];
    const savedIds = Array.isArray(parsed.savedIds)
      ? parsed.savedIds.filter((s: unknown): s is string => typeof s === 'string')
      : [];
    const savedCardIds = Array.isArray(parsed.savedCardIds)
      ? parsed.savedCardIds.filter((s: unknown): s is string => typeof s === 'string')
      : [];
    const answeredByDate: DailyDiscoveryState['answeredByDate'] = {};
    if (parsed.answeredByDate && typeof parsed.answeredByDate === 'object') {
      for (const [k, v] of Object.entries(parsed.answeredByDate)) {
        if (
          /^\d{4}-\d{2}-\d{2}$/.test(k) &&
          v &&
          typeof v === 'object' &&
          typeof (v as { id?: unknown }).id === 'string' &&
          typeof (v as { chosen?: unknown }).chosen === 'number' &&
          typeof (v as { correct?: unknown }).correct === 'boolean'
        ) {
          answeredByDate[k] = v as { id: string; chosen: number; correct: boolean };
        }
      }
    }
    return { seenDates, answeredByDate, savedIds, savedCardIds };
  } catch {
    return empty;
  }
}

export function saveDailyDiscoveryState(state: DailyDiscoveryState): void {
  if (typeof window === 'undefined') return;
  try {
    const trimmed: DailyDiscoveryState = {
      seenDates: Array.from(new Set(state.seenDates)).slice(-120),
      answeredByDate: state.answeredByDate,
      savedIds: Array.from(new Set(state.savedIds)).slice(-120),
      savedCardIds: Array.from(new Set(state.savedCardIds)).slice(-120),
    };
    window.localStorage.setItem(DAILY_DISCOVERY_STORAGE_KEY, JSON.stringify(trimmed));
  } catch {
    // Ignore storage write errors
  }
}

function parseUtcDayNumber(dateStr: string): number | null {
  const m = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  return Math.floor(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) / 86_400_000);
}

/**
 * Surfaces a previously answered discovery from 3–14 days ago for gentle spaced recall.
 */
export function getDiscoveryToReview(
  state: DailyDiscoveryState,
  todayStr: string = getTodayDateStr()
): { discoveryIndex: number; daysAgo: number; item: DailyDiscoveryItem } | null {
  const todayNum = parseUtcDayNumber(todayStr);
  if (todayNum === null) return null;
  const candidates: Array<{ discoveryIndex: number; daysAgo: number; item: DailyDiscoveryItem }> = [];
  for (const [dateKey, entry] of Object.entries(state.answeredByDate)) {
    const dayNum = parseUtcDayNumber(dateKey);
    if (dayNum === null) continue;
    const diff = todayNum - dayNum;
    if (diff < 3 || diff > 14) continue;
    const idx = DAILY_DISCOVERIES.findIndex((d) => d.id === entry.id);
    if (idx === -1) continue;
    candidates.push({ discoveryIndex: idx, daysAgo: diff, item: DAILY_DISCOVERIES[idx] });
  }
  if (candidates.length === 0) return null;
  // Prefer the entry closest to 7 days ago for ideal spaced recall
  candidates.sort((a, b) => Math.abs(a.daysAgo - 7) - Math.abs(b.daysAgo - 7));
  return candidates[0];
}

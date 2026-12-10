import { ActiveTab, Flashcard, StudyTask } from '../types';
import { getTodayDateStr } from '../utils/sm2';

export interface DailyMicroSparkItem {
  id: string;
  quote: string;
  theme: string;
  challengeTitle: string;
  challengeDetail: string;
  actionLabel: string;
  targetTab: ActiveTab;
}

export const DAILY_SPARK_STORAGE_KEY = 'scholaros_daily_spark_done_v1';

/**
 * 32 thoughtful, non-repetitive daily quotes + 3-minute micro-challenges
 * rotating deterministically by calendar date (YYYY-MM-DD).
 */
export const DAILY_MICRO_SPARKS: readonly DailyMicroSparkItem[] = [
  {
    id: 'spark-01',
    quote: 'Kỷ luật không phải là ép bản thân chạy thật nhanh, mà là giữ một bước chân nhẹ nhưng không bỏ ngày nào.',
    theme: 'Nhịp học bền bỉ',
    challengeTitle: 'Giải hoặc đọc đề 1 bài C++ nhỏ trong 3 phút',
    challengeDetail: 'Mở Phòng luyện C++, đọc kỹ input/output của 1 bài chưa AC và phác ý tưởng trên giấy nháp.',
    actionLabel: 'Mở Giáo trình & C++',
    targetTab: 'subjects',
  },
  {
    id: 'spark-02',
    quote: 'Mỗi dòng code chạy sạch hôm nay là một viên gạch lặng lẽ đặt nền cho những hệ thống lớn ngày mai.',
    theme: 'Tinh thần Kỹ sư',
    challengeTitle: 'Ôn nhanh 5 thẻ Flashcard SM-2',
    challengeDetail: 'Trả lời thành thật theo trí nhớ chủ động để thuật toán SM-2 khóa sâu kiến thức dài hạn.',
    actionLabel: 'Ôn Thẻ nhớ ngay',
    targetTab: 'flashcards',
  },
  {
    id: 'spark-03',
    quote: 'Rào cản lớn nhất của việc học hiếm khi nằm ở độ khó của bài toán, mà nằm ở 2 phút đầu tiên chịu ngồi xuống mở vở.',
    theme: 'Vượt qua trì hoãn',
    challengeTitle: 'Bật 1 phiên tập trung ngắn không xao nhãng',
    challengeDetail: 'Đặt điện thoại úp xuống và bắt đầu những phút đầu tiên thật tĩnh lặng trong phòng Focus.',
    actionLabel: 'Vào phòng Focus',
    targetTab: 'focus',
  },
  {
    id: 'spark-04',
    quote: 'Hiểu bản chất con trỏ, bộ nhớ và độ phức tạp có thể chậm lúc đầu, nhưng một khi đã thông thì mọi bài khó đều sáng tỏ.',
    theme: 'Tư duy gốc rễ',
    challengeTitle: 'Ghi lại 3 dòng tóm tắt một khái niệm vừa học',
    challengeDetail: 'Mở Sổ tay Tri thức và diễn đạt lại bằng ngôn ngữ tự nhiên của chính anh theo phương pháp Feynman.',
    actionLabel: 'Mở Sổ tay Tri thức',
    targetTab: 'notes',
  },
  {
    id: 'spark-05',
    quote: 'Một lần cất tiếng nói hơi vấp hôm nay đáng giá hơn mười lần đọc thầm hoàn hảo trong đầu.',
    theme: 'Tự tin diễn đạt',
    challengeTitle: 'Luyện nói 1 lượt phản xạ 60 giây',
    challengeDetail: 'Chọn kịch bản ENG101 hoặc Vấn đáp Feynman, nói tự nhiên một đoạn ngắn để giữ nhịp phản xạ.',
    actionLabel: 'Vào Luyện nói',
    targetTab: 'voice',
  },
  {
    id: 'spark-06',
    quote: 'Đừng ngại một test case bị sai — mỗi bug anh tự tìm ra nguyên nhân là một lần tư duy sắc bén hơn thấy rõ.',
    theme: 'Kỷ luật Debug',
    challengeTitle: 'Vá 1 câu trong Sổ lỗi sai hoặc làm Quiz ngắn',
    challengeDetail: 'Xem lại một câu từng nhầm lẫn để biến điểm yếu cũ thành phản xạ chắc chắn.',
    actionLabel: 'Mở Quiz & Lỗi sai',
    targetTab: 'quiz',
  },
  {
    id: 'spark-07',
    quote: 'Tri thức chỉ thật sự thuộc về mình khi anh có thể tự tay viết lại, kiểm chứng và giải thích rõ cho người khác.',
    theme: 'Active Learning',
    challengeTitle: 'Hỏi Em kiểm tra nhanh 2 câu hỏi ngược',
    challengeDetail: 'Nhờ Em đóng vai người hỏi để rà soát xem phần kiến thức hôm nay đã thật sự vững chưa.',
    actionLabel: 'Hỏi Em ngay',
    targetTab: 'tutor',
  },
  {
    id: 'spark-08',
    quote: 'Tập trung sâu giữa một thế giới luôn réo gọi chú ý chính là siêu năng lực thầm lặng của người tự học.',
    theme: 'Deep Work',
    challengeTitle: 'Đặt 1 mục tiêu duy nhất cho phiên học sắp tới',
    challengeDetail: 'Mở Kế hoạch và chốt rõ 1 việc quan trọng nhất anh muốn xong gọn hôm nay.',
    actionLabel: 'Xem Kế hoạch',
    targetTab: 'planner',
  },
  {
    id: 'spark-09',
    quote: 'Hoàn thành trọn vẹn một việc nhỏ hôm nay quý hơn trăm kế hoạch hoàn hảo chỉ nằm yên trên giấy.',
    theme: 'Tiến bộ hơn hoàn hảo',
    challengeTitle: 'Đọc sâu 2 trang tài liệu trong Thư viện',
    challengeDetail: 'Mở Thư viện & Đọc tách đôi, đọc chậm và đánh dấu đúng 1 ý anh thấy đắt giá nhất.',
    actionLabel: 'Mở Thư viện',
    targetTab: 'library',
  },
  {
    id: 'spark-10',
    quote: 'Khi đặt một câu hỏi sắc bén, anh đã đi được nửa đường đến câu trả lời sâu sắc.',
    theme: 'Tư duy Nghiên cứu',
    challengeTitle: 'Khởi tạo 1 chủ đề tìm hiểu sâu',
    challengeDetail: 'Mở Nghiên cứu sâu và đặt 1 câu hỏi học thuật anh luôn tò mò muốn hiểu đến tận cùng.',
    actionLabel: 'Mở Nghiên cứu sâu',
    targetTab: 'research',
  },
  {
    id: 'spark-11',
    quote: 'Kỹ năng lập trình giống như mài kiếm: mỗi ngày đi thêm vài đường nhỏ, đến lúc thi hay làm dự án sẽ tự khắc sắc bén.',
    theme: 'Rèn nghề mỗi ngày',
    challengeTitle: 'Xem lại 1 bài học trong Giáo trình',
    challengeDetail: 'Mở 1 bài học đang dở và đọc lại phần tóm tắt trọng tâm trong 3 phút.',
    actionLabel: 'Mở Giáo trình',
    targetTab: 'subjects',
  },
  {
    id: 'spark-12',
    quote: 'Bộ não ghi nhớ tốt nhất ngay trước khoảnh khắc sắp quên — ôn lại 3 phút hôm nay giúp tiết kiệm cả giờ ôn trước kỳ thi.',
    theme: 'Đường cong quên lãng',
    challengeTitle: 'Dọn gọn các thẻ SM-2 đến hạn',
    challengeDetail: 'Chỉ cần lật 3–5 thẻ đầu tiên là trí nhớ dài hạn đã được củng cố thêm một tầng.',
    actionLabel: 'Mở Flashcard SM-2',
    targetTab: 'flashcards',
  },
  {
    id: 'spark-13',
    quote: 'Code sạch luôn bắt đầu từ tư duy mạch lạc. Chậm lại 60 giây để nghĩ rõ luồng dữ liệu luôn nhanh hơn sửa lỗi về sau.',
    theme: 'Clean Craft',
    challengeTitle: 'Viết nháp thuật toán bằng lời trước khi code',
    challengeDetail: 'Chọn 1 bài C++ và thử mô tả thuật toán trong 3 gạch đầu dòng ngắn gọn.',
    actionLabel: 'Vào Phòng luyện C++',
    targetTab: 'subjects',
  },
  {
    id: 'spark-14',
    quote: 'Sự tự tin không đến trước khi hành động; nó là phần thưởng xuất hiện sau khi anh kiên nhẫn làm đủ nhiều lần.',
    theme: 'Xây nội lực',
    challengeTitle: 'Thử trả lời 1 câu hỏi vấn đáp bằng giọng nói',
    challengeDetail: 'Dành 3 phút tập diễn đạt rõ ràng, mạch lạc để tạo phản xạ tự nhiên trước hội đồng.',
    actionLabel: 'Mở Luyện nói',
    targetTab: 'voice',
  },
  {
    id: 'spark-15',
    quote: 'Một bài toán khó thực ra chỉ là vài bài toán nhỏ đang đứng cạnh nhau, chờ anh bình tĩnh tách từng lớp.',
    theme: 'Tư duy Giải thuật',
    challengeTitle: 'Thử sức 3 câu trắc nghiệm kiểm tra nhanh',
    challengeDetail: 'Mở Quiz để đo nhanh độ chắc tay của mình trên chủ đề đang học.',
    actionLabel: 'Mở Quiz ngay',
    targetTab: 'quiz',
  },
  {
    id: 'spark-16',
    quote: 'Không cần một ngày tràn đầy cảm hứng để học giỏi — chỉ cần một hệ thống đủ êm để ngày mệt vẫn đi được một bước.',
    theme: 'Hệ thống thắng cảm hứng',
    challengeTitle: 'Bắt đầu một phiên Focus yên tĩnh',
    challengeDetail: 'Mở phòng Tập trung, chọn nhạc nền nhẹ nếu thích và giữ nhịp đều tay.',
    actionLabel: 'Vào Focus',
    targetTab: 'focus',
  },
  {
    id: 'spark-17',
    quote: 'Mỗi ghi chú anh viết bằng lời của chính mình là một hạt giống tri thức có thể nảy mầm lại nhiều năm sau.',
    theme: 'Sổ tay Tri thức',
    challengeTitle: 'Liên kết 2 ghi chú bằng [[wiki-link]]',
    challengeDetail: 'Mở Sổ tay và nối một ý tưởng hôm nay với một khái niệm cũ để mạng tri thức thêm dày.',
    actionLabel: 'Mở Sổ tay',
    targetTab: 'notes',
  },
  {
    id: 'spark-18',
    quote: 'Khi kiên nhẫn ngồi lại thêm 5 phút với một đoạn lý thuyết khó nuốt, anh đang mở rộng sức chứa tư duy của chính mình.',
    theme: 'Bản lĩnh Tự học',
    challengeTitle: 'Hỏi Em giải thích 1 khái niệm khó theo kiểu trực quan',
    challengeDetail: 'Dùng một ví dụ đời thực để biến phần lý thuyết khô khan thành hình ảnh dễ nhớ.',
    actionLabel: 'Hỏi Em',
    targetTab: 'tutor',
  },
  {
    id: 'spark-19',
    quote: 'Người đi xa nhất không phải người bước dài nhất hôm đầu, mà là người biết quay lại bàn học mỗi khi bị gián đoạn.',
    theme: 'Quay lại nhịp học',
    challengeTitle: 'Rà soát lịch thi & kế hoạch tuần này',
    challengeDetail: 'Mở Kế hoạch để chắc chắn mình đang dành năng lượng đúng vào môn quan trọng nhất.',
    actionLabel: 'Mở Kế hoạch',
    targetTab: 'planner',
  },
  {
    id: 'spark-20',
    quote: 'Toán học và thuật toán không đòi hỏi thiên tài — chúng đòi hỏi sự trung thực trước từng bước suy luận.',
    theme: 'Tư duy Chặt chẽ',
    challengeTitle: 'Ôn lại 1 định lý hoặc công thức trọng tâm',
    challengeDetail: 'Mở Giáo trình và kiểm tra xem anh có thể tự suy ra công thức mà không cần nhìn lại không.',
    actionLabel: 'Mở Giáo trình',
    targetTab: 'subjects',
  },
  {
    id: 'spark-21',
    quote: 'Đọc ít nhưng nghĩ sâu còn tốt hơn đọc lướt trăm trang rồi quên sạch vào sáng hôm sau.',
    theme: 'Đọc sâu',
    challengeTitle: 'Đọc chậm 1 đoạn tài liệu trong Thư viện',
    challengeDetail: 'Mở Thư viện và rút ra đúng 1 câu hỏi phản biện cho đoạn vừa đọc.',
    actionLabel: 'Mở Thư viện',
    targetTab: 'library',
  },
  {
    id: 'spark-22',
    quote: 'Sự rõ ràng mang lại bình an. Viết xuống điều mình chưa hiểu đã là bước đầu tiên để hiểu nó.',
    theme: 'Tự nhận thức',
    challengeTitle: 'Ghi 1 thắc mắc vào Sổ tay hoặc hỏi Em',
    challengeDetail: 'Đừng để câu hỏi mơ hồ trôi qua — gọi tên nó ra và gỡ ngay trong 3 phút.',
    actionLabel: 'Mở Sổ tay',
    targetTab: 'notes',
  },
  {
    id: 'spark-23',
    quote: 'Cấu trúc dữ liệu là khung xương của chương trình; nắm chắc khung xương thì lời giải tối ưu sẽ tự hiện ra.',
    theme: 'Nghệ thuật Thuật toán',
    challengeTitle: 'Thử phân tích độ phức tạp O(...) của 1 bài C++',
    challengeDetail: 'Mở Phòng luyện C++ và kiểm tra xem bài đang làm có cách tối ưu thời gian chạy hơn không.',
    actionLabel: 'Mở Phòng luyện C++',
    targetTab: 'subjects',
  },
  {
    id: 'spark-24',
    quote: 'Ngoại ngữ không phải môn để thuộc lòng, mà là thói quen sử dụng mỗi ngày dù chỉ vài câu thật tự nhiên.',
    theme: 'Nhịp Ngoại ngữ',
    challengeTitle: 'Nói to 3 câu tiếng Anh về việc anh đang học',
    challengeDetail: 'Mở Luyện nói để luyện ngữ điệu tự nhiên và nhận góp ý sửa câu tinh tế.',
    actionLabel: 'Mở Luyện nói',
    targetTab: 'voice',
  },
  {
    id: 'spark-25',
    quote: 'Những giờ tự học lặng lẽ không ai nhìn thấy chính là nơi tạo ra sự khác biệt lớn nhất khi bước vào phòng thi.',
    theme: 'Tích lũy thầm lặng',
    challengeTitle: 'Làm nhanh 1 lượt ôn tập Sổ lỗi sai',
    challengeDetail: 'Chọn 1 lỗi sai cũ và tự kiểm tra lại xem hôm nay anh còn bị bẫy nữa không.',
    actionLabel: 'Mở Quiz & Lỗi sai',
    targetTab: 'quiz',
  },
  {
    id: 'spark-26',
    quote: 'Nghỉ ngơi đúng lúc là một phần của kỷ luật bền vững; giữ nhịp êm ái để ngày mai vẫn muốn quay lại bàn học.',
    theme: 'Cân bằng bền bỉ',
    challengeTitle: 'Ôn nhẹ 3 thẻ nhớ rồi hít thở sâu',
    challengeDetail: 'Một phiên ôn 3 phút nhẹ nhàng đủ để giữ mạch học không đứt quãng.',
    actionLabel: 'Mở Thẻ nhớ',
    targetTab: 'flashcards',
  },
  {
    id: 'spark-27',
    quote: 'Đừng so tốc độ của mình với người khác — hãy so mình hôm nay với chính mình của một tháng trước.',
    theme: 'Trưởng thành thật',
    challengeTitle: 'Xem lại tiến độ & chuỗi ngày thật của anh',
    challengeDetail: 'Mở Kế hoạch để nhìn lại chặng đường thật anh đã kiên trì xây dựng.',
    actionLabel: 'Xem Tiến độ',
    targetTab: 'planner',
  },
  {
    id: 'spark-28',
    quote: 'Một ý tưởng chỉ thực sự sắc nét khi được thử thách qua câu hỏi "Tại sao?" ít nhất ba lần liên tiếp.',
    theme: 'Đào sâu bản chất',
    challengeTitle: 'Đào sâu 1 chủ đề bằng Deep Research',
    challengeDetail: 'Tổng hợp một báo cáo học thuật có trích dẫn rõ ràng cho chủ đề anh quan tâm.',
    actionLabel: 'Mở Nghiên cứu sâu',
    targetTab: 'research',
  },
  {
    id: 'spark-29',
    quote: 'Mỗi lần anh chọn ngồi vào bàn thay vì trì hoãn thêm 10 phút, anh đang bỏ một phiếu bầu cho con người mình muốn trở thành.',
    theme: 'Bản sắc Người học',
    challengeTitle: 'Bắt đầu ngay phiên tập trung đầu tiên trong ngày',
    challengeDetail: 'Đừng chờ hoàn hảo — mở đồng hồ Focus và đi những phút đầu tiên thật nhẹ nhàng.',
    actionLabel: 'Mở Focus',
    targetTab: 'focus',
  },
  {
    id: 'spark-30',
    quote: 'Tài liệu tốt nhất không phải cuốn sách dày nhất, mà là trang ghi chú gọn gàng anh thực sự mở ra đọc lại.',
    theme: 'Tinh gọn tri thức',
    challengeTitle: 'Rút gọn 1 ghi chú dài thành 3 ý cốt lõi',
    challengeDetail: 'Mở Sổ tay Tri thức, chọn 1 ghi chú cũ và chắt lọc phần tinh túy nhất lên đầu trang.',
    actionLabel: 'Mở Sổ tay',
    targetTab: 'notes',
  },
  {
    id: 'spark-31',
    quote: 'Khi thấy một chủ đề bắt đầu khó chịu và rối rắm, đó chính là tín hiệu bộ não đang tạo ra các kết nối thần kinh mới.',
    theme: 'Khoa học Học tập',
    challengeTitle: 'Gỡ nút thắt 1 điểm mơ hồ cùng Em',
    challengeDetail: 'Hỏi Em giải thích lại điểm anh đang lấn cấn bằng ví dụ ngắn gọn dễ hiểu.',
    actionLabel: 'Hỏi Em ngay',
    targetTab: 'tutor',
  },
  {
    id: 'spark-32',
    quote: 'Cây sồi cổ thụ không lớn lên trong một buổi chiều; nó lớn lên từ hàng trăm buổi sáng lặng lẽ đón nắng và sương.',
    theme: 'Kiên trì sâu rễ',
    challengeTitle: 'Thực hiện 1 hành động học thật bất kỳ hôm nay',
    challengeDetail: 'Một bài C++, vài thẻ SM-2 hay 1 phiên Focus — tất cả đều đang nuôi Cây Sồi lớn lên.',
    actionLabel: 'Mở Giáo trình',
    targetTab: 'subjects',
  },
] as const;

export function getDailyMicroSparkIndex(dateStr: string = getTodayDateStr()): number {
  let hash = 0;
  for (let i = 0; i < dateStr.length; i++) {
    hash = (hash * 31 + dateStr.charCodeAt(i)) >>> 0;
  }
  return hash % DAILY_MICRO_SPARKS.length;
}

export function loadDailySparkCompletedDates(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(DAILY_SPARK_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((d): d is string => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d));
  } catch {
    return [];
  }
}

export function markDailySparkCompletedToday(dateStr: string = getTodayDateStr()): string[] {
  const current = loadDailySparkCompletedDates();
  if (current.includes(dateStr)) return current;
  const next = Array.from(new Set([...current, dateStr])).slice(-90);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(DAILY_SPARK_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage write errors
    }
  }
  return next;
}

export function resetDailySparkHistory(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(DAILY_SPARK_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export interface IgnitionPromptItem {
  id: string;
  categoryLabel: string;
  prompt: string;
  hint: string;
  answer?: string;
}

const BUILTIN_IGNITION_PROMPTS: readonly IgnitionPromptItem[] = [
  {
    id: 'ign-cpp-1',
    categoryLabel: 'Đoán nhanh C++',
    prompt: 'Trong C++, vector<int> v = {2, 4, 6}; sau lệnh v.push_back(8); thì v.size() và v.back() có giá trị là bao nhiêu?',
    hint: 'push_back thêm phần tử vào cuối mảng động.',
    answer: 'v.size() = 4 và v.back() = 8.',
  },
  {
    id: 'ign-cpp-2',
    categoryLabel: 'Tư duy Độ phức tạp',
    prompt: 'Tìm kiếm nhị phân (Binary Search) trên mảng đã sắp xếp 1.000.000 phần tử cần tối đa khoảng bao nhiêu bước so sánh?',
    hint: 'Mỗi bước giảm một nửa không gian tìm kiếm: log2(1.000.000).',
    answer: 'Khoảng 20 bước (vì 2^20 = 1.048.576) — độ phức tạp O(log n).',
  },
  {
    id: 'ign-cpp-3',
    categoryLabel: 'Đoán nhanh C++',
    prompt: 'Phép chia nguyên `7 / 2` trong C++ trả về kết quả nào, và làm sao để ra `3.5`?',
    hint: 'Hai toán hạng kiểu int sẽ thực hiện chia lấy phần nguyên.',
    answer: '`7 / 2` cho kết quả `3`. Để ra `3.5`, ép kiểu một toán hạng sang double: `7.0 / 2` hoặc `(double)7 / 2`.',
  },
  {
    id: 'ign-cpp-4',
    categoryLabel: 'Cấu trúc Dữ liệu',
    prompt: 'Khi nào anh nên dùng `std::unordered_map` thay vì `std::map` trong C++?',
    hint: 'So sánh giữa bảng băm O(1) trung bình và cây đỏ-đen O(log n) có thứ tự.',
    answer: 'Dùng `unordered_map` khi cần tra cứu nhanh O(1) trung bình và không cần duyệt key theo thứ tự tăng dần.',
  },
  {
    id: 'ign-mind-1',
    categoryLabel: 'Định tâm 2 phút',
    prompt: 'Trong 2 phút này, hãy chọn đúng 1 đầu việc nhỏ nhất anh sẽ mở ra ngay sau khi đồng hồ dừng và viết gọn trong đầu bước đầu tiên của nó.',
    hint: 'Bước đầu tiên càng nhỏ (vd: mở đúng 1 file hoặc đọc 1 đề bài) thì càng dễ vào guồng.',
  },
];

/**
 * Automatically selects 1 zero-friction micro-prompt for the 2-minute Ignition
 * based on the user's real due flashcards, real priority tasks, or daily rotating micro-question.
 */
export function buildAutoIgnitionPrompts(params: {
  dueCards: Flashcard[];
  openTasks: StudyTask[];
  todayStr?: string;
}): IgnitionPromptItem[] {
  const todayStr = params.todayStr || getTodayDateStr();
  const list: IgnitionPromptItem[] = [];

  if (params.dueCards.length > 0) {
    const c = params.dueCards[0];
    list.push({
      id: `ign-card-${c.id}`,
      categoryLabel: 'Thẻ SM-2 đến hạn',
      prompt: c.front,
      hint: 'Thử tự nhớ lại câu trả lời trong 15 giây trước khi xem đáp án.',
      answer: c.back,
    });
  }

  if (params.openTasks.length > 0) {
    const t = params.openTasks[0];
    list.push({
      id: `ign-task-${t.id}`,
      categoryLabel: 'Việc siêu nhỏ hôm nay',
      prompt: `Chỉ làm đúng 2 phút đầu tiên cho: "${t.title}"`,
      hint: 'Không cần làm xong hết ngay — chỉ cần mở tài liệu hoặc viết dòng đầu tiên là thắng rồi.',
    });
  }

  const dayOffset = getDailyMicroSparkIndex(todayStr) % BUILTIN_IGNITION_PROMPTS.length;
  for (let i = 0; i < BUILTIN_IGNITION_PROMPTS.length; i++) {
    list.push(BUILTIN_IGNITION_PROMPTS[(dayOffset + i) % BUILTIN_IGNITION_PROMPTS.length]);
  }

  return list;
}

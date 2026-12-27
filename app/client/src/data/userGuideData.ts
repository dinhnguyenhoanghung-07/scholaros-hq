/**
 * ============================================================================
 * SCHOLAROS ULTRA — NGUỒN DỮ LIỆU CẨM NANG HƯỚNG DẪN TỰ CẬP NHẬT
 * ============================================================================
 * QUY ƯỚC BẢO TRÌ (BẮT BUỘC KHI NÂNG CẤP TÍNH NĂNG MỚI):
 * 1. Mỗi khi thêm hoặc nâng cấp tính năng trong ScholarOS, hãy bổ sung/cập nhật
 *    trực tiếp vào các mảng dữ liệu bên dưới (`GUIDE_CATEGORIES`, `GUIDE_AI_MATRIX`,
 *    `GUIDE_SHORTCUTS`, `GUIDE_FAQ`, `GUIDE_CHANGELOG`) và cập nhật `GUIDE_META`.
 * 2. Trang `Hướng dẫn` (`src/components/GuideView.tsx`) và bảng tìm nhanh `Ctrl+K`
 *    (`src/components/CommandPalette.tsx`) đọc trực tiếp từ file này nên sẽ TỰ ĐỘNG
 *    cập nhật giao diện, bộ lọc và tìm kiếm mà không cần chỉnh sửa bố cục thủ công.
 * 3. Luôn viết bằng tiếng Việt tự nhiên, ngắn gọn, bám sát dữ liệu thật của app.
 * ============================================================================
 */

import type { ActiveTab } from '../types';

export type GuideCategoryId =
  | 'start'
  | 'today'
  | 'subjects'
  | 'ai'
  | 'knowledge'
  | 'focus'
  | 'system';

export type GuideBadge = 'Mới' | 'Khuyên dùng' | 'AI' | 'Offline';

export type GuideIconName =
  | 'compass'
  | 'trees'
  | 'graduation'
  | 'sparkles'
  | 'book'
  | 'timer'
  | 'sliders';

export interface GuideMeta {
  version: string;
  lastUpdated: string;
  totalFeaturesLabel: string;
  tagline: string;
}

export interface GuideQuickStartStep {
  stepNumber: string;
  title: string;
  durationLabel: string;
  description: string;
  targetTab: ActiveTab;
  targetLabel: string;
}

export interface GuideItem {
  id: string;
  title: string;
  badge?: GuideBadge;
  summary: string;
  steps: string[];
  tip?: string;
  targetTab?: ActiveTab;
  targetLabel?: string;
  keywords: string[];
}

export interface GuideCategory {
  id: GuideCategoryId;
  order: number;
  title: string;
  shortTitle: string;
  iconName: GuideIconName;
  description: string;
  items: GuideItem[];
}

export interface GuideAiEntry {
  id: string;
  group: 'gemini4' | 'studio';
  name: string;
  tag: string;
  role: string;
  whenToUse: string;
  strength: string;
  targetTab: ActiveTab;
  targetLabel: string;
  keywords: string[];
}

export interface GuideShortcut {
  id: string;
  keys: string[];
  title: string;
  description: string;
  where: string;
  keywords: string[];
}

export interface GuideFaqItem {
  id: string;
  question: string;
  answer: string;
  keywords: string[];
}

export interface GuideChangelogEntry {
  id: string;
  version: string;
  date: string;
  title: string;
  highlights: string[];
}

export const GUIDE_META: GuideMeta = {
  version: 'ScholarOS Ultra',
  lastUpdated: '10/12/2026',
  totalFeaturesLabel: '7 nhóm tính năng · 15 không gian học · 100% dữ liệu thật',
  tagline:
    'Toàn bộ cách học, mẹo dùng mượt, chọn đúng AI Google Gemini 4 và phím tắt cần biết trong một trang gọn gàng.',
};

export const GUIDE_QUICK_START: GuideQuickStartStep[] = [
  {
    stepNumber: '01',
    title: 'Chọn tâm trạng & Khởi động 2 phút',
    durationLabel: '20 giây đầu',
    description:
      'Vào Hôm nay, chọn trạng thái Sung sức · Bình thường · Hơi mệt để nhịp học tự điều chỉnh nhẹ nhàng, rồi bấm Khởi động 2 phút siêu nhẹ để phá vỡ sức ì.',
    targetTab: 'today',
    targetLabel: 'Mở trang Hôm nay',
  },
  {
    stepNumber: '02',
    title: 'Học theo lộ trình hoặc Nhập PDF bằng AI',
    durationLabel: 'Bước học chính',
    description:
      'Vào Giáo trình, bám thẳng nút "Bước tiếp theo cần học ngay" trên từng giáo trình (TOEIC, C++, Web, Tự học) hoặc kéo thả PDF/Slide/Đề cương để AI tách bài + Thẻ nhớ + Quiz.',
    targetTab: 'subjects',
    targetLabel: 'Mở Giáo trình',
  },
  {
    stepNumber: '03',
    title: 'Bật Focus tự luân phiên & Ôn SM-2/Quiz',
    durationLabel: 'Chốt kiến thức',
    description:
      'Bật Focus Studio với chế độ tự luân phiên Học <-> Nghỉ (25<->5 hoặc 45<->10), nghe nhạc không lời rồi quay lại ôn Thẻ nhớ SM-2 và vá lỗ hổng trong Quiz.',
    targetTab: 'focus',
    targetLabel: 'Mở Focus Studio',
  },
];

export const GUIDE_CATEGORIES: GuideCategory[] = [
  {
    id: 'start',
    order: 1,
    title: 'Bắt đầu & Luồng học chuẩn mỗi ngày',
    shortTitle: 'Bắt đầu',
    iconName: 'compass',
    description:
      'Nắm rõ nguyên tắc dữ liệu thật và 3 quy trình học mẫu để dùng ScholarOS hiệu quả ngay từ ngày đầu.',
    items: [
      {
        id: 'start-philosophy',
        title: 'Triết lý ScholarOS: 100% dữ liệu thật & riêng tư trên máy bạn',
        badge: 'Offline',
        summary:
          'Mọi phút học, chuỗi ngày, bài học hoàn thành, Sổ tay, Thẻ nhớ SM-2 và Cây Tri Thức đều lưu trực tiếp trên trình duyệt của bạn (IndexedDB + localStorage), không có thành tựu ảo.',
        steps: [
          'Khi mới bắt đầu, số phút học và chuỗi ngày sẽ ở mức 0 thật — chỉ tăng khi bạn hoàn thành phiên Focus, hoàn thành bài học, làm Quiz hoặc ôn Thẻ SM-2.',
          'Bạn có thể học ngoại tuyến phần Sổ tay, Thẻ nhớ, Đề cương đã lưu và Đồng hồ Focus mà không cần kết nối mạng.',
          'Định kỳ vào Cài đặt tải bản sao lưu .scholaros.json về máy để giữ an toàn tuyệt đối khi đổi thiết bị.',
        ],
        tip: 'Nhấn Ctrl+K ở bất kỳ đâu để mở Bảng tìm nhanh, hoặc bấm thẳng 2 nút "Khoanh Hỏi Em (Alt+S)" và "Khoanh 3D (Alt+3)" ngay cạnh ô Tìm nhanh trên thanh đầu trang.',
        targetTab: 'today',
        targetLabel: 'Về trang Hôm nay',
        keywords: ['bat dau', 'tong quan', 'du lieu that', 'rieng tu', 'offline', 'indexeddb'],
      },
      {
        id: 'start-flow-daily',
        title: 'Quy trình 1: Học bài mới mỗi ngày gọn gàng không quá tải',
        badge: 'Khuyên dùng',
        summary:
          'Luồng học hằng ngày kết hợp Hôm nay -> Giáo trình -> Focus -> Hỏi Em giúp bạn duy trì nhịp đều mà không bị choáng ngợp.',
        steps: [
          'Mở Hôm nay, chọn tâm trạng hiện tại và bấm "Khởi động 2 phút siêu nhẹ" để vào guồng nhanh.',
          'Sang Giáo trình, bấm "Bước tiếp theo cần học ngay" của giáo trình ưu tiên để mở thẳng bài lý thuyết hoặc bài tập kế tiếp.',
          'Bật Focus Studio (25<->5 hoặc 45<->10) kèm nhạc tập trung; gặp đoạn khó thì mở Hỏi Em (chế độ Feynman hoặc Socratic) để hiểu tận gốc.',
          'Cuối phiên, lưu lại 3 ý chính vào Sổ tay hoặc tạo nhanh Thẻ nhớ SM-2 để ghi nhớ dài hạn.',
        ],
        tip: 'Những hôm quá bận hoặc mệt, chỉ cần bấm "Học 15 phút đổi nhịp cùng Em" ở trang Hôm nay là đủ giữ đà học.',
        targetTab: 'today',
        targetLabel: 'Bắt đầu hôm nay',
        keywords: ['quy trinh', 'hoc bai moi', 'luong hoc', 'hang ngay', 'thoi quen'],
      },
      {
        id: 'start-flow-import',
        title: 'Quy trình 2: Biến PDF / Đề cương thành trọn bộ bài học + lịch ôn',
        badge: 'AI',
        summary:
          'Dành cho slide trên lớp, ảnh chụp vở, file giáo trình Toán/Chuyên ngành hoặc tài liệu web cần chuyển nhanh thành bài tự học.',
        steps: [
          'Vào Giáo trình, bấm nút "Nhập PDF / Đề cương AI" (hoặc gõ "PDF" trong Ctrl+K).',
          'Kéo thả tối đa 6 file (PDF, DOCX, PPTX, Ảnh, TXT, MD), nhấn Ctrl+V dán nhiều ảnh chụp hoặc dán link web / Google Docs.',
          'Chọn gộp thành 1 bài hoặc Tự tách 2–5 chương, xem trước & chỉnh sửa nội dung Markdown/KaTeX rồi bấm Lưu.',
          'Hệ thống tự động sinh đủ Bài học + Thẻ nhớ SM-2 + Quiz ôn tập và tự xếp lịch ôn lặp lại +1 / +3 / +7 / +14 ngày trong Kế hoạch.',
        ],
        tip: 'Với môn MATH101 (Giải tích) và MATH201 (Toán rời rạc), hãy nhập trực tiếp đề cương/slide của giảng viên trên lớp để học bám sát đề thi nhất.',
        targetTab: 'subjects',
        targetLabel: 'Mở nhập tài liệu AI',
        keywords: ['nhap pdf', 'de cuong', 'slide', 'lich on 1 3 7 14', 'study pack', 'toan'],
      },
      {
        id: 'start-flow-exam',
        title: 'Quy trình 3: Ôn thi nước rút & Xóa lỗ hổng kiến thức',
        badge: 'Khuyên dùng',
        summary:
          'Tập trung đánh thẳng vào các phần hay sai và kiến thức sắp quên trước ngày thi thay vì đọc lại tràn lan từ đầu.',
        steps: [
          'Vào Kế hoạch -> xem kỳ thi đếm ngược và Top 3 ưu tiên để biết môn nào cần dồn lực trước.',
          'Ôn hết các thẻ đến hạn trong Thẻ nhớ SM-2 (đánh giá thật Quên / Khó / Tốt / Dễ để thuật toán tính lại khoảng cách ôn).',
          'Làm đề trong Quiz; mọi câu trả lời sai tự động gom vào "Sổ lỗi sai" để bạn luyện lại và nhờ Em phân tích nguyên nhân sai.',
          'Với môn C++ hoặc TOEIC, dùng Thi thử Contest 60p/90p hoặc Luyện nói chấm Phiếu Rubric thang 10 để kiểm chứng độ sẵn sàng.',
        ],
        tip: 'Mỗi lỗi sai đã hiểu rõ có thể chuyển thành Thẻ nhớ SM-2 chỉ với 1 chạm để không bao giờ vấp lại lần thứ hai.',
        targetTab: 'quiz',
        targetLabel: 'Mở Quiz & Sổ lỗi sai',
        keywords: ['on thi', 'xoa lo hong', 'so loi sai', 'sm-2', 'nuoc rut', 'kiem tra'],
      },
    ],
  },
  {
    id: 'today',
    order: 2,
    title: 'Hôm nay & Cây Tri Thức sống động',
    shortTitle: 'Hôm nay & Cây',
    iconName: 'trees',
    description:
      'Bảng điều khiển dịu mắt theo tâm trạng, Cây Sồi Cổ Thụ 6 mốc trưởng thành thật và Báo cáo Tuần Ultra.',
    items: [
      {
        id: 'today-mood-kickstart',
        title: 'Chọn tâm trạng, Khởi động 2 phút & Học 15 phút đổi nhịp',
        badge: 'Khuyên dùng',
        summary:
          'Giúp bạn bắt đầu học mà không áp lực, đồng thời giữ mạch học bền vững ngay cả trong những ngày ít năng lượng.',
        steps: [
          'Chọn 1 trong 3 trạng thái: Sung sức · Bình thường · Hơi mệt để lời khuyên và gợi ý việc học trong ngày tự điều chỉnh.',
          'Dùng "Khởi động 2 phút siêu nhẹ" khi đang ngại mở sách — chỉ 2 phút chạm vào 1 ý nhỏ là đủ kích hoạt đà tập trung.',
          'Bấm "Học 15 phút đổi nhịp cùng Em" khi muốn đổi không khí học nhẹ nhàng với 1 hoạt động ngắn.',
          'Khám phá thẻ "Mới mẻ hôm nay" để nạp thêm một góc nhìn hay mẹo học mới mỗi ngày.',
        ],
        tip: 'Nếu bận đột xuất 1 ngày trong tuần, bạn có sẵn "Lá chắn giữ nhịp (1 ngày/tuần)" giúp bảo vệ chuỗi học công bằng mà không gây nản chí.',
        targetTab: 'today',
        targetLabel: 'Mở trang Hôm nay',
        keywords: ['tam trang', 'sung suc', 'khoi dong 2 phut', '15 phut', 'moi me hom nay', 'la chan'],
      },
      {
        id: 'today-oak-tree',
        title: 'Cây Sồi Cổ Thụ 6 mốc trưởng thành thật & ✨ Ảnh 8K (AI)',
        badge: 'Mới',
        summary:
          'Cây Tri Thức lớn dần qua 6 mốc từ Hạt mầm đến Sồi Cổ Thụ dựa trên 100% điểm nỗ lực học thật của bạn.',
        steps: [
          'Hoàn thành bài học, phiên Focus, ôn Thẻ nhớ SM-2 hoặc giải bài C++ để cây tự động tích điểm và chuyển mốc sinh động.',
          'Bấm "Gọi cơn gió" để tương tác nhẹ làm tán lá lay động, hoặc đổi 4 khung ánh sáng: Bình minh · Ngày · Hoàng hôn · Đêm sao.',
          'Bấm nút "✨ Ảnh 8K (AI)" để Google Nano Banana 3 vẽ lại phiên bản nghệ thuật 8K đúng mốc trưởng thành hiện tại của cây — ảnh tự lưu bền vào trình duyệt.',
        ],
        tip: 'Mỗi lần cây lên mốc trưởng thành mới, hãy tạo thêm một bức Ảnh 8K (AI) làm dấu mốc kỷ niệm hành trình tự học của riêng bạn.',
        targetTab: 'today',
        targetLabel: 'Xem Cây Tri Thức',
        keywords: ['cay soi', 'cay tri thuc', '6 moc', 'goi con gio', 'anh 8k', 'nano banana', 'anh sang'],
      },
      {
        id: 'today-rhythm-milestones',
        title: 'Nhịp Tuần 7 Ngày & 8 Dấu Ấn Kiên Trì Thật',
        summary:
          'Theo dõi trực quan độ đều tay trong 7 ngày gần nhất và mở khóa 8 dấu ấn kiên trì gắn với thành quả học thực tế.',
        steps: [
          'Xem biểu đồ "Nhịp Tuần 7 Ngày" để biết ngày nào bạn học sâu nhất và ngày nào cần bù thêm một phiên ngắn.',
          'Theo dõi "8 Dấu Ấn Kiên Trì Thật" — mỗi dấu ấn chỉ sáng lên khi bạn thực sự đạt đủ mốc bài học, giờ Focus, thẻ ôn hoặc chuỗi ngày.',
        ],
        tip: 'Không cần học thật lâu trong 1 ngày rồi nghỉ cả tuần — giữ nhịp đều 25–45 phút mỗi ngày giúp Cây Tri Thức và trí nhớ dài hạn bền hơn hẳn.',
        targetTab: 'today',
        targetLabel: 'Xem Nhịp Tuần',
        keywords: ['nhip tuan', '7 ngay', '8 dau an', 'kien tri', 'chuoi ngay', 'streak'],
      },
      {
        id: 'today-weekly-report',
        title: 'Báo cáo Tuần Ultra (Xuất .md / In PDF / Lưu Sổ tay)',
        badge: 'Mới',
        summary:
          'Tổng kết toàn bộ thời lượng tập trung, bài học hoàn thành, tiến độ môn và góc nhìn rút kinh nghiệm cuối tuần chỉ trong 1 nút bấm.',
        steps: [
          'Mở "Báo cáo Tuần Ultra" ngay từ trang Hôm nay (hoặc trong Kế hoạch).',
          'Xem lại tổng quan giờ học thật, số phiên Focus, số thẻ SM-2 đã ôn và điểm nhấn trong tuần.',
          'Chọn Xuất file Markdown (.md), In / Lưu thành PDF gọn đẹp hoặc Lưu thẳng vào Sổ tay Tri thức để lưu trữ lâu dài.',
        ],
        tip: 'Dành 5 phút tối Chủ nhật xem Báo cáo Tuần Ultra rồi lưu vào Sổ tay sẽ giúp bạn thấy rõ mình đã tiến bộ bao nhiêu sau mỗi tháng.',
        targetTab: 'today',
        targetLabel: 'Mở Báo cáo Tuần',
        keywords: ['bao cao tuan', 'weekly review', 'xuat md', 'in pdf', 'luu so tay'],
      },
    ],
  },
  {
    id: 'subjects',
    order: 3,
    title: 'Giáo trình, Lộ trình Mục tiêu & Phòng luyện C++ 70 bài',
    shortTitle: 'Giáo trình & C++',
    iconName: 'graduation',
    description:
      'Theo dõi tiến độ mục tiêu từng môn, nhập PDF/Đề cương bằng AI Pro và luyện 45+ bài C++ chấm g++ thật.',
    items: [
      {
        id: 'subjects-roadmap',
        title: 'Thanh Mục tiêu cuối cùng & "🎯 Bước tiếp theo cần học ngay"',
        badge: 'Khuyên dùng',
        summary:
          'Mỗi giáo trình đều có thanh đo tiến độ thật hướng tới đích cuối cùng và nút chỉ thẳng bài học tiếp theo để không tốn thời gian nghĩ hôm nay học gì.',
        steps: [
          'Các môn đã có lộ trình tích hợp sẵn V2: ENG101 TOEIC 0->800+ (4 chặng · 12 bài + 4 bài Kiểm tra qua Chặng = 111 câu trắc nghiệm), CS101 C++ V2 (12 bài từ Nền tảng -> Hash unordered_map -> Quay lui & DP · 38 quiz bẫy + 36 bài code + 55 bài Arena; OOP tách sang CS102), WEB202 (8 bài) và SELF01 Phương pháp tự học (5 bài).',
          'Mỗi bài học giờ vừa có Kiểm tra nhanh tự chấm (Rubric 10 + nút 1 chạm Lưu câu sai vào Sổ lỗi sai & tạo Thẻ SM-2) vừa có Bài tập Code g++ -O2.',
          'Bấm trực tiếp nút "🎯 Bước tiếp theo cần học ngay" trên thẻ môn để nhảy thẳng tới đúng bài kế tiếp chưa hoàn thành.',
        ],
        tip: 'Khi bạn đánh dấu hoàn thành bài học hoặc giải AC bài C++, phần trăm mục tiêu, độ sẵn sàng thi và Bản đồ nhiệt 365 ngày tự đồng bộ ngay lập tức.',
        targetTab: 'subjects',
        targetLabel: 'Mở Giáo trình',
        keywords: ['giao trinh', 'mon hoc', 'lo trinh', 'muc tieu', 'toeic', 'eng101', 'cs101', 'web202', 'self01', 'math101', 'math201'],
      },
      {
        id: 'skills-hub-overview',
        title: 'Phát triển toàn diện (Kỹ năng & Kiến thức nền tảng)',
        badge: 'Mới',
        summary:
          'Không gian rèn toàn diện gồm 2 Phần: Phát triển Kỹ năng (tư duy phản biện, thuyết phục, Dopamine/Endorphin, Prompt AI, kỷ luật, nấu ăn, sức khỏe, tài chính) & Phát triển Kiến thức nền tảng (kinh tế, thuế VN, lịch sử, triết học, tâm lý học, xác suất) cùng Mục tiêu cá nhân.',
        steps: [
          'Mở mục "Phát triển toàn diện" ngay dưới Giáo trình trên thanh điều hướng trái (hoặc menu Thêm / Ctrl+K).',
          'Chọn 1 cụm trong 2 Phần, học qua 4 bước (Khai mở -> Mô hình -> Quiz tình huống bẫy -> Thử thách 7 ngày) hoặc theo dõi Mục tiêu cá nhân.',
          'Bấm "Hỏi Em soi bẫy / đóng vai", đẩy thẻ trọng tâm trực tiếp sang SM-2 (không lẫn Sổ lỗi sai) hoặc bấm Focus 25p.',
        ],
        tip: 'Mỗi tuần chọn 1 chủ đề & 1 Thử thách 7 ngày để không bị ngợp, giữ song song 2 mục tiêu chính là C++ và TOEIC.',
        targetTab: 'skills',
        targetLabel: 'Mở Phát triển toàn diện',
        keywords: ['phat trien toan dien', 'phat trien ky nang', 'kien thuc nen tang', 'triet hoc', 'kinh te', 'thue', 'lich su', 'tam ly', 'tu duy phan bien'],
      },
      {
        id: 'subjects-pdf-importer',
        title: 'Nhập PDF / Đề cương AI Pro (Đa tệp, Ctrl+V ảnh, Tách chương)',
        badge: 'AI',
        summary:
          'Chuyển đổi nhanh tài liệu trên lớp thành bộ bài học Markdown/KaTeX đầy đủ kèm Thẻ nhớ SM-2, Quiz và lịch ôn ngắt quãng.',
        steps: [
          'Kéo thả tối đa 6 file cùng lúc (PDF, DOCX, PPTX, Ảnh, TXT, MD), nhấn Ctrl+V dán nhiều ảnh chụp bảng/slide, hoặc dán link web / Google Docs.',
          'Chọn chế độ đóng gói: "Gộp thành 1 bài" cho chủ đề ngắn hoặc "Tự tách 2–5 chương" cho đề cương dài.',
          'Xem trước bản nháp AI sinh ra, chỉnh sửa tiêu đề/nội dung nếu cần rồi bấm Lưu để thêm thẳng vào giáo trình kèm lịch ôn +1/+3/+7/+14 ngày.',
        ],
        tip: 'Có thể vừa tải 1 file PDF slide vừa dán thêm 2 ảnh chụp ví dụ trên bảng bằng Ctrl+V trong cùng một lần nhập để AI tổng hợp trọn vẹn hơn.',
        targetTab: 'subjects',
        targetLabel: 'Mở Nhập PDF AI',
        keywords: ['nhap pdf', 'docx', 'pptx', 'ctrl+v', 'google docs', 'tach chuong', 'de cuong'],
      },
      {
        id: 'subjects-cpp-arena',
        title: 'Phòng luyện C++ 70 bài (Chấm g++ -O2 thật, 11 chặng V2)',
        badge: 'Mới',
        summary:
          'Môi trường luyện thuật toán C++ chuyên sâu với 70 bài thực chiến theo 11 chặng (bao gồm Chặng 8b Hash Table & Chặng 9a/9b Quay lui, Memo, Bottom-up DP) trên trình biên dịch g++ -O2.',
        steps: [
          'Vào môn CS101 -> chuyển sang tab "Phòng luyện C++" để chọn bài từ Chặng 1 đến Chặng 9b.',
          'Viết code trong trình soạn có tô màu cú pháp, nhấn Ctrl+Enter để biên dịch & chấm bộ test thật ngay tức thì.',
          'Dùng "Custom Input" để tự nhập bộ test riêng, bật "Code Trace" xem mô phỏng dòng chạy biến, hoặc bấm "AI Sinh bài mới" để luyện thêm bài cùng chủ đề.',
        ],
        tip: 'Bạn có thể tìm thẳng tên bài C++ (ví dụ: Kadane, unordered_map, Balo 0/1, số nguyên tố) từ bảng Ctrl+K để mở ngay vào trình chấm.',
        targetTab: 'subjects',
        targetLabel: 'Vào Phòng luyện C++',
        keywords: ['c++', 'cpp', 'g++', '55 bai', 'hash', 'dp', 'quay lui', 'custom input', 'code trace', 'ctrl+enter'],
      },
      {
        id: 'subjects-cpp-contest',
        title: '🏆 Thi thử Contest 60p/90p, Diff lịch sử & Nhờ Em soi code',
        badge: 'Mới',
        summary:
          'Rèn tâm lý phòng thi lập trình thực tế, so sánh sự thay đổi giữa các lần nộp bài và sửa lỗi logic nhanh với gia sư AI.',
        steps: [
          'Trong Phòng luyện C++, bấm "🏆 Thi thử Contest" và chọn gói 60 phút hoặc 90 phút để làm bộ đề tổng hợp có đồng hồ đếm ngược.',
          'Mở "Lịch sử nộp & so sánh Diff" để đối chiếu từng dòng thay đổi giữa lần nộp WA/TLE trước với bản AC sau.',
          'Khi bị kẹt test ẩn, bấm "Nhờ Em soi code" để phân tích lỗi biên/độ phức tạp, rồi bấm "Lưu Sổ lỗi sai" để ghi nhớ mẫu bẫy thường gặp.',
        ],
        tip: 'Hãy ưu tiên nhờ Em gợi ý ý tưởng trước khi xem lời giải đầy đủ — cách đó giúp kỹ năng tư duy thuật toán lên nhanh gấp đôi.',
        targetTab: 'subjects',
        targetLabel: 'Mở Thi thử C++',
        keywords: ['contest', 'thi thu', '60p', '90p', 'diff', 'lich su nop', 'soi code', 'so loi sai'],
      },
    ],
  },
  {
    id: 'ai',
    order: 4,
    title: 'Hệ sinh thái AI Google (Gemini 4 & Studio Đa phương tiện)',
    shortTitle: 'AI & Studio',
    iconName: 'sparkles',
    description:
      'Làm chủ 3 model Google Gemini 4, gia sư Hỏi Em, 3 Studio Ảnh/Video/Nhạc, Nghiên cứu sâu và Luyện nói chấm Rubric.',
    items: [
      {
        id: 'ai-gemini4-selector',
        title: 'Chọn đúng model Google Gemini (Auto ✨ · Helium · Neon · Carbon)',
        badge: 'AI',
        summary:
          'ScholarOS dùng trọn bộ hệ sinh thái Google Gemini 4 cho phép bạn chọn tốc độ hoặc độ sâu suy luận phù hợp từng câu hỏi.',
        steps: [
          'Auto ✨ (Khuyên dùng): Tự phân tích câu hỏi để chọn Helium cho câu ngắn, Neon cho học hằng ngày và Carbon cho bài khó.',
          'Gemini Helium ⚡ (Nhanh nhất · thay thế Hydrogen): Hỏi định nghĩa nhanh, dịch tiếng Anh, tóm tắt gọn và kiểm tra ý ngắn siêu tốc, tiết kiệm token.',
          'Gemini 4 Neon ⚖️ (Cân bằng): Học theo Feynman/Socratic, giải thích bài giảng, viết & sửa code hằng ngày mượt mà.',
          'Gemini 4 Carbon 🧠 (Suy luận sâu nhất): Giải Toán khó, chứng minh chặt chẽ, debug C++ phức tạp và phân tích ảnh đề thi.',
        ],
        tip: 'Xem bảng so sánh chi tiết ngay bên dưới trang Hướng dẫn này để chọn model tối ưu chỉ trong 3 giây.',
        targetTab: 'tutor',
        targetLabel: 'Mở Hỏi Em',
        keywords: ['gemini 4', 'auto', 'helium', 'hydrogen', 'neon', 'carbon', 'model', 'ai google'],
      },
      {
        id: 'ai-tutor-modes',
        title: 'Hỏi Em: 4 chế độ gia sư, Tra cứu web 🌐 & Dán ảnh Ctrl+V',
        badge: 'Khuyên dùng',
        summary:
          'Không gian trò chuyện học tập đa luồng theo môn học, hiểu ngữ cảnh bài đang mở và hỗ trợ cả văn bản, hình ảnh, tệp lẫn giọng nói.',
        steps: [
          'Chọn 1 trong 4 chế độ gia sư: Feynman (giải dễ hiểu bằng ví dụ đời thường), Socratic (gợi mở từng bước), Soi & sửa code C++, hoặc Luyện thi ngắn gọn.',
          'Bật "Tra cứu web 🌐" khi cần thông tin cập nhật kèm danh sách nguồn trích dẫn minh bạch.',
          'Nhấn Ctrl+V để dán thẳng ảnh chụp màn hình đề bài, đính kèm file PDF/code hoặc bấm micro để hỏi bằng giọng nói.',
          'Với mỗi câu trả lời hay, bấm 1 chạm để lưu sang Sổ tay hoặc chuyển thành Thẻ nhớ SM-2.',
        ],
        tip: 'Mọi tin nhắn, ảnh Ctrl+V và ảnh/video/nhạc AI trong Hỏi Em được lưu bền tự động vào IndexedDB (không mất khi F5/thoát tab). Khi học, nên mở link web trực tiếp ở tab riêng thay vì khung Preview nhỏ của AI Studio để trình duyệt không cô lập bộ nhớ.',
        targetTab: 'tutor',
        targetLabel: 'Trò chuyện cùng Em',
        keywords: ['hoi em', 'feynman', 'socratic', 'tra cuu web', 'ctrl+v', 'dan anh', 'giong noi'],
      },
      {
        id: 'ai-studio-image',
        title: 'Studio Ảnh & Sơ đồ: Google Nano Banana 3 (8K, RGBA, SVG sửa chữ)',
        badge: 'Mới',
        summary:
          'Tạo hình minh họa bài học, sơ đồ tư duy trực quan ngay trong dòng chat Hỏi Em và tự động lưu bản sao sang Thư viện.',
        steps: [
          'Ngay trong Hỏi Em, mở Studio Ảnh để chọn độ phân giải 1K / 2K / 4K / 8K, chế độ PNG nền trong suốt RGBA hoặc Sơ đồ Vector SVG có thể sửa chữ trực tiếp.',
          'Tùy chọn bảng màu Hex theo phong cách riêng hoặc nhấn Ctrl+V dán ảnh mẫu để AI bám sát bố cục mong muốn.',
          'Ảnh sinh ra hiển thị đúng thứ tự trong luồng chat; nếu muốn tinh chỉnh thêm, bấm "Chưa ưng · Góp ý sửa ảnh ✨" để chỉnh nối tiếp.',
        ],
        tip: 'Dạng Sơ đồ Vector SVG cực kỳ hữu ích khi làm slide hoặc sơ đồ thuật toán vì phóng to không vỡ nét và sửa trực tiếp được từng nhãn chữ.',
        targetTab: 'tutor',
        targetLabel: 'Mở Studio Ảnh',
        keywords: ['nano banana 3', 'anh 8k', 'rgba', 'svg', 'sua chu truc tiep', 'hex', 'gop y sua anh'],
      },
      {
        id: 'ai-math-3d-genie4',
        title: 'AI 3D cho Toán học: Gemini 4 Hình Học 3D & Google Genie 4 Lab',
        badge: 'Mới',
        summary:
          'Dựng hình không gian Oxyz xoay 360°, nét đứt khuất, thiết diện cắt và đồ thị mặt cong z = f(x, y) siêu tiết kiệm, kèm Phòng thử nghiệm thế giới 3D Google Genie 4.',
        steps: [
          'Bấm mục "Không gian 3D" ở thanh điều hướng trái (nhóm Nhịp học & Hệ thống), hoặc mở từ Hỏi Em, Giáo trình và Sổ tay Tri thức.',
          'Gặp đề Toán dài? Mở "Khoanh vùng 3D" (Alt+3 / nút trong Không gian 3D hoặc Không gian Khoanh vùng / dán Ctrl+V) để Gemini 4 Vision đọc thẳng ảnh đề và dựng hình 3D xoay 360°.',
          'Bố cục chia đôi thoáng mắt: bên trái là khung 3D tương tác lớn (kéo xoay 360°, Xuyên thấu, thanh trượt mặt cắt z = t, Chụp góc 3D hỏi Em); bên phải gồm khung Dựng hình, 6 mẫu Toán 3D mở nhanh và thẻ Công thức trọng tâm KaTeX.',
          'Ở tab Google Genie 4 (Paid Tier): bước vào thế giới 3D thời gian thực bằng WASD với hộp cảnh báo cước (~$0.10/giây), tự ngắt an toàn (20–90s) và tự ngắt ngay khi rời tab.',
        ],
        tip: 'Với hình học không gian hay mặt cầu Oxyz, hãy dùng tab Hình Học 3D (Gemini 4) vì giữ đúng tọa độ đỉnh, nét đứt chống chồng nhãn và chỉ tốn dưới $0.01/hình.',
        targetTab: 'studio3d',
        targetLabel: 'Mở Không gian 3D',
        keywords: ['3d', 'toan 3d', 'genie 4', 'hinh hoc khong gian', 'oxyz', 'thiet dien', 'paraboloid', 'xuyen thau'],
      },
      {
        id: 'ai-region-capture',
        title: 'Không gian Khoanh vùng (Alt+S) & Khoanh vùng 3D (Alt+3)',
        badge: 'Mới',
        summary:
          'Tách gọn thành một Không gian Khoanh vùng riêng trên thanh bên (giúp thanh đầu trang thoáng đẹp) và lưu lại kho ảnh đã khoanh để tái sử dụng bất kỳ lúc nào.',
        steps: [
          'Mở mục "Tìm nhanh (Ctrl+K)" ngay thanh đầu trang -> bấm trực tiếp 1 trong 2 nút "Khoanh vùng Hỏi Em (Alt+S)" hoặc "Khoanh vùng 3D (Alt+3)" ngay dưới ô tìm kiếm (hoặc gõ từ khóa "khoanh" và nhấn Enter).',
          'Ngoài ra vẫn có thể mở mục "Khoanh vùng" trên thanh điều hướng trái hoặc nhấn thẳng Alt+S / Alt+3 ở bất kỳ trang nào.',
          'Nếu chọn Hỏi Em: ảnh và chữ/LaTeX gắn sẵn vào ô chờ câu hỏi; nếu chọn Khoanh vùng 3D: Gemini 4 Vision tự đọc ảnh đề và dựng mô hình 3D xoay 360°.',
        ],
        tip: 'Toàn bộ các lần khoanh được lưu vào Kho vùng khoanh (IndexedDB) trong Không gian Khoanh vùng để anh gửi lại sang Hỏi Em hoặc Khoanh vùng 3D chỉ với 1 chạm.',
        targetTab: 'capture',
        targetLabel: 'Mở Không gian Khoanh vùng',
        keywords: ['khoanh vung', 'khoanh vung 3d', 'alt+s', 'alt+3', 'cat anh', 'khong gian khoanh vung'],
      },
      {
        id: 'ai-studio-video-music',
        title: 'Studio Video (Gemini Omni 1.2 Flash) & Nhạc học tập (Google Lyria 4)',
        badge: 'Mới',
        summary:
          'Biến khái niệm trừu tượng thành clip trực quan ngắn và tự sáng tác nhạc không lời tập trung đồng bộ sang Focus Studio.',
        steps: [
          'Video AI (Gemini Omni 1.2 Flash): Chọn thời lượng 5s / 8s / 10s, tỷ lệ 16:9 hoặc 9:16, độ phân giải 360p / 720p / 1080p với hiển thị ước tính chi phí minh bạch trước khi tạo và hỗ trợ sửa nối tiếp.',
          'Nhạc học tập (Google Lyria 4): Mô tả không khí mong muốn (Lo-Fi thư viện, mưa nhẹ piano, synth tập trung...) để sinh nhạc 48kHz không lời độc quyền (tự dự phòng Lyria 3.5 nếu cần).',
          'Mọi video và bản nhạc tạo ra đều xuất hiện đúng thứ tự chat, tự lưu sang Thư viện và nhạc Lyria 4 đồng bộ thẳng sang trình phát của Focus Studio.',
        ],
        tip: 'Khi mới thử ý tưởng video, hãy tạo ở mức 5s · 360p hoặc 720p để xem bố cục nhanh rồi mới nâng lên bản sắc nét.',
        targetTab: 'tutor',
        targetLabel: 'Mở Studio Video & Nhạc',
        keywords: ['omni 1.2', 'video ai', 'lyria 4', 'lyria 3.5', 'nhac hoc tap', '16:9', '1080p', 'lo-fi'],
      },
      {
        id: 'ai-deep-research',
        title: 'Nghiên cứu sâu (Gemini Deep Research) -> Thẻ SM-2 & Quiz 1 chạm',
        badge: 'AI',
        summary:
          'Tác nhân tra cứu đa nguồn chuyên sâu giúp tổng hợp báo cáo học thuật có cấu trúc chặt chẽ và trích dẫn rõ ràng.',
        steps: [
          'Vào tab "Nghiên cứu sâu", nhập câu hỏi học thuật hoặc đề tài tiểu luận cần đào sâu.',
          'Theo dõi tác nhân tổng hợp từ nhiều nguồn để tạo báo cáo đầy đủ phần mở đầu, phân tích, so sánh và nguồn tham khảo.',
          'Bấm lưu báo cáo sang Sổ tay Tri thức, hoặc bấm nút "⚡ Tạo Thẻ nhớ SM-2 & Quiz từ báo cáo" để biến ngay kiến thức mới thành bài ôn luyện.',
        ],
        tip: 'Rất phù hợp khi cần chuẩn bị nhanh tài liệu thuyết trình, tổng hợp chương mới hoặc so sánh hai thuật toán/công nghệ.',
        targetTab: 'research',
        targetLabel: 'Mở Nghiên cứu sâu',
        keywords: ['nghien cuu sau', 'deep research', 'bao cao', 'tao the nho', 'quiz tu bao cao'],
      },
      {
        id: 'ai-voice-coach',
        title: 'Luyện nói & Vấn đáp: 4 kịch bản & 🎓 Phiếu Rubric thang 10',
        badge: 'Mới',
        summary:
          'Luyện phản xạ nói tiếng Anh và bảo vệ đồ án trực tiếp bằng micro, nghe lại bản ghi âm và nhận chấm điểm chi tiết từng tiêu chí.',
        steps: [
          'Chọn 1 trong 4 kịch bản: TOEIC Speaking, Bảo vệ đồ án, Feynman nói lại bài, hoặc Hỏi rảnh tay.',
          'Bấm ghi âm để trả lời, nghe lại giọng của chính mình và xem nhận xét phát âm, ngữ pháp, cách diễn đạt tự nhiên hơn.',
          'Sau khi nói xong nhiều lượt, bấm chấm "🎓 Phiếu Rubric thang 10" để nhận điểm tổng hợp và nhận xét như hội đồng chấm thi.',
          'Với từng lỗi diễn đạt cần nhớ, bấm 1 chạm để lưu ngay thành Thẻ nhớ SM-2.',
        ],
        tip: 'Dùng kịch bản "Feynman nói lại bài" sau khi học xong một chương lý thuyết là cách kiểm tra độ hiểu bài trung thực nhất.',
        targetTab: 'voice',
        targetLabel: 'Mở Luyện nói & Vấn đáp',
        keywords: ['luyen noi', 'van dap', 'toeic speaking', 'bao ve do an', 'rubric', 'thang 10', 'ghi am'],
      },
    ],
  },
  {
    id: 'knowledge',
    order: 5,
    title: 'Kiến thức, Ôn luyện & Google Workspace',
    shortTitle: 'Kiến thức & Ôn',
    iconName: 'book',
    description:
      'Quản lý Sổ tay Markdown/KaTeX, chép lời bài giảng âm thanh, Thư viện đa phương tiện, 15 công cụ Google, SM-2 và Quiz.',
    items: [
      {
        id: 'knowledge-notes-transcribe',
        title: 'Sổ tay Tri thức & Chép lời bài giảng 🎙️ bằng AI',
        badge: 'AI',
        summary:
          'Không gian ghi chép học thuật hỗ trợ Markdown, công thức Toán KaTeX, sơ đồ tư duy, bảng trắng và chuyển file ghi âm bài giảng thành ghi chú.',
        steps: [
          'Tạo ghi chú mới theo lĩnh vực, chèn công thức Toán bằng cú pháp LaTeX ($...$ hoặc $$...$$) và gắn thẻ tag dễ lọc.',
          'Bấm "Chép lời bài giảng 🎙️" để tải file âm thanh (.mp3, .wav, .m4a, .ogg, .webm) hoặc ghi âm trực tiếp ngay trên lớp.',
          'AI tự động chép lời, tóm tắt các ý trọng tâm theo cấu trúc Markdown và gợi ý Thẻ nhớ SM-2 từ chính bài giảng đó.',
        ],
        tip: 'Bạn có thể dùng chế độ Đọc lại tăng dần (Incremental Reading) và ghim các ghi chú quan trọng nhất lên đầu danh sách.',
        targetTab: 'notes',
        targetLabel: 'Mở Sổ tay Tri thức',
        keywords: ['so tay', 'markdown', 'katex', 'chep loi bai giang', 'mp3', 'wav', 'ghi am', 'mindmap'],
      },
      {
        id: 'knowledge-library',
        title: 'Thư viện & Đọc tách đôi + Kho Ảnh / Video / Nhạc AI',
        summary:
          'Lưu trữ sách, PDF, video bài giảng để đọc song song cùng ghi chú, đồng thời quản lý tập trung toàn bộ Ảnh, Video và Nhạc AI bạn đã tạo.',
        steps: [
          'Thêm tài liệu đang học (sách, PDF, video, tài liệu web) kèm tiến độ trang/chương để theo dõi không bị đứt mạch.',
          'Mở chế độ Đọc tách đôi để vừa đọc tài liệu bên trái vừa ghi chú hoặc hỏi Em bên phải.',
          'Chuyển sang khu vực Kho Đa phương tiện AI để xem lại, tải xuống hoặc phát lại Ảnh Nano Banana 3, Video Omni 1.2 và Nhạc Lyria 4.',
        ],
        tip: 'Mọi tài nguyên đa phương tiện sinh trong Hỏi Em đều tự động lưu sang Thư viện nên bạn không lo bị trôi mất sau nhiều cuộc trò chuyện.',
        targetTab: 'library',
        targetLabel: 'Mở Thư viện',
        keywords: ['thu vien', 'doc tach doi', 'kho anh', 'video', 'nhac ai', 'pdf', 'sach'],
      },
      {
        id: 'knowledge-google-hub',
        title: 'Google & Notebook: 15 công cụ Google & Nhúng Doc/Sheet trực tiếp',
        badge: 'Khuyên dùng',
        summary:
          'Kết nối gọn hệ sinh thái học tập Google vào một chỗ: giải thích rõ mục đích từng công cụ, xem trực tiếp tài liệu và xuất lịch học.',
        steps: [
          'Khám phá danh mục 15 công cụ Google (NotebookLM, Google Docs, Sheets, Slides, Drive, Gemini App & Gems, Scholar, Keep...) kèm hướng dẫn dùng đúng việc.',
          'Dán đường dẫn Google Docs / Google Sheets để nhúng xem trực tiếp ngay bên trong ScholarOS mà không cần chuyển tab liên tục.',
          'Dùng nút xuất file .csv (mở nhanh trong Google Sheets) hoặc xuất lịch .ics để đưa lịch thi & lịch ôn vào Google Calendar.',
        ],
        tip: 'Kết hợp Sổ tay ScholarOS với NotebookLM bằng cách xuất báo cáo hoặc ghi chú .md để nghe tổng quan âm thanh khi di chuyển.',
        targetTab: 'google',
        targetLabel: 'Mở Google & Notebook',
        keywords: ['google', 'notebooklm', 'docs', 'sheets', 'gems', '15 cong cu', 'csv', 'ics'],
      },
      {
        id: 'knowledge-sm2-quiz',
        title: 'Thẻ nhớ SM-2 khoa học & Quiz kèm Sổ lỗi sai',
        badge: 'Offline',
        summary:
          'Kết hợp lặp lại ngắt quãng SM-2 chống quên với bài kiểm tra trắc nghiệm/điền khuyết/đọc kết quả code để kiểm chứng trí nhớ chủ động.',
        steps: [
          'Vào Thẻ nhớ SM-2, mở bộ thẻ có thẻ đến hạn (mặc định bật Khóa trần chống quá tải ≤ 15 thẻ mới & ≤ 90 thẻ ôn/ngày, ưu tiên #so-loi-sai).',
          'Thuật toán SM-2 tự tính chính xác ngày ôn kế tiếp — thẻ dễ sẽ giãn xa, thẻ hay quên sẽ quay lại sớm.',
          'Sang tab Quiz để bấm "Quiz 10 câu C++ V2" / "Quiz 10 câu TOEIC 0→800+" từ giáo trình hoặc vào Phòng Thi thử 50 câu chuẩn môn CS101 / ENG101; mọi câu sai tự lưu vào Sổ lỗi sai.',
        ],
        tip: 'Thẻ ngoại ngữ hỗ trợ hiển thị phiên âm IPA và phát âm chuẩn giúp bạn vừa nhớ nghĩa vừa nhớ cách đọc.',
        targetTab: 'flashcards',
        targetLabel: 'Mở Thẻ nhớ SM-2',
        keywords: ['the nho', 'flashcard', 'sm-2', 'lap lai ngat quang', 'quiz', 'so loi sai', 'ipa'],
      },
    ],
  },
  {
    id: 'focus',
    order: 6,
    title: 'Focus Studio, Bảng dưới học tập & Kế hoạch',
    shortTitle: 'Focus & Kế hoạch',
    iconName: 'timer',
    description:
      'Học sâu tự luân phiên Học <-> Nghỉ, Bảng dưới học tập đồng hành mọi trang và Kế hoạch kèm Bản đồ nhiệt 365 ngày.',
    items: [
      {
        id: 'focus-studio-ultra',
        title: 'Focus Studio Ultra: Tự luân phiên Học <-> Nghỉ, Tiếng tích-tắc & Chuông báo',
        badge: 'Mới',
        summary:
          'Phòng tập trung toàn diện hỗ trợ cả đếm ngược Pomodoro lẫn Flow đếm xuôi, tự chuyển pha Học/Nghỉ và âm thanh tập trung dịu tai.',
        steps: [
          'Chọn nhanh khung 15p / 25p / 45p / 50p / Tùy chỉnh hoặc chế độ Flow Đếm xuôi khi đang vào mạch sâu không muốn bị cắt ngang.',
          'Bật "Tự động luân phiên Học <-> Nghỉ" với 3 nhịp chuẩn (25<->5, 45<->10, 50<->10) để đồng hồ tự dẫn dắt trọn chu kỳ.',
          'Tùy chọn 3 kiểu tiếng tích-tắc êm dịu (tự động dừng khi sang giờ nghỉ), 3 kiểu chuông báo hết giờ và phát nhạc nền Lo-Fi / Google Lyria 4.',
          'Bấm "Zen Toàn màn hình" để ẩn toàn bộ thanh bên, chỉ giữ đồng hồ và 1 mục tiêu duy nhất.',
        ],
        tip: 'Mỗi phiên hoàn thành tự động ghi nhận số phút thật vào Hôm nay, Cây Tri Thức và Bản đồ nhiệt 365 ngày.',
        targetTab: 'focus',
        targetLabel: 'Mở Focus Studio',
        keywords: ['focus', 'pomodoro', 'tu luan phien', '25 5', '45 10', '50 10', 'tich tac', 'chuong bao', 'zen', 'flow'],
      },
      {
        id: 'focus-study-dock',
        title: 'Bảng dưới học tập (GlobalStudyDock) đồng hành ở mọi trang',
        badge: 'Khuyên dùng',
        summary:
          'Thanh tiện ích nhỏ gọn luôn sẵn sàng ở cạnh dưới màn hình dù bạn đang đọc tài liệu, code C++ hay làm Quiz.',
        steps: [
          'Theo dõi trực tiếp đồng hồ Focus đang chạy và bấm Tạm dừng / Tiếp tục ngay mà không cần quay lại tab Focus.',
          'Mở nhanh "Nháp nhanh" để ghi lại ý chợt nảy ra (và lưu thành Sổ tay khi cần), hoặc mở "Thở 4-4-4" để hạ căng thẳng trong 1 phút.',
          'Bấm nút thu gọn bất cứ lúc nào khi muốn tối đa diện tích màn hình làm việc.',
        ],
        tip: 'Rất tiện khi vừa chạy Focus vừa code trong Phòng luyện C++ hoặc đọc bài ở Thư viện mà vẫn thấy rõ thời gian còn lại.',
        targetTab: 'focus',
        targetLabel: 'Thử chạy Focus ngay',
        keywords: ['bang duoi', 'globalstudydock', 'nhap nhanh', 'tho 4-4-4', 'thu gon', 'dong hanh'],
      },
      {
        id: 'focus-planner',
        title: 'Kế hoạch: Lịch ôn +1/+3/+7/+14, Kỳ thi đếm ngược & Bản đồ nhiệt 365 ngày',
        summary:
          'Quản lý đầu việc ưu tiên, theo dõi ngày thi cận kề, tự nhận lịch ôn từ tài liệu AI và nhìn rõ bức tranh nỗ lực suốt cả năm.',
        steps: [
          'Tạo nhiệm vụ theo môn/ưu tiên và theo dõi khung "Top 3 ưu tiên" để biết chắc 3 việc quan trọng nhất cần xong trước.',
          'Các bài học bạn nhập bằng AI Pro sẽ tự động tạo lịch ôn ngắt quãng +1 / +3 / +7 / +14 ngày trong Kế hoạch.',
          'Mở khu vực "Lịch thi & Đếm ngược" để cập nhật ngày thi, kiểm tra độ sẵn sàng và dùng "Bản đồ nhiệt 365 ngày" + "Tính GPA" để cân đối học kỳ.',
        ],
        tip: 'Bạn có thể mở thẳng Bản đồ nhiệt 365, Lịch thi hoặc Tính GPA từ bảng lệnh Ctrl+K bằng cách gõ "365", "lịch thi" hoặc "GPA".',
        targetTab: 'planner',
        targetLabel: 'Mở Kế hoạch',
        keywords: ['ke hoach', 'planner', 'nhiem vu', 'ky thi dem nguoc', 'ban do nhiet 365', 'top 3', 'gpa', '1 3 7 14'],
      },
    ],
  },
  {
    id: 'system',
    order: 7,
    title: 'Giao diện, Phím tắt, Dữ liệu & Nhật ký cập nhật',
    shortTitle: 'Hệ thống',
    iconName: 'sliders',
    description:
      'Cá nhân hóa 4 không gian màu, phông chữ, sao lưu JSON an toàn và cài ScholarOS thành ứng dụng PWA.',
    items: [
      {
        id: 'system-themes-typography',
        title: '10 không gian màu, 6 họa tiết bàn học & Điều mới mỗi ngày',
        badge: 'Mới',
        summary:
          'Tùy biến không gian học theo tâm trạng và thời điểm trong ngày, bật tự đổi nền theo lịch và khám phá 1 điều mới mỗi sáng.',
        steps: [
          'Chọn nhanh 10 không gian màu ngay dưới chân thanh bên — 5 nền sáng dịu mắt (☕ Giấy Ấm · 🌲 Rừng Rêu · 🌅 Hổ Phách · 🌊 Biển Sớm · 🌸 Anh Đào) và 5 nền tối học đêm (🌌 Đêm Sao · 🌿 Rừng Đêm · 🕯️ Cà Phê Đêm · 🪐 Tinh Vân · 🌑 Than Chì).',
          'Mở bảng "Không gian & Họa tiết" (hoặc trong Cài đặt) để chọn thêm 6 họa tiết bàn học: Trơn · Chấm bi · Ô ly · Kẻ ngang · Ánh dịu · Giấy cổ, và bật "Tự đổi nền mỗi ngày".',
          'Mỗi ngày mở trang Hôm nay, thẻ "Điều mới hôm nay" tự xoay sang 1 kiến thức mới (C++ · Toán · TOEIC · Khoa học học tập · Chuyện khoa học) kèm đố nhanh 1 chạm và nền gợi ý.',
        ],
        tip: 'Bạn có thể đổi nhanh bất kỳ nền màu hay họa tiết nào bằng Ctrl+K (gõ tên nền như "Biển Sớm", "Tinh Vân", "Chấm bi" hoặc "tự đổi nền").',
        keywords: ['khong gian mau', 'giay am', 'rung reu', 'ho phach', 'bien som', 'anh dao', 'dem sao', 'rung dem', 'ca phe', 'tinh van', 'than chi', 'hoa tiet', 'cham bi', 'o ly', 'dieu moi moi ngay', 'co chu', 'cai dat'],
      },
      {
        id: 'system-backup-security',
        title: 'Sao lưu / Khôi phục .scholaros.json an toàn & Khóa riêng tư',
        badge: 'Offline',
        summary:
          'Giữ toàn quyền sở hữu dữ liệu học tập của bạn: sao lưu ra tệp gọn nhẹ, chuyển sang máy khác nhanh chóng mà không rò rỉ thông tin nhạy cảm.',
        steps: [
          'Mở Cài đặt (hoặc nhấn Ctrl+K gõ "sao lưu") để xuất tệp .scholaros.json chứa toàn bộ bài học, Sổ tay, Thẻ nhớ, Quiz, Kế hoạch và lịch sử học.',
          'Tệp sao lưu tự động lọc bỏ API Key và mã PIN khóa màn hình để bạn yên tâm lưu trữ trên ổ cứng hoặc Drive cá nhân.',
          'Khi đổi máy hoặc trình duyệt, chỉ cần chọn Khôi phục từ tệp .scholaros.json là toàn bộ dữ liệu quay lại nguyên vẹn.',
        ],
        tip: 'Nếu hay dùng máy tính chung, hãy bật thêm Khóa màn hình bằng mã PIN ngay trong Cài đặt.',
        keywords: ['sao luu', 'khoi phuc', 'scholaros.json', 'backup', 'api key', 'ma pin', 'bao mat'],
      },
      {
        id: 'system-pwa-install',
        title: 'Cài ScholarOS thành App (PWA) trên điện thoại & máy tính',
        badge: 'Mới',
        summary:
          'Chạy ScholarOS như một ứng dụng độc lập toàn màn hình, mở nhanh từ màn hình chính không vướng thanh địa chỉ trình duyệt.',
        steps: [
          'Trên Chrome / Edge máy tính: bấm biểu tượng "Cài đặt ứng dụng" ở cuối thanh địa chỉ trình duyệt.',
          'Trên iPhone (Safari): bấm nút Chia sẻ -> chọn "Thêm vào Màn hình chính".',
          'Trên Android (Chrome): bấm menu dấu 3 chấm -> chọn "Cài đặt ứng dụng" hoặc "Thêm vào màn hình chính".',
        ],
        tip: 'Cài dạng PWA giúp trải nghiệm Focus Zen Toàn màn hình và Luyện nói trên điện thoại gọn mắt như app gốc.',
        keywords: ['pwa', 'cai app', 'dien thoai', 'man hinh chinh', 'mobile', 'ung dung'],
      },
    ],
  },
];

export const GUIDE_AI_MATRIX: GuideAiEntry[] = [
  {
    id: 'ai-auto',
    group: 'gemini4',
    name: 'Auto ✨',
    tag: 'Khuyên dùng',
    role: 'Tự chọn thông minh trong hệ Gemini 4',
    whenToUse: 'Mọi buổi học hằng ngày khi bạn không muốn phải cân nhắc đổi model thủ công.',
    strength: 'Tự điều phối giữa Helium (siêu nhanh), Neon (cân bằng) và Carbon (suy luận sâu) theo độ khó câu hỏi.',
    targetTab: 'tutor',
    targetLabel: 'Dùng trong Hỏi Em',
    keywords: ['auto', 'tu dong', 'gemini 4'],
  },
  {
    id: 'ai-helium',
    group: 'gemini4',
    name: 'Gemini Helium ⚡',
    tag: 'Nhanh nhất',
    role: 'Phản hồi siêu tốc cho tác vụ gọn',
    whenToUse: 'Tra định nghĩa, dịch tiếng Anh, tóm tắt đoạn ngắn, tạo câu ví dụ hoặc hỏi đáp nhanh.',
    strength: 'Tốc độ trả lời nhanh nhất giúp giữ nhịp học liền mạch không phải chờ đợi.',
    targetTab: 'tutor',
    targetLabel: 'Thử Helium',
    keywords: ['helium', 'hydrogen', 'nhanh nhat', 'dinh nghia', 'dich', 'tom tat'],
  },
  {
    id: 'ai-neon',
    group: 'gemini4',
    name: 'Gemini 4 Neon ⚖️',
    tag: 'Cân bằng',
    role: 'Model mặc định toàn năng hằng ngày',
    whenToUse: 'Học bài Feynman/Socratic, giải thích lý thuyết, viết & sửa code C++/Web, tạo bài từ PDF.',
    strength: 'Cân bằng xuất sắc giữa tốc độ mượt mà và chất lượng giải thích mạch lạc, dễ hiểu.',
    targetTab: 'tutor',
    targetLabel: 'Thử Neon',
    keywords: ['neon', 'can bang', 'feynman', 'socratic', 'code'],
  },
  {
    id: 'ai-carbon',
    group: 'gemini4',
    name: 'Gemini 4 Carbon 🧠',
    tag: 'Suy luận sâu nhất',
    role: 'Giải quyết bài toán phức tạp nhất',
    whenToUse: 'Toán Giải tích/Rời rạc khó, chứng minh chặt chẽ, debug lỗi C++ hóc búa, giải ảnh đề thi.',
    strength: 'Khả năng phân tích đa bước sâu nhất của Google, hạn chế sai sót logic ở câu khó.',
    targetTab: 'tutor',
    targetLabel: 'Thử Carbon',
    keywords: ['carbon', 'suy luan sau', 'toan kho', 'debug c++', 'de thi'],
  },
  {
    id: 'studio-nano-banana',
    group: 'studio',
    name: 'Google Nano Banana 3',
    tag: 'Ảnh 8K & SVG',
    role: 'Studio Ảnh minh họa, Sơ đồ & Cây 8K',
    whenToUse: 'Vẽ sơ đồ tư duy/thuật toán (SVG sửa chữ trực tiếp), ảnh học thuật 1K–8K, PNG nền trong suốt RGBA hoặc ảnh Cây Sồi 8K.',
    strength: 'Hỗ trợ bảng màu Hex, dán ảnh mẫu Ctrl+V và sửa nối tiếp bằng nút Góp ý sửa ảnh.',
    targetTab: 'tutor',
    targetLabel: 'Mở trong Hỏi Em',
    keywords: ['nano banana 3', 'anh', '8k', 'svg', 'rgba', 'so do'],
  },
  {
    id: 'studio-omni',
    group: 'studio',
    name: 'Gemini Omni 1.2 Flash',
    tag: 'Video AI',
    role: 'Studio tạo Video trực quan ngắn',
    whenToUse: 'Mô phỏng trực quan một khái niệm, thí nghiệm hoặc cảnh minh họa bài thuyết trình (5s/8s/10s).',
    strength: 'Chọn linh hoạt 16:9 hoặc 9:16, 360p/720p/1080p, hiện ước tính chi phí rõ ràng và hỗ trợ sửa nối tiếp.',
    targetTab: 'tutor',
    targetLabel: 'Mở Studio Video',
    keywords: ['omni 1.2', 'video', '5s', '8s', '10s', '1080p'],
  },
  {
    id: 'studio-lyria',
    group: 'studio',
    name: 'Google Lyria 4',
    tag: 'Nhạc học tập',
    role: 'Sáng tác nhạc không lời tập trung',
    whenToUse: 'Tạo giai điệu nền Lo-Fi, Piano, Ambient không lời phù hợp tâm trạng học sâu.',
    strength: 'Đồng bộ thẳng sang trình phát của Focus Studio và tự lưu vào Thư viện để nghe lại.',
    targetTab: 'focus',
    targetLabel: 'Nghe ở Focus Studio',
    keywords: ['lyria 4', 'lyria 3.5', 'nhac', 'lo-fi', 'khong loi', 'focus'],
  },
  {
    id: 'studio-deep-research',
    group: 'studio',
    name: 'Gemini Deep Research',
    tag: 'Tra cứu đa nguồn',
    role: 'Nghiên cứu chuyên sâu có trích dẫn',
    whenToUse: 'Tổng hợp đề tài lớn, so sánh học thuật, chuẩn bị báo cáo hoặc học nhanh kiến thức mới có nguồn kiểm chứng.',
    strength: 'Tạo báo cáo bài bản, lưu Sổ tay và chuyển 1 chạm thành bộ Thẻ nhớ SM-2 + Quiz.',
    targetTab: 'research',
    targetLabel: 'Mở Nghiên cứu sâu',
    keywords: ['deep research', 'nghien cuu sau', 'trich dan', 'bao cao'],
  },
  {
    id: 'studio-math-3d',
    group: 'studio',
    name: 'Gemini 4 Hình Học 3D',
    tag: 'Toán 3D 360°',
    role: 'Dựng hình không gian, Oxyz & mặt cong tương tác',
    whenToUse: 'Hình chóp, lăng trụ, thiết diện nét đứt, mặt cầu/mặt phẳng Oxyz, vector tích có hướng và đồ thị z = f(x, y).',
    strength: 'Xoay 360°, Xuyên thấu, thanh trượt mặt cắt z = t, chụp góc 3D hỏi Em và chèn thẻ 3D lưu bền qua F5.',
    targetTab: 'studio3d',
    targetLabel: 'Mở Không gian 3D',
    keywords: ['3d toan', 'oxyz', 'gemini 4 3d', 'thiet dien', 'net dut'],
  },
  {
    id: 'studio-genie-4',
    group: 'studio',
    name: 'Google Genie 4 (World Lab)',
    tag: 'World Model 24fps',
    role: 'Mô phỏng thế giới 3D thời gian thực (Paid Tier)',
    whenToUse: 'Khi muốn trải nghiệm bước đi trực tiếp bằng WASD trong không gian 3D tương tác (yêu cầu Paid Tier, ~$0.10/giây).',
    strength: 'Tích hợp token ngắn hạn v1beta an toàn, tự ngắt theo giới hạn giây và nút dừng ngắt cước tức thì.',
    targetTab: 'studio3d',
    targetLabel: 'Mở Genie 4 Lab',
    keywords: ['genie 4', 'world model', 'webrtc', 'paid tier', '3d'],
  },
];

export const GUIDE_SHORTCUTS: GuideShortcut[] = [
  {
    id: 'sc-alt-s',
    keys: ['Alt', 'S'],
    title: 'Khoanh vùng hỏi Em trên mọi trang',
    description:
      'Bật lớp kéo khung / khoanh tròn quanh công thức, đoạn lý thuyết hoặc bài tập chưa hiểu -> tự gắn ảnh & chữ vào ô Hỏi Em chờ bạn gõ câu hỏi.',
    where: 'Mọi trang trong ScholarOS',
    keywords: ['alt+s', 'khoanh vung', 'chup vung', 'circle'],
  },
  {
    id: 'sc-alt-3',
    keys: ['Alt', '3'],
    title: 'Khoanh vùng 3D đọc đề Toán dựng hình ngay',
    description:
      'Khoanh thẳng đề bài Toán dài trên màn hình -> Gemini 4 Vision đọc ảnh & công thức để dựng mô hình 3D xoay 360° tự động.',
    where: 'Mọi trang trong ScholarOS',
    keywords: ['alt+3', 'khoanh vung 3d', '3d toan'],
  },
  {
    id: 'sc-cmd-k',
    keys: ['Ctrl', 'K'],
    title: 'Mở bảng tìm nhanh toàn hệ thống',
    description:
      'Tìm và nhảy thẳng tới 13 trang học tập, 45+ bài C++, bài giảng, ghi chú, thẻ SM-2, lệnh nhanh và mục Hướng dẫn.',
    where: 'Mọi trang (Mac dùng Cmd+K)',
    keywords: ['ctrl+k', 'cmd+k', 'tim nhanh', 'command palette'],
  },
  {
    id: 'sc-cmd-b',
    keys: ['Ctrl', 'B'],
    title: 'Thu gọn / Mở rộng thanh điều hướng trái',
    description:
      'Chuyển thanh bên giữa chế độ đầy đủ (256px) và thanh icon gọn (68px có tooltip) để rộng chỗ viết bài hoặc code.',
    where: 'Mọi trang trên Desktop',
    keywords: ['ctrl+b', 'sidebar', 'thu gon', 'thanh ben'],
  },
  {
    id: 'sc-cmd-v',
    keys: ['Ctrl', 'V'],
    title: 'Dán ảnh chụp màn hình tức thì',
    description:
      'Dán thẳng ảnh đề bài vào Hỏi Em, dán ảnh mẫu vào Studio Nano Banana 3 hoặc dán nhiều ảnh slide vào Nhập PDF AI Pro.',
    where: 'Hỏi Em · Studio Ảnh · Nhập PDF AI',
    keywords: ['ctrl+v', 'dan anh', 'screenshot', 'paste'],
  },
  {
    id: 'sc-cmd-enter',
    keys: ['Ctrl', 'Enter'],
    title: 'Biên dịch & chạy chấm code C++ ngay',
    description:
      'Chạy trình biên dịch g++ -O2 thật với bộ test mẫu hoặc Custom Input mà không cần rời tay khỏi bàn phím.',
    where: 'Phòng luyện C++ 45+ bài',
    keywords: ['ctrl+enter', 'chay code', 'c++', 'g++', 'cham bai'],
  },
  {
    id: 'sc-esc',
    keys: ['Esc'],
    title: 'Đóng nhanh hộp thoại / Thoát chế độ đang mở',
    description:
      'Đóng Bảng tìm nhanh Ctrl+K, cửa sổ Cài đặt, bảng nhập tài liệu AI hoặc thoát chế độ xem mở rộng.',
    where: 'Mọi hộp thoại & cửa sổ nổi',
    keywords: ['esc', 'escape', 'dong', 'thoat'],
  },
];

export const GUIDE_FAQ: GuideFaqItem[] = [
  {
    id: 'faq-storage',
    question: 'Dữ liệu học tập của tôi được lưu ở đâu? Có bị mất khi tải lại trang không?',
    answer:
      'Toàn bộ ghi chú Sổ tay, Thẻ nhớ SM-2, Quiz, lịch sử học, bài nhập PDF và ảnh Cây 8K đều được lưu bền ngay trên trình duyệt của bạn (IndexedDB kết hợp localStorage). Tải lại trang hay tắt máy đều giữ nguyên. Để tránh mất dữ liệu nếu bạn xóa bộ nhớ trình duyệt hoặc đổi máy, hãy tải tệp sao lưu .scholaros.json định kỳ trong Cài đặt.',
    keywords: ['luu o dau', 'mat du lieu', 'indexeddb', 'localstorage', 'rieng tu'],
  },
  {
    id: 'faq-zero-start',
    question: 'Vì sao khi mới mở lần đầu số phút học và chuỗi ngày đều là 0?',
    answer:
      'ScholarOS tuân thủ nguyên tắc 100% dữ liệu thật, không tạo thành tựu ảo hay số liệu mẫu giả để trang trí. Ngay khi bạn hoàn thành phiên Focus đầu tiên, đánh dấu xong 1 bài học, giải AC bài C++ hoặc ôn Thẻ SM-2, số phút học, chuỗi ngày, Cây Sồi Cổ Thụ và Bản đồ nhiệt 365 ngày sẽ bắt đầu ghi nhận thật và tăng lên rõ rệt.',
    keywords: ['0 phut', '0 chuoi', 'du lieu that', 'thanh tuu ao', 'ban dau'],
  },
  {
    id: 'faq-math-import',
    question: 'Cách nhập bài cho 2 môn Toán (MATH101 Giải tích & MATH201 Toán rời rạc) như thế nào?',
    answer:
      'Vì chương trình Toán mỗi trường và từng giảng viên có thứ tự chương khác nhau, MATH101 và MATH201 được thiết kế mở sẵn chờ bạn nhập đúng tài liệu mình đang học. Bạn chỉ cần vào Giáo trình -> chọn MATH101 hoặc MATH201 -> bấm "Nhập PDF / Đề cương AI", thả file PDF/Slide hoặc nhấn Ctrl+V dán ảnh chụp đề cương và chọn "Tự tách 2–5 chương". AI sẽ sinh đủ bài học công thức KaTeX, Thẻ nhớ SM-2, Quiz và xếp sẵn lịch ôn +1/+3/+7/+14 ngày.',
    keywords: ['mon toan', 'math101', 'math201', 'giai tich', 'toan roi rac', 'nhap de cuong'],
  },
  {
    id: 'faq-mobile',
    question: 'ScholarOS có dùng mượt trên điện thoại không?',
    answer:
      'Có. Toàn bộ giao diện tự tối ưu cho màn hình điện thoại (kể cả màn hình nhỏ 390px) với thanh điều hướng dưới gọn gàng và menu "Thêm" chứa đầy đủ các không gian học. Bạn còn có thể cài ScholarOS ra màn hình chính theo chuẩn PWA để mở nhanh toàn màn hình, ôn Thẻ nhớ SM-2, nghe nhạc Focus hoặc Luyện nói TOEIC mọi lúc mọi nơi.',
    keywords: ['dien thoai', 'mobile', 'pwa', 'iphone', 'android', '390px'],
  },
  {
    id: 'faq-backup-transfer',
    question: 'Làm sao sao lưu và chuyển toàn bộ dữ liệu sang máy tính khác?',
    answer:
      'Trên máy cũ, mở Cài đặt (hoặc nhấn Ctrl+K gõ "sao lưu") rồi bấm xuất tệp .scholaros.json — tệp này đã tự động loại bỏ API Key và mã PIN để đảm bảo an toàn. Sau đó gửi tệp sang máy mới, mở Cài đặt -> Khôi phục từ tệp .scholaros.json là toàn bộ bài học, Sổ tay, Thẻ SM-2, tiến độ C++ và lịch ôn được đồng bộ sang ngay.',
    keywords: ['sao luu', 'chuyen may', 'json', 'khoi phuc', 'dong bo'],
  },
  {
    id: 'faq-choose-ai',
    question: 'Khi nào nên để Auto ✨ và khi nào nên chọn tay Gemini Helium / 4 Neon / 4 Carbon?',
    answer:
      'Hầu hết thời gian bạn cứ để Auto ✨ (hoặc Gemini 4 Neon ⚖️) là mượt nhất. Chỉ cần chọn tay Gemini Helium ⚡ (thay thế Hydrogen) khi muốn tra định nghĩa/dịch câu thật nhanh liên tục, hoặc chọn thẳng Carbon 🧠 khi gặp bài Toán chứng minh khó, ảnh đề thi phức tạp hay lỗi thuật toán C++ cần AI suy luận thật sâu.',
    keywords: ['auto', 'helium', 'hydrogen', 'neon', 'carbon', 'chon model', 'gemini 4'],
  },
];

export const GUIDE_CHANGELOG: GuideChangelogEntry[] = [
  {
    id: 'cl-2026-12-10-3d-region',
    version: 'ScholarOS Ultra · AI 3D Toán & Khoanh vùng',
    date: '10/12/2026',
    title: 'Ra mắt AI 3D học Toán (Gemini 4 3D + Genie 4 Lab) & Khoanh vùng hỏi Em (Alt+S)',
        highlights: [
          'Đổi tên mục "Môn học" thành "Giáo trình" và bổ sung không gian mới "Phát triển kỹ năng" (100% dữ liệu thật, mở sẵn để cập nhật dần cột mốc & nhật ký rèn luyện).',
          'Nâng cấp giao diện Không gian 3D: thanh inspector 3 tab gọn thoáng (Dựng & Mẫu / Tọa độ Oxyz & Độ dài tự tính / Mô hình Đã lưu), nút đổi Nền đêm <-> Nền sáng trên sân khấu 3D, phóng toàn màn hình 3D, Hoàn tác (Undo) & Lưu sang Sổ tay.',
          'Nâng cấp trọn bộ Giáo trình V2 cho CS101 C++ (12 bài · 38 quiz bẫy WA/TLE/RE + 36 bài code + 55 bài Phòng luyện C++ + 50 câu thi thử; tách OOP sang CS102) và ENG101 TOEIC 0→800+ (12 bài + 4 bài Kiểm tra qua Chặng = 111 câu trắc nghiệm + 50 câu thi thử).',
          'Nâng cấp Trình đọc bài học: hiển thị đồng thời Kiểm tra nhanh Quiz A/B/C/D (Rubric 10 + 1 chạm lưu câu sai sang Sổ lỗi sai & SM-2) cùng Bài tập Code g++ -O2; bổ sung trình tạo Quiz nhanh 10 câu từ giáo trình & Khóa trần chống quá tải SM-2 (≤ 15 mới / ≤ 90 ôn).',
          'Tích hợp 2 nút "Khoanh vùng Hỏi Em (Alt+S)" & "Khoanh vùng 3D (Alt+3)" ngay trong hộp Tìm nhanh (Ctrl+K) và sửa triệt để Dark Mode / Focus Dock.',
        ],
  },
  {
    id: 'cl-2026-12-09-tutor-persist',
    version: 'ScholarOS Ultra · Lưu bền Hỏi Em',
    date: '09/12/2026',
    title: 'Lưu bền 100% lịch sử Hỏi Em trên IndexedDB & Tự nhớ cuộc trò chuyện',
    highlights: [
      'Lưu song song toàn bộ lịch sử Hỏi Em (tin nhắn chữ, ảnh Ctrl+V và ảnh/video/nhạc AI) vào IndexedDB bền vững, không mất khi tải lại trang hoặc tràn giới hạn 5MB của localStorage.',
      'Tự đồng bộ tiêu đề, số tin nhắn, ghi nhớ đúng cuộc trò chuyện vừa mở khi quay lại và gộp đầy đủ vào tệp sao lưu .scholaros.json.',
    ],
  },
  {
    id: 'cl-2026-12-09',
    version: 'ScholarOS Ultra · Cẩm nang & Tinh chỉnh',
    date: '09/12/2026',
    title: 'Ra mắt Cẩm nang Hướng dẫn tự cập nhật & Tối ưu hiển thị',
    highlights: [
      'Bổ sung trang Hướng dẫn toàn diện với 7 nhóm tính năng, Bắt đầu nhanh 60 giây, tìm kiếm tức thì không dấu/có dấu, Bảng chọn AI Google Gemini 4, Phím tắt, FAQ và Nhật ký cập nhật.',
      'Kiến trúc dữ liệu hướng dẫn tách riêng giúp mỗi lần nâng cấp tính năng mới tự động đồng bộ lên cả trang Hướng dẫn lẫn tìm nhanh Ctrl+K.',
      'Tối ưu thanh bên Desktop hiển thị trọn vẹn 13 mục phía trên 4 không gian màu ở độ phân giải 1280×800.',
      'Mở rộng chiều rộng tên môn học trên thẻ Môn học 2 cột và hoàn thiện bọc dòng mượt mà cho cụm nút tiện ích Focus trên Mobile 390px.',
    ],
  },
  {
    id: 'cl-2026-12-05',
    version: 'ScholarOS Ultra · Hệ sinh thái Gemini 4 & Studio',
    date: '05/12/2026',
    title: 'Nâng cấp trọn bộ AI Google Gemini 4, Studio Ảnh 8K / Video / Nhạc & Focus Ultra',
    highlights: [
      'Chuẩn hóa bảng chọn AI Google Gemini 4 gồm Auto ✨, Hydrogen ⚡, Neon ⚖️ và Carbon 🧠.',
      'Tích hợp 3 Studio ngay trong Hỏi Em: Google Nano Banana 3 (1K–8K, RGBA, SVG sửa chữ trực tiếp), Gemini Omni 1.2 Flash (Video AI) và Google Lyria 3.5 (nhạc học tập đồng bộ Focus).',
      'Nâng cấp Cây Sồi Cổ Thụ 6 mốc trưởng thành thật kèm nút tạo Ảnh 8K (AI) lưu bền trên trình duyệt.',
      'Bổ sung Focus Studio Ultra tự luân phiên Học <-> Nghỉ (25<->5, 45<->10, 50<->10), 3 kiểu tiếng tích-tắc và 3 kiểu chuông báo.',
    ],
  },
  {
    id: 'cl-2026-12-01',
    version: 'ScholarOS Ultra · Lộ trình Mục tiêu & C++ 45+',
    date: '01/12/2026',
    title: 'Phòng luyện C++ 45+ bài chấm g++ thật, Contest 60p/90p & Nhập PDF AI Pro',
    highlights: [
      'Hoàn thiện Phòng luyện C++ 9 chặng (45+ bài) biên dịch g++ -O2 thật, Custom Input, Code Trace, Thi thử Contest 60p/90p và so sánh Diff lịch sử nộp.',
      'Nâng cấp Nhập PDF / Đề cương AI Pro hỗ trợ tới 6 tệp, Ctrl+V dán nhiều ảnh, tách 2–5 chương và tự xếp lịch ôn +1/+3/+7/+14 ngày.',
      'Bổ sung Chép lời bài giảng âm thanh 🎙️ trong Sổ tay và Luyện nói chấm Phiếu Rubric thang 10.',
    ],
  },
];

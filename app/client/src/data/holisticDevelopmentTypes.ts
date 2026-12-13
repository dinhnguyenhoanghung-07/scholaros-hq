export type HolisticPillar = 'skills' | 'foundations';
export type HolisticTier = 'P0' | 'P1';

export interface HolisticQuizQuestion {
  id: string;
  prompt: string;
  options: [string, string, string, string];
  correctIndex: number;
  optionExplanations: [string, string, string, string];
  trapType: string;
}

export interface HolisticTransferQuestion {
  id: string;
  prompt: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
}

export interface HolisticSm2CardSeed {
  front: string;
  back: string;
  hint: string;
}

export interface HolisticLesson {
  id: string;
  clusterId: string;
  pillar: HolisticPillar;
  order: number;
  contentVersion: string;
  title: string;
  shortTitle: string;
  summary: string;
  estimatedMinutes: number;
  hook: string;
  commonMyth: string;
  sources?: string[];
  lastVerifiedAt?: string;
  mentalModel: {
    title: string;
    summary: string;
    wrongVsRight: Array<{ wrong: string; right: string }>;
    studentExample: string;
  };
  quiz: [
    HolisticQuizQuestion,
    HolisticQuizQuestion,
    HolisticQuizQuestion,
    HolisticQuizQuestion,
    HolisticQuizQuestion,
  ];
  challenge7Days: {
    title: string;
    days: [string, string, string, string, string, string, string];
    evidencePrompt: string;
  };
  transferCheck: [
    HolisticTransferQuestion,
    HolisticTransferQuestion,
    HolisticTransferQuestion,
    HolisticTransferQuestion,
    HolisticTransferQuestion,
  ];
  sm2Cards: HolisticSm2CardSeed[];
  tutorRoleplayPrompt: string;
  notebookLmHint: string;
  linkedSubjectCode?: string;
}

export interface HolisticClusterMeta {
  id: string;
  pillar: HolisticPillar;
  tier: HolisticTier;
  b1Depth: 'deep' | 'intro' | 'upcoming_b2';
  icon: string;
  title: string;
  subtitle: string;
  description: string;
  b2Note?: string;
}

export const HOLISTIC_CLUSTERS: HolisticClusterMeta[] = [
  // PHẦN 1: PHÁT TRIỂN KỸ NĂNG (8 cụm)
  {
    id: 'dev-s01',
    pillar: 'skills',
    tier: 'P0',
    b1Depth: 'deep',
    icon: '🧠',
    title: 'Tư duy & Phản biện',
    subtitle: 'Ngụy biện logic · Kiểm chứng giả định · Ra quyết định',
    description: 'Tách dữ kiện khỏi cảm xúc, phát hiện ngụy biện và tự đặt câu hỏi phản biện trước mọi thông tin.',
  },
  {
    id: 'dev-s02',
    pillar: 'skills',
    tier: 'P0',
    b1Depth: 'deep',
    icon: '📚',
    title: 'Tự học, Kỷ luật & Dopamine',
    subtitle: 'Active Recall (nối SELF01) · Cơ chế Dopamine · Lập kế hoạch',
    description: 'Hiểu đúng sinh học Dopamine, giảm trì hoãn không dựa vào ý chí suông và lập kế hoạch 3 việc lõi mỗi ngày.',
  },
  {
    id: 'dev-s03',
    pillar: 'skills',
    tier: 'P0',
    b1Depth: 'deep',
    icon: '❤️',
    title: 'Sức khỏe, Endorphin & Nấu ăn sinh viên',
    subtitle: 'Giấc ngủ & Endorphin · Chống đau IT · Meal-prep 30 phút',
    description: 'Giữ năng lượng bền vững qua giấc ngủ, vận động tiết Endorphin, bảo vệ cổ-mắt-lưng và tự nấu đủ chất tiết kiệm.',
  },
  {
    id: 'dev-s04',
    pillar: 'skills',
    tier: 'P0',
    b1Depth: 'intro',
    icon: '💬',
    title: 'Giao tiếp, Thuyết phục & Ứng xử',
    subtitle: 'Lắng nghe · Ethos-Pathos-Logos · Hiểu tâm lý ứng xử',
    description: 'Trình bày mạch lạc, thuyết phục dựa trên lợi ích chung và giữ ranh giới lịch sự trong học tập lẫn đời sống.',
  },
  {
    id: 'dev-s05',
    pillar: 'skills',
    tier: 'P0',
    b1Depth: 'deep',
    icon: '🤖',
    title: 'Prompt AI & An toàn mạng',
    subtitle: 'Prompt 4 phần · Săn ảo giác AI · 2FA & Chống lừa đảo số',
    description: 'Làm chủ công cụ AI mà không lệ thuộc, kết hợp lớp phòng thủ bảo mật cá nhân trước lừa đảo trực tuyến.',
  },
  {
    id: 'dev-s06',
    pillar: 'skills',
    tier: 'P0',
    b1Depth: 'deep',
    icon: '💰',
    title: 'Tài chính cá nhân (Kiếm – Tiết kiệm – Giữ)',
    subtitle: 'Ngân sách sinh viên · Kiếm tiền đúng sức · Giữ tiền & Chống lừa đảo',
    description: 'Quản trị dòng tiền thực tế từ thời sinh viên: không rò rỉ tiền, kiếm tiền từ năng lực thật và đọc phiếu lương Gross/Net.',
  },
  {
    id: 'dev-s07',
    pillar: 'skills',
    tier: 'P1',
    b1Depth: 'upcoming_b2',
    icon: '💻',
    title: 'Nghề nghiệp CNTT, Git Teamwork & CV',
    subtitle: 'Mở rộng P1 ở B2 · Git PR · CV & Phỏng vấn STAR · Minto Pyramid',
    description: 'Chuẩn bị bước vào thực tập doanh nghiệp với GitHub sạch, báo cáo cấu trúc Kim tự tháp và trả lời phỏng vấn tự tin.',
    b2Note: 'Mở đầy đủ 3–5 bài ở đợt B2 cùng kỹ năng Viết báo cáo Minto Pyramid & Sơ cứu/PCCC.',
  },
  {
    id: 'dev-s08',
    pillar: 'skills',
    tier: 'P1',
    b1Depth: 'upcoming_b2',
    icon: '🩹',
    title: 'Đàm phán, Networking & Sơ cứu sinh hoạt',
    subtitle: 'Mở rộng P1 ở B2 · Thương lượng · Sơ cứu & PCCC phòng trọ',
    description: 'Xây dựng quan hệ mentor/đồng nghiệp lành mạnh và xử lý các tình huống khẩn cấp thường gặp khi ở trọ một mình.',
    b2Note: 'Mở khóa ở đợt B2 để giữ gọn lộ trình B1.',
  },

  // PHẦN 2: PHÁT TRIỂN KIẾN THỨC NỀN TẢNG (7 cụm)
  {
    id: 'dev-k01',
    pillar: 'foundations',
    tier: 'P0',
    b1Depth: 'deep',
    icon: '⚖️',
    title: 'Pháp luật & Thuế Việt Nam cho sinh viên',
    subtitle: 'Hợp đồng trọ · Thử việc/CTV & BHXH · Nguyên lý Thuế TNCN',
    description: 'Đọc hiểu điều khoản hợp đồng trước khi ký, nắm nguyên lý thuế vãng lai và quyền lợi lao động theo văn bản chính thức.',
  },
  {
    id: 'dev-k02',
    pillar: 'foundations',
    tier: 'P0',
    b1Depth: 'intro',
    icon: '📈',
    title: 'Kinh tế học cơ bản',
    subtitle: 'Khan hiếm · Chi phí cơ hội · Cung-Cầu · Lạm phát & VAT/TNDN',
    description: 'Hiểu cơ chế giá cả, lãi suất, lạm phát và sắc thuế tác động trực tiếp tới túi tiền và quyết định nghề nghiệp.',
  },
  {
    id: 'dev-k03',
    pillar: 'foundations',
    tier: 'P0',
    b1Depth: 'intro',
    icon: '🌍',
    title: 'Lịch sử Việt Nam & Thế giới',
    subtitle: 'Chuỗi Nhân–Quả song song · Dòng chảy lịch sử Máy tính',
    description: 'Nhìn lịch sử theo mạch Nhân–Quả và đặt Việt Nam trong bối cảnh 4 cuộc Cách mạng Công nghiệp.',
  },
  {
    id: 'dev-k04',
    pillar: 'foundations',
    tier: 'P0',
    b1Depth: 'intro',
    icon: '🏛️',
    title: 'Triết học thực dụng & Đạo đức AI',
    subtitle: 'Đặt câu hỏi · Khắc kỷ · Hiện sinh · Trách nhiệm kỹ sư AI',
    description: 'Mang triết học vào đời sống hằng ngày: kiểm soát phản ứng bản thân, lập luận chặt chẽ và ranh giới đạo đức công nghệ.',
  },
  {
    id: 'dev-k05',
    pillar: 'foundations',
    tier: 'P0',
    b1Depth: 'intro',
    icon: '🧩',
    title: 'Tâm lý học & Bản chất hành vi',
    subtitle: 'Hệ thống 1 vs 2 (Kahneman) · Thiên kiến nhận thức & Phản chứng',
    description: 'Hiểu vì sao con người thường ra quyết định cảm tính, nhận diện thiên kiến kèm giới hạn và bằng chứng khoa học.',
  },
  {
    id: 'dev-k06',
    pillar: 'foundations',
    tier: 'P0',
    b1Depth: 'intro',
    icon: '📊',
    title: 'Xác suất, Thống kê & Đọc hiểu Dữ liệu',
    subtitle: 'Tương quan vs Nhân quả · Trung vị · Soi bẫy biểu đồ',
    description: 'Đọc số liệu truyền thông tỉnh táo: không nhầm tương quan là nhân quả và phát hiện đồ thị bẻ cong số liệu.',
  },
  {
    id: 'dev-k07',
    pillar: 'foundations',
    tier: 'P1',
    b1Depth: 'upcoming_b2',
    icon: '🌐',
    title: 'Công nghệ, Kinh tế nền tảng & Quyền riêng tư',
    subtitle: 'Mở rộng P1 ở B2 · Mô hình SaaS/AI · Bản quyền phần mềm',
    description: 'Hiểu bức tranh ngành phần mềm, mô hình kinh doanh nền tảng số và chuẩn bảo vệ dữ liệu người dùng.',
    b2Note: 'Mở đầy đủ ở đợt B2.',
  },
];

/**
 * MATH101 — Dữ liệu chuyên sâu cho MathCalculusStudio (lazy chunk `calculus-data`).
 * Bám sát ScholarOS-ToanCaoCap-v1.0.md + ScholarOS-ToanCaoCap-K26-001.md + phản biện Gemini Neon Cao.
 *
 * Quy ước cứng:
 * - C01: KHÔNG có thẻ tuần hoàn / tổng 2π; nhân ba CHỈ có sin 3a và cos 3a.
 * - C03: KHÔNG đặt tích phân kép tại đây.
 * - C05: Gắn nhãn "Giảng viên bổ sung" cho định luật nguội dần Newton.
 * - C06: Gồm 6.8 (Biến đổi hình học 2D tọa độ thuần nhất · GV bổ sung · Có trong đề mẫu 001) & 6.9.6.
 */

export type CalculusChapterCode = 'C01' | 'C02' | 'C03' | 'C04' | 'C05' | 'C06';

export interface MathFormulaCard {
  id: string;
  chapter: CalculusChapterCode;
  bookRef: string;
  title: string;
  aliases: string[];
  latex: string;
  conditions: string;
  trap: string;
  memoryTip: string;
  sourceLabel: 'Giáo trình' | 'Giảng viên bổ sung' | 'Tự biên soạn';
  inK26Sample?: boolean;
}

export interface K26McqItem {
  id: string;
  number: number;
  chapter: CalculusChapterCode;
  topic: string;
  mode?: 'RAD' | 'DEG' | 'NONE';
  prompt: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
  pendingVerification?: boolean;
  pendingNote?: string;
}

export interface MathEssayRubricStep {
  label: string;
  points: number;
}

export interface MathEssayProblem {
  id: string;
  code: string;
  chapter: CalculusChapterCode;
  bookRef: string;
  title: string;
  sourceLabel: 'Giảng viên bổ sung' | 'Tự biên soạn' | 'Đề mẫu K26-001';
  inK26Sample?: boolean;
  pendingFigureNote?: string;
  angleMode?: 'DEG' | 'RAD';
  maxPoints: number;
  prompt: string;
  hints: [string, string, string, string, string];
  rubric: MathEssayRubricStep[];
  solutionMarkdown: string;
  expectedSummary: string;
  equivalentNote: string;
}

export interface CasioGuideItem {
  id: string;
  title: string;
  purpose: string;
  steps: string[];
  trap: string;
  verificationStatus: 'Đã kiểm chuẩn dòng ClassWiz' | 'Cần đối chiếu nhãn phím trên bản PLUS thực tế';
}

export function normalizeVietnameseSearch(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/\s+/g, '')
    .trim();
}

export function searchFormulaCards(
  cards: readonly MathFormulaCard[],
  query: string,
  chapterFilter: 'ALL' | CalculusChapterCode = 'ALL'
): MathFormulaCard[] {
  const qNorm = normalizeVietnameseSearch(query);
  return cards.filter((card) => {
    if (chapterFilter !== 'ALL' && card.chapter !== chapterFilter) return false;
    if (!qNorm) return true;
    const hay = [
      card.title,
      card.bookRef,
      card.latex,
      card.conditions,
      card.memoryTip,
      ...card.aliases,
    ]
      .map(normalizeVietnameseSearch)
      .join(' ');
    return hay.includes(qNorm);
  });
}

export const CALCULUS_FORMULA_CARDS: MathFormulaCard[] = [
  {
    id: 'fm-c01-basic',
    chapter: 'C01',
    bookRef: 'C01 · Mục 1',
    title: 'Hệ thức lượng giác cơ bản & ĐKXĐ',
    aliases: ['he thuc co ban', 'sin2+cos2=1', 'dkxd', 'tan', 'cot'],
    latex: '\\sin^2 a + \\cos^2 a = 1,\\quad 1+\\tan^2 a = \\frac{1}{\\cos^2 a}',
    conditions: '\\tan a: \\cos a \\neq 0;\\quad \\cot a: \\sin a \\neq 0.',
    trap: 'Quên xét dấu góc phần tư khi rút căn cos a = ±√(1 - sin²a).',
    memoryTip: 'Nhất cả, Nhì sin, Tam tan, Tứ cos.',
    sourceLabel: 'Giáo trình',
  },
  {
    id: 'fm-c01-special-kpi',
    chapter: 'C01',
    bookRef: 'C01 · Mục 2',
    title: 'Cung liên quan đặc biệt & a + kπ',
    aliases: ['cung lien quan', 'a+kpi', 'k pi', 'bo dau'],
    latex: '\\sin(a+k\\pi)=(-1)^k\\sin a,\\quad \\cos(a+k\\pi)=(-1)^k\\cos a,\\quad \\tan(a+k\\pi)=\\tan a',
    conditions: 'k \\in \\mathbb{Z};\\; \\tan/\\cot giữ nguyên tại nơi xác định.',
    trap: 'Quên hệ số (−1)^k khi k lẻ.',
    memoryTip: 'Hơn kém π đổi dấu sin, cos; tan và cot giữ nguyên.',
    sourceLabel: 'Giáo trình',
  },
  {
    id: 'fm-c01-sum',
    chapter: 'C01',
    bookRef: 'C01 · Mục 3',
    title: 'Công thức cộng / trừ sin, cos, tan, cot',
    aliases: ['cong thuc cong', 'sin(a+b)', 'cos(a-b)'],
    latex: '\\sin(a\\pm b)=\\sin a\\cos b\\pm\\cos a\\sin b,\\quad \\cos(a\\pm b)=\\cos a\\cos b\\mp\\sin a\\sin b',
    conditions: '\\tan(a\\pm b): \\cos a, \\cos b, \\cos(a\\pm b)\\neq 0.',
    trap: 'Đảo dấu ở cos(a+b) — giữa là dấu trừ!',
    memoryTip: 'Sin thì sin cos cos sin; Cos thì cos cos sin sin dấu trừ.',
    sourceLabel: 'Giáo trình',
  },
  {
    id: 'fm-c01-double',
    chapter: 'C01',
    bookRef: 'C01 · Mục 4',
    title: 'Công thức nhân đôi (3 dạng cos 2a)',
    aliases: ['cos2a', 'sin2a', 'cong thuc nhan doi', 'nhan doi'],
    latex: '\\cos 2a = \\cos^2 a - \\sin^2 a = 2\\cos^2 a - 1 = 1 - 2\\sin^2 a',
    conditions: 'Đúng với mọi a \\in \\mathbb{R}.',
    trap: 'Nhầm dấu giữa 2cos²a - 1 và 1 - 2sin²a.',
    memoryTip: 'Cần cos giữ 2cos²−1; cần sin giữ 1−2sin².',
    sourceLabel: 'Giáo trình',
  },
  {
    id: 'fm-c01-power-reduce',
    chapter: 'C01',
    bookRef: 'C01 · Mục 5',
    title: 'Hạ bậc hai và hạ bậc ba',
    aliases: ['ha bac', 'ha bac 2', 'ha bac 3', 'sin^2', 'cos^3'],
    latex: '\\sin^2 a=\\frac{1-\\cos 2a}{2},\\quad \\cos^2 a=\\frac{1+\\cos 2a}{2},\\quad \\sin^3 a=\\frac{3\\sin a-\\sin 3a}{4}',
    conditions: 'Đúng với mọi a \\in \\mathbb{R}.',
    trap: 'Lẫn dấu + / − giữa sin³a (dấu −) và cos³a (dấu +).',
    memoryTip: 'Sin hạ bậc có dấu trừ; cos hạ bậc có dấu cộng.',
    sourceLabel: 'Giáo trình',
  },
  {
    id: 'fm-c01-triple',
    chapter: 'C01',
    bookRef: 'C01 · Mục 6',
    title: 'Công thức nhân ba (CHỈ sin 3a và cos 3a)',
    aliases: ['nhan ba', 'sin3a', 'cos3a'],
    latex: '\\sin 3a = 3\\sin a - 4\\sin^3 a,\\quad \\cos 3a = 4\\cos^3 a - 3\\cos a',
    conditions: 'Theo đề cương: chỉ gồm sin 3a và cos 3a.',
    trap: 'Nhầm vị trí hệ số 3 và 4 giữa sin 3a và cos 3a.',
    memoryTip: 'Ba sin trừ bốn sin lập; bốn cos lập trừ ba cos.',
    sourceLabel: 'Giáo trình',
  },
  {
    id: 'fm-c01-prod-sum',
    chapter: 'C01',
    bookRef: 'C01 · Mục 7',
    title: 'Biến đổi tích thành tổng',
    aliases: ['tich thanh tong', 'sina sinb', 'cosa cosb'],
    latex: '\\sin a\\sin b=\\tfrac{1}{2}[\\cos(a-b)-\\cos(a+b)],\\quad \\cos a\\cos b=\\tfrac{1}{2}[\\cos(a-b)+\\cos(a+b)]',
    conditions: 'Chú ý thứ tự a − b trong sin a cos b = ½[sin(a+b) + sin(a−b)].',
    trap: 'Đảo cos(a+b) − cos(a−b) làm đổi dấu toàn bài.',
    memoryTip: 'Sin nhân sin lấy cos hiệu trừ cos tổng (chia 2).',
    sourceLabel: 'Giáo trình',
  },
  {
    id: 'fm-c02-chain',
    chapter: 'C02',
    bookRef: 'C02 · 3.1',
    title: 'Đạo hàm hàm hợp (cạnh nhau với cơ bản)',
    aliases: ['dao ham', 'ham hop', 'chain rule', 'f(u)'],
    latex: '(f(u))\' = f\'(u)\\cdot u\'(x),\\quad (\\sin u)\' = u\'\\cos u,\\quad (e^u)\' = u\'e^u',
    conditions: 'u(x) khả vi tại x và f khả vi tại u(x).',
    trap: 'Quên nhân u\'(x) ở ngoài — lỗi mất điểm số 1 Câu 2 K26-001.',
    memoryTip: 'Đạo hàm vỏ trước, nhân đạo hàm ruột sau.',
    sourceLabel: 'Giáo trình',
    inK26Sample: true,
  },
  {
    id: 'fm-c02-diff',
    chapter: 'C02',
    bookRef: 'C02 · 3.2',
    title: 'Vi phân cấp 1 & Xấp xỉ gần đúng',
    aliases: ['vi phan', 'xap xi', 'gan dung', 'dy'],
    latex: 'df(x)=f\'(x)\\,dx,\\quad f(x_0+\\Delta x)\\approx f(x_0)+f\'(x_0)\\Delta x',
    conditions: '|\\Delta x| đủ nhỏ.',
    trap: 'Dùng độ thay vì radian cho Δx trong hàm lượng giác.',
    memoryTip: 'Tiếp tuyến thay đường cong quanh x₀.',
    sourceLabel: 'Giáo trình',
  },
  {
    id: 'fm-c02-antideriv',
    chapter: 'C02',
    bookRef: 'C02 · 3.3',
    title: 'Nguyên hàm cơ bản & Hằng số C',
    aliases: ['nguyen ham', 'ln|x|', 'hang so c'],
    latex: '\\int \\frac{dx}{x} = \\ln|x| + C,\\quad \\int x^\\alpha dx = \\frac{x^{\\alpha+1}}{\\alpha+1}+C\\;(\\alpha\\neq -1)',
    conditions: 'Nhớ dấu giá trị tuyệt đối |x| và hằng số tích phân C.',
    trap: 'Bỏ sót |x| hoặc quên + C khi làm nguyên hàm.',
    memoryTip: 'Không cận → luôn cộng C.',
    sourceLabel: 'Giáo trình',
  },
  {
    id: 'fm-c02-parts',
    chapter: 'C02',
    bookRef: 'C02 · 3.4',
    title: 'Tích phân xác định từng phần & Đổi biến',
    aliases: ['tich phan', 'tung phan', 'doi bien', 'liate', 'newton leibniz'],
    latex: '\\int_a^b u\\,dv = [uv]_a^b - \\int_a^b v\\,du',
    conditions: 'Đổi biến nhớ đổi cận; ưu tiên đặt u theo LIATE (Log, Đa thức, Lượng giác, Mũ).',
    trap: 'Quên đổi cận x → t hoặc trừ sai [F(b) - F(a)].',
    memoryTip: 'Nhất lô, nhì đa, tam lượng, tứ mũ.',
    sourceLabel: 'Giáo trình',
  },
  {
    id: 'fm-c02-volume',
    chapter: 'C02',
    bookRef: 'C02 · 3.5',
    title: 'Diện tích & Thể tích khối tròn xoay',
    aliases: ['the tich', 'dien tich', 'tron xoay'],
    latex: 'V_{Ox}=\\pi\\int_a^b |f^2(x)-g^2(x)|\\,dx',
    conditions: 'Tách cận tại giao điểm f(x) = g(x).',
    trap: 'Viết nhầm (f−g)² thay vì f²−g² hoặc quên nhân π.',
    memoryTip: 'Hiệu hai bình phương, không phải bình phương của hiệu.',
    sourceLabel: 'Giáo trình',
  },
  {
    id: 'fm-c03-schwarz',
    chapter: 'C03',
    bookRef: 'C03 · 7.3',
    title: 'Đạo hàm riêng cấp 1–2 & Định lý Schwarz',
    aliases: ['dao ham rieng', 'schwarz', 'zxy', 'zyx', 'hai bien'],
    latex: 'z\'\'_{xy} = z\'\'_{yx}\\quad (z\'\'_{xy}, z\'\'_{yx}\\text{ liên tục})',
    conditions: 'Khi tính z\'_x coi y là hằng số (và ngược lại).',
    trap: 'Đạo hàm cả y khi đang tính theo x.',
    memoryTip: 'Biến nào khác → đóng băng thành hằng số.',
    sourceLabel: 'Giáo trình',
    inK26Sample: true,
  },
  {
    id: 'fm-c04-double',
    chapter: 'C04',
    bookRef: 'C04 · 8.4–8.5',
    title: 'Tích phân kép: Descartes & Tọa độ cực',
    aliases: ['tich phan kep', 'toa do cuc', 'jacobian', 'doi thu tu'],
    latex: '\\iint_D f(x,y)\\,dx\\,dy = \\iint_{D\'} f(r\\cos\\theta,r\\sin\\theta)\\,r\\,dr\\,d\\theta',
    conditions: 'Để gán V = ∬_D f dA phải kiểm tra f(x,y) ≥ 0 trên D.',
    trap: 'Quên nhân Jacobian r trong dA = r dr dθ.',
    memoryTip: 'Cứ đổi sang cực là nhớ chữ r đi kèm.',
    sourceLabel: 'Giáo trình',
    inK26Sample: true,
  },
  {
    id: 'fm-c05-sep',
    chapter: 'C05',
    bookRef: 'C05 · 9.2.2',
    title: 'PTVP biến số phân ly (xét nghiệm mất)',
    aliases: ['phan ly', '9.2.2', 'ptvp phan ly', 'nghiem hang'],
    latex: 'h(y)y\' = g(x) \\implies H(y) = G(x) + C',
    conditions: 'Xét riêng các nghiệm hằng làm mẫu bằng 0 trước khi chia!',
    trap: 'Chia thẳng cho y hoặc y−1 làm mất nghiệm hằng (trừ 0,25đ).',
    memoryTip: 'Trước khi chia, tìm điểm làm mẫu = 0 trước.',
    sourceLabel: 'Giáo trình',
  },
  {
    id: 'fm-c05-linear',
    chapter: 'C05',
    bookRef: 'C05 · 9.2.3',
    title: 'PTVP tuyến tính cấp một',
    aliases: ['tuyen tinh cap 1', '9.2.3', 'thua so tich phan', 'a(x)', 'b(x)'],
    latex: 'y\'+p(x)y=q(x),\\; A=e^{-P}\\;(P\'=p),\\; B=\\int\\frac{q}{A}dx,\\; y=[B+C]A',
    conditions: 'Nếu đề có a(x)y\' trước, chia cả hai vế cho a(x) trước!',
    trap: 'Đặt nhầm dấu A = e^{+P} — luôn thử A\' = −pA.',
    memoryTip: 'Chia a(x) → P′=p → A=e^(−P) → y=[B+C]A.',
    sourceLabel: 'Giáo trình',
  },
  {
    id: 'fm-c05-exact',
    chapter: 'C05',
    bookRef: 'C05 · 9.2.4',
    title: 'PT vi phân toàn phần',
    aliases: ['toan phan', '9.2.4', 'my=nx', 'f(x,y)=c'],
    latex: 'Mdx+Ndy=0,\\; M_y=N_x \\implies F=\\int Mdx+\\varphi(y),\\; F(x,y)=C',
    conditions: 'M, N ∈ C¹ trên miền đơn liên.',
    trap: 'Quên cộng φ(y) hoặc kết luận chỉ ghi F thay vì F(x,y) = C.',
    memoryTip: 'Thử M_y = N_x, tích phân cộng φ(y), chốt F = C.',
    sourceLabel: 'Giáo trình',
    inK26Sample: true,
  },
  {
    id: 'fm-c05-newton',
    chapter: 'C05',
    bookRef: 'C05 · 9.3 [GV bổ sung]',
    title: 'Định luật nguội dần Newton',
    aliases: ['newton', 'nguoi dan', 'nhiet do', '9.3'],
    latex: 'T\'=-k(T-T_m)\\;(k>0) \\implies T(t)=T_m+(T_0-T_m)e^{-kt}',
    conditions: 'T_m không đổi; viết đủ 3 dòng giải phân ly khi làm tự luận.',
    trap: 'Làm tròn k quá sớm hoặc quên rút gọn phân số trong ln.',
    memoryTip: 'Giữ e^(−kt₁) dạng phân số tối giản rồi lũy thừa.',
    sourceLabel: 'Giảng viên bổ sung',
    inK26Sample: true,
  },
  {
    id: 'fm-c06-det-inv',
    chapter: 'C06',
    bookRef: 'C06 · 6.4–6.7',
    title: 'Định thức, Chuyển vị & Nghịch đảo',
    aliases: ['dinh thuc', 'det', 'chuyen vi', 'nghich dao', 'ma tran'],
    latex: '(AB)^T=B^TA^T,\\quad (AB)^{-1}=B^{-1}A^{-1},\\quad \\det(kA)=k^n\\det(A)',
    conditions: 'A khả nghịch ⇔ det(A) ≠ 0 ⇔ rank(A) = n.',
    trap: 'Nhầm AX = B (→ A⁻¹B) với XA = B (→ BA⁻¹).',
    memoryTip: 'Ma trận nhân KHÔNG giao hoán — đọc trái/phải cẩn thận.',
    sourceLabel: 'Giáo trình',
    inK26Sample: true,
  },
  {
    id: 'fm-c06-68-t',
    chapter: 'C06',
    bookRef: 'C06 · 6.8 [GV bổ sung]',
    title: 'Ma trận tịnh tiến 2D tọa độ thuần nhất',
    aliases: ['tinh tien', '6.8', 'thuan nhat', '1.4.1', 'translation'],
    latex: 'T=\\begin{pmatrix}1&0&t_x\\\\0&1&t_y\\\\0&0&1\\end{pmatrix},\\quad M=\\begin{pmatrix}x\\\\y\\\\1\\end{pmatrix}',
    conditions: 'Quy ước vector cột, nhân bên TRÁI: M\' = TM.',
    trap: 'Đặt (t_x, t_y) vào hàng cuối thay vì cột cuối.',
    memoryTip: 'Vector cột → tịnh tiến nằm ở cột thứ 3.',
    sourceLabel: 'Giảng viên bổ sung',
    inK26Sample: true,
  },
  {
    id: 'fm-c06-68-rot',
    chapter: 'C06',
    bookRef: 'C06 · 6.8 [GV bổ sung]',
    title: 'Ma trận quay 2D quanh gốc O',
    aliases: ['quay', 'rotation', '6.8', '1.4.2', 'r_alpha'],
    latex: 'R_\\alpha=\\begin{pmatrix}\\cos\\alpha&-\\sin\\alpha&0\\\\\\sin\\alpha&\\cos\\alpha&0\\\\0&0&1\\end{pmatrix}',
    conditions: 'α > 0 ngược chiều KĐH; thuận chiều thay α bằng −α. Bật DEG khi nhập độ!',
    trap: 'Quay thuận chiều nhưng nhập +α hoặc quên đổi RAD → DEG.',
    memoryTip: 'Bảo toàn x² + y² tính từ điểm trung gian ngay trước phép quay.',
    sourceLabel: 'Giảng viên bổ sung',
    inK26Sample: true,
  },
  {
    id: 'fm-c06-68-comp',
    chapter: 'C06',
    bookRef: 'C06 · 6.8 & 6.9.6',
    title: 'Ghép tịnh tiến & quay (R_α T ≠ T R_α)',
    aliases: ['ket hop', 'r_alpha t', 't r_alpha', '6.9.6', 'k26-001'],
    latex: 'R_\\alpha T=\\begin{pmatrix}c&-s&ct_x-st_y\\\\s&c&st_x+ct_y\\\\0&0&1\\end{pmatrix} \\neq TR_\\alpha=\\begin{pmatrix}c&-s&t_x\\\\s&c&t_y\\\\0&0&1\\end{pmatrix}',
    conditions: 'Ma trận sát vector điểm M nhất tác động trước.',
    trap: 'Đề "tịnh tiến rồi quay" nhưng nhân nhầm TR_α.',
    memoryTip: 'T rồi R → viết R·T; R rồi T → viết T·R.',
    sourceLabel: 'Giảng viên bổ sung',
    inK26Sample: true,
  },
];

export const K26_001_MCQS: K26McqItem[] = [
  {
    id: 'k26-tn-01',
    number: 1,
    chapter: 'C01',
    topic: 'Lượng giác (RAD)',
    mode: 'RAD',
    prompt: '*(Mẫu K26-001 · Chế độ RAD)* Giá trị gần đúng của $2\\sin(3) - 5\\cos(4{,}5)$ là:',
    options: ['$-1{,}3362$', '$0{,}8421$', '$2{,}1145$', '$1{,}3362$'],
    correctIndex: 3,
    explanation: 'Đặt Casio ở **RAD**: $2\\sin(3) - 5\\cos(4{,}5) \\approx 2(0{,}14112) - 5(-0{,}21080) \\approx 1{,}3362$.',
  },
  {
    id: 'k26-tn-02',
    number: 2,
    chapter: 'C02',
    topic: 'Đạo hàm hàm hợp (RAD)',
    mode: 'RAD',
    prompt: '*(Mẫu K26-001 · Chế độ RAD)* Cho hàm số $f(x) = \\sin(-3x + 0{,}5)$. Giá trị gần nhất với giá trị của $f\'(10)$ là:',
    options: ['$-0{,}0778$', '$1{,}0150$', '$-1{,}0150$', '$-0{,}2334$'],
    correctIndex: 1,
    explanation: 'Đạo hàm hàm hợp: $f\'(x) = -3\\cos(-3x + 0{,}5)$. Đặt Casio ở **RAD**: $f\'(10) = -3\\cos(-29{,}5) \\approx 1{,}0150$.',
  },
  {
    id: 'k26-tn-03',
    number: 3,
    chapter: 'C01',
    topic: 'Nghiệm lượng giác thuộc (−π, 0)',
    mode: 'RAD',
    prompt: '*(Mẫu K26-001 · Chế độ RAD)* Nghiệm của $\\cos x = \\frac{1}{6}$ thuộc khoảng $(-\\pi, 0)$ xấp xỉ:',
    options: ['$1{,}4033$', '$-1{,}7383$', '$-1{,}4033$', '$4{,}8799$'],
    correctIndex: 2,
    explanation: 'Do $\\arccos(1/6) \\approx 1{,}4033 > 0$, nghiệm thuộc $(-\\pi, 0)$ là $-\\arccos(1/6) \\approx -1{,}4033$.',
  },
  {
    id: 'k26-tn-04',
    number: 4,
    chapter: 'C06',
    topic: 'Chuyển vị ma trận',
    mode: 'NONE',
    prompt: '*(Mẫu K26-001)* Cho ma trận $A = \\begin{pmatrix} 2 & -7 \\\\ 1 & -3 \\end{pmatrix}$. Tìm ma trận chuyển vị của ma trận $A$:',
    options: [
      '$\\begin{pmatrix} 2 & 1 \\\\ -7 & -3 \\end{pmatrix}$',
      '$\\begin{pmatrix} -7 & -3 \\\\ 2 & 1 \\end{pmatrix}$',
      '$\\begin{pmatrix} -7 & 2 \\\\ -3 & 1 \\end{pmatrix}$',
      '$\\begin{pmatrix} 2 & -3 \\\\ -7 & 1 \\end{pmatrix}$',
    ],
    correctIndex: 0,
    explanation: 'Đổi hàng thành cột: hàng 1 $(2, -7)$ thành cột 1, hàng 2 $(1, -3)$ thành cột 2.',
  },
  {
    id: 'k26-tn-05',
    number: 5,
    chapter: 'C06',
    topic: 'Định thức cấp 2',
    mode: 'NONE',
    prompt: '*(Mẫu K26-001)* Cho ma trận $A = \\begin{pmatrix} -2 & -4 \\\\ -6 & -8 \\end{pmatrix}$. Tính định thức của ma trận $A$:',
    options: ['$8$', '$40$', '$-40$', '$-8$'],
    correctIndex: 3,
    explanation: '$\\det(A) = (-2)(-8) - (-4)(-6) = 16 - 24 = -8$.',
  },
  {
    id: 'k26-tn-06',
    number: 6,
    chapter: 'C06',
    topic: 'Nghiệm hệ tuyến tính 3 ẩn',
    mode: 'NONE',
    prompt: '*(Mẫu K26-001)* Giải hệ phương trình: $\\begin{cases} x + 2y + 3z = 9 \\\\ 2x - 3y + z = 10 \\\\ x + 4y - 3z = -11 \\end{cases}$',
    options: [
      '$x = 3;\\; y = 3;\\; z = -1$',
      '$x = -1;\\; y = 3;\\; z = 2$',
      '$x = 2;\\; y = -1;\\; z = 3$',
      '$x = 3;\\; y = -1;\\; z = 2$',
    ],
    correctIndex: 2,
    explanation: 'Thay $(2, -1, 3)$ vào cả 3 phương trình: $2 - 2 + 9 = 9$, $4 + 3 + 3 = 10$, $2 - 4 - 9 = -11$ ✓.',
  },
  {
    id: 'k26-tn-07',
    number: 7,
    chapter: 'C06',
    topic: 'Ma trận nghịch đảo',
    mode: 'NONE',
    prompt: '*(Mẫu K26-001)* Cho ma trận $A = \\begin{pmatrix} -1 & 2 \\\\ -6 & 13 \\end{pmatrix}$. Tìm ma trận nghịch đảo của ma trận $A$:',
    options: [
      '$\\begin{pmatrix} -13 & -6 \\\\ 2 & 1 \\end{pmatrix}$',
      '$\\begin{pmatrix} -1 & 2 \\\\ -6 & 13 \\end{pmatrix}$',
      '$\\begin{pmatrix} 13 & 2 \\\\ -6 & -1 \\end{pmatrix}$',
      '$\\begin{pmatrix} -13 & 2 \\\\ -6 & 1 \\end{pmatrix}$',
    ],
    correctIndex: 3,
    explanation: '$\\det(A) = (-1)(13) - (2)(-6) = -1 \\neq 0$. Nên $A^{-1} = \\frac{1}{-1}\\begin{pmatrix}13 & -2 \\\\ 6 & -1\\end{pmatrix} = \\begin{pmatrix}-13 & 2 \\\\ -6 & 1\\end{pmatrix}$.',
  },
  {
    id: 'k26-tn-08',
    number: 8,
    chapter: 'C03',
    topic: 'Đạo hàm riêng',
    mode: 'NONE',
    prompt: '*(Mẫu K26-001)* Cho hàm hai biến $f(x, y) = 6x^4 y^8$. Tính $\\frac{\\partial f}{\\partial x}$:',
    options: ['$24x^3 y^8$', '$3x^2 y^8$', '$8x^3 y^7$', '$24x^2 y^7$'],
    correctIndex: 0,
    explanation: 'Coi $y$ là hằng số: $\\frac{\\partial f}{\\partial x} = 6 \\cdot 4x^3 \\cdot y^8 = 24x^3 y^8$.',
  },
  {
    id: 'k26-tn-09',
    number: 9,
    chapter: 'C04',
    topic: 'Tích phân kép [Nghi vấn đề gốc]',
    mode: 'NONE',
    prompt: '*(Mẫu K26-001 · Đã đối chiếu ảnh PDF — KHÔNG chấm 0)* Tính tích phân kép $\\iint_D 6x^3 y\\,dxdy$ với $D$ là miền phẳng giới hạn bởi $y = x^2$ và $y = 3x$. Giá trị gần nhất của $I$ là:',
    options: ['$2730{,}6667$', '$682{,}6667$', '$2808{,}6857$', '$8192$'],
    correctIndex: 1,
    explanation: 'Đã kiểm chứng trực quan PDF gốc: đúng hệ số $6$, mũ $x^3$, biên $y=x^2$ và $y=3x$. Giá trị chính xác $\\int_0^3 (27x^5 - 3x^7)\\,dx = \\frac{6561}{8} = 820{,}125$. Phương án B gần nhất về số học nhưng lệch tới **$137{,}4583$**. Hệ thống **tắt chấm tự động câu này và không tính 0 điểm** để chờ giảng viên xác nhận.',
    pendingVerification: true,
    pendingNote: 'Đã đối chiếu PDF gốc K26-001 Câu 9: giá trị đúng 6561/8 = 820,125 không khớp A/B/C/D (B lệch 137,4583) — tắt chấm tự động chờ GV xác nhận.',
  },
  {
    id: 'k26-tn-10',
    number: 10,
    chapter: 'C05',
    topic: 'Phương trình vi phân toàn phần',
    mode: 'NONE',
    prompt: '*(Mẫu K26-001)* Giải phương trình vi phân $(4x + 2y)\\,dx + (2x + 6y)\\,dy = 0$:',
    options: [
      '$5x^2 + xy + 8y^2 = C$',
      '$4x^2 + 2xy + 6y^2 = C$',
      '$2x^2 + 2xy + 3y^2 = C$',
      '$2x^2 + y^2 + 2xy + 6y^2 = C$',
    ],
    correctIndex: 2,
    explanation: 'Kiểm tra $M_y = 2 = N_x$ (toàn phần). $F = 2x^2 + 2xy + 3y^2$. Nghiệm tổng quát phải viết đủ **$2x^2 + 2xy + 3y^2 = C$** *(phương án D giữ nguyên bản in gốc)* .',
  },
];

export const MATH101_ESSAY_PROBLEMS: MathEssayProblem[] = [
  {
    id: 'essay-m1-923',
    code: 'MẪU 1',
    chapter: 'C05',
    bookRef: 'C05 · 9.2.3',
    title: 'PTVP tuyến tính cấp một (Bài mẫu đã kiểm toán)',
    sourceLabel: 'Tự biên soạn',
    maxPoints: 2,
    prompt: 'Giải bài toán giá trị ban đầu: $y\' + 2y = 4$, với $y(0) = 1$.',
    hints: [
      'Nhận dạng: đây là dạng tuyến tính cấp một $y\' + p(x)y = q(x)$. Xác định $p(x)$ và $q(x)$ trước.',
      'Công thức: chọn $P\' = p$, đặt $A = e^{-P}$, $B = \\int \\frac{q}{A}\\,dx$, nghiệm $y = [B + C]A$.',
      'Với $p(x) = 2$, $q(x) = 4$: $P(x) = 2x \\implies A(x) = e^{-2x}$ (tự kiểm: $A\' = -2e^{-2x} = -pA$ ✓).',
      'Tính $B = \\int \\frac{4}{e^{-2x}}\\,dx = \\int 4e^{2x}\\,dx = 2e^{2x}$. Suy ra $y = [2e^{2x} + C]e^{-2x} = 2 + Ce^{-2x}$.',
      'Thay $y(0) = 1 \\implies 2 + C = 1 \\implies C = -1 \\implies y = 2 - e^{-2x}$.',
    ],
    rubric: [
      { label: 'Nhận dạng đúng 9.2.3: p(x) = 2, q(x) = 4', points: 0.25 },
      { label: 'Công thức chuẩn A = e^(−P), y = [B+C]A', points: 0.25 },
      { label: 'Tính đúng A = e^(−2x) và B = 2e^(2x)', points: 0.5 },
      { label: 'Viết nghiệm tổng quát y = 2 + Ce^(−2x) & tìm C = −1', points: 0.75 },
      { label: 'Kết luận y = 2 − e^(−2x) và thử lại cả 2 điều kiện', points: 0.25 },
    ],
    solutionMarkdown: `1. $p(x) = 2, q(x) = 4$. Chọn $P(x) = 2x \\implies A(x) = e^{-2x}$ (kiểm tra $A' = -2A = -pA$).
2. $B(x) = \\int 4e^{2x}\\,dx = 2e^{2x}$.
3. Nghiệm tổng quát: $y = [2e^{2x} + C]e^{-2x} = 2 + Ce^{-2x}$.
4. Điều kiện đầu $y(0) = 1 \\implies 2 + C = 1 \\implies C = -1$.
5. **Kết luận:** $y = 2 - e^{-2x}$. Thử lại: $y' + 2y = 2e^{-2x} + 4 - 2e^{-2x} = 4$ và $y(0) = 1$ ✓.`,
    expectedSummary: 'y(x) = 2 − e^(−2x)',
    equivalentNote: 'Chấp nhận cả cách thừa số tích phân μ(x) = e^(2x) hoặc phương trình phân ly dy/(4−2y) = dx miễn đủ bước và đúng điều kiện.',
  },
  {
    id: 'essay-m2-newton',
    code: 'MẪU 2',
    chapter: 'C05',
    bookRef: 'C05 · 9.3 [GV bổ sung]',
    title: 'Định luật nguội dần Newton (rút gọn 320/13)',
    sourceLabel: 'Giảng viên bổ sung',
    maxPoints: 2,
    prompt: 'Giải $T\' = -k(T - 25)$ ($k > 0$) với $T(0) = 90\\,^\\circ\\text{C}$, $T(10) = 65\\,^\\circ\\text{C}$ ($t$ tính bằng phút). Tìm $k$ và $T(20)$.',
    hints: [
      'Nhận dạng: đây là mô hình nguội dần Newton (Giảng viên bổ sung), có thể giải bằng biến số phân ly.',
      'Viết 3 dòng giải phân ly: $\\frac{dT}{T-25} = -k\\,dt \\implies T(t) = 25 + Ce^{-kt}$.',
      'Thay $T(0) = 90 \\implies C = 65$. Từ $T(10) = 65$ lập $e^{-10k} = \\frac{40}{65} = \\frac{8}{13}$.',
      'Suy ra $k = \\frac{1}{10}\\ln\\frac{13}{8}$. Khi tính $T(20)$, dùng $(e^{-10k})^2 = \\left(\\frac{8}{13}\\right)^2 = \\frac{64}{169}$.',
      '$T(20) = 25 + 65\\cdot\\frac{64}{169} = 25 + \\frac{320}{13} = \\frac{645}{13} \\approx 49{,}62\\,^\\circ\\text{C}$.',
    ],
    rubric: [
      { label: 'Ghi đúng phương trình T′ = −k(T−25), k > 0', points: 0.25 },
      { label: 'Giải phân ly 3 dòng thu T(t) = 25 + 65e^(−kt)', points: 0.25 },
      { label: 'Tìm e^(−10k) = 8/13 và k = ln(13/8)/10', points: 0.5 },
      { label: 'Tính T(20) dùng (8/13)² tránh sai số làm tròn', points: 0.75 },
      { label: 'Rút gọn 645/13 ≈ 49,62 °C kèm đơn vị', points: 0.25 },
    ],
    solutionMarkdown: `- $T(t) = 25 + 65e^{-kt}$.
- $T(10) = 65 \\implies e^{-10k} = \\frac{40}{65} = \\frac{8}{13} \\implies k = \\frac{1}{10}\\ln\\frac{13}{8} \\approx 0{,}04855\\text{ phút}^{-1}$.
- $T(20) = 25 + 65\\left(\\frac{8}{13}\\right)^2 = 25 + \\frac{320}{13} = \\frac{645}{13} \\approx 49{,}62\\,^\\circ\\text{C}$.`,
    expectedSummary: 'k = ln(13/8)/10; T(20) = 645/13 ≈ 49,62 °C',
    equivalentNote: 'Chấp nhận k = −(1/10)ln(8/13) và T(20) = 25 + 320/13 hoặc 645/13.',
  },
  {
    id: 'k26-tl-01',
    code: 'K26 · TL1',
    chapter: 'C01',
    bookRef: 'C01 · Mục 9',
    title: 'Góc nâng và độ cao giữa hai đảo',
    sourceLabel: 'Đề mẫu K26-001',
    inK26Sample: true,
    angleMode: 'DEG',
    maxPoints: 1.75,
    prompt: 'Từ hai đảo cách nhau $24\\text{ km}$ ở **hai phía đối diện** chân đường cao, góc nâng tới đỉnh lần lượt là $55^\\circ$ và $38^\\circ$. Tìm độ cao $h$ (chế độ **DEG**).',
    hints: [
      'Đặt hình chiếu chân đường cao $H$ nằm giữa hai điểm $A, B$. Nêu rõ $AH + HB = 24\\text{ km}$.',
      'Trong hai tam giác vuông: $AH = \\frac{h}{\\tan 55^\\circ}$ và $HB = \\frac{h}{\\tan 38^\\circ}$.',
      'Cộng hai đoạn ngang: $h\\left(\\frac{1}{\\tan 55^\\circ} + \\frac{1}{\\tan 38^\\circ}\\right) = 24$.',
      'Bấm Casio chế độ **DEG**: $\\cot 55^\\circ + \\cot 38^\\circ \\approx 1{,}980149$.',
      'Suy ra $h \\approx \\frac{24}{1{,}980149} \\approx 12{,}1203\\text{ km}$.',
    ],
    rubric: [
      { label: 'Vẽ hình / đặt H giữa A, B (ghi rõ khác phía!)', points: 0.25 },
      { label: 'Hệ thức lượng giác đúng AH, HB theo h', points: 0.5 },
      { label: 'Phương trình h(1/tan55° + 1/tan38°) = 24', points: 0.5 },
      { label: 'Bấm đúng DEG: h ≈ 12,1203 km kèm đơn vị', points: 0.5 },
    ],
    solutionMarkdown: `Vì hình chiếu $H$ nằm **giữa** hai đảo (hai điểm quan sát khác phía chân đường cao):
$$\\frac{h}{\\tan 55^\\circ} + \\frac{h}{\\tan 38^\\circ} = 24 \\implies h = \\frac{24}{\\cot 55^\\circ + \\cot 38^\\circ} \\approx 12{,}1203\\text{ km}.$$`,
    expectedSummary: 'h ≈ 12,1203 km (chế độ DEG)',
    equivalentNote: 'Chấp nhận dạng cot hoặc 1/tan; lưu ý nếu đề đổi thành cùng phía thì phải dùng dấu TRỪ.',
  },
  {
    id: 'k26-tl-02',
    code: 'K26 · TL2',
    chapter: 'C06',
    bookRef: 'C06 · 6.8 & 6.9.6',
    title: 'Tịnh tiến (2; 5) rồi quay +106° tọa độ thuần nhất',
    sourceLabel: 'Giảng viên bổ sung',
    inK26Sample: true,
    angleMode: 'DEG',
    maxPoints: 1.75,
    prompt: 'Cho $M(2; 4)$ tịnh tiến theo $\\vec{v} = (2; 5)$ rồi quay ngược chiều kim đồng hồ $106^\\circ$ quanh gốc $O$. Viết ma trận kết hợp và tính $N$.',
    hints: [
      'Dùng vector cột $M = (2, 4, 1)^T$, chuyển Casio sang chế độ **DEG**.',
      'Lập ma trận $T(2,5)$ và $R_{106^\\circ}$ ($c = \\cos 106^\\circ$, $s = \\sin 106^\\circ$).',
      'Tịnh tiến rồi quay $\\implies A = R_{106^\\circ} \\cdot T$ (T sát M tác động trước!).',
      'Tính $A = \\begin{pmatrix} c & -s & 2c-5s \\\\ s & c & 2s+5c \\\\ 0 & 0 & 1 \\end{pmatrix}$, trung gian $M\' = (4; 9)$.',
      'Nhân $AM = (4c-9s, 4s+9c, 1)^T \\implies N \\approx (-9{,}7539;\\; 1{,}3643)$; kiểm tra $|OM\'|^2 = |ON|^2 = 97$.',
    ],
    rubric: [
      { label: 'Lập đúng ma trận T và R₁₀₆° (vector cột)', points: 0.5 },
      { label: 'Chọn đúng thứ tự A = R₁₀₆° · T', points: 0.25 },
      { label: 'Tính đúng ma trận kết hợp A', points: 0.5 },
      { label: 'Tính N ≈ (−9,7539; 1,3643) & thử |ON|² = 97', points: 0.5 },
    ],
    solutionMarkdown: `Trung gian $M'(4; 9)$, $|OM'|^2 = 97$. Ma trận kết hợp $A = R_{106^\\circ}T$:
$$A\\cdot M = \\begin{pmatrix}4c - 9s\\\\4s + 9c\\\\1\\end{pmatrix} \\approx \\begin{pmatrix}-9{,}7539\\\\1{,}3643\\\\1\\end{pmatrix}.$$
Kiểm tra: $(-9{,}7539)^2 + (1{,}3643)^2 \\approx 97{,}00$ ✓.`,
    expectedSummary: 'N ≈ (−9,7539; 1,3643)',
    equivalentNote: 'Nếu dùng vector hàng phải giữ nhất quán nhân bên phải M·Tᵀ·Rᵀ.',
  },
  {
    id: 'k26-tl-03',
    code: 'K26 · TL3',
    chapter: 'C04',
    bookRef: 'C04 · 8.4',
    title: 'Thể tích chi tiết kỹ thuật trên miền chữ nhật',
    sourceLabel: 'Đề mẫu K26-001',
    inK26Sample: true,
    maxPoints: 1.75,
    prompt: '*(Đã đối chiếu hình gốc PDF trang 3: gốc $O$ tại đỉnh đáy $z=0$, $Ox$ dọc cạnh $a = 3{,}9\\text{ cm}$, $Oy$ dọc cạnh $b = 4{,}7\\text{ cm}$, $Oz$ hướng lên.)* Tính thể tích chi tiết trên $D = [0; 3{,}9] \\times [0; 4{,}7]$, mặt trên $f(x, y) = 0{,}18xy - x - y + 9$.',
    hints: [
      'Kiểm chứng điều kiện $f(x, y) \\ge 0$ trên $D$ trước khi gán $V = \\iint_D f\\,dA$!',
      'Vì $f_x = 0{,}18y - 1 < 0$ và $f_y = 0{,}18x - 1 < 0$ trên $D$, GTNN đạt tại góc $(3{,}9; 4{,}7)$: $f = 3{,}6994 > 0$ ✓.',
      'Thiết lập $V = \\int_0^a \\int_0^b (0{,}18xy - x - y + 9)\\,dy\\,dx$.',
      'Thu gọn công thức giải tích: $V = ab\\left(9 - \\frac{a+b}{2} + \\frac{0{,}18ab}{4}\\right)$.',
      'Thay $a = 3{,}9$, $b = 4{,}7 \\implies V = 101{,}2705005\\text{ cm}^3$.',
    ],
    rubric: [
      { label: 'Xác định D = [0; 3,9] × [0; 4,7] & kiểm f ≥ 0', points: 0.25 },
      { label: 'Thiết lập tích phân kép đúng cận', points: 0.5 },
      { label: 'Tính đúng từng số hạng tích phân lặp', points: 0.75 },
      { label: 'Kết luận V ≈ 101,2705 cm³ (101,2705005 cm³)', points: 0.25 },
    ],
    solutionMarkdown: `Kiểm tra $f(x,y) > 0$ trên $D$: $f_x = 0{,}18y - 1 < 0, f_y = 0{,}18x - 1 < 0 \\implies \\min_D f = f(3{,}9; 4{,}7) = 3{,}6994 > 0$ ✓.
$$V = \\int_0^a\\int_0^b f(x,y)\\,dy\\,dx = ab\\left(9 - \\frac{a+b}{2} + \\frac{0{,}18ab}{4}\\right) = 101{,}2705005\\text{ cm}^3.$$`,
    expectedSummary: 'V = 101,2705005 cm³',
    equivalentNote: 'Đổi thứ tự dx dy hay dy dx đều cho cùng kết quả vì D là hình chữ nhật.',
  },
  {
    id: 'k26-tl-04',
    code: 'K26 · TL4',
    chapter: 'C05',
    bookRef: 'C05 · 9.3 [GV bổ sung]',
    title: 'Định luật nguội dần Newton (ngắt điện 280 °C → 44 °C)',
    sourceLabel: 'Giảng viên bổ sung',
    inK26Sample: true,
    maxPoints: 1.75,
    prompt: 'Bề mặt bàn ủi vừa ngắt điện có nhiệt độ $280\\,^\\circ\\text{C}$. Sau $2$ phút để trong môi trường $24\\,^\\circ\\text{C}$, nhiệt độ giảm còn $246\\,^\\circ\\text{C}$. a) Viết PTVP và tìm nghiệm. b) Tính thời gian nguội đến ngưỡng an toàn $44\\,^\\circ\\text{C}$ (mặc định tính từ lúc ngắt điện $t = 0$).',
    hints: [
      'Lập $T\' = -k(T - 24)$ ($k > 0$) và giải phân ly thu $T(t) = 24 + 256e^{-kt}$.',
      'Thay $T(2) = 246 \\implies 256e^{-2k} = 222 \\implies e^{-2k} = \\frac{111}{128}$.',
      'Suy ra $k = \\frac{1}{2}\\ln\\frac{128}{111} \\approx 0{,}07125003\\text{ phút}^{-1}$ (chú ý $k > 0$).',
      'Giải $T(t) = 44 \\implies 256e^{-kt} = 20 \\implies e^{kt} = \\frac{64}{5}$.',
      '$t = \\frac{\\ln(64/5)}{k} \\approx 35{,}7817\\text{ phút}$ kể từ lúc ngắt điện (hoặc $\\approx 33{,}7817\\text{ phút}$ kể từ lần đo thứ hai $t = 2$).',
    ],
    rubric: [
      { label: 'Lập PTVP & giải phân ly T(t) = 24 + 256e^(−kt)', points: 0.5 },
      { label: 'Tìm đúng k = ½ ln(128/111) ≈ 0,07125003 phút⁻¹', points: 0.5 },
      { label: 'Lập phương trình e^(kt) = 64/5', points: 0.5 },
      { label: 'Kết luận t ≈ 35,7817 phút từ t=0 (33,7817 phút từ t=2)', points: 0.25 },
    ],
    solutionMarkdown: `- $T(t) = 24 + 256e^{-kt}$.
- $T(2) = 246 \\implies e^{-2k} = \\frac{222}{256} = \\frac{111}{128} \\implies k = \\frac{1}{2}\\ln\\frac{128}{111} \\approx 0{,}07125003\\text{ phút}^{-1}$ ($k > 0$).
- $T(t) = 44 \\implies e^{kt} = \\frac{256}{20} = \\frac{64}{5} \\implies t = \\frac{\\ln(64/5)}{k} \\approx 35{,}7817\\text{ phút}$ (tính từ $t = 0$; nếu tính từ lần đo thứ 2 là $33{,}7817\\text{ phút}$).`,
    expectedSummary: 'k = ½ln(128/111); t ≈ 35,7817 phút (33,7817 phút từ t=2)',
    equivalentNote: 'Chấp nhận k = (1/2)ln(256/222) và t = 2 ln(64/5) / ln(128/111).',
  },
];

export const CASIO_FX880_GUIDE_ITEMS: CasioGuideItem[] = [
  {
    id: 'casio-rad-deg',
    title: 'Đổi nhanh chế độ góc RAD ↔ DEG',
    purpose: 'Tránh sai toàn bộ câu lượng giác (RAD) và góc nâng / quay 6.8 (DEG).',
    steps: [
      'Quan sát ký hiệu chữ nhỏ trên thanh trạng thái màn hình: **R** (Radian) hoặc **D** (Degree).',
      'Bấm **SETTINGS → Calc Settings → Angle Unit**, chọn **Radian** (khi làm C01/C02/K26 TN 1–3) hoặc **Degree** (khi làm K26 TL1 góc nâng, TL2 quay 106°).',
    ],
    trap: 'Đề K26-001 chuyển thẳng từ RAD (TN 1–3) sang DEG (TL1–TL2) — luôn nhìn thanh trạng thái trước khi bấm `=`.',
    verificationStatus: 'Đã kiểm chuẩn dòng ClassWiz',
  },
  {
    id: 'casio-deriv-int',
    title: 'Kiểm tra đạo hàm tại điểm & tích phân xác định',
    purpose: 'Đối chiếu nhanh bài C02 (không thay cho các bước tự luận trên giấy!).',
    steps: [
      'Bấm **CATALOG → Func Analysis → Derivative (`d/dx`)** để kiểm tra đạo hàm tại 1 giá trị lẻ (VD $x = 1{,}23$).',
      'So giá trị `d/dx` của đề với biểu thức đạo hàm em vừa giải tay — khớp 4 chữ số thập phân là cực kỳ an toàn.',
      'Tương tự, chọn **Integration ($\\int_a^b$)** trong `CATALOG → Func Analysis` để so với kết quả Newton–Leibniz.',
    ],
    trap: 'Khi có $\\sin/\\cos/\\tan$, máy **bắt buộc** đang ở chế độ **RAD**.',
    verificationStatus: 'Đã kiểm chuẩn dòng ClassWiz',
  },
  {
    id: 'casio-matrix-68',
    title: 'Ma trận: định thức, nghịch đảo & phép nhân 6.8',
    purpose: 'Kiểm tra nhanh bài C06 (det, $A^{-1}$, nhân $R_\\alpha \\cdot T \\cdot M$).',
    steps: [
      'Bấm **HOME → Matrix → TOOLS → Define MatA / MatB** (cỡ $2\\times 2$ hoặc $3\\times 3$).',
      'Bấm **CATALOG → Matrix → Matrix Calc** để lấy **`Determinant`**, **`Transposition`** (tên chuẩn trên ClassWiz CW), hoặc dùng phím **`x⁻¹`** cho $MatA^{-1}$.',
      'Với Câu 2 K26-001: lưu $R_{106^\\circ}$ vào MatA (chế độ DEG), $T(2,5)$ vào MatB, $M=(2,4,1)^T$ vào MatC → tính `MatA × MatB × MatC`.',
    ],
    trap: 'Không dùng `MatB × MatA` khi đề nói "tịnh tiến rồi quay"!',
    verificationStatus: 'Cần đối chiếu nhãn phím trên bản PLUS thực tế',
  },
  {
    id: 'casio-linear-sys',
    title: 'Giải hệ tuyến tính 2–4 ẩn & đối chiếu ngược',
    purpose: 'Kiểm tra đáp án Cramer / Gauss ở mục 6.6.',
    steps: [
      'Bấm **HOME → Equation → Simul Equation**, chọn số ẩn (2, 3 hoặc 4).',
      'Nhập đúng thứ tự hệ số $a_i x + b_i y + c_i z = d_i$ (số tự do $d_i$ nằm **vế phải**).',
      'Ghi lại nghiệm và thay ngược vào ít nhất 1 phương trình gốc.',
    ],
    trap: 'Nhập nhầm dấu $d_i$ do chưa chuyển hằng số sang vế phải.',
    verificationStatus: 'Đã kiểm chuẩn dòng ClassWiz',
  },
];

// Đồ thị liên kết sư phạm cho cả Toán Cao Cấp (MATH101 · 17 bài · 6 chương)
// và Toán Rời Rạc (MATH201 · 12 bài · 4 chương).
// Mọi văn bản dùng plain text sạch (không raw backtick / $ / **) để hiển thị mượt trên dải liên kết.

export interface MathLessonEdge {
  id: string;
  reason: string;
}

export interface MathLessonLinkMeta {
  lessonId: string;
  stage: string;
  shortLabel: string;
  examFocus: string;
  prerequisites: MathLessonEdge[];
  unlocks: MathLessonEdge[];
  relatedIds: string[];
  carryForwardTip: string;
  commonLinkPitfall: string;
}

export interface MathSpineMilestone {
  stage: string;
  label: string;
  focus: string;
  outcome: string;
}

// ============================================================================
// 1. TOÁN CAO CẤP (MATH101 · 17 bài · 6 chương C01 → C06)
// ============================================================================

export const CALCULUS_SPINE_MILESTONES: readonly MathSpineMilestone[] = [
  {
    stage: 'calc-c01',
    label: 'C01 · Lượng giác',
    focus: 'Hệ thức, cung đặc biệt & hạ bậc',
    outcome: 'Xử lý nhanh dấu sin/cos, hạ bậc cho tích phân và ma trận quay R_α.',
  },
  {
    stage: 'calc-c02',
    label: 'C02 · Hàm số một biến',
    focus: 'Đạo hàm, vi phân & tích phân',
    outcome: 'Thành thạo đạo hàm hàm hợp, đổi biến, từng phần và bài toán tối ưu.',
  },
  {
    stage: 'calc-c03',
    label: 'C03 · Hàm số hai biến',
    focus: 'Miền xác định & đạo hàm riêng',
    outcome: 'Vẽ nhanh miền D, tính đạo hàm riêng cấp 1–2 và kiểm tra Schwarz.',
  },
  {
    stage: 'calc-c04',
    label: 'C04 · Tích phân kép',
    focus: 'Descartes, đổi thứ tự & tọa độ cực',
    outcome: 'Giải trọn Câu TL3 K26-001, đổi thứ tự 4 bước và nhớ Jacobian r.',
  },
  {
    stage: 'calc-c05',
    label: 'C05 · Phương trình vi phân',
    focus: 'Phân ly, tuyến tính, toàn phần & Newton',
    outcome: 'Nhận dạng đúng 4 dạng PTVP và giải trọn Câu TL4 Nguội dần Newton.',
  },
  {
    stage: 'calc-c06',
    label: 'C06 · Ma trận & Biến đổi 2D',
    focus: 'Định thức, Gauss, A⁻¹ & tọa độ thuần nhất',
    outcome: 'Giải hệ, tìm nghịch đảo và giải trọn Câu TL2 Tịnh tiến + Quay 2D.',
  },
];

export const CALCULUS_LESSON_ORDER: readonly string[] = [
  'calc-01-trig-foundations',
  'calc-02-trig-formulas-apps',
  'calc-03-single-diff',
  'calc-04-integrals',
  'calc-05-single-apps',
  'calc-06-bivariate-domain-graph',
  'calc-07-partial-derivatives',
  'calc-08-double-integral-cartesian',
  'calc-09-change-order',
  'calc-10-polar-double-integral',
  'calc-11-ode-separable-linear',
  'calc-12-ode-exact',
  'calc-13-ode-apps-newton',
  'calc-14-matrix-det-rank',
  'calc-15-linear-systems',
  'calc-16-matrix-inverse-apps',
  'calc-17-homogeneous-2d-transforms',
];

export const CALCULUS_LESSON_GRAPH: Record<string, MathLessonLinkMeta> = {
  'calc-01-trig-foundations': {
    lessonId: 'calc-01-trig-foundations',
    stage: 'calc-c01',
    shortLabel: 'Hệ thức & Cung đặc biệt',
    examFocus: 'Dấu góc phần tư, a + kπ, khóa Rad trên Casio',
    prerequisites: [],
    unlocks: [
      { id: 'calc-02-trig-formulas-apps', reason: 'Nắm chắc hệ thức cơ bản và dấu góc phần tư trước khi dùng công thức nhân đôi, hạ bậc và tích thành tổng.' },
      { id: 'calc-17-homogeneous-2d-transforms', reason: 'Giá trị cos α, sin α và quy ước chiều ngược kim đồng hồ tạo trực tiếp ma trận quay R_α.' },
    ],
    relatedIds: ['calc-10-polar-double-integral'],
    carryForwardTip: 'Luôn kiểm tra chế độ Rad/Deg trên Casio và dấu góc phần tư trước khi lấy căn bậc hai.',
    commonLinkPitfall: 'Quên hệ số (-1)^k ở công thức a + kπ hoặc để nhầm Deg khi tính hàm lượng giác giải tích.',
  },
  'calc-02-trig-formulas-apps': {
    lessonId: 'calc-02-trig-formulas-apps',
    stage: 'calc-c01',
    shortLabel: 'Nhân đôi, Hạ bậc & Tích↔Tổng',
    examFocus: 'Hạ bậc sin²a, cos²a và đổi tích thành tổng',
    prerequisites: [
      { id: 'calc-01-trig-foundations', reason: 'Các công thức nhân đôi và biến đổi tổng–tích đều suy trực tiếp từ hệ thức cơ bản.' },
    ],
    unlocks: [
      { id: 'calc-03-single-diff', reason: 'Biến đổi gọn biểu thức lượng giác giúp lấy đạo hàm và rút gọn nhanh hơn nhiều.' },
      { id: 'calc-04-integrals', reason: 'Hạ bậc và tích thành tổng là bước bắt buộc để lấy nguyên hàm các hàm lượng giác bậc 2–3.' },
    ],
    relatedIds: ['calc-10-polar-double-integral'],
    carryForwardTip: 'Gặp sin²x hoặc cos²x trong tích phân, hãy nghĩ ngay tới hạ bậc (1 ± cos 2x)/2.',
    commonLinkPitfall: 'Nhầm dấu trong công thức sin a · sin b = 1/2 [cos(a − b) − cos(a + b)].',
  },
  'calc-03-single-diff': {
    lessonId: 'calc-03-single-diff',
    stage: 'calc-c02',
    shortLabel: 'Đạo hàm & Vi phân 1 biến',
    examFocus: 'Hàm hợp × u′, đạo hàm cấp cao & dy = y′dx',
    prerequisites: [
      { id: 'calc-02-trig-formulas-apps', reason: 'Rút gọn biểu thức trước khi lấy đạo hàm giúp tránh rối phân thức và nhầm dấu.' },
    ],
    unlocks: [
      { id: 'calc-04-integrals', reason: 'Nguyên hàm là phép ngược của đạo hàm; vi phân du = u′dx là chìa khóa của đổi biến tích phân.' },
      { id: 'calc-07-partial-derivatives', reason: 'Đạo hàm riêng giữ 1 biến làm hằng rồi áp dụng nguyên vẹn quy tắc đạo hàm 1 biến.' },
    ],
    relatedIds: ['calc-05-single-apps'],
    carryForwardTip: 'Đạo hàm hàm hợp luôn bóc từ ngoài vào trong và nhớ nhân thêm u′ ở từng lớp.',
    commonLinkPitfall: 'Quên nhân thêm u′ khi đạo hàm e^(2x), ln(3x+1) hay sin(x²), và viết sai d²y khi x không phải biến độc lập.',
  },
  'calc-04-integrals': {
    lessonId: 'calc-04-integrals',
    stage: 'calc-c02',
    shortLabel: 'Nguyên hàm & Tích phân xác định',
    examFocus: 'Đổi biến (nhớ đổi cận), Từng phần LIATE',
    prerequisites: [
      { id: 'calc-03-single-diff', reason: 'Muốn chọn u và dv hay đặt t = u(x) chuẩn xác cần phản xạ đạo hàm và vi phân nhanh.' },
      { id: 'calc-02-trig-formulas-apps', reason: 'Dùng hạ bậc và tích thành tổng để khử mũ chẵn lượng giác trước khi lấy nguyên hàm.' },
    ],
    unlocks: [
      { id: 'calc-05-single-apps', reason: 'Áp dụng trực tiếp tích phân xác định để tính diện tích phẳng và thể tích tròn xoay.' },
      { id: 'calc-08-double-integral-cartesian', reason: 'Mỗi lớp trong tích phân lặp 2 biến thực chất là một tích phân 1 biến theo từng biến riêng.' },
      { id: 'calc-11-ode-separable-linear', reason: 'Giải phương trình vi phân phân ly và tuyến tính đòi hỏi lấy nguyên hàm chuẩn xác hai vế.' },
    ],
    relatedIds: ['calc-08-double-integral-cartesian', 'calc-11-ode-separable-linear'],
    carryForwardTip: 'Khi đổi biến trong tích phân xác định: Đổi biến là ĐỔI CẬN ngay, không cần quay về biến x cũ.',
    commonLinkPitfall: 'Quên +C ở nguyên hàm, quên đổi cận khi đặt t = u(x), hoặc quên hệ số 1/a trong ∫ dx/(x²+a²).',
  },
  'calc-05-single-apps': {
    lessonId: 'calc-05-single-apps',
    stage: 'calc-c02',
    shortLabel: 'Ứng dụng Đạo hàm & Tích phân',
    examFocus: 'Xấp xỉ vi phân, cực trị tối ưu, diện tích & thể tích',
    prerequisites: [
      { id: 'calc-04-integrals', reason: 'Tính diện tích S = ∫|f − g|dx và thể tích V = π∫|f² − g²|dx dựa trực tiếp vào tích phân xác định.' },
    ],
    unlocks: [
      { id: 'calc-06-bivariate-domain-graph', reason: 'Hoàn tất hàm 1 biến y = f(x) để mở rộng sang mặt cong 2 biến z = f(x, y) ở C03.' },
    ],
    relatedIds: ['calc-03-single-diff'],
    carryForwardTip: 'Với bài tối ưu (chi phí/diện tích), sau khi tìm điểm dừng f′ = 0 luôn kiểm tra f″ > 0 hoặc bảng biến thiên.',
    commonLinkPitfall: 'Quên trị tuyệt đối khi 2 đường cắt nhau giữa đoạn tích phân, hoặc quên hệ số π trong thể tích tròn xoay.',
  },
  'calc-06-bivariate-domain-graph': {
    lessonId: 'calc-06-bivariate-domain-graph',
    stage: 'calc-c03',
    shortLabel: 'Miền xác định & Mặt cong 2 biến',
    examFocus: 'ĐKXĐ căn/mẫu/ln, đường biên liền–đứt & đường mức',
    prerequisites: [
      { id: 'calc-05-single-apps', reason: 'Chuyển từ đồ thị đường cong 1 biến trên Oxy sang miền phẳng D và mặt cong z = f(x, y).' },
    ],
    unlocks: [
      { id: 'calc-07-partial-derivatives', reason: 'Xác định đúng miền mở chứa điểm (x₀, y₀) trước khi tính đạo hàm riêng.' },
      { id: 'calc-08-double-integral-cartesian', reason: 'Kỹ năng phác họa miền phẳng D và giao điểm biên là bước 1 của mọi bài tích phân 2 lớp.' },
    ],
    relatedIds: ['calc-09-change-order'],
    carryForwardTip: 'Phân biệt ngay biên liền (≥, ≤) và biên nét đứt (>, <) khi vẽ miền D trên mặt phẳng Oxy.',
    commonLinkPitfall: 'Đặt điều kiện biểu thức dưới căn ở mẫu số là ≥ 0 thay vì > 0, hoặc nhầm ln(u) lấy cả u = 0.',
  },
  'calc-07-partial-derivatives': {
    lessonId: 'calc-07-partial-derivatives',
    stage: 'calc-c03',
    shortLabel: 'Đạo hàm riêng & Định lý Schwarz',
    examFocus: 'z′_x, z′_y, cấp 2 hỗn hợp z″_xy = z″_yx',
    prerequisites: [
      { id: 'calc-06-bivariate-domain-graph', reason: 'Hiểu hàm 2 biến z = f(x, y) và các lát cắt cố định x hoặc y trước khi lấy đạo hàm riêng.' },
      { id: 'calc-03-single-diff', reason: 'Áp dụng trực tiếp toàn bộ công thức đạo hàm 1 biến khi giữ biến còn lại làm hằng.' },
    ],
    unlocks: [
      { id: 'calc-08-double-integral-cartesian', reason: 'Khép lại giải tích vi phân 2 biến để sang tích phân 2 lớp trên miền D.' },
      { id: 'calc-12-ode-exact', reason: 'Kiểm tra M′_y = N′_x và tìm hàm thế F(x, y) trong PTVP toàn phần chính là ứng dụng trực tiếp của Schwarz.' },
    ],
    relatedIds: ['calc-12-ode-exact'],
    carryForwardTip: 'Luôn kiểm tra chéo z″_xy == z″_yx cho hàm sơ cấp trơn — lệch nhau nghĩa là đã tính sai 1 trong 2 nhánh!',
    commonLinkPitfall: 'Đạo hàm theo x nhưng lỡ đạo hàm luôn biến y (đáng lẽ phải giữ y như hằng số!).',
  },
  'calc-08-double-integral-cartesian': {
    lessonId: 'calc-08-double-integral-cartesian',
    stage: 'calc-c04',
    shortLabel: 'Tích phân kép Descartes (TL3 K26)',
    examFocus: 'Tích phân lặp, tách tích trên hình chữ nhật D',
    prerequisites: [
      { id: 'calc-07-partial-derivatives', reason: 'Kỹ năng giữ 1 biến làm hằng khi tính theo biến kia dùng y hệt ở tích phân lặp.' },
      { id: 'calc-06-bivariate-domain-graph', reason: 'Xác định chuẩn đường biên dưới–trên và trái–phải của miền phẳng D.' },
      { id: 'calc-04-integrals', reason: 'Tính từng tích phân xác định ở lớp trong và lớp ngoài.' },
    ],
    unlocks: [
      { id: 'calc-09-change-order', reason: 'Khi thứ tự tích phân ban đầu không có nguyên hàm sơ cấp, ta phải đổi thứ tự dx dy ↔ dy dx.' },
    ],
    relatedIds: ['calc-04-integrals'],
    carryForwardTip: 'Trên hình chữ nhật [a,b]×[c,d] mà f(x,y) = g(x)h(y), hãy tách ngay thành tích 2 tích phân 1 biến!',
    commonLinkPitfall: 'Để cận tích phân lớp ngoài chứa biến số (cận lớp ngoài BẮT BUỘC phải là hằng số!).',
  },
  'calc-09-change-order': {
    lessonId: 'calc-09-change-order',
    stage: 'calc-c04',
    shortLabel: 'Đổi thứ tự tích phân kép',
    examFocus: 'Quy trình 4 bước: BĐT → Vẽ D → Bắn tia → Tách miền',
    prerequisites: [
      { id: 'calc-08-double-integral-cartesian', reason: 'Hiểu bản chất tích phân lặp Descartes mới đọc ngược được hệ bất đẳng thức của miền D.' },
    ],
    unlocks: [
      { id: 'calc-10-polar-double-integral', reason: 'Khi miền D là hình tròn / quạt / vành khuyên gây căn phức tạp, chuyển sang tọa độ cực.' },
    ],
    relatedIds: ['calc-06-bivariate-domain-graph'],
    carryForwardTip: 'Không bao giờ chỉ tráo cận cơ học — LUÔN vẽ phác miền D, tìm giao điểm rồi bắn tia vào → ra.',
    commonLinkPitfall: 'Đổi thứ tự trên miền có đường biên gãy nhưng quên tách D = D₁ ∪ D₂ thành tổng 2 tích phân.',
  },
  'calc-10-polar-double-integral': {
    lessonId: 'calc-10-polar-double-integral',
    stage: 'calc-c04',
    shortLabel: 'Tích phân kép Tọa độ cực',
    examFocus: 'x = r cosθ, y = r sinθ, dA = r dr dθ & đường tròn lệch tâm',
    prerequisites: [
      { id: 'calc-09-change-order', reason: 'Phác họa chuẩn miền tròn tâm O hoặc lệch tâm (x² + y² ≤ 2ax) để đọc đúng cận θ và r.' },
    ],
    unlocks: [
      { id: 'calc-11-ode-separable-linear', reason: 'Hoàn thành chương Tích phân kép để sang Chương 5: Phương trình vi phân cấp 1.' },
    ],
    relatedIds: ['calc-01-trig-foundations', 'calc-02-trig-formulas-apps'],
    carryForwardTip: 'Viết ngay chữ r đậm trước dr dθ (dA = r dr dθ) để không bao giờ quên hệ số Jacobian r!',
    commonLinkPitfall: 'Quên nhân Jacobian r, hoặc lấy nhầm θ ∈ [0, 2π] cho hình tròn lệch tâm x² + y² ≤ 2ax (đúng là [-π/2, π/2]!).',
  },
  'calc-11-ode-separable-linear': {
    lessonId: 'calc-11-ode-separable-linear',
    stage: 'calc-c05',
    shortLabel: 'PTVP Phân ly & Tuyến tính cấp 1',
    examFocus: 'Tách biến f(y)dy = g(x)dx & thừa số tích phân',
    prerequisites: [
      { id: 'calc-10-polar-double-integral', reason: 'Hoàn tất nền tảng tích phân (C02–C04) để giải phương trình chứa đạo hàm y′.' },
      { id: 'calc-04-integrals', reason: 'Mọi bước giải PTVP đều quy về lấy nguyên hàm chuẩn hai vế.' },
    ],
    unlocks: [
      { id: 'calc-12-ode-exact', reason: 'Khi PTVP không phân ly và không tuyến tính, kiểm tra tiếp dạng PTVP toàn phần Mdx + Ndy = 0.' },
      { id: 'calc-13-ode-apps-newton', reason: 'Định luật nguội dần Newton T′ = −k(T − T_m) giải trực tiếp bằng PTVP phân ly biến số.' },
    ],
    relatedIds: ['calc-04-integrals'],
    carryForwardTip: 'Với PT tuyến tính a(x)y′ + b(x)y = c(x), BẮT BUỘC chia hai vế cho a(x) trước khi đọc p(x) và q(x)!',
    commonLinkPitfall: 'Chia cho f(y) khi tách biến mà quên xét riêng nghiệm kỳ dị f(y) = 0, hoặc quên trị tuyệt đối ln|y|.',
  },
  'calc-12-ode-exact': {
    lessonId: 'calc-12-ode-exact',
    stage: 'calc-c05',
    shortLabel: 'PTVP Toàn phần & Ma trận nhận dạng',
    examFocus: 'Mdx + Ndy = 0, M′_y = N′_x trên miền đơn liên',
    prerequisites: [
      { id: 'calc-11-ode-separable-linear', reason: 'Hoàn chỉnh bộ nhận dạng 4 dạng PTVP cấp 1 sau khi nắm phân ly và tuyến tính.' },
      { id: 'calc-07-partial-derivatives', reason: 'Dùng đạo hàm riêng chéo M′_y = N′_x để kiểm tra tính toàn phần và tìm hàm thế F(x, y).' },
    ],
    unlocks: [
      { id: 'calc-13-ode-apps-newton', reason: 'Tổng hợp kỹ năng giải PTVP để ứng dụng vào bài toán thực tế và Nguội dần Newton.' },
    ],
    relatedIds: ['calc-07-partial-derivatives'],
    carryForwardTip: 'Nếu đề viết Mdx − Ndy = 0, phải đưa dấu trừ vào trong N trước khi kiểm tra M′_y = N′_x!',
    commonLinkPitfall: 'Để sót biến x trong biểu thức φ′(y) (dấu hiệu tính sai!) hoặc quên viết = C ở nghiệm F(x, y) = C.',
  },
  'calc-13-ode-apps-newton': {
    lessonId: 'calc-13-ode-apps-newton',
    stage: 'calc-c05',
    shortLabel: 'Ứng dụng PTVP & Nguội dần Newton (TL4)',
    examFocus: 'T(t) = T_m + (T₀ − T_m)e^(−kt), giữ k > 0 & phân số chuẩn',
    prerequisites: [
      { id: 'calc-12-ode-exact', reason: 'Hoàn tất lý thuyết 4 dạng PTVP cấp 1 để ứng dụng trọn vẹn vào mô hình thực tế.' },
      { id: 'calc-11-ode-separable-linear', reason: 'Trình bày 3 dòng tách biến dT/(T − T_m) = −k dt để rút ra công thức Newton.' },
    ],
    unlocks: [
      { id: 'calc-14-matrix-det-rank', reason: 'Khép lại phần Giải tích (C01–C05) để sang Chương 6: Ma trận và Biến đổi hình học 2D.' },
    ],
    relatedIds: ['calc-11-ode-separable-linear'],
    carryForwardTip: 'Giữ nguyên dạng phân số cho e^(−kt₁) thay vì làm tròn sớm k để tránh sai số ở kết quả cuối (Câu TL4 K26-001)!',
    commonLinkPitfall: 'Ghi nhầm k âm hoặc làm tròn k quá sớm khiến đáp số cuối lệch khỏi barem.',
  },
  'calc-14-matrix-det-rank': {
    lessonId: 'calc-14-matrix-det-rank',
    stage: 'calc-c06',
    shortLabel: 'Ma trận, Định thức & Hạng r(A)',
    examFocus: 'AB ≠ BA, (AB)^T = B^T A^T, det(A) & biến đổi Gauss',
    prerequisites: [
      { id: 'calc-13-ode-apps-newton', reason: 'Bước sang phần Đại số tuyến tính (Chương 6) sau khi hoàn tất phần Giải tích.' },
    ],
    unlocks: [
      { id: 'calc-15-linear-systems', reason: 'Định thức det(A) quyết định Cramer; hạng r(A) và r(Ā) quyết định toàn bộ số nghiệm hệ phương trình.' },
      { id: 'calc-16-matrix-inverse-apps', reason: 'Ma trận A khả nghịch khi và chỉ khi A vuông và det(A) ≠ 0.' },
    ],
    relatedIds: ['calc-17-homogeneous-2d-transforms'],
    carryForwardTip: 'Luôn kiểm tra cỡ (m×p)(p×n) trước khi nhân ma trận, và nhớ đổi chỗ 2 hàng làm đổi dấu det(A).',
    commonLinkPitfall: 'Tưởng AB = BA hoặc viết det(kA) = k·det(A) thay vì k^n · det(A) với ma trận cỡ n×n!',
  },
  'calc-15-linear-systems': {
    lessonId: 'calc-15-linear-systems',
    stage: 'calc-c06',
    shortLabel: 'Hệ PTTT: Cramer, Gauss & Thuần nhất',
    examFocus: 'Rouché–Capelli r(A) vs r(Ā), biện luận tham số m',
    prerequisites: [
      { id: 'calc-14-matrix-det-rank', reason: 'Sử dụng trực tiếp det(A) cho Cramer và phép khử Gauss tìm hạng r(A), r(Ā).' },
    ],
    unlocks: [
      { id: 'calc-16-matrix-inverse-apps', reason: 'Khi det(A) ≠ 0, giải hệ AX = B còn có thể viết gọn bằng ma trận nghịch đảo X = A⁻¹B.' },
    ],
    relatedIds: ['calc-14-matrix-det-rank'],
    carryForwardTip: 'Gặp det(A) = 0, TUYỆT ĐỐI không kết luận vội vô nghiệm — phải đưa về bậc thang so sánh r(A) với r(Ā)!',
    commonLinkPitfall: 'Áp dụng Cramer cho hệ không vuông hoặc hệ có det(A) = 0, hay quên ghi ẩn tự do khi r(A) = r(Ā) < n.',
  },
  'calc-16-matrix-inverse-apps': {
    lessonId: 'calc-16-matrix-inverse-apps',
    stage: 'calc-c06',
    shortLabel: 'Ma trận nghịch đảo A⁻¹ & Ứng dụng 6.9.6',
    examFocus: 'adj(A)/det(A), Gauss-Jordan [A|I], thứ tự AX = B vs XA = B',
    prerequisites: [
      { id: 'calc-15-linear-systems', reason: 'Kỹ năng biến đổi sơ cấp [A|I] → [I|A⁻¹] kế thừa trực tiếp từ phép khử Gauss.' },
      { id: 'calc-14-matrix-det-rank', reason: 'Tính det(A) ≠ 0 và phần phụ đại số để lập ma trận phụ hợp adj(A) = C^T.' },
    ],
    unlocks: [
      { id: 'calc-17-homogeneous-2d-transforms', reason: 'Thứ tự nhân trái/phải của ma trận dẫn thẳng tới quy tắc ghép phép biến đổi 2D trong tọa độ thuần nhất.' },
    ],
    relatedIds: ['calc-14-matrix-det-rank'],
    carryForwardTip: 'AX = B ⇒ nhân trái X = A⁻¹B; XA = B ⇒ nhân phải X = BA⁻¹ — nhân thử lại A·X = B mất 5 giây để chắc chắn 100%!',
    commonLinkPitfall: 'Quên chuyển vị ma trận phần phụ đại số (nhầm C với C^T), hoặc nhân sai bên khi giải XA = B.',
  },
  'calc-17-homogeneous-2d-transforms': {
    lessonId: 'calc-17-homogeneous-2d-transforms',
    stage: 'calc-c06',
    shortLabel: 'Biến đổi 2D thuần nhất (TL2 K26)',
    examFocus: 'T(t_x, t_y) cột 3, R_α quay ngược KĐH, thứ tự R_α·T vs T·R_α',
    prerequisites: [
      { id: 'calc-16-matrix-inverse-apps', reason: 'Kế thừa kỷ luật thứ tự nhân ma trận không giao hoán khi ghép nhiều phép biến đổi.' },
      { id: 'calc-01-trig-foundations', reason: 'Dùng chính xác cos α, sin α ở chế độ DEG/RAD để lập ma trận quay R_α.' },
    ],
    unlocks: [],
    relatedIds: ['calc-14-matrix-det-rank', 'calc-01-trig-foundations'],
    carryForwardTip: 'Tịnh tiến TRƯỚC rồi Quay SAU ⇒ nhân từ phải sang trái: M_mới = R_α · T · M (phép làm trước đứng sát vector M hơn!).',
    commonLinkPitfall: 'Đảo ngược thứ tự nhân T·R_α với R_α·T, hoặc quên đặt số 1 ở hàng thứ 3 của tọa độ thuần nhất (x, y, 1)^T.',
  },
};

// ============================================================================
// 2. TOÁN RỜI RẠC (MATH201 · 12 bài · 4 chương C01 → C04)
// ============================================================================

export const DISCRETE_SPINE_MILESTONES: readonly MathSpineMilestone[] = [
  {
    stage: 'disc-c01',
    label: 'C01 · Cơ sở logic',
    focus: 'Chân trị, 13 luật, 8 quy tắc suy diễn & chứng minh',
    outcome: 'Giải trọn Câu 1 Đề mẫu K26 (2,0đ) không lập bảng chân trị và ghi đủ tên quy tắc.',
  },
  {
    stage: 'disc-c02',
    label: 'C02 · Tập hợp, ánh xạ & Phép đếm',
    focus: 'Tập hợp, tổ hợp, hoán vị lặp & Dirichlet',
    outcome: 'Giải trọn Câu 2 Đề mẫu K26 (3,0đ): Ā \\ B, |P(A∩B)|, 115 cách, 2520 và 46 thí sinh.',
  },
  {
    stage: 'disc-c03-prob',
    label: 'C03 · Lý thuyết xác suất',
    focus: 'Toàn phần, Bayes & Biến ngẫu nhiên rời rạc',
    outcome: 'Giải trọn Câu 3 Đề mẫu K26 (2,5đ): P(L)=0,024; P(H₂|L)=0,5; E(X)=0,8; V(X)=0,36; σ=0,6.',
  },
  {
    stage: 'disc-c03',
    label: 'C04 · Cơ bản về đồ thị',
    focus: 'Danh sách kề, bậc, DFS/BFS, Euler & Dijkstra',
    outcome: 'Giải trọn Câu 4 Đề mẫu K26 (2,5đ): danh sách kề tăng dần, DFS/BFS từ đỉnh 1 và nửa Euler.',
  },
];

export const DISCRETE_LESSON_ORDER: readonly string[] = [
  'disc-01-propositions-connectives',
  'disc-02-logical-laws',
  'disc-03-inference-rules',
  'disc-04-proof-methods',
  'disc-05-sets-mappings-self',
  'disc-06-counting-inclusion-exclusion',
  'disc-07-lexicographic-gen-self',
  'disc-08-dirichlet-pigeonhole',
  'disc-11-prob-total-bayes',
  'disc-12-random-var-expectation',
  'disc-09-graph-basics-representations',
  'disc-10-dfs-bfs-euler-hamilton-dijkstra',
];

export const DISCRETE_LESSON_GRAPH: Record<string, MathLessonLinkMeta> = {
  'disc-01-propositions-connectives': {
    lessonId: 'disc-01-propositions-connectives',
    stage: 'disc-c01',
    shortLabel: 'Mệnh đề & Bảng chân trị',
    examFocus: '6 phép toán, 2^n dòng & 1 dòng phản ví dụ',
    prerequisites: [],
    unlocks: [
      { id: 'disc-02-logical-laws', reason: 'Khi số biến lớn hoặc đề cấm lập bảng chân trị (Câu 1.1 K26), ta nâng cấp sang biến đổi đại số bằng 13 luật.' },
    ],
    relatedIds: ['disc-03-inference-rules'],
    carryForwardTip: 'Nhớ duy nhất dòng làm p → q sai là (p=1, q=0); muốn bác bỏ tương đương chỉ cần 1 dòng phản ví dụ.',
    commonLinkPitfall: 'Tưởng 0 → 1 là sai hoặc lập thiếu dòng trong bảng chân trị 2^n.',
  },
  'disc-02-logical-laws': {
    lessonId: 'disc-02-logical-laws',
    stage: 'disc-c01',
    shortLabel: '13 Luật logic (Câu 1.1 K26)',
    examFocus: 'Khử →, De Morgan, Phủ định kép, Phân phối & Trung hòa',
    prerequisites: [
      { id: 'disc-01-propositions-connectives', reason: 'Mỗi luật trong 13 luật tương đương đều được kiểm chứng bằng bảng chân trị của Bài 01.' },
    ],
    unlocks: [
      { id: 'disc-03-inference-rules', reason: 'Trong chứng minh suy diễn (Câu 1.2 K26), ta liên tục dùng De Morgan và luật kéo theo để khớp tiền đề.' },
    ],
    relatedIds: ['disc-04-proof-methods'],
    carryForwardTip: 'Biến đổi theo 4 bước: khử → trước → đẩy ¬ vào bằng De Morgan → phân phối tạo cặp bù → rút gọn. Mỗi dòng ghi rõ tên luật!',
    commonLinkPitfall: 'Quên đổi dấu ∧ ↔ ∨ khi phá ngoặc De Morgan hoặc lập bảng chân trị khi đề đã cấm.',
  },
  'disc-03-inference-rules': {
    lessonId: 'disc-03-inference-rules',
    stage: 'disc-c01',
    shortLabel: '8 Quy tắc suy diễn (Câu 1.2 K26)',
    examFocus: 'Modus Ponens/Tollens, Tam đoạn luận rời, Cộng & chống ngụy biện RR04',
    prerequisites: [
      { id: 'disc-02-logical-laws', reason: 'Kết hợp De Morgan và Phủ định kép với 8 quy tắc để rút kết luận từ hệ tiền đề.' },
    ],
    unlocks: [
      { id: 'disc-04-proof-methods', reason: 'Chuỗi bước suy diễn chính là bộ khung lập luận của 5 phương pháp chứng minh ở Bài 04.' },
    ],
    relatedIds: ['disc-01-propositions-connectives'],
    carryForwardTip: 'Lần ngược từ kết luận cần tìm (VD muốn có ¬p từ p→(q∧r) ⇒ cần tạo ¬(q∧r) ≡ ¬q∨¬r bằng Quy tắc cộng + De Morgan!).',
    commonLinkPitfall: 'Dính ngụy biện khẳng định hệ quả (p→q, q ⊢ p) — phản ví dụ p=0, q=1 — hoặc quên ghi số dòng tiền đề.',
  },
  'disc-04-proof-methods': {
    lessonId: 'disc-04-proof-methods',
    stage: 'disc-c01',
    shortLabel: '5 Phương pháp chứng minh & Quy nạp',
    examFocus: 'Phản đảo, Phản chứng & Quy nạp đủ 4 bước',
    prerequisites: [
      { id: 'disc-03-inference-rules', reason: 'Vận dụng suy diễn hợp lệ vào lập luận trực tiếp, phản đảo, phản chứng và quy nạp.' },
    ],
    unlocks: [
      { id: 'disc-05-sets-mappings-self', reason: 'Khép lại Chương 1 để sang Chương 2: Tập hợp, ánh xạ và Phép đếm.' },
      { id: 'disc-08-dirichlet-pigeonhole', reason: 'Tư duy phản chứng là linh hồn của bước chứng minh Nguyên lý Dirichlet.' },
    ],
    relatedIds: ['disc-08-dirichlet-pigeonhole'],
    carryForwardTip: 'Quy nạp luôn viết đủ 4 phần rõ ràng: Cơ sở n₀ → Giả thiết P(k) → Chứng minh P(k+1) → Kết luận ∀n ≥ n₀.',
    commonLinkPitfall: 'Chỉ thử 2–3 giá trị nhỏ rồi kết luận đúng với mọi n, hoặc quên miền k ≥ n₀.',
  },
  'disc-05-sets-mappings-self': {
    lessonId: 'disc-05-sets-mappings-self',
    stage: 'disc-c02',
    shortLabel: 'Tập hợp, Phần bù & |P(S)| (Câu 2.1 K26)',
    examFocus: 'A∪B, Ā \\ B, |P(A∩B)| = 2^k & điều kiện ánh xạ (Tự học)',
    prerequisites: [
      { id: 'disc-04-proof-methods', reason: 'Các phép toán hợp/giao/bù của tập hợp song hành trực tiếp với ∨, ∧, ¬ của logic.' },
    ],
    unlocks: [
      { id: 'disc-06-counting-inclusion-exclusion', reason: 'Lực lượng tập hợp |A|, |A∪B|, |A∩B| là ngôn ngữ trực tiếp của Nguyên lý bù trừ và Phép đếm.' },
      { id: 'disc-11-prob-total-bayes', reason: 'Biến cố trong xác suất chính là tập con của không gian mẫu Ω (xung khắc ⇔ giao rỗng).' },
    ],
    relatedIds: ['disc-11-prob-total-bayes'],
    carryForwardTip: 'Tính Ā = U \\ A ghi riêng ra trước rồi mới trừ B; đếm |A∩B| = k để suy ngay |P(A∩B)| = 2^k.',
    commonLinkPitfall: 'Quên tính tập rỗng trong tập lũy thừa (viết 2^k − 1) hoặc bỏ sót phần tử thuộc U nằm ngoài cả A và B.',
  },
  'disc-06-counting-inclusion-exclusion': {
    lessonId: 'disc-06-counting-inclusion-exclusion',
    stage: 'disc-c02',
    shortLabel: 'Đếm tổ hợp & Hoán vị lặp (Câu 2.2 K26)',
    examFocus: 'Chia TH rời nhau (115 cách), hoán vị lặp TOANROI (2520) & Casio nCr',
    prerequisites: [
      { id: 'disc-05-sets-mappings-self', reason: 'Dùng lực lượng tập hợp và phần giao để lập công thức bù trừ và phân hoạch trường hợp.' },
    ],
    unlocks: [
      { id: 'disc-07-lexicographic-gen-self', reason: 'Phân biệt rõ Đếm số lượng (Bài 06) với Sinh liệt kê từng cấu hình (Bài 07).' },
      { id: 'disc-08-dirichlet-pigeonhole', reason: 'Kết hợp đếm số hộp/cấu hình với lập luận tồn tại của Dirichlet.' },
      { id: 'disc-12-random-var-expectation', reason: 'Tính bảng phân bố hộp linh kiện (Câu 3.2 K26) dùng thẳng công thức tổ hợp C(B,x)·C(A,m−x)/C(A+B,m).' },
    ],
    relatedIds: ['disc-12-random-var-expectation'],
    carryForwardTip: 'Hỏi 2 câu: Có thứ tự không? Có lặp không? Và bấm kiểm tra ngay bằng CATALOG → Probability → C / P / ! trên Casio fx-880.',
    commonLinkPitfall: 'Nhầm chọn nhóm C(n,k) với chỉnh hợp A(n,k), hoặc xếp từ "TOANROI" quên chia 2! cho chữ O lặp.',
  },
  'disc-07-lexicographic-gen-self': {
    lessonId: 'disc-07-lexicographic-gen-self',
    stage: 'disc-c02',
    shortLabel: 'Sinh hoán vị & tổ hợp (Tự học · C++)',
    examFocus: 'Thuật toán sinh kế tiếp & nối sang std::next_permutation',
    prerequisites: [
      { id: 'disc-06-counting-inclusion-exclusion', reason: 'Hiểu bản chất hoán vị/tổ hợp và tổng số cấu hình trước khi sinh theo thứ tự từ điển.' },
    ],
    unlocks: [
      { id: 'disc-08-dirichlet-pigeonhole', reason: 'Tiếp tục hoàn thiện trọng tâm chính khóa cuối của Chương 2: Nguyên lý Dirichlet.' },
    ],
    relatedIds: ['disc-06-counting-inclusion-exclusion'],
    carryForwardTip: 'Khi sinh hoán vị kế tiếp: đổi a[i] với a[j] xong PHẢI đảo ngược đoạn đuôi phía sau i!',
    commonLinkPitfall: 'Quên đảo ngược đuôi khiến nhảy cóc qua các hoán vị nhỏ hơn.',
  },
  'disc-08-dirichlet-pigeonhole': {
    lessonId: 'disc-08-dirichlet-pigeonhole',
    stage: 'disc-c02',
    shortLabel: 'Nguyên lý Dirichlet (Câu 2.3 K26)',
    examFocus: 'n_min = k(m−1) + 1 (46 thí sinh / 49 SV) & chứng minh n−1 chưa đủ',
    prerequisites: [
      { id: 'disc-07-lexicographic-gen-self', reason: 'Khép lại mạch bài Chương 2 bằng trọng tâm chính khóa 3.3.6.' },
      { id: 'disc-06-counting-inclusion-exclusion', reason: 'Đếm chính xác số hộp k và ngưỡng phân bổ vật.' },
      { id: 'disc-04-proof-methods', reason: 'Dùng lập luận phản chứng để chứng minh n vật là đủ.' },
    ],
    unlocks: [
      { id: 'disc-11-prob-total-bayes', reason: 'Hoàn thành Chương 2 để chuyển sang Chương 3: Lý thuyết Xác suất (2,5đ Đề mẫu K26).' },
    ],
    relatedIds: ['disc-04-proof-methods'],
    carryForwardTip: 'Trình bày tự luận luôn viết đủ 4 ý: Vật & Hộp → Ngưỡng k(m−1) → Chứng minh k(m−1)+1 ĐỦ → Chỉ ra k(m−1) CHƯA ĐỦ!',
    commonLinkPitfall: 'Quên chứng minh n−1 chưa đủ (mất 0,25đ tính tối thiểu) hoặc nhầm công thức thành k·m + 1.',
  },
  'disc-11-prob-total-bayes': {
    lessonId: 'disc-11-prob-total-bayes',
    stage: 'disc-c03-prob',
    shortLabel: 'Xác suất Toàn phần & Bayes (Câu 3.1 K26)',
    examFocus: 'Hệ đầy đủ H₁, H₂; P(L) = 0,024 & P(H₂|L) = 0,5',
    prerequisites: [
      { id: 'disc-08-dirichlet-pigeonhole', reason: 'Chuyển từ tổ hợp tất định sang đánh giá khả năng xảy ra biến cố ngẫu nhiên.' },
      { id: 'disc-05-sets-mappings-self', reason: 'Hệ đầy đủ biến cố chính là một phân hoạch rời nhau phủ kín tập vũ trụ Ω.' },
    ],
    unlocks: [
      { id: 'disc-12-random-var-expectation', reason: 'Từ xác suất của từng biến cố rời lẻ, nâng lên biến ngẫu nhiên X gán giá trị số cho mỗi kết quả.' },
    ],
    relatedIds: ['disc-05-sets-mappings-self'],
    carryForwardTip: 'Luôn gọi rõ tên biến cố H₁, H₂, L ở đầu bài (0,25đ!), đổi chuẩn 2% = 0,02 và kiểm tra ∑P(Hᵢ|L) = 1.',
    commonLinkPitfall: 'Nhầm P(H₂|L) với P(L|H₂) hoặc đổi sai phần trăm 2% thành 0,2.',
  },
  'disc-12-random-var-expectation': {
    lessonId: 'disc-12-random-var-expectation',
    stage: 'disc-c03-prob',
    shortLabel: 'Biến ngẫu nhiên, E(X), V(X), σ(X) (Câu 3.2 K26)',
    examFocus: 'Bảng phân bố hộp 5 SP, V(X)=E(X²)−[E(X)]² & Casio 1-Var',
    prerequisites: [
      { id: 'disc-11-prob-total-bayes', reason: 'Dùng tính chất tổng xác suất bằng 1 và xác suất cổ điển để lập bảng phân bố rời rạc.' },
      { id: 'disc-06-counting-inclusion-exclusion', reason: 'Tính từng xác suất P(X = x) bằng tỉ số tổ hợp C(B,x)·C(A,m−x) / C(A+B,m).' },
    ],
    unlocks: [
      { id: 'disc-09-graph-basics-representations', reason: 'Hoàn tất Chương 3 (Xác suất) để bước sang Chương 4: Lý thuyết Đồ thị (2,5đ Đề mẫu K26).' },
    ],
    relatedIds: ['disc-06-counting-inclusion-exclusion'],
    carryForwardTip: 'Kiểm tra tổng ∑pᵢ = 1 ngay sau khi lập bảng, rồi bấm Casio 1-Variable (Freq=On) đọc x̄, σ²x, σx trong 10 giây!',
    commonLinkPitfall: 'Bình phương nhầm cả pᵢ khi tính E(X²), quên trừ [E(X)]², hoặc đọc nhầm s²x thay vì σ²x trên Casio.',
  },
  'disc-09-graph-basics-representations': {
    lessonId: 'disc-09-graph-basics-representations',
    stage: 'disc-c03',
    shortLabel: 'Biểu diễn đồ thị & Bậc đỉnh (Câu 4.1 K26)',
    examFocus: 'Danh sách kề tăng dần, bậc đỉnh & Định lý bắt tay ∑deg = 2|E|',
    prerequisites: [
      { id: 'disc-12-random-var-expectation', reason: 'Bước vào Chương 4: mô hình hóa quan hệ mạng lưới đỉnh–cạnh.' },
    ],
    unlocks: [
      { id: 'disc-10-dfs-bfs-euler-hamilton-dijkstra', reason: 'Danh sách kề tăng dần quyết định thứ tự DFS/BFS, còn bảng bậc đỉnh quyết định ngay đồ thị Euler/Nửa Euler!' },
    ],
    relatedIds: ['disc-10-dfs-bfs-euler-hamilton-dijkstra'],
    carryForwardTip: 'Viết xong danh sách kề tăng dần PHẢI cộng thử ∑deg(v) == 2|E| — sai 1 cạnh ở 4.1 sẽ làm sai dây chuyền cả 4.2 và 4.3!',
    commonLinkPitfall: 'Cạnh vô hướng (u, v) chỉ ghi 1 chiều, hoặc quên sắp tăng dần danh sách kề.',
  },
  'disc-10-dfs-bfs-euler-hamilton-dijkstra': {
    lessonId: 'disc-10-dfs-bfs-euler-hamilton-dijkstra',
    stage: 'disc-c03',
    shortLabel: 'DFS/BFS, Euler/Nửa Euler & Dijkstra (Câu 4.2–4.3 K26)',
    examFocus: 'DFS 1-2-4-5-3-6, BFS 1-2-3-4-5-6 & nửa Euler 2 đỉnh lẻ',
    prerequisites: [
      { id: 'disc-09-graph-basics-representations', reason: 'Duyệt DFS/BFS trực tiếp trên danh sách kề tăng dần và xét Euler từ số đỉnh bậc lẻ của Bài 11.' },
    ],
    unlocks: [],
    relatedIds: ['disc-09-graph-basics-representations'],
    carryForwardTip: 'BFS đánh dấu ngay khi đẩy vào Queue; với Nửa Euler, đường đi PHẢI xuất phát ở 1 đỉnh lẻ, kết thúc ở đỉnh lẻ kia và đủ |E| cạnh!',
    commonLinkPitfall: 'Trộn thứ tự BFS với DFS, vẽ đường đi Euler thiếu/lặp cạnh, hoặc chạy Dijkstra trên cạnh trọng số âm.',
  },
};

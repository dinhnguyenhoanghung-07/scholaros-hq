// MATH201 — Dữ liệu Đề thi mẫu K26 (CDCNTT26_TRR-LTDT_DeThiMau01.pdf),
// hướng dẫn Casio fx-880BTG PLUS và khung luyện 7 câu tùy chỉnh.

export interface DiscreteExamRubricItem {
  points: number;
  criterion: string;
}

export interface DiscreteExamPart {
  id: string;
  questionId: string;
  topic: string;
  maxPoints: number;
  context?: string;
  prompt: string;
  rubric: DiscreteExamRubricItem[];
  stepByStepSolution: string;
  answerSummary: string;
  manualReviewNote?: string;
  linkedLessonId: string;
}

export interface DiscreteCasioGuideItem {
  id: string;
  title: string;
  purpose: string;
  menuPath: string;
  exampleInput: string;
  expectedOutput: string;
  trap: string;
}

export const TRR_K26_MAU01_META = {
  code: 'CDCNTT26_TRR-LTDT_DeThiMau01',
  school: 'Trường Cao đẳng Kỹ thuật Cao Thắng · Khoa CNTT',
  classes: 'CĐ CNTT26ABCDEF · HK I (2026–2027)',
  minutes: 90,
  questionCount: 4,
  maxPoints: 10,
  printedDetailTotal: 9.75,
  manualReviewNote:
    'Lưu ý theo đáp án gốc: Trang 1 & 4 ghi 1,00đ cho ý 2.3 nhưng chi tiết in 0,50 + 0,25 = 0,75đ (tổng chi tiết 9,75/10). Khi tự chấm ý 2.3, nhớ cộng 0,25đ còn lại khi bạn đã chứng minh đủ tính tối thiểu (45 thí sinh chưa đủ).',
};

export const TRR_K26_MAU01_PARTS: readonly DiscreteExamPart[] = [
  {
    id: '1.1',
    questionId: 'Câu 1 (2,0đ)',
    topic: 'C01 · Cơ sở logic',
    maxPoints: 1.0,
    prompt:
      'Sử dụng các luật tương đương logic (không lập bảng chân trị), hãy chứng minh tương đương logic sau: ¬(p ∨ (¬p ∧ q)) ≡ ¬p ∧ ¬q.',
    rubric: [
      { points: 0.25, criterion: '¬p ∧ ¬(¬p ∧ q) (Luật De Morgan)' },
      { points: 0.25, criterion: '¬p ∧ (¬¬p ∨ ¬q) (Luật De Morgan)' },
      { points: 0.25, criterion: '¬p ∧ (p ∨ ¬q) (Luật phủ định kép)' },
      { points: 0.25, criterion: '(¬p ∧ p) ∨ (¬p ∧ ¬q) ≡ ¬p ∧ ¬q (Phân phối, mâu thuẫn & trung hòa)' },
    ],
    stepByStepSolution:
      'VT = ¬(p ∨ (¬p ∧ q))\n≡ ¬p ∧ ¬(¬p ∧ q)  [De Morgan]\n≡ ¬p ∧ (¬¬p ∨ ¬q) [De Morgan]\n≡ ¬p ∧ (p ∨ ¬q)   [Phủ định kép]\n≡ (¬p ∧ p) ∨ (¬p ∧ ¬q) [Phân phối]\n≡ 0 ∨ (¬p ∧ ¬q)   [Phần tử bù / mâu thuẫn]\n≡ ¬p ∧ ¬q = VP    [Trung hòa]',
    answerSummary: '¬(p ∨ (¬p ∧ q)) ≡ ¬p ∧ ¬q (không lập bảng chân trị).',
    linkedLessonId: 'disc-02-logical-laws',
  },
  {
    id: '1.2',
    questionId: 'Câu 1 (2,0đ)',
    topic: 'C01 · Cơ sở logic',
    maxPoints: 1.0,
    prompt:
      'Cho hệ các tiền đề sau: (1) p → (q ∧ r); (2) ¬q ∨ ¬s; (3) s. Sử dụng các quy tắc suy diễn logic, hãy chứng minh kết luận ¬p là hợp lệ (ghi rõ tên quy tắc áp dụng ở mỗi bước).',
    rubric: [
      { points: 0.25, criterion: '(4) Từ (2), (3) suy ra ¬q bằng Tam đoạn luận rời' },
      { points: 0.25, criterion: '(5) ¬q ∨ ¬r bằng Quy tắc cộng từ (4)' },
      { points: 0.25, criterion: '(6) ¬(q ∧ r) bằng Luật De Morgan từ (5)' },
      { points: 0.25, criterion: '(7) ¬p bằng Modus Tollens từ (1), (6)' },
    ],
    stepByStepSolution:
      '(4) ¬q       [Từ (2) và (3), Tam đoạn luận rời]\n(5) ¬q ∨ ¬r  [Từ (4), Quy tắc cộng]\n(6) ¬(q ∧ r) [Từ (5), Luật De Morgan]\n(7) ¬p       [Từ (1) và (6), Modus Tollens]',
    answerSummary: '¬p hợp lệ qua 4 bước: Tam đoạn luận rời → Cộng → De Morgan → Modus Tollens.',
    linkedLessonId: 'disc-03-inference-rules',
  },
  {
    id: '2.1',
    questionId: 'Câu 2 (3,0đ)',
    topic: 'C02 · Tập hợp & Phép đếm',
    maxPoints: 0.75,
    prompt:
      'Cho tập vũ trụ U = {1, 2, 3, 4, 5, 6, 7, 8, 9} và hai tập con A = {1, 2, 4, 5, 8}, B = {2, 3, 5, 7, 8}. Hãy xác định các tập hợp: A ∪ B, Ā \\ B và tính lực lượng của tập lũy thừa |P(A ∩ B)|.',
    rubric: [
      { points: 0.25, criterion: 'A ∪ B = {1, 2, 3, 4, 5, 7, 8}' },
      { points: 0.25, criterion: 'Ā = {3, 6, 7, 9} nên Ā \\ B = {6, 9}' },
      { points: 0.25, criterion: 'A ∩ B = {2, 5, 8} nên |P(A ∩ B)| = 2³ = 8' },
    ],
    stepByStepSolution:
      '• A ∪ B = {1, 2, 3, 4, 5, 7, 8}.\n• Ā = U \\ A = {3, 6, 7, 9} ⇒ Ā \\ B = {6, 9}.\n• A ∩ B = {2, 5, 8} (có 3 phần tử) ⇒ |P(A ∩ B)| = 2³ = 8.',
    answerSummary: 'A∪B = {1,2,3,4,5,7,8}; Ā\\B = {6,9}; |P(A∩B)| = 8.',
    linkedLessonId: 'disc-05-sets-mappings-self',
  },
  {
    id: '2.2.1',
    questionId: 'Câu 2 (3,0đ)',
    topic: 'C02 · Tập hợp & Phép đếm',
    maxPoints: 0.75,
    context: 'Giải các bài toán đếm sau:',
    prompt:
      'Một lớp học phần Công nghệ thông tin có 6 sinh viên nam và 4 sinh viên nữ. Giáo viên cần chọn một nhóm gồm 4 sinh viên tham gia cuộc thi học thuật sao cho trong nhóm có ít nhất 2 sinh viên nữ. Hỏi có bao nhiêu cách chọn?',
    rubric: [
      { points: 0.25, criterion: 'TH1: 2 nữ và 2 nam có C(4,2) × C(6,2) = 6 × 15 = 90 cách' },
      { points: 0.25, criterion: 'TH2: 3 nữ và 1 nam có C(4,3) × C(6,1) = 4 × 6 = 24 cách' },
      { points: 0.25, criterion: 'TH3: 4 nữ có C(4,4) = 1 cách. Tổng cộng 90 + 24 + 1 = 115 cách' },
    ],
    stepByStepSolution:
      '• 2 nữ, 2 nam: C(4,2)·C(6,2) = 6·15 = 90.\n• 3 nữ, 1 nam: C(4,3)·C(6,1) = 4·6 = 24.\n• 4 nữ, 0 nam: C(4,4) = 1.\nTổng theo nguyên lý cộng: 90 + 24 + 1 = 115 cách.',
    answerSummary: '115 cách chọn.',
    linkedLessonId: 'disc-06-counting-inclusion-exclusion',
  },
  {
    id: '2.2.2',
    questionId: 'Câu 2 (3,0đ)',
    topic: 'C02 · Tập hợp & Phép đếm',
    maxPoints: 0.5,
    context: 'Giải các bài toán đếm sau:',
    prompt:
      'Từ tất cả các chữ cái của từ “TOANROI”, có thể sắp xếp thành bao nhiêu chuỗi ký tự khác nhau (mỗi chuỗi sử dụng đủ cả 7 chữ cái)?',
    rubric: [
      { points: 0.25, criterion: 'Phân tích đủ 7 chữ cái, trong đó chữ O xuất hiện 2 lần' },
      { points: 0.25, criterion: 'Hoán vị lặp: 7! / 2! = 5040 / 2 = 2520' },
    ],
    stepByStepSolution:
      'Từ "TOANROI" gồm 7 chữ cái trong đó chữ O lặp 2 lần (các chữ T, A, N, R, I mỗi chữ 1 lần).\nSố chuỗi khác nhau = 7! / 2! = 2520.',
    answerSummary: '2520 chuỗi khác nhau.',
    linkedLessonId: 'disc-06-counting-inclusion-exclusion',
  },
  {
    id: '2.3',
    questionId: 'Câu 2 (3,0đ)',
    topic: 'C02 · Dirichlet',
    maxPoints: 1.0,
    prompt:
      'Một kỳ thi bố trí 9 phòng thi. Hỏi cần có tối thiểu bao nhiêu thí sinh đăng ký dự thi để chắc chắn có ít nhất một phòng thi có từ 6 thí sinh trở lên?',
    rubric: [
      { points: 0.5, criterion: 'Áp dụng nguyên lý Dirichlet tổng quát với 9 phòng (hộp), ngưỡng 6 thí sinh' },
      { points: 0.25, criterion: 'Tính chuẩn 9 × (6 − 1) + 1 = 46 thí sinh' },
      { points: 0.25, criterion: 'Xác nhận thủ công (chứng minh tính tối thiểu: 45 thí sinh chia đều 5/phòng chưa đủ)' },
    ],
    stepByStepSolution:
      '• Hộp = 9 phòng thi (k = 9), vật = thí sinh, ngưỡng m = 6.\n• Ngưỡng tối đa chưa đạt: 9 × 5 = 45 thí sinh.\n• Cần tối thiểu: 9 × (6 − 1) + 1 = 46 thí sinh (vì ⌈46/9⌉ = 6, còn 45 thí sinh chia đều 5 mỗi phòng thì chưa đạt).',
    answerSummary: '46 thí sinh.',
    manualReviewNote:
      'Trang 4 đáp án gốc in chi tiết 0,50 + 0,25 cho ý 1,00đ; tự tick mục 0,25đ thứ ba khi bạn đã viết rõ phần chứng minh 45 chưa đủ.',
    linkedLessonId: 'disc-08-dirichlet-pigeonhole',
  },
  {
    id: '3.1.1',
    questionId: 'Câu 3 (2,5đ)',
    topic: 'C03 · Lý thuyết xác suất',
    maxPoints: 0.75,
    context:
      'Một nhà máy linh kiện điện tử có hai dây chuyền sản xuất chip cảm biến: Dây chuyền I sản xuất 60% tổng sản lượng với tỷ lệ sản phẩm lỗi là 2%; Dây chuyền II sản xuất 40% tổng sản lượng với tỷ lệ sản phẩm lỗi là 3%. Lấy ngẫu nhiên một sản phẩm từ kho của nhà máy.',
    prompt: 'Tính xác suất để sản phẩm lấy được bị lỗi.',
    rubric: [
      { points: 0.25, criterion: 'Gọi H₁, H₂ là biến cố sản xuất trên dây chuyền I, II; L là biến cố bị lỗi; ghi đủ xác suất đề cho' },
      { points: 0.5, criterion: 'Công thức xác suất toàn phần: P(L) = 0,6 × 0,02 + 0,4 × 0,03 = 0,024' },
    ],
    stepByStepSolution:
      '• Gọi H₁, H₂ là biến cố SP từ dây chuyền I, II; L là biến cố SP bị lỗi.\n• P(H₁) = 0,6; P(H₂) = 0,4; P(L|H₁) = 0,02; P(L|H₂) = 0,03.\n• Xác suất toàn phần: P(L) = 0,6·0,02 + 0,4·0,03 = 0,024.',
    answerSummary: 'P(L) = 0,024.',
    linkedLessonId: 'disc-11-prob-total-bayes',
  },
  {
    id: '3.1.2',
    questionId: 'Câu 3 (2,5đ)',
    topic: 'C03 · Lý thuyết xác suất',
    maxPoints: 0.5,
    context: 'Tiếp tục dữ kiện hai dây chuyền chip ở ý 3.1.1 (P(L) = 0,024).',
    prompt: 'Giả sử sản phẩm lấy được bị lỗi, tính xác suất để sản phẩm đó do Dây chuyền II sản xuất.',
    rubric: [
      { points: 0.5, criterion: 'Định lý Bayes: P(H₂ | L) = (0,4 × 0,03) / 0,024 = 0,012 / 0,024 = 0,5' },
    ],
    stepByStepSolution:
      'Áp dụng định lý Bayes:\nP(H₂ | L) = [P(H₂)·P(L | H₂)] / P(L) = (0,4 × 0,03) / 0,024 = 0,5.',
    answerSummary: 'P(H₂ | L) = 0,5 (50%).',
    linkedLessonId: 'disc-11-prob-total-bayes',
  },
  {
    id: '3.2.1',
    questionId: 'Câu 3 (2,5đ)',
    topic: 'C03 · Biến ngẫu nhiên',
    maxPoints: 0.75,
    context:
      'Một hộp linh kiện gồm 5 sản phẩm, trong đó có 3 sản phẩm đạt chuẩn và 2 sản phẩm lỗi. Lấy ngẫu nhiên đồng thời 2 sản phẩm từ hộp. Gọi X là số sản phẩm lỗi trong 2 sản phẩm lấy ra.',
    prompt: 'Lập bảng phân bố xác suất của biến ngẫu nhiên X.',
    rubric: [
      { points: 0.25, criterion: 'Xác định |Ω| = C(5,2) = 10 cặp đồng khả năng và X ∈ {0, 1, 2}' },
      { points: 0.5, criterion: 'Tính P(X=0)=3/10=0,3; P(X=1)=6/10=0,6; P(X=2)=1/10=0,1 và lập bảng' },
    ],
    stepByStepSolution:
      '• |Ω| = C(5,2) = 10; X ∈ {0, 1, 2}.\n• P(X=0) = C(3,2)/10 = 0,3; P(X=1) = C(2,1)C(3,1)/10 = 0,6; P(X=2) = C(2,2)/10 = 0,1.\n• Tổng = 0,3 + 0,6 + 0,1 = 1.',
    answerSummary: 'X ∈ {0, 1, 2} với P = {0,3; 0,6; 0,1}.',
    linkedLessonId: 'disc-12-random-var-expectation',
  },
  {
    id: '3.2.2',
    questionId: 'Câu 3 (2,5đ)',
    topic: 'C03 · Biến ngẫu nhiên',
    maxPoints: 0.5,
    context: 'Tiếp tục bảng phân bố X ở ý 3.2.1.',
    prompt: 'Tính kỳ vọng E(X), phương sai V(X) và độ lệch chuẩn σ(X).',
    rubric: [
      { points: 0.25, criterion: 'E(X) = 0·0,3 + 1·0,6 + 2·0,1 = 0,8' },
      { points: 0.25, criterion: 'E(X²) = 1 ⇒ V(X) = 1 − 0,8² = 0,36 và σ(X) = √0,36 = 0,6' },
    ],
    stepByStepSolution:
      '• E(X) = 0·0,3 + 1·0,6 + 2·0,1 = 0,8.\n• E(X²) = 0²·0,3 + 1²·0,6 + 2²·0,1 = 1.\n• V(X) = 1 − 0,8² = 0,36 ⇒ σ(X) = √0,36 = 0,6.',
    answerSummary: 'E(X) = 0,8; V(X) = 0,36; σ(X) = 0,6.',
    linkedLessonId: 'disc-12-random-var-expectation',
  },
  {
    id: '4.1',
    questionId: 'Câu 4 (2,5đ)',
    topic: 'C04 · Cơ bản về đồ thị',
    maxPoints: 0.75,
    context:
      'Cho đơn đồ thị vô hướng G = (V, E) với tập đỉnh V = {1, 2, 3, 4, 5, 6} và tập cạnh E = {(1, 2), (1, 3), (2, 4), (2, 5), (3, 5), (4, 5), (4, 6), (5, 6)}. (Quy ước: ưu tiên chọn đỉnh kề có chỉ số nhỏ hơn.)',
    prompt: 'Biểu diễn đồ thị G dưới dạng danh sách kề (các đỉnh kề sắp xếp tăng dần) và xác định bậc của từng đỉnh.',
    rubric: [
      { points: 0.5, criterion: 'Danh sách kề tăng dần: 1:{2,3}, 2:{1,4,5}, 3:{1,5}, 4:{2,5,6}, 5:{2,3,4,6}, 6:{4,5}' },
      { points: 0.25, criterion: 'Bậc từng đỉnh: deg(1)=2, deg(2)=3, deg(3)=2, deg(4)=3, deg(5)=4, deg(6)=2' },
    ],
    stepByStepSolution:
      '• Adj(1)={2,3} (bậc 2)\n• Adj(2)={1,4,5} (bậc 3)\n• Adj(3)={1,5} (bậc 2)\n• Adj(4)={2,5,6} (bậc 3)\n• Adj(5)={2,3,4,6} (bậc 4)\n• Adj(6)={4,5} (bậc 2)\nKiểm tra: ∑deg = 16 = 2×8.',
    answerSummary: 'Bậc (1..6) = (2, 3, 2, 3, 4, 2); tổng bậc = 16 = 2|E|.',
    linkedLessonId: 'disc-09-graph-basics-representations',
  },
  {
    id: '4.2',
    questionId: 'Câu 4 (2,5đ)',
    topic: 'C04 · Duyệt DFS & BFS',
    maxPoints: 1.0,
    context: 'Sử dụng đồ thị G ở ý 4.1 (ưu tiên đỉnh kề có chỉ số nhỏ hơn).',
    prompt: 'Liệt kê thứ tự các đỉnh được duyệt bắt đầu từ đỉnh 1 theo: (4.2.1) Thuật toán duyệt theo chiều sâu (DFS) [0,5đ]; (4.2.2) Thuật toán duyệt theo chiều rộng (BFS) [0,5đ].',
    rubric: [
      { points: 0.5, criterion: '4.2.1 · DFS đúng toàn bộ: 1 → 2 → 4 → 5 → 3 → 6 (đúng 3 đỉnh đầu được 0,25đ)' },
      { points: 0.5, criterion: '4.2.2 · BFS đúng toàn bộ: 1 → 2 → 3 → 4 → 5 → 6 (đúng 3 đỉnh đầu được 0,25đ)' },
    ],
    stepByStepSolution:
      '• DFS từ 1: 1 → 2 → 4 → 5 → 3 (quay lui về 5) → 6.\n• BFS từ 1: tầng 0: {1}; tầng 1: {2, 3}; tầng 2: {4, 5}; tầng 3: {6} ⇒ 1 → 2 → 3 → 4 → 5 → 6.',
    answerSummary: 'DFS: 1-2-4-5-3-6 | BFS: 1-2-3-4-5-6.',
    linkedLessonId: 'disc-10-dfs-bfs-euler-hamilton-dijkstra',
  },
  {
    id: '4.3',
    questionId: 'Câu 4 (2,5đ)',
    topic: 'C04 · Đồ thị Euler',
    maxPoints: 0.75,
    context: 'Sử dụng đồ thị G ở ý 4.1.',
    prompt:
      'Đồ thị G có phải là đồ thị Euler hay đồ thị nửa Euler không? Giải thích dựa vào bậc của các đỉnh và chỉ ra một chu trình Euler hoặc đường đi Euler tương ứng (nếu có).',
    rubric: [
      { points: 0.25, criterion: 'Chỉ rõ G liên thông và có đúng 2 đỉnh bậc lẻ là đỉnh 2 và đỉnh 4' },
      { points: 0.25, criterion: 'Kết luận G là đồ thị nửa Euler (không có chu trình Euler)' },
      { points: 0.25, criterion: 'Chỉ ra đúng một đường đi Euler đi qua đủ 8 cạnh (VD: 2-1-3-5-2-4-6-5-4)' },
    ],
    stepByStepSolution:
      '• G liên thông, có đúng 2 đỉnh bậc lẻ là 2 và 4 (đều bậc 3), các đỉnh khác bậc chẵn.\n• Vậy G là đồ thị nửa Euler (không phải đồ thị Euler).\n• Một đường đi Euler hợp lệ (8 cạnh): 2 → 1 → 3 → 5 → 2 → 4 → 6 → 5 → 4.',
    answerSummary: 'Đồ thị nửa Euler; đường đi Euler: 2-1-3-5-2-4-6-5-4.',
    linkedLessonId: 'disc-10-dfs-bfs-euler-hamilton-dijkstra',
  },
];

export const DISCRETE_CASIO_FX880_GUIDES: readonly DiscreteCasioGuideItem[] = [
  {
    id: 'trr-casio-comb',
    title: '1. Tổ hợp C(n,k), Chỉnh hợp A(n,k) & Giai thừa n!',
    purpose: 'Tính nhanh Câu 2.2 (chọn nhóm, hoán vị lặp) và xác suất cổ điển Câu 3.2.',
    menuPath: 'HOME → Calculate → CATALOG → Probability → chọn C (nCr) / P (nPr) / ! (x!)',
    exampleInput: '4 C 2 × 6 C 2 + 4 C 3 × 6 C 1 + 4 C 4  |  7 ! ÷ 2 !',
    expectedOutput: '115  |  2520',
    trap: 'Chỉnh hợp trên Casio là chữ P (nPr), KHÔNG nhầm với ký hiệu xác suất P(A) hay hoán vị P_n!',
  },
  {
    id: 'trr-casio-bayes',
    title: '2. Xác suất Toàn phần & Định lý Bayes (Phân số ⇔ Thập phân)',
    purpose: 'Tránh sai số làm tròn trung gian khi tính P(L) và P(H₂ | L) ở Câu 3.1.',
    menuPath: 'HOME → Calculate → phím phân số [□/□] → EXE → FORMAT → Decimal (hoặc Standard)',
    exampleInput: '(0.4 × 0.03) ÷ (0.6 × 0.02 + 0.4 × 0.03)',
    expectedOutput: '1/2 = 0.5',
    trap: 'Đừng quên 2% = 0.02 (hoặc gõ 2 rồi CATALOG → Probability → % để khỏi lệch 10 lần!).',
  },
  {
    id: 'trr-casio-rv',
    title: '3. Kỳ vọng E(X), Phương sai V(X) & Độ lệch chuẩn σ(X)',
    purpose: 'Kiểm tra chéo trọn vẹn Câu 3.2.2 chỉ trong 10 giây bằng thống kê 1 biến có cột tần số.',
    menuPath: 'HOME → Statistics → 1-Variable → TOOLS → Frequency → On → nhập cột x và Freq (pᵢ) → EXE → 1-Var Results',
    exampleInput: 'x: [0, 1, 2]  |  Freq: [0.3, 0.6, 0.1]',
    expectedOutput: 'x̄ = 0.8 (E(X)) · σ²x = 0.36 (V(X)) · σx = 0.6 (σ(X))',
    trap: 'Bắt buộc đọc σ²x và σx (tổng thể), KHÔNG đọc s²x hay sx (mẫu chia n−1 sẽ báo Math ERROR khi ∑Freq = 1)!',
  },
  {
    id: 'trr-casio-power',
    title: '4. Lực lượng tập lũy thừa 2^k & Cận Dirichlet k(m−1)+1',
    purpose: 'Kiểm nhanh Câu 2.1 (|P(A ∩ B)|) và Câu 2.3 (Dirichlet).',
    menuPath: 'HOME → Calculate → gõ 2 ^ k hoặc k × (m − 1) + 1',
    exampleInput: '2 ^ 3  |  9 × (6 − 1) + 1',
    expectedOutput: '8  |  46',
    trap: 'Với Dirichlet dạng tìm cận ⌈n/k⌉, nhớ làm tròn LÊN nếu phép chia có dư (VD 46 ÷ 9 = 5.111... ⇒ 6).',
  },
];

export const DISCRETE_CUSTOM_7Q_TEMPLATE = [
  { no: 1, title: 'Chân trị và tương đương', points: 1.5, note: 'Đủ 2^n dòng, đủ cột trung gian, kết luận rõ ràng' },
  { no: 2, title: 'Luật logic & quy tắc suy diễn', points: 1.5, note: 'Ghi tên luật & số dòng tiền đề từng bước' },
  { no: 3, title: 'Chứng minh (Phản đảo / Phản chứng / Quy nạp)', points: 1.0, note: 'Đủ bước cơ sở, giả thiết, quy nạp, kết luận' },
  { no: 4, title: 'Bài toán đếm (Tổ hợp / Hoán vị lặp)', points: 2.0, note: 'Xác định thứ tự, lặp, chia trường hợp rời nhau' },
  { no: 5, title: 'Bù trừ / Dirichlet hoặc Xác suất Bayes', points: 1.0, note: 'Chứng minh đủ 2 chiều tối thiểu hoặc nêu hệ đầy đủ' },
  { no: 6, title: 'Biểu diễn đồ thị & Duyệt DFS / BFS', points: 1.0, note: 'Danh sách kề tăng dần, kiểm tra ∑deg = 2|E|' },
  { no: 7, title: 'Euler / Nửa Euler, Hamilton hoặc Dijkstra', points: 2.0, note: 'Đếm đỉnh bậc lẻ, kiểm tra đủ |E| cạnh hoặc w ≥ 0' },
] as const;

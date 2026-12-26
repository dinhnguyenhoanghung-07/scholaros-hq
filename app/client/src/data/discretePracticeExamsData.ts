/**
 * MATH201 — Bộ 4 đề thi thử K26 (1 đề mẫu gốc DeThiMau01 + 3 đề song song K26-02/03/04).
 * Đồng nhất từ thảo luận ChatGPT + kiểm toán tự động bằng verify-r39-math.ts.
 * Nằm trong lazy chunk `discrete-data` (quy tắc /src/data/discrete trong vite.config.ts).
 */

import {
  DiscreteExamPart,
  TRR_K26_MAU01_META,
  TRR_K26_MAU01_PARTS,
} from './discreteStudioData';

export interface DiscreteExamPack {
  id: string;
  code: string;
  shortLabel: string;
  title: string;
  levelBadge: string;
  minutes: number;
  school: string;
  subtitle: string;
  isOfficialSample?: boolean;
  manualReviewNote?: string;
  parts: readonly DiscreteExamPart[];
}

const TRR_K26_02_PARTS: readonly DiscreteExamPart[] = [
  {
    id: '1.1',
    questionId: 'Câu 1 (2,0đ)',
    topic: 'C01 · Cơ sở logic',
    maxPoints: 1.0,
    prompt: 'Dùng các luật tương đương logic (không lập bảng chân trị), hãy chứng minh: ¬(p ∧ (¬p ∨ q)) ≡ ¬p ∨ ¬q.',
    rubric: [
      { points: 0.25, criterion: 'Áp dụng De Morgan: ¬p ∨ ¬(¬p ∨ q)' },
      { points: 0.25, criterion: 'Áp dụng De Morgan & phủ định kép: ¬p ∨ (p ∧ ¬q)' },
      { points: 0.25, criterion: 'Áp dụng Phân phối: (¬p ∨ p) ∧ (¬p ∨ ¬q)' },
      { points: 0.25, criterion: 'Phần tử bù (1) & trung hòa cho ¬p ∨ ¬q' },
    ],
    stepByStepSolution:
      'VT = ¬(p ∧ (¬p ∨ q))\n≡ ¬p ∨ ¬(¬p ∨ q)         [De Morgan]\n≡ ¬p ∨ (¬¬p ∧ ¬q)        [De Morgan]\n≡ ¬p ∨ (p ∧ ¬q)          [Phủ định kép]\n≡ (¬p ∨ p) ∧ (¬p ∨ ¬q)   [Phân phối]\n≡ 1 ∧ (¬p ∨ ¬q)          [Phần tử bù]\n≡ ¬p ∨ ¬q = VP           [Trung hòa]',
    answerSummary: '¬(p ∧ (¬p ∨ q)) ≡ ¬p ∨ ¬q.',
    linkedLessonId: 'disc-02-logical-laws',
  },
  {
    id: '1.2',
    questionId: 'Câu 1 (2,0đ)',
    topic: 'C01 · Quy tắc suy diễn',
    maxPoints: 1.0,
    prompt: 'Từ hệ tiền đề: (1) p → q; (2) q → r; (3) ¬r; (4) p ∨ s. Chứng minh kết luận s ∨ t hợp lệ (ghi số dòng và tên quy tắc từng bước).',
    rubric: [
      { points: 0.25, criterion: '(5) ¬q từ (2), (3) bằng Modus Tollens' },
      { points: 0.25, criterion: '(6) ¬p từ (1), (5) bằng Modus Tollens' },
      { points: 0.25, criterion: '(7) s từ (4), (6) bằng Tam đoạn luận rời' },
      { points: 0.25, criterion: '(8) s ∨ t từ (7) bằng Quy tắc cộng' },
    ],
    stepByStepSolution:
      '(5) ¬q      [Từ (2) và (3), Modus Tollens]\n(6) ¬p      [Từ (1) và (5), Modus Tollens]\n(7) s       [Từ (4) và (6), Tam đoạn luận rời]\n(8) s ∨ t   [Từ (7), Quy tắc cộng]',
    answerSummary: 's ∨ t hợp lệ qua 4 bước (2×MT → Tam đoạn luận rời → Cộng).',
    linkedLessonId: 'disc-03-inference-rules',
  },
  {
    id: '2.1',
    questionId: 'Câu 2 (3,0đ)',
    topic: 'C02 · Tập hợp',
    maxPoints: 0.75,
    prompt: 'Cho U = {1, 2, 3, 4, 5, 6, 7, 8, 9, 10}, A = {1, 3, 5, 6, 8}, B = {2, 3, 5, 7}. Xác định A ∪ B, Ā \\ B (Ā là phần bù trong U) và |P(A ∩ B)|.',
    rubric: [
      { points: 0.25, criterion: 'A ∪ B = {1, 2, 3, 5, 6, 7, 8}' },
      { points: 0.25, criterion: 'Ā = {2, 4, 7, 9, 10} nên Ā \\ B = {4, 9, 10}' },
      { points: 0.25, criterion: 'A ∩ B = {3, 5} nên |P(A ∩ B)| = 2² = 4' },
    ],
    stepByStepSolution:
      '• A ∪ B = {1, 2, 3, 5, 6, 7, 8}.\n• Ā = U \\ A = {2, 4, 7, 9, 10} ⇒ Ā \\ B = {4, 9, 10}.\n• A ∩ B = {3, 5} (2 phần tử) ⇒ |P(A ∩ B)| = 2² = 4 (gồm cả ∅).',
    answerSummary: 'A∪B = {1,2,3,5,6,7,8}; Ā\\B = {4,9,10}; |P(A∩B)| = 4.',
    linkedLessonId: 'disc-05-sets-mappings-self',
  },
  {
    id: '2.2.1',
    questionId: 'Câu 2 (3,0đ)',
    topic: 'C02 · Phép đếm',
    maxPoints: 0.75,
    prompt: 'Có 5 nam và 4 nữ khác nhau. Chọn một nhóm 3 người không phân vai sao cho có từ 1 đến 3 nữ (kể cả hai đầu). Hỏi có bao nhiêu cách?',
    rubric: [
      { points: 0.25, criterion: 'TH1 (1 nữ, 2 nam): C(4,1)·C(5,2) = 40' },
      { points: 0.25, criterion: 'TH2 (2 nữ, 1 nam): C(4,2)·C(5,1) = 30' },
      { points: 0.25, criterion: 'TH3 (3 nữ, 0 nam): C(4,3)·C(5,0) = 4. Tổng = 74 cách' },
    ],
    stepByStepSolution:
      '• 1 nữ, 2 nam: C(4,1)·C(5,2) = 4·10 = 40.\n• 2 nữ, 1 nam: C(4,2)·C(5,1) = 6·5 = 30.\n• 3 nữ: C(4,3) = 4.\nTổng = 40 + 30 + 4 = 74 cách.',
    answerSummary: '74 cách chọn.',
    linkedLessonId: 'disc-06-counting-inclusion-exclusion',
  },
  {
    id: '2.2.2',
    questionId: 'Câu 2 (3,0đ)',
    topic: 'C02 · Hoán vị lặp',
    maxPoints: 0.5,
    prompt: 'Có bao nhiêu chuỗi ký tự phân biệt khi sắp xếp lại toàn bộ chữ cái của từ “BANANA”?',
    rubric: [
      { points: 0.25, criterion: 'Tần số: B(1), A(3), N(2) — tổng 6 chữ cái' },
      { points: 0.25, criterion: 'Hoán vị lặp: 6! / (3!·2!) = 720 / 12 = 60' },
    ],
    stepByStepSolution:
      'Số chữ cái: 6 (trong đó A lặp 3 lần, N lặp 2 lần, B xuất hiện 1 lần).\nSố chuỗi khác nhau = 6! / (3!·2!) = 720 / 12 = 60.',
    answerSummary: '60 chuỗi.',
    linkedLessonId: 'disc-06-counting-inclusion-exclusion',
  },
  {
    id: '2.3',
    questionId: 'Câu 2 (3,0đ)',
    topic: 'C02 · Dirichlet',
    maxPoints: 1.0,
    prompt: 'Phân tùy ý sinh viên vào 7 phòng không giới hạn sức chứa. Tìm số sinh viên ít nhất bảo đảm có một phòng chứa ít nhất 5 người. Chứng minh cả tính đủ và tính tối thiểu.',
    rubric: [
      { points: 0.25, criterion: 'Xác định vật là sinh viên, hộp là 7 phòng (k = 7, m = 5)' },
      { points: 0.25, criterion: 'Ngưỡng tối đa chưa đạt: 7 × 4 = 28 người' },
      { points: 0.25, criterion: 'Thêm 1 người đạt ngưỡng theo Dirichlet ⇒ đáp số 29' },
      { points: 0.25, criterion: 'Chứng minh tính tối thiểu: 28 người xếp đều 4/phòng chưa đạt' },
    ],
    stepByStepSolution:
      '• Hộp = 7 phòng, vật = sinh viên, ngưỡng m = 5.\n• Nếu chưa phòng nào có ≥ 5 thì tối đa 7 × 4 = 28 sinh viên (phản ví dụ cho 28 chưa đủ).\n• Với 29 sinh viên: ⌈29/7⌉ = 5 ⇒ chắc chắn tồn tại phòng có ≥ 5 người.',
    answerSummary: '29 sinh viên.',
    linkedLessonId: 'disc-08-dirichlet-pigeonhole',
  },
  {
    id: '3.1.1',
    questionId: 'Câu 3 (2,5đ)',
    topic: 'C03 · Xác suất toàn phần',
    maxPoints: 0.75,
    context: 'Xưởng I sản xuất 50% sản lượng với tỷ lệ lỗi 2%; xưởng II sản xuất 50% còn lại với tỷ lệ lỗi 6%. Lấy ngẫu nhiên một sản phẩm.',
    prompt: 'Tính xác suất sản phẩm lấy ra bị lỗi bằng công thức xác suất toàn phần.',
    rubric: [
      { points: 0.25, criterion: 'Đặt H₁, H₂ là biến cố nguồn gốc, L là lỗi; P(H₁)=P(H₂)=0,5' },
      { points: 0.25, criterion: 'Hai nhánh lỗi: 0,5·0,02 = 1/100 và 0,5·0,06 = 3/100' },
      { points: 0.25, criterion: 'P(L) = 0,01 + 0,03 = 0,04 = 1/25' },
    ],
    stepByStepSolution:
      '• P(H₁) = 0,5; P(H₂) = 0,5; P(L|H₁) = 0,02; P(L|H₂) = 0,06.\n• P(L) = 0,5·0,02 + 0,5·0,06 = 0,01 + 0,03 = 0,04 = 1/25.',
    answerSummary: 'P(L) = 1/25 = 0,04.',
    linkedLessonId: 'disc-11-prob-total-bayes',
  },
  {
    id: '3.1.2',
    questionId: 'Câu 3 (2,5đ)',
    topic: 'C03 · Định lý Bayes',
    maxPoints: 0.5,
    context: 'Tiếp tục dữ kiện câu 3.1.1 (P(L) = 1/25 = 0,04).',
    prompt: 'Biết sản phẩm lấy ra bị lỗi, tính xác suất để nó thuộc xưởng II.',
    rubric: [
      { points: 0.25, criterion: 'Viết đúng công thức Bayes P(H₂|L) = P(H₂)·P(L|H₂) / P(L)' },
      { points: 0.25, criterion: 'Tính đúng P(H₂|L) = 0,03 / 0,04 = 3/4 = 0,75' },
    ],
    stepByStepSolution:
      'P(H₂ | L) = (0,5 × 0,06) / 0,04 = 0,03 / 0,04 = 3/4 = 0,75.',
    answerSummary: 'P(H₂ | L) = 3/4 (75%).',
    linkedLessonId: 'disc-11-prob-total-bayes',
  },
  {
    id: '3.2.1',
    questionId: 'Câu 3 (2,5đ)',
    topic: 'C03 · Biến ngẫu nhiên',
    maxPoints: 0.75,
    context: 'Hộp có 6 sản phẩm gồm 2 lỗi và 4 tốt. Lấy ngẫu nhiên đồng thời 2 sản phẩm. Gọi X là số sản phẩm lỗi lấy được.',
    prompt: 'Lập bảng phân bố xác suất của X.',
    rubric: [
      { points: 0.25, criterion: 'Không gian mẫu |Ω| = C(6,2) = 15 và X ∈ {0, 1, 2}' },
      { points: 0.25, criterion: 'Công thức P(X=i) = C(2,i)·C(4,2−i) / 15' },
      { points: 0.25, criterion: 'Bảng: P(0)=2/5, P(1)=8/15, P(2)=1/15 (tổng = 1)' },
    ],
    stepByStepSolution:
      '• |Ω| = C(6,2) = 15; X ∈ {0, 1, 2}.\n• P(X=0) = 6/15 = 2/5; P(X=1) = 8/15; P(X=2) = 1/15.\n• Kiểm: 2/5 + 8/15 + 1/15 = 15/15 = 1.',
    answerSummary: 'P = (2/5, 8/15, 1/15).',
    linkedLessonId: 'disc-12-random-var-expectation',
  },
  {
    id: '3.2.2',
    questionId: 'Câu 3 (2,5đ)',
    topic: 'C03 · E(X), V(X), σ(X)',
    maxPoints: 0.5,
    context: 'Tiếp tục bảng phân bố X ở ý 3.2.1.',
    prompt: 'Tính kỳ vọng E(X), phương sai V(X) và độ lệch chuẩn σ(X).',
    rubric: [
      { points: 0.25, criterion: 'E(X) = 2/3 và E(X²) = 4/5' },
      { points: 0.25, criterion: 'V(X) = 4/5 − 4/9 = 16/45 và σ(X) = √(16/45) ≈ 0,5963' },
    ],
    stepByStepSolution:
      '• E(X) = 0·(6/15) + 1·(8/15) + 2·(1/15) = 10/15 = 2/3.\n• E(X²) = 1·(8/15) + 4·(1/15) = 12/15 = 4/5.\n• V(X) = 4/5 − (2/3)² = 16/45 ⇒ σ(X) = √(16/45) ≈ 0,5963.',
    answerSummary: 'E = 2/3; V = 16/45; σ ≈ 0,5963.',
    linkedLessonId: 'disc-12-random-var-expectation',
  },
  {
    id: '4.1',
    questionId: 'Câu 4 (2,5đ)',
    topic: 'C04 · Biểu diễn đồ thị',
    maxPoints: 0.75,
    context: 'Đơn đồ thị vô hướng V = {1, 2, 3, 4, 5, 6}, E = {(1,2), (1,3), (1,4), (2,3), (4,5), (4,6), (5,6)}. (Quy ước duyệt: ưu tiên đỉnh kề chưa thăm có chỉ số nhỏ hơn.)',
    prompt: 'Viết danh sách kề (tăng dần) và xác định bậc của từng đỉnh.',
    rubric: [
      { points: 0.25, criterion: 'Kề 1–3: 1:{2,3,4}, 2:{1,3}, 3:{1,2}' },
      { points: 0.25, criterion: 'Kề 4–6: 4:{1,5,6}, 5:{4,6}, 6:{4,5}' },
      { points: 0.25, criterion: 'Bậc (1..6) = (3, 2, 2, 3, 2, 2), ∑deg = 14 = 2|E|' },
    ],
    stepByStepSolution:
      '• Adj(1)={2,3,4} (3), Adj(2)={1,3} (2), Adj(3)={1,2} (2)\n• Adj(4)={1,5,6} (3), Adj(5)={4,6} (2), Adj(6)={4,5} (2)\nKiểm: 3+2+2+3+2+2 = 14 = 2×7.',
    answerSummary: 'Bậc = (3, 2, 2, 3, 2, 2).',
    linkedLessonId: 'disc-09-graph-basics-representations',
  },
  {
    id: '4.2.1',
    questionId: 'Câu 4 (2,5đ)',
    topic: 'C04 · Duyệt DFS',
    maxPoints: 0.5,
    prompt: 'Từ đỉnh 1, ghi thứ tự phát hiện khi duyệt DFS đệ quy (ưu tiên đỉnh kề chưa thăm nhỏ hơn).',
    rubric: [
      { points: 0.25, criterion: 'Ba đỉnh đầu đúng: 1 → 2 → 3' },
      { points: 0.25, criterion: 'Đủ toàn bộ thứ tự: 1 → 2 → 3 → 4 → 5 → 6' },
    ],
    stepByStepSolution:
      '1 → 2 → 3 (quay lui về 1) → 4 → 5 → 6.',
    answerSummary: 'DFS: 1 → 2 → 3 → 4 → 5 → 6.',
    linkedLessonId: 'disc-10-dfs-bfs-euler-hamilton-dijkstra',
  },
  {
    id: '4.2.2',
    questionId: 'Câu 4 (2,5đ)',
    topic: 'C04 · Duyệt BFS',
    maxPoints: 0.5,
    prompt: 'Từ đỉnh 1, ghi thứ tự phát hiện khi duyệt BFS (ưu tiên đỉnh kề chưa thăm nhỏ hơn).',
    rubric: [
      { points: 0.25, criterion: 'Ba đỉnh đầu đúng: 1 → 2 → 3' },
      { points: 0.25, criterion: 'Đủ toàn bộ thứ tự: 1 → 2 → 3 → 4 → 5 → 6' },
    ],
    stepByStepSolution:
      'Tầng 0: {1}; tầng 1: {2, 3, 4}; tầng 2: {5, 6} ⇒ 1 → 2 → 3 → 4 → 5 → 6.',
    answerSummary: 'BFS: 1 → 2 → 3 → 4 → 5 → 6.',
    linkedLessonId: 'disc-10-dfs-bfs-euler-hamilton-dijkstra',
  },
  {
    id: '4.3',
    questionId: 'Câu 4 (2,5đ)',
    topic: 'C04 · Đồ thị Euler',
    maxPoints: 0.75,
    prompt: 'Xét xem đồ thị có là Euler hay nửa Euler không, giải thích và chỉ ra một chu trình hoặc đường đi Euler tương ứng.',
    rubric: [
      { points: 0.25, criterion: 'Chỉ rõ G liên thông và có đúng 2 đỉnh bậc lẻ là {1, 4}' },
      { points: 0.25, criterion: 'Kết luận G là đồ thị nửa Euler (không có chu trình Euler)' },
      { points: 0.25, criterion: 'Đường đi Euler đi qua đủ 7 cạnh (VD: 1 → 2 → 3 → 1 → 4 → 5 → 6 → 4)' },
    ],
    stepByStepSolution:
      'G liên thông, có đúng 2 đỉnh bậc lẻ là 1 và 4 ⇒ đồ thị nửa Euler.\nĐường đi Euler (7 cạnh): 1 → 2 → 3 → 1 → 4 → 5 → 6 → 4.',
    answerSummary: 'Nửa Euler: 1-2-3-1-4-5-6-4.',
    linkedLessonId: 'disc-10-dfs-bfs-euler-hamilton-dijkstra',
  },
];

const TRR_K26_03_PARTS: readonly DiscreteExamPart[] = [
  {
    id: '1.1',
    questionId: 'Câu 1 (2,0đ)',
    topic: 'C01 · Cơ sở logic',
    maxPoints: 1.0,
    prompt: 'Dùng các luật tương đương logic (không lập bảng chân trị), chứng minh: (p → q) ∧ (p → ¬q) ≡ ¬p.',
    rubric: [
      { points: 0.25, criterion: 'Khử kéo theo thứ nhất: ¬p ∨ q' },
      { points: 0.25, criterion: 'Khử kéo theo thứ hai: ¬p ∨ ¬q' },
      { points: 0.25, criterion: 'Phân phối: ¬p ∨ (q ∧ ¬q)' },
      { points: 0.25, criterion: 'Phần tử bù (0) & trung hòa cho ¬p' },
    ],
    stepByStepSolution:
      'VT = (p → q) ∧ (p → ¬q)\n≡ (¬p ∨ q) ∧ (¬p ∨ ¬q)   [Khử kéo theo]\n≡ ¬p ∨ (q ∧ ¬q)          [Phân phối]\n≡ ¬p ∨ 0                 [Phần tử bù]\n≡ ¬p = VP                [Trung hòa]',
    answerSummary: '(p → q) ∧ (p → ¬q) ≡ ¬p.',
    linkedLessonId: 'disc-02-logical-laws',
  },
  {
    id: '1.2',
    questionId: 'Câu 1 (2,0đ)',
    topic: 'C01 · Quy tắc suy diễn',
    maxPoints: 1.0,
    prompt: 'Từ hệ tiền đề: (1) p → (q ∧ r); (2) p; (3) r → s; (4) s → t. Chứng minh kết luận t hợp lệ.',
    rubric: [
      { points: 0.25, criterion: '(5) q ∧ r từ (1), (2) bằng Modus Ponens' },
      { points: 0.25, criterion: '(6) r từ (5) bằng Rút gọn' },
      { points: 0.25, criterion: '(7) s từ (3), (6) bằng Modus Ponens' },
      { points: 0.25, criterion: '(8) t từ (4), (7) bằng Modus Ponens' },
    ],
    stepByStepSolution:
      '(5) q ∧ r   [Từ (1), (2), Modus Ponens]\n(6) r       [Từ (5), Rút gọn]\n(7) s       [Từ (3), (6), Modus Ponens]\n(8) t       [Từ (4), (7), Modus Ponens]',
    answerSummary: 't hợp lệ (MP → Rút gọn → MP → MP).',
    linkedLessonId: 'disc-03-inference-rules',
  },
  {
    id: '2.1',
    questionId: 'Câu 2 (3,0đ)',
    topic: 'C02 · Tập hợp',
    maxPoints: 0.75,
    prompt: 'Cho U = {1..11}, A = {1, 2, 4, 7, 9, 11}, B = {2, 3, 4, 8, 9}. Tìm A \\ B, U \\ (A ∩ B) và |P(A ∩ B)|.',
    rubric: [
      { points: 0.25, criterion: 'A \\ B = {1, 7, 11}' },
      { points: 0.25, criterion: 'U \\ (A ∩ B) = {1, 3, 5, 6, 7, 8, 10, 11}' },
      { points: 0.25, criterion: 'A ∩ B = {2, 4, 9} nên |P(A ∩ B)| = 2³ = 8' },
    ],
    stepByStepSolution:
      '• A \\ B = {1, 7, 11}.\n• A ∩ B = {2, 4, 9} ⇒ U \\ (A ∩ B) = {1, 3, 5, 6, 7, 8, 10, 11}.\n• |P(A ∩ B)| = 2³ = 8.',
    answerSummary: 'A\\B = {1,7,11}; U\\(A∩B) = {1,3,5,6,7,8,10,11}; |P(A∩B)| = 8.',
    linkedLessonId: 'disc-05-sets-mappings-self',
  },
  {
    id: '2.2.1',
    questionId: 'Câu 2 (3,0đ)',
    topic: 'C02 · Phép đếm',
    maxPoints: 0.75,
    prompt: 'Có 7 nam và 5 nữ khác nhau. Chọn nhóm 4 người không phân vai có từ 2 đến 4 nữ (kể cả hai đầu). Hỏi có bao nhiêu cách?',
    rubric: [
      { points: 0.25, criterion: '2 nữ, 2 nam: C(5,2)·C(7,2) = 210' },
      { points: 0.25, criterion: '3 nữ, 1 nam: C(5,3)·C(7,1) = 70' },
      { points: 0.25, criterion: '4 nữ: C(5,4)·C(7,0) = 5. Tổng = 285 cách' },
    ],
    stepByStepSolution:
      '210 + 70 + 5 = 285 cách chọn.',
    answerSummary: '285 cách.',
    linkedLessonId: 'disc-06-counting-inclusion-exclusion',
  },
  {
    id: '2.2.2',
    questionId: 'Câu 2 (3,0đ)',
    topic: 'C02 · Hoán vị lặp',
    maxPoints: 0.5,
    prompt: 'Có bao nhiêu chuỗi phân biệt khi sắp xếp lại toàn bộ chữ cái trong “MISSOURI”?',
    rubric: [
      { points: 0.25, criterion: 'Tần số: M(1), I(2), S(2), O(1), U(1), R(1) — tổng 8 chữ' },
      { points: 0.25, criterion: 'Hoán vị lặp: 8! / (2!·2!) = 40320 / 4 = 10080' },
    ],
    stepByStepSolution:
      '8! / (2!·2!) = 10080 chuỗi phân biệt.',
    answerSummary: '10080 chuỗi.',
    linkedLessonId: 'disc-06-counting-inclusion-exclusion',
  },
  {
    id: '2.3',
    questionId: 'Câu 2 (3,0đ)',
    topic: 'C02 · Dirichlet',
    maxPoints: 1.0,
    prompt: 'Phân tùy ý sinh viên vào 11 phòng. Tìm số sinh viên tối thiểu bảo đảm một phòng có ít nhất 7 người. Chứng minh đủ và tối thiểu.',
    rubric: [
      { points: 0.25, criterion: 'Vật là sinh viên, hộp là 11 phòng (k = 11, m = 7)' },
      { points: 0.25, criterion: 'Tối đa chưa đạt: 11 × 6 = 66 người' },
      { points: 0.25, criterion: 'Đáp số theo Dirichlet: 67 người' },
      { points: 0.25, criterion: 'Ví dụ tối thiểu: 66 người chia đều 6/phòng chưa đạt' },
    ],
    stepByStepSolution:
      '• 11 × (7 − 1) + 1 = 67.\n• Với 66 người xếp mỗi phòng 6 người thì chưa đạt ≥ 7.',
    answerSummary: '67 sinh viên.',
    linkedLessonId: 'disc-08-dirichlet-pigeonhole',
  },
  {
    id: '3.1.1',
    questionId: 'Câu 3 (2,5đ)',
    topic: 'C03 · Xác suất toàn phần',
    maxPoints: 0.75,
    context: 'Xưởng I sản xuất 70% sản lượng (lỗi 3%); xưởng II sản xuất 30% còn lại (lỗi 7%). Lấy ngẫu nhiên 1 sản phẩm.',
    prompt: 'Tính xác suất sản phẩm bị lỗi bằng xác suất toàn phần.',
    rubric: [
      { points: 0.25, criterion: 'Đặt H₁, H₂, L; P(H₁)=0,7, P(H₂)=0,3' },
      { points: 0.25, criterion: 'Hai nhánh lỗi đều bằng 0,021 = 21/1000' },
      { points: 0.25, criterion: 'P(L) = 0,042 = 21/500' },
    ],
    stepByStepSolution:
      'P(L) = 0,7·0,03 + 0,3·0,07 = 0,021 + 0,021 = 0,042 = 21/500.',
    answerSummary: 'P(L) = 21/500 = 0,042.',
    linkedLessonId: 'disc-11-prob-total-bayes',
  },
  {
    id: '3.1.2',
    questionId: 'Câu 3 (2,5đ)',
    topic: 'C03 · Định lý Bayes',
    maxPoints: 0.5,
    context: 'Tiếp tục ý 3.1.1.',
    prompt: 'Biết sản phẩm bị lỗi, tính xác suất thuộc xưởng II.',
    rubric: [
      { points: 0.25, criterion: 'Công thức Bayes P(H₂|L) = P(H₂∩L)/P(L)' },
      { points: 0.25, criterion: 'Kết quả 0,021 / 0,042 = 1/2 = 0,5' },
    ],
    stepByStepSolution:
      'P(H₂ | L) = 0,021 / 0,042 = 1/2 = 0,5.',
    answerSummary: 'P(H₂ | L) = 1/2 (50%).',
    linkedLessonId: 'disc-11-prob-total-bayes',
  },
  {
    id: '3.2.1',
    questionId: 'Câu 3 (2,5đ)',
    topic: 'C03 · Biến ngẫu nhiên',
    maxPoints: 0.75,
    context: 'Hộp 8 sản phẩm gồm 3 lỗi và 5 tốt. Lấy ngẫu nhiên đồng thời 2 sản phẩm. X là số lỗi lấy được.',
    prompt: 'Lập bảng phân bố xác suất của X.',
    rubric: [
      { points: 0.25, criterion: '|Ω| = C(8,2) = 28; X ∈ {0, 1, 2}' },
      { points: 0.25, criterion: 'P(X=i) = C(3,i)·C(5,2−i) / 28' },
      { points: 0.25, criterion: 'P = (5/14, 15/28, 3/28) (tổng = 1)' },
    ],
    stepByStepSolution:
      '• P(X=0) = 10/28 = 5/14; P(X=1) = 15/28; P(X=2) = 3/28.\n• Tổng = 10/28 + 15/28 + 3/28 = 1.',
    answerSummary: 'P = (5/14, 15/28, 3/28).',
    linkedLessonId: 'disc-12-random-var-expectation',
  },
  {
    id: '3.2.2',
    questionId: 'Câu 3 (2,5đ)',
    topic: 'C03 · E(X), V(X), σ(X)',
    maxPoints: 0.5,
    context: 'Tiếp tục ý 3.2.1.',
    prompt: 'Tính E(X), V(X) và σ(X).',
    rubric: [
      { points: 0.25, criterion: 'E(X) = 3/4 và E(X²) = 27/28' },
      { points: 0.25, criterion: 'V(X) = 45/112 và σ(X) = √(45/112) ≈ 0,6339' },
    ],
    stepByStepSolution:
      '• E(X) = (15 + 6)/28 = 21/28 = 3/4.\n• E(X²) = (15 + 12)/28 = 27/28.\n• V(X) = 27/28 − 9/16 = 45/112 ⇒ σ(X) ≈ 0,6339.',
    answerSummary: 'E = 3/4; V = 45/112; σ ≈ 0,6339.',
    linkedLessonId: 'disc-12-random-var-expectation',
  },
  {
    id: '4.1',
    questionId: 'Câu 4 (2,5đ)',
    topic: 'C04 · Biểu diễn đồ thị',
    maxPoints: 0.75,
    context: 'Đơn đồ thị vô hướng 7 đỉnh V = {1..7}, E = {(1,2), (1,3), (1,6), (1,7), (2,4), (3,5), (4,5), (6,7)}. (Quy ước duyệt: ưu tiên đỉnh kề chưa thăm có chỉ số nhỏ hơn.)',
    prompt: 'Viết danh sách kề tăng dần và bậc từng đỉnh.',
    rubric: [
      { points: 0.25, criterion: 'Kề 1–3: 1:{2,3,6,7}, 2:{1,4}, 3:{1,5}' },
      { points: 0.25, criterion: 'Kề 4–7: 4:{2,5}, 5:{3,4}, 6:{1,7}, 7:{1,6}' },
      { points: 0.25, criterion: 'Bậc (1..7) = (4, 2, 2, 2, 2, 2, 2), ∑deg = 16 = 2|E|' },
    ],
    stepByStepSolution:
      'Tất cả 7 đỉnh đều bậc chẵn (đỉnh 1 bậc 4, các đỉnh 2..7 bậc 2); tổng bậc = 16 = 2×8.',
    answerSummary: 'Bậc = (4, 2, 2, 2, 2, 2, 2).',
    linkedLessonId: 'disc-09-graph-basics-representations',
  },
  {
    id: '4.2.1',
    questionId: 'Câu 4 (2,5đ)',
    topic: 'C04 · Duyệt DFS',
    maxPoints: 0.5,
    prompt: 'Từ đỉnh 1, ghi thứ tự phát hiện DFS đệ quy (ưu tiên đỉnh kề nhỏ hơn).',
    rubric: [
      { points: 0.25, criterion: 'Ba đỉnh đầu: 1 → 2 → 4' },
      { points: 0.25, criterion: 'Toàn bộ: 1 → 2 → 4 → 5 → 3 → 6 → 7' },
    ],
    stepByStepSolution:
      '1 → 2 → 4 → 5 → 3 (quay lui về 1) → 6 → 7.',
    answerSummary: 'DFS: 1 → 2 → 4 → 5 → 3 → 6 → 7.',
    linkedLessonId: 'disc-10-dfs-bfs-euler-hamilton-dijkstra',
  },
  {
    id: '4.2.2',
    questionId: 'Câu 4 (2,5đ)',
    topic: 'C04 · Duyệt BFS',
    maxPoints: 0.5,
    prompt: 'Từ đỉnh 1, ghi thứ tự phát hiện BFS (ưu tiên đỉnh kề nhỏ hơn).',
    rubric: [
      { points: 0.25, criterion: 'Ba đỉnh đầu: 1 → 2 → 3' },
      { points: 0.25, criterion: 'Toàn bộ: 1 → 2 → 3 → 6 → 7 → 4 → 5' },
    ],
    stepByStepSolution:
      'Tầng 0: {1}; tầng 1: {2, 3, 6, 7}; tầng 2: {4, 5} ⇒ 1 → 2 → 3 → 6 → 7 → 4 → 5.',
    answerSummary: 'BFS: 1 → 2 → 3 → 6 → 7 → 4 → 5.',
    linkedLessonId: 'disc-10-dfs-bfs-euler-hamilton-dijkstra',
  },
  {
    id: '4.3',
    questionId: 'Câu 4 (2,5đ)',
    topic: 'C04 · Chu trình Euler',
    maxPoints: 0.75,
    prompt: 'Xét tính Euler/nửa Euler, giải thích và chỉ ra một chu trình hoặc đường đi Euler.',
    rubric: [
      { points: 0.25, criterion: 'G liên thông và không có đỉnh bậc lẻ (tất cả bậc chẵn)' },
      { points: 0.25, criterion: 'Kết luận G là đồ thị Euler (có chu trình Euler)' },
      { points: 0.25, criterion: 'Chu trình Euler qua đủ 8 cạnh (VD: 1→2→4→5→3→1→6→7→1)' },
    ],
    stepByStepSolution:
      'G liên thông, mọi đỉnh đều bậc chẵn ⇒ đồ thị Euler.\nChu trình Euler (8 cạnh): 1 → 2 → 4 → 5 → 3 → 1 → 6 → 7 → 1.',
    answerSummary: 'Đồ thị Euler: 1-2-4-5-3-1-6-7-1.',
    linkedLessonId: 'disc-10-dfs-bfs-euler-hamilton-dijkstra',
  },
];

const TRR_K26_04_PARTS: readonly DiscreteExamPart[] = [
  {
    id: '1.1',
    questionId: 'Câu 1 (2,0đ)',
    topic: 'C01 · Cơ sở logic',
    maxPoints: 1.0,
    prompt: 'Dùng các luật tương đương (không lập bảng chân trị), chứng minh: ¬((p → q) ∨ (r ∧ ¬q)) ≡ p ∧ ¬q ∧ ¬r.',
    rubric: [
      { points: 0.25, criterion: 'De Morgan: ¬(p → q) ∧ ¬(r ∧ ¬q)' },
      { points: 0.25, criterion: 'Khử kéo theo & De Morgan: p ∧ ¬q ∧ (¬r ∨ q)' },
      { points: 0.25, criterion: 'Phân phối: (p ∧ ¬q ∧ ¬r) ∨ (p ∧ ¬q ∧ q)' },
      { points: 0.25, criterion: 'Mâu thuẫn (0) & trung hòa cho p ∧ ¬q ∧ ¬r' },
    ],
    stepByStepSolution:
      'VT = ¬((p → q) ∨ (r ∧ ¬q))\n≡ ¬(¬p ∨ q) ∧ ¬(r ∧ ¬q)          [De Morgan + khử kéo theo]\n≡ (p ∧ ¬q) ∧ (¬r ∨ q)            [De Morgan + phủ định kép]\n≡ (p ∧ ¬q ∧ ¬r) ∨ (p ∧ ¬q ∧ q)   [Phân phối]\n≡ (p ∧ ¬q ∧ ¬r) ∨ 0              [Phần tử bù]\n≡ p ∧ ¬q ∧ ¬r = VP               [Trung hòa]',
    answerSummary: '¬((p → q) ∨ (r ∧ ¬q)) ≡ p ∧ ¬q ∧ ¬r.',
    linkedLessonId: 'disc-02-logical-laws',
  },
  {
    id: '1.2',
    questionId: 'Câu 1 (2,0đ)',
    topic: 'C01 · Quy tắc suy diễn',
    maxPoints: 1.0,
    prompt: 'Từ hệ tiền đề: (1) p ∨ q; (2) ¬p ∨ r; (3) r → s; (4) ¬s. Chứng minh kết luận q ∧ ¬r hợp lệ.',
    rubric: [
      { points: 0.25, criterion: '(5) q ∨ r từ (1), (2) bằng Quy tắc phân giải' },
      { points: 0.25, criterion: '(6) ¬r từ (3), (4) bằng Modus Tollens' },
      { points: 0.25, criterion: '(7) q từ (5), (6) bằng Tam đoạn luận rời' },
      { points: 0.25, criterion: '(8) q ∧ ¬r từ (7), (6) bằng Quy tắc kết hợp' },
    ],
    stepByStepSolution:
      '(5) q ∨ r   [Từ (1), (2), Phân giải]\n(6) ¬r      [Từ (3), (4), Modus Tollens]\n(7) q       [Từ (5), (6), Tam đoạn luận rời]\n(8) q ∧ ¬r  [Từ (7), (6), Kết hợp]',
    answerSummary: 'q ∧ ¬r hợp lệ (Phân giải → MT → TĐLR → Kết hợp).',
    linkedLessonId: 'disc-03-inference-rules',
  },
  {
    id: '2.1',
    questionId: 'Câu 2 (3,0đ)',
    topic: 'C02 · Tập hợp',
    maxPoints: 0.75,
    prompt: 'Cho U = {1..12}, A = {2, 4, 5, 6, 9, 11, 12}, B = {1, 2, 4, 6, 7, 9, 10}. Tìm (A ∪ B) \\ (A ∩ B), Ā ∩ B và |P(A ∩ B)|.',
    rubric: [
      { points: 0.25, criterion: 'Hiệu đối xứng (A ∪ B) \\ (A ∩ B) = {1, 5, 7, 10, 11, 12}' },
      { points: 0.25, criterion: 'Ā ∩ B = B \\ A = {1, 7, 10}' },
      { points: 0.25, criterion: 'A ∩ B = {2, 4, 6, 9} nên |P(A ∩ B)| = 2⁴ = 16' },
    ],
    stepByStepSolution:
      '• A ∩ B = {2, 4, 6, 9} ⇒ |P(A ∩ B)| = 2⁴ = 16.\n• (A ∪ B) \\ (A ∩ B) = {1, 5, 7, 10, 11, 12}.\n• Ā ∩ B = {1, 7, 10}.',
    answerSummary: 'AΔB = {1,5,7,10,11,12}; Ā∩B = {1,7,10}; |P(A∩B)| = 16.',
    linkedLessonId: 'disc-05-sets-mappings-self',
  },
  {
    id: '2.2.1',
    questionId: 'Câu 2 (3,0đ)',
    topic: 'C02 · Phép đếm',
    maxPoints: 0.75,
    prompt: 'Có 6 nam và 6 nữ khác nhau. Chọn nhóm 5 người không phân vai có từ 2 đến 4 nữ (kể cả hai đầu). Hỏi số cách?',
    rubric: [
      { points: 0.25, criterion: '2 nữ, 3 nam: C(6,2)·C(6,3) = 300' },
      { points: 0.25, criterion: '3 nữ, 2 nam: C(6,3)·C(6,2) = 300' },
      { points: 0.25, criterion: '4 nữ, 1 nam: C(6,4)·C(6,1) = 90. Tổng = 690 cách' },
    ],
    stepByStepSolution:
      '300 + 300 + 90 = 690 cách.',
    answerSummary: '690 cách.',
    linkedLessonId: 'disc-06-counting-inclusion-exclusion',
  },
  {
    id: '2.2.2',
    questionId: 'Câu 2 (3,0đ)',
    topic: 'C02 · Hoán vị lặp',
    maxPoints: 0.5,
    prompt: 'Có bao nhiêu chuỗi phân biệt khi sắp xếp lại toàn bộ chữ cái của từ “STATISTICS”?',
    rubric: [
      { points: 0.25, criterion: 'Tần số: S(3), T(3), A(1), I(2), C(1) — tổng 10 chữ' },
      { points: 0.25, criterion: '10! / (3!·3!·2!) = 3628800 / 72 = 50400' },
    ],
    stepByStepSolution:
      '10! / (3!·3!·2!) = 50400 chuỗi.',
    answerSummary: '50400 chuỗi.',
    linkedLessonId: 'disc-06-counting-inclusion-exclusion',
  },
  {
    id: '2.3',
    questionId: 'Câu 2 (3,0đ)',
    topic: 'C02 · Dirichlet',
    maxPoints: 1.0,
    prompt: 'Phân tùy ý sinh viên vào 13 phòng. Tìm số sinh viên ít nhất bảo đảm có phòng chứa ≥ 8 người. Chứng minh đủ và tối thiểu.',
    rubric: [
      { points: 0.25, criterion: 'Vật là sinh viên, hộp là 13 phòng (k = 13, m = 8)' },
      { points: 0.25, criterion: 'Tối đa chưa đạt: 13 × 7 = 91 người' },
      { points: 0.25, criterion: 'Đáp số theo Dirichlet: 92 người' },
      { points: 0.25, criterion: 'Chứng minh tối thiểu: 91 người chia đều 7/phòng chưa đạt' },
    ],
    stepByStepSolution:
      '• 13 × (8 − 1) + 1 = 92.\n• 91 người chia đều mỗi phòng 7 người thì chưa đạt ngưỡng 8.',
    answerSummary: '92 sinh viên.',
    linkedLessonId: 'disc-08-dirichlet-pigeonhole',
  },
  {
    id: '3.1.1',
    questionId: 'Câu 3 (2,5đ)',
    topic: 'C03 · Xác suất toàn phần',
    maxPoints: 0.75,
    context: 'Xưởng I sản xuất 80% sản lượng (lỗi 1%); xưởng II sản xuất 20% (lỗi 9%). Lấy ngẫu nhiên 1 sản phẩm.',
    prompt: 'Tính xác suất sản phẩm bị lỗi bằng xác suất toàn phần.',
    rubric: [
      { points: 0.25, criterion: 'Đặt H₁, H₂, L; P(H₁)=0,8, P(H₂)=0,2' },
      { points: 0.25, criterion: 'Nhánh lỗi: 0,008 = 1/125 và 0,018 = 9/500' },
      { points: 0.25, criterion: 'P(L) = 0,026 = 13/500' },
    ],
    stepByStepSolution:
      'P(L) = 0,8·0,01 + 0,2·0,09 = 0,008 + 0,018 = 0,026 = 13/500.',
    answerSummary: 'P(L) = 13/500 = 0,026.',
    linkedLessonId: 'disc-11-prob-total-bayes',
  },
  {
    id: '3.1.2',
    questionId: 'Câu 3 (2,5đ)',
    topic: 'C03 · Định lý Bayes',
    maxPoints: 0.5,
    context: 'Tiếp tục ý 3.1.1.',
    prompt: 'Biết sản phẩm lỗi, tính xác suất thuộc xưởng II.',
    rubric: [
      { points: 0.25, criterion: 'Công thức Bayes P(H₂|L) = P(H₂∩L) / P(L)' },
      { points: 0.25, criterion: 'Kết quả 0,018 / 0,026 = 9/13 ≈ 0,6923' },
    ],
    stepByStepSolution:
      'P(H₂ | L) = 0,018 / 0,026 = 9/13 ≈ 0,6923.',
    answerSummary: 'P(H₂ | L) = 9/13.',
    linkedLessonId: 'disc-11-prob-total-bayes',
  },
  {
    id: '3.2.1',
    questionId: 'Câu 3 (2,5đ)',
    topic: 'C03 · Biến ngẫu nhiên',
    maxPoints: 0.75,
    context: 'Hộp 9 sản phẩm gồm 3 lỗi và 6 tốt. Lấy ngẫu nhiên đồng thời 3 sản phẩm. Gọi X là số sản phẩm lỗi.',
    prompt: 'Lập bảng phân bố xác suất của X.',
    rubric: [
      { points: 0.25, criterion: '|Ω| = C(9,3) = 84; X ∈ {0, 1, 2, 3}' },
      { points: 0.25, criterion: 'P(X=i) = C(3,i)·C(6,3−i) / 84' },
      { points: 0.25, criterion: 'P = (5/21, 15/28, 3/14, 1/84) (tổng = 1)' },
    ],
    stepByStepSolution:
      '• P(0) = 20/84 = 5/21; P(1) = 45/84 = 15/28; P(2) = 18/84 = 3/14; P(3) = 1/84.\n• Tổng = (20+45+18+1)/84 = 1.',
    answerSummary: 'P = (5/21, 15/28, 3/14, 1/84).',
    linkedLessonId: 'disc-12-random-var-expectation',
  },
  {
    id: '3.2.2',
    questionId: 'Câu 3 (2,5đ)',
    topic: 'C03 · E(X), V(X), σ(X)',
    maxPoints: 0.5,
    context: 'Tiếp tục ý 3.2.1.',
    prompt: 'Tính E(X), V(X) và σ(X).',
    rubric: [
      { points: 0.25, criterion: 'E(X) = 1 và E(X²) = 3/2' },
      { points: 0.25, criterion: 'V(X) = 1/2 và σ(X) = √(1/2) ≈ 0,7071' },
    ],
    stepByStepSolution:
      '• E(X) = (45 + 36 + 3)/84 = 84/84 = 1.\n• E(X²) = (45 + 72 + 9)/84 = 126/84 = 3/2.\n• V(X) = 3/2 − 1² = 1/2 ⇒ σ(X) = √(1/2) ≈ 0,7071.',
    answerSummary: 'E = 1; V = 1/2; σ ≈ 0,7071.',
    linkedLessonId: 'disc-12-random-var-expectation',
  },
  {
    id: '4.1',
    questionId: 'Câu 4 (2,5đ)',
    topic: 'C04 · Biểu diễn đồ thị',
    maxPoints: 0.75,
    context: 'Đơn đồ thị vô hướng 7 đỉnh V = {1..7}, E = {(1,3), (1,4), (2,4), (2,5), (2,6), (3,5), (4,5), (4,7), (5,6), (6,7)}. (Quy ước duyệt: ưu tiên đỉnh kề chưa thăm có chỉ số nhỏ hơn.)',
    prompt: 'Viết danh sách kề tăng dần và bậc từng đỉnh.',
    rubric: [
      { points: 0.25, criterion: 'Kề 1–3: 1:{3,4}, 2:{4,5,6}, 3:{1,5}' },
      { points: 0.25, criterion: 'Kề 4–7: 4:{1,2,5,7}, 5:{2,3,4,6}, 6:{2,5,7}, 7:{4,6}' },
      { points: 0.25, criterion: 'Bậc (1..7) = (2, 3, 2, 4, 4, 3, 2), ∑deg = 20 = 2|E|' },
    ],
    stepByStepSolution:
      'Tổng bậc = 2+3+2+4+4+3+2 = 20 = 2×10 cạnh.',
    answerSummary: 'Bậc = (2, 3, 2, 4, 4, 3, 2).',
    linkedLessonId: 'disc-09-graph-basics-representations',
  },
  {
    id: '4.2.1',
    questionId: 'Câu 4 (2,5đ)',
    topic: 'C04 · Duyệt DFS',
    maxPoints: 0.5,
    prompt: 'Từ đỉnh 1, ghi thứ tự phát hiện DFS đệ quy (ưu tiên đỉnh kề nhỏ hơn).',
    rubric: [
      { points: 0.25, criterion: 'Ba đỉnh đầu: 1 → 3 → 5' },
      { points: 0.25, criterion: 'Toàn bộ: 1 → 3 → 5 → 2 → 4 → 7 → 6' },
    ],
    stepByStepSolution:
      '1 → 3 → 5 → 2 → 4 → 7 → 6.',
    answerSummary: 'DFS: 1 → 3 → 5 → 2 → 4 → 7 → 6.',
    linkedLessonId: 'disc-10-dfs-bfs-euler-hamilton-dijkstra',
  },
  {
    id: '4.2.2',
    questionId: 'Câu 4 (2,5đ)',
    topic: 'C04 · Duyệt BFS',
    maxPoints: 0.5,
    prompt: 'Từ đỉnh 1, ghi thứ tự phát hiện BFS (ưu tiên đỉnh kề nhỏ hơn).',
    rubric: [
      { points: 0.25, criterion: 'Ba đỉnh đầu: 1 → 3 → 4' },
      { points: 0.25, criterion: 'Toàn bộ: 1 → 3 → 4 → 5 → 2 → 7 → 6' },
    ],
    stepByStepSolution:
      'Tầng 0: {1}; tầng 1: {3, 4}; tầng 2: {5, 2, 7}; tầng 3: {6} ⇒ 1 → 3 → 4 → 5 → 2 → 7 → 6.',
    answerSummary: 'BFS: 1 → 3 → 4 → 5 → 2 → 7 → 6.',
    linkedLessonId: 'disc-10-dfs-bfs-euler-hamilton-dijkstra',
  },
  {
    id: '4.3',
    questionId: 'Câu 4 (2,5đ)',
    topic: 'C04 · Đồ thị nửa Euler',
    maxPoints: 0.75,
    prompt: 'Xét tính Euler/nửa Euler, giải thích và chỉ ra một chu trình hoặc đường đi Euler tương ứng.',
    rubric: [
      { points: 0.25, criterion: 'G liên thông, đúng 2 đỉnh bậc lẻ là {2, 6}' },
      { points: 0.25, criterion: 'Kết luận G là đồ thị nửa Euler (không có chu trình Euler)' },
      { points: 0.25, criterion: 'Đường đi Euler qua đủ 10 cạnh (VD: 2→4→1→3→5→2→6→7→4→5→6)' },
    ],
    stepByStepSolution:
      'G liên thông, có đúng 2 đỉnh bậc lẻ là 2 và 6 ⇒ đồ thị nửa Euler.\nĐường đi Euler (10 cạnh): 2 → 4 → 1 → 3 → 5 → 2 → 6 → 7 → 4 → 5 → 6.',
    answerSummary: 'Nửa Euler: 2-4-1-3-5-2-6-7-4-5-6.',
    linkedLessonId: 'disc-10-dfs-bfs-euler-hamilton-dijkstra',
  },
];

export const DISCRETE_EXAM_PACKS: readonly DiscreteExamPack[] = [
  {
    id: 'trr-k26-01',
    code: TRR_K26_MAU01_META.code,
    shortLabel: 'Đề 01 · Gốc',
    title: 'Đề mẫu gốc K26 (DeThiMau01)',
    levelBadge: 'Đề mẫu gốc',
    minutes: TRR_K26_MAU01_META.minutes,
    school: TRR_K26_MAU01_META.school,
    subtitle: '90 phút · 4 câu tự luận / 13 ý nhỏ · thang 10 theo bản gốc Cao Thắng.',
    isOfficialSample: true,
    manualReviewNote: TRR_K26_MAU01_META.manualReviewNote,
    parts: TRR_K26_MAU01_PARTS,
  },
  {
    id: 'trr-k26-02',
    code: 'MATH201-K26-02',
    shortLabel: 'Đề 02 · Cơ bản',
    title: 'Đề 02 · Cơ bản bám sát (K26-02)',
    levelBadge: 'Cơ bản bám sát',
    minutes: 90,
    school: 'ScholarOS · Đề luyện song song chuẩn K26 (4 chương)',
    subtitle: '90 phút · 4 câu / 14 ý · thang 10,00đ · Nửa Euler 6 đỉnh, Bayes & rút 2 SP.',
    parts: TRR_K26_02_PARTS,
  },
  {
    id: 'trr-k26-03',
    code: 'MATH201-K26-03',
    shortLabel: 'Đề 03 · Chuẩn thi',
    title: 'Đề 03 · Chuẩn thi thật (K26-03)',
    levelBadge: 'Chuẩn thi thật',
    minutes: 90,
    school: 'ScholarOS · Đề luyện song song chuẩn K26 (4 chương)',
    subtitle: '90 phút · 4 câu / 14 ý · thang 10,00đ · Đồ thị Euler 7 đỉnh, MISSOURI & rút 2 SP.',
    parts: TRR_K26_03_PARTS,
  },
  {
    id: 'trr-k26-04',
    code: 'MATH201-K26-04',
    shortLabel: 'Đề 04 · Nâng nhẹ',
    title: 'Đề 04 · Nâng nhẹ & bẫy hay sai (K26-04)',
    levelBadge: 'Nâng nhẹ',
    minutes: 90,
    school: 'ScholarOS · Đề luyện song song chuẩn K26 (4 chương)',
    subtitle: '90 phút · 4 câu / 14 ý · thang 10,00đ · Phân giải, STATISTICS & rút 3 SP (4 giá trị X).',
    parts: TRR_K26_04_PARTS,
  },
];

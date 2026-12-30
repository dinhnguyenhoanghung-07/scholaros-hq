import type { CurriculumLesson } from './curriculumData';
import { DISCRETE_R49_PART_A } from './discreteR49PartA';
import { DISCRETE_R49_PART_B } from './discreteR49PartB';

/**
 * MATH201 — Toán Rời Rạc (v1.1 · 4 chương đầy đủ C01–C04, 12 bài học chuẩn hóa theo giáo trình
 * Cao Thắng + Đề thi mẫu K26 `CDCNTT26_TRR-LTDT_DeThiMau01.pdf`).
 *
 * Quy ước phạm vi (RR02):
 * - Tự học (isSelfStudy: true — KHÔNG tính vào mẫu số tiến độ chính khóa):
 *   `disc-05-sets-mappings-self`, `disc-07-lexicographic-gen-self`.
 * - Chính khóa (10 bài):
 *   C01 Cơ sở logic (4 bài: disc-01..04)
 *   C02 Tập hợp & Phép đếm (2 bài chính khóa: disc-06, disc-08 + 2 bài tự học: disc-05, disc-07)
 *   C03 Lý thuyết xác suất (2 bài MỚI: disc-11, disc-12 — chiếm 2,5/10đ Đề mẫu K26!)
 *   C04 Cơ bản về đồ thị (2 bài: disc-09, disc-10)
 * - Đáp án 48 câu MCQ cân bằng hoàn hảo: [12, 12, 12, 12].
 */
const DISCRETE_BASE_LESSONS: CurriculumLesson[] = [
  // ==================== C01 · CƠ SỞ LOGIC (4 bài: 2.1–2.7) ====================
  {
    id: 'disc-01-propositions-connectives',
    trackId: 'discrete',
    order: 1,
    chapterId: 'disc-c01',
    chapterTitle: 'C1 · Cơ sở logic',
    chapterLabel: 'C01 · Cơ sở logic',
    chapterAccent: 'violet',
    difficulty: 'Cơ bản',
    title: 'Bài 01: Mệnh đề, 6 Phép toán logic, Dạng mệnh đề & Tương đương (2.1–2.4)',
    summary:
      'Nền tảng Chương 2 (tr. 22–26): nhận diện mệnh đề, làm chủ 6 phép toán (¬, ∧, ∨, ⊕, →, ↔), phân loại hằng đúng/hằng sai và chứng minh hoặc bác bỏ tương đương bằng bảng chân trị.',
    quickSummary:
      'p → q CHỈ SAI ở đúng 1 dòng: p = 1, q = 0. Hai dạng mệnh đề tương đương khi cột chân trị trùng nhau 100% trên đủ 2^n dòng; muốn bác bỏ chỉ cần nêu đúng 1 dòng phản ví dụ!',
    estimatedMinutes: 30,
    theoryMarkdown: `## Bài 01 · Cơ sở logic: Mệnh đề, Phép toán & Tương đương (2.1–2.4, tr. 22–26)

> **Mạch kiến thức:** Đây là **viên gạch nền** của toàn môn Toán rời rạc. Bảng chân trị ở Bài 01 giúp bạn hiểu bản chất đúng/sai của từng phép toán; nhưng khi công thức có 4–5 biến ($2^4 = 16$ dòng trở lên) hoặc đề **cấm lập bảng chân trị** (như Câu 1.1 Đề mẫu K26), bạn sẽ nâng cấp sang **13 Luật tương đương ở Bài 02**!

### 1. Mệnh đề (Mục 2.1)
- Là câu khẳng định có giá trị chân lý xác định: **Đúng ($1$ / $T$)** hoặc **Sai ($0$ / $F$)**, không thể vừa đúng vừa sai.
- Câu hỏi, câu cảm thán, mệnh lệnh hoặc câu chứa biến tự do chưa gán (như "$x + 2 > 5$") **không phải** mệnh đề.

### 2. Sáu phép toán logic cơ bản (Mục 2.2)
- Thứ tự ưu tiên chuẩn: **$\\neg > \\land > \\oplus > \\lor > \\to > \\leftrightarrow$** (khi trình bày tự luận luôn đặt ngoặc rõ ràng).
- Điểm dễ sai nhất: **$p \\to q$ chỉ sai khi $p = 1, q = 0$**. Khi giả thiết $p = 0$, cả $0 \\to 0$ và $0 \\to 1$ đều nhận giá trị **Đúng ($1$)**!

### 3. Dạng mệnh đề, Hằng đúng/Hằng sai & Tương đương (Mục 2.3–2.4)
- **Hằng đúng (Tautology):** cột kết quả toàn $1$. **Hằng sai (Contradiction):** cột kết quả toàn $0$.
- **Tương đương logic ($E \\equiv F$):** hai cột chân trị trùng khớp trên mọi dòng của $2^n$ phép gán (tức $E \\leftrightarrow F$ là hằng đúng).
- **Nhận dạng & trình bày tự luận ăn trọn điểm:**
  1. Đếm số biến $n \\Rightarrow$ kẻ đủ $2^n$ dòng theo thứ tự chuẩn ($00, 01, 10, 11$ hoặc $11, 10, 01, 00$).
  2. Tách từng **cột biểu thức con** từ trong ngoặc ra ngoài — không nhảy cóc tính nhẩm.
  3. Kết luận rõ ràng: so sánh hai cột cuối trùng nhau $\\Rightarrow E \\equiv F$, hoặc khoanh đúng **1 dòng phản ví dụ** để bác bỏ.`,
    comparisonTable: {
      title: 'Bảng chân trị tóm tắt 6 phép toán logic cốt lõi',
      headers: ['Phép toán', 'Ký hiệu', 'Điều kiện Đúng (1)', 'Bẫy dễ nhầm nhất'],
      rows: [
        ['Phủ định', '$\\neg p$', '$p = 0$', 'Phủ định $\\neg(p \\land q)$ quên đổi $\\land$ sang $\\lor$'],
        ['Hội (Và)', '$p \\land q$', 'Cả $p = 1$ và $q = 1$', 'Nhầm dấu $\\land$ với $\\lor$'],
        ['Tuyển (Hoặc)', '$p \\lor q$', 'Ít nhất một vế bằng $1$', 'Nhầm với tuyển loại khi cả hai đều bằng $1$'],
        ['Tuyển loại (XOR)', '$p \\oplus q$', '$p \\neq q$ (khác nhau)', 'Tưởng $1 \\oplus 1 = 1$ (đúng phải là $0$!)'],
        ['Kéo theo', '$p \\to q$', 'Mọi dòng trừ $(1, 0)$', 'Tưởng $0 \\to 1$ hoặc $0 \\to 0$ là sai!'],
        ['Hai chiều', '$p \\leftrightarrow q$', '$p = q$ (giống nhau)', 'Quên $0 \\leftrightarrow 0 = 1$'],
      ],
    },
    workedExamples: [
      {
        title: 'Ví dụ 1: Chứng minh p → q ≡ ¬p ∨ q bằng bảng chân trị chuẩn tự luận',
        scenario: 'Lập bảng chân trị đầy đủ cho hai dạng mệnh đề $E = p \\to q$ và $F = \\neg p \\lor q$, sau đó kết luận.',
        code: `p | q | ¬p | p → q | ¬p ∨ q
--+---+----+-------+-------
0 | 0 |  1 |   1   |   1
0 | 1 |  1 |   1   |   1
1 | 0 |  0 |   0   |   0
1 | 1 |  0 |   1   |   1

Nhận xét: Hai cột (p → q) và (¬p ∨ q) trùng nhau hoàn toàn trên cả 4 dòng.
Kết luận: p → q ≡ ¬p ∨ q.`,
        output: 'Tương đương logic (4/4 dòng trùng khớp).',
        explanation:
          'Luôn thêm cột trung gian `¬p` trước khi tính `¬p ∨ q` để người chấm thấy rõ từng bước biến đổi và không mất điểm trình bày.',
      },
      {
        title: 'Ví dụ 2: Bác bỏ p → q ≡ q → p chỉ bằng 1 dòng phản ví dụ',
        scenario: 'Kiểm tra phép kéo theo có tính giao hoán hay không.',
        code: `Chọn phép gán phản ví dụ: p = 0, q = 1.
- Vế trái:  p → q = (0 → 1) = 1.
- Vế phải:  q → p = (1 → 0) = 0.
Vì 1 ≠ 0 nên p → q ≢ q → p.`,
        output: 'Không tương đương (phản ví dụ: p = 0, q = 1).',
        explanation:
          'Để chứng minh tương đương phải kiểm tra HẾT $2^n$ dòng, nhưng để bác bỏ chỉ cần nêu đúng 1 dòng làm 2 vế khác nhau!',
      },
    ],
    commonPitfalls: [
      'Nhầm $p \\to q$ sai khi $p = 0$: thực tế $0 \\to 0 = 1$ và $0 \\to 1 = 1$.',
      'Nhầm $p \\to q$ tương đương mệnh đề đảo $q \\to p$ (đúng phải là phản đảo $\\neg q \\to \\neg p$).',
      'Thiếu dòng trong bảng chân trị ($n$ biến bắt buộc phải có đủ $2^n$ dòng) hoặc gộp tắt bỏ qua cột biểu thức con.',
    ],
    exercises: [
      {
        id: 'disc-01-q1',
        difficulty: 'easy',
        title: 'Bảng chân trị phép kéo theo',
        prompt: 'Mệnh đề $p \\to q$ nhận giá trị **SAI (0)** khi nào?',
        hint: 'Giả thiết đúng mà kết luận sai là trường hợp duy nhất vi phạm cam kết.',
        solutionMarkdown: '**Đáp án đúng:** $p = 1, q = 0$.',
        mcqExercise: {
          options: ['$p = 1,\\; q = 0$', '$p = 0,\\; q = 1$', '$p = 0,\\; q = 0$', '$p = 1,\\; q = 1$'],
          correctIndex: 0,
          optionExplanations: [
            'Đúng: giả thiết đúng ($1$) nhưng kết luận sai ($0$) khiến $p \\to q = 0$.',
            'Sai: khi $p = 0$, $p \\to q$ luôn đúng ($1$).',
            'Sai: $0 \\to 0$ vẫn bằng $1$.',
            'Sai: $1 \\to 1 = 1$.',
          ],
          takeaway: 'Chỉ duy nhất dòng `1 → 0 = 0`.',
        },
      },
      {
        id: 'disc-01-q2',
        difficulty: 'easy',
        title: 'Nhận diện mệnh đề',
        prompt: 'Câu nào sau đây **KHÔNG** phải là một mệnh đề?',
        hint: 'Kiểm tra câu nào chưa thể xác định chắc chắn là Đúng hay Sai.',
        solutionMarkdown: '**Đáp án đúng:** "$x + 2 > 5$".',
        mcqExercise: {
          options: ['$2 + 3 = 6$', '$x + 2 > 5$', 'Số $17$ là số nguyên tố.', 'Hà Nội là thủ đô Việt Nam.'],
          correctIndex: 1,
          optionExplanations: [
            'Sai: đây là mệnh đề (mang giá trị Sai).',
            'Đúng: chứa biến tự do $x$ chưa gán nên chưa có giá trị chân lý xác định.',
            'Sai: đây là mệnh đề Đúng.',
            'Sai: đây là mệnh đề Đúng.',
          ],
          takeaway: 'Câu chứa biến tự do $x$ là vị từ/câu mở, chưa phải mệnh đề.',
        },
      },
      {
        id: 'disc-01-q3',
        difficulty: 'medium',
        title: 'Phản ví dụ bác bỏ p→q ≡ q→p',
        prompt: 'Dòng phản ví dụ nào chứng tỏ $p \\to q \\not\\equiv q \\to p$?',
        hint: 'Chọn $p, q$ khác nhau.',
        solutionMarkdown: '**Đáp án đúng:** $p = 0,\\; q = 1$ (hoặc $p = 1, q = 0$).',
        mcqExercise: {
          options: ['$p = 0,\\; q = 0$', '$p = 1,\\; q = 1$', '$p = 0,\\; q = 1$', 'Không tồn tại phản ví dụ'],
          correctIndex: 2,
          optionExplanations: [
            'Sai: cả hai đều bằng $1$.',
            'Sai: cả hai đều bằng $1$.',
            'Đúng: $0 \\to 1 = 1$ nhưng $1 \\to 0 = 0$ (khác nhau!).',
            'Sai: mệnh đề kéo theo không giao hoán.',
          ],
          takeaway: 'Bác bỏ tương đương chỉ cần 1 dòng phản ví dụ.',
        },
      },
      {
        id: 'disc-01-q4',
        difficulty: 'medium',
        title: 'Số dòng bảng chân trị',
        prompt: 'Một dạng mệnh đề có $4$ biến mệnh đề khác nhau thì bảng chân trị đầy đủ có bao nhiêu dòng?',
        hint: 'Mỗi biến nhận $2$ giá trị $0$ hoặc $1$.',
        solutionMarkdown: '**Đáp án đúng:** $2^4 = 16$ dòng.',
        mcqExercise: {
          options: ['$4$', '$8$', '$12$', '$16$'],
          correctIndex: 3,
          optionExplanations: [
            'Sai: $4$ là số biến.',
            'Sai: $8 = 2^3$ dành cho 3 biến.',
            'Sai: $12$ không phải lũy thừa của $2$.',
            'Đúng: $2^4 = 16$ dòng.',
          ],
          takeaway: '$n$ biến $\\implies 2^n$ dòng.',
        },
      },
    ],
  },
  {
    id: 'disc-02-logical-laws',
    trackId: 'discrete',
    order: 2,
    chapterId: 'disc-c01',
    chapterTitle: 'C1 · Cơ sở logic',
    chapterLabel: 'C01 · Cơ sở logic',
    chapterAccent: 'violet',
    difficulty: 'Trung bình',
    title: 'Bài 02: 13 Luật tương đương logic & Chứng minh không lập bảng chân trị (2.5)',
    summary:
      'Đủ 13 luật tương đương (2.5.1–2.5.13, tr. 31–32) và chiến thuật biến đổi đại số logic ăn trọn điểm Câu 1.1 Đề thi mẫu K26 (không lập bảng chân trị).',
    quickSummary:
      'Chiến thuật vàng 4 bước: (1) Khử → và ↔ về ¬, ∧, ∨ → (2) Đẩy dấu ¬ vào sát biến bằng De Morgan & phủ định kép → (3) Phân phối / rút gọn → (4) Khử bằng Bù & Trung hòa. MỖI DÒNG PHẢI GHI TÊN LUẬT!',
    estimatedMinutes: 35,
    theoryMarkdown: `## Bài 02 · 13 Luật tương đương logic (Mục 2.5, tr. 31–32)

> **Mạch kiến thức:** Ở **Bài 01**, ta chứng minh tương đương bằng bảng chân trị. Nhưng trong **Câu 1.1 Đề mẫu K26** (1,0 điểm), đề **cấm lập bảng chân trị** và yêu cầu biến đổi đại số qua 13 luật tương đương! Thành thạo bài này cũng giúp bạn biến đổi tiền đề mượt mà trong **Bài 03 (8 Quy tắc suy diễn)**.

### 1. Bảng 13 luật theo đúng thứ tự giáo trình (2.5.1–2.5.13)

| STT | Tên luật | Dạng chuẩn (và dạng đối ngẫu) |
|---|---|---|
| 2.5.1 | Lũy đẳng | $p \\land p \\equiv p;\\quad p \\lor p \\equiv p$ |
| 2.5.2 | Giao hoán | $p \\land q \\equiv q \\land p;\\quad p \\lor q \\equiv q \\lor p$ |
| 2.5.3 | Kết hợp | $(p \\land q) \\land r \\equiv p \\land (q \\land r);\\quad (p \\lor q) \\lor r \\equiv p \\lor (q \\lor r)$ |
| 2.5.4 | Phân phối | $p \\land (q \\lor r) \\equiv (p \\land q) \\lor (p \\land r);\\quad p \\lor (q \\land r) \\equiv (p \\lor q) \\land (p \\lor r)$ |
| 2.5.5 | Kéo theo | $p \\to q \\equiv \\neg p \\lor q$ |
| 2.5.6 | Phủ định kép | $\\neg(\\neg p) \\equiv p$ |
| 2.5.7 | De Morgan | $\\neg(p \\land q) \\equiv \\neg p \\lor \\neg q;\\quad \\neg(p \\lor q) \\equiv \\neg p \\land \\neg q$ |
| 2.5.8 | Phản đảo | $p \\to q \\equiv \\neg q \\to \\neg p$ |
| 2.5.9 | Tương đương | $p \\leftrightarrow q \\equiv (p \\to q) \\land (q \\to p)$ |
| 2.5.10 | Trung hòa | $p \\land 1 \\equiv p;\\quad p \\lor 0 \\equiv p$ |
| 2.5.11 | Phần tử bù | $p \\land \\neg p \\equiv 0;\\quad p \\lor \\neg p \\equiv 1$ |
| 2.5.12 | Thống trị | $p \\lor 1 \\equiv 1;\\quad p \\land 0 \\equiv 0$ |
| 2.5.13 | Hấp thụ | $p \\lor (p \\land q) \\equiv p;\\quad p \\land (p \\lor q) \\equiv p$ |

### 2. Phương pháp giải & trình bày tự luận ăn trọn 1,0đ (mẫu Câu 1.1 K26)
1. **Bước 1 — Khử $\\to, \\leftrightarrow$:** Dùng luật kéo theo $A \\to B \\equiv \\neg A \\lor B$.
2. **Bước 2 — Đẩy $\\neg$ vào trong:** Dùng De Morgan (nhớ đổi $\\land \\leftrightarrow \\lor$!) và Phủ định kép $\\neg(\\neg p) \\equiv p$.
3. **Bước 3 — Phân phối / Gom nhóm:** Nếu thấy dạng $\\neg p \\land (p \\lor \\neg q)$, dùng Phân phối để tạo cặp bù $\\neg p \\land p \\equiv 0$.
4. **Bước 4 — Rút gọn cuối:** Dùng Phần tử bù ($0, 1$) + Trung hòa / Thống trị / Hấp thụ, **mỗi dòng xuống hàng ghi tên luật bên phải**.

> **Liên kết C++:** Biến \`bool\` trong C++ tuân theo đúng 13 luật này (\`!\`, \`&&\`, \`||\`) — khác với toán tử bit (\`~\`, \`&\`, \`|\`) tác động lên từng bit số nguyên.`,
    comparisonTable: {
      title: 'Nhóm 13 luật theo mục đích dùng trong phòng thi',
      headers: ['Mục đích biến đổi', 'Các luật cần gọi ngay', 'Ví dụ điển hình'],
      rows: [
        ['Khử dấu suy ra / hai chiều', 'Kéo theo (2.5.5), Tương đương (2.5.9)', '$p \\to q \\equiv \\neg p \\lor q$'],
        ['Phá ngoặc có dấu $\\neg$ phía trước', 'De Morgan (2.5.7), Phủ định kép (2.5.6)', '$\\neg(\\neg p \\land q) \\equiv p \\lor \\neg q$'],
        ['Tách hoặc đặt nhân tử chung', 'Phân phối (2.5.4), Giao hoán, Kết hợp', '$\\neg p \\land (p \\lor \\neg q) \\equiv (\\neg p \\land p) \\lor (\\neg p \\land \\neg q)$'],
        ['Triệt tiêu gọn về biểu thức tối giản', 'Bù (2.5.11), Trung hòa (2.5.10), Hấp thụ (2.5.13)', '$0 \\lor (\\neg p \\land \\neg q) \\equiv \\neg p \\land \\neg q$'],
      ],
    },
    workedExamples: [
      {
        title: 'Ví dụ 1 (Đề mẫu K26 · Câu 1.1 · 1,0đ): Chứng minh ¬(p ∨ (¬p ∧ q)) ≡ ¬p ∧ ¬q',
        scenario: 'Sử dụng các luật tương đương logic (KHÔNG lập bảng chân trị), trình bày rõ tên luật từng dòng đạt trọn 4 × 0,25đ.',
        code: `VT = ¬(p ∨ (¬p ∧ q))
   ≡ ¬p ∧ ¬(¬p ∧ q)                (Luật De Morgan)            [0,25đ]
   ≡ ¬p ∧ (¬¬p ∨ ¬q)               (Luật De Morgan)            [0,25đ]
   ≡ ¬p ∧ (p ∨ ¬q)                 (Luật phủ định kép)         [0,25đ]
   ≡ (¬p ∧ p) ∨ (¬p ∧ ¬q)          (Luật phân phối)
   ≡ 0 ∨ (¬p ∧ ¬q)                 (Luật phần tử bù / mâu thuẫn)
   ≡ ¬p ∧ ¬q = VP                  (Luật trung hòa)            [0,25đ]`,
        output: 'Điều phải chứng minh: ¬(p ∨ (¬p ∧ q)) ≡ ¬p ∧ ¬q.',
        explanation:
          'Đây là lời giải chuẩn barem Câu 1.1 Đề mẫu K26! Chú ý áp dụng De Morgan lần lượt từ ngoặc ngoài vào ngoặc trong, không làm tắt bước phủ định kép `¬¬p ≡ p`.',
      },
      {
        title: 'Ví dụ 2: Chứng minh (p → q) ∧ (p → r) ≡ p → (q ∧ r)',
        scenario: 'Rút gọn hai mệnh đề kéo theo cùng giả thiết bằng luật kéo theo và phân phối ngược.',
        code: `VT = (p → q) ∧ (p → r)
   ≡ (¬p ∨ q) ∧ (¬p ∨ r)           (Luật kéo theo)
   ≡ ¬p ∨ (q ∧ r)                  (Luật phân phối ngược)
   ≡ p → (q ∧ r) = VP              (Luật kéo theo)`,
        output: '(p → q) ∧ (p → r) ≡ p → (q ∧ r).',
        explanation:
          'Mẹo nhìn nhanh: khi hai ngoặc có chung `¬p ∨ (...)`, đặt nhân tử chung `¬p ∨` ra ngoài bằng luật phân phối ngược cực nhanh!',
      },
    ],
    commonPitfalls: [
      'Phủ định $\\neg(p \\to q)$ nhầm thành $\\neg p \\to \\neg q$ (đúng phải là $p \\land \\neg q$!).',
      'Áp dụng De Morgan nhưng quên đổi $\\land \\leftrightarrow \\lor$ ở giữa.',
      'Ghi tắt nhiều bước trong một dòng mà không nêu tên luật (mất điểm từng nấc 0,25đ).',
      'Lập bảng chân trị khi đề đã ghi rõ "(không lập bảng chân trị)" → 0 điểm câu đó!',
    ],
    exercises: [
      {
        id: 'disc-02-q1',
        difficulty: 'easy',
        title: 'Phủ định của phép kéo theo',
        prompt: 'Mệnh đề $\\neg(p \\to q)$ tương đương logic với:',
        hint: 'Áp dụng luật kéo theo rồi De Morgan.',
        solutionMarkdown: '**Đáp án đúng:** $p \\land \\neg q$.',
        mcqExercise: {
          options: ['$p \\land \\neg q$', '$\\neg p \\land q$', '$\\neg p \\to \\neg q$', '$p \\lor \\neg q$'],
          correctIndex: 0,
          optionExplanations: [
            'Đúng: $\\neg(\\neg p \\lor q) \\equiv p \\land \\neg q$.',
            'Sai: ngược vai trò giả thiết/kết luận.',
            'Sai: phủ định kéo theo không phải phủ định hai vế.',
            'Sai: giữ nhầm phép tuyển.',
          ],
          takeaway: 'Thất hứa khi: ĐÃ hứa ($p$) MÀ KHÔNG làm ($\\neg q$).',
        },
      },
      {
        id: 'disc-02-q2',
        difficulty: 'easy',
        title: 'Luật hấp thụ (2.5.13)',
        prompt: 'Rút gọn biểu thức $p \\lor (p \\land q)$ thu được:',
        hint: 'Nếu $p = 1$ thì vế trái $= 1$; nếu $p = 0$ thì vế trái $= 0$.',
        solutionMarkdown: '**Đáp án đúng:** $p$ (luật hấp thụ).',
        mcqExercise: {
          options: ['$q$', '$p$', '$p \\land q$', '$1$'],
          correctIndex: 1,
          optionExplanations: [
            'Sai: không phụ thuộc $q$.',
            'Đúng: luật hấp thụ 2.5.13.',
            'Sai: chỉ là 1 nhánh.',
            'Sai: khi $p = 0$ biểu thức bằng $0$.',
          ],
          takeaway: 'Dễ nhớ: $p \\lor (p \\land \\text{gì đó}) = p$.',
        },
      },
      {
        id: 'disc-02-q3',
        difficulty: 'medium',
        title: 'Luật phản đảo (2.5.8)',
        prompt: 'Mệnh đề phản đảo tương đương với $p \\to q$ là:',
        hint: 'Đổi chỗ **và** phủ định cả hai vế.',
        solutionMarkdown: '**Đáp án đúng:** $\\neg q \\to \\neg p$.',
        mcqExercise: {
          options: ['$q \\to p$', '$\\neg p \\to \\neg q$', '$\\neg q \\to \\neg p$', '$p \\land \\neg q$'],
          correctIndex: 2,
          optionExplanations: [
            'Sai: đó là mệnh đề **đảo** (không tương đương).',
            'Sai: đó là mệnh đề **nghịch đảo** (không tương đương).',
            'Đúng: luật phản đảo 2.5.8.',
            'Sai: đó là phủ định của $p \\to q$.',
          ],
          takeaway: 'Đổi chỗ + phủ định = giữ nguyên chân lý.',
        },
      },
      {
        id: 'disc-02-q4',
        difficulty: 'medium',
        title: 'Luật thống trị (2.5.12)',
        prompt: 'Với mọi mệnh đề $p$, biểu thức $p \\lor 1$ tương đương với:',
        hint: 'Phép tuyển chỉ cần một vế đúng.',
        solutionMarkdown: '**Đáp án đúng:** $1$ (hằng đúng).',
        mcqExercise: {
          options: ['$p$', '$0$', '$\\neg p$', '$1$'],
          correctIndex: 3,
          optionExplanations: [
            'Sai: đó là $p \\lor 0$ (trung hòa).',
            'Sai: đó là $p \\land 0$.',
            'Sai: không phụ thuộc $p$.',
            'Đúng: luật thống trị 2.5.12.',
          ],
          takeaway: 'Tuyển với $1$ ra $1$; hội với $0$ ra $0$.',
        },
      },
    ],
  },
  {
    id: 'disc-03-inference-rules',
    trackId: 'discrete',
    order: 3,
    chapterId: 'disc-c01',
    chapterTitle: 'C1 · Cơ sở logic',
    chapterLabel: 'C01 · Cơ sở logic',
    chapterAccent: 'violet',
    difficulty: 'Trung bình',
    title: 'Bài 03: 8 Quy tắc suy diễn & Bẫy ngụy biện khẳng định hệ quả (2.6)',
    summary:
      'Làm chủ 8 quy tắc suy diễn (2.6.1–2.6.8, tr. 34–37), kỹ thuật suy ngược từ kết luận để giải trọn vẹn Câu 1.2 Đề mẫu K26 và nhận diện các ngụy biện kinh điển (RR04).',
    quickSummary:
      'Trình bày suy diễn: đánh số từng dòng (1), (2), ..., nêu rõ TỪ DÒNG NÀO + TÊN QUY TẮC. Cảnh giác bẫy RR04: từ (p → q) và q KHÔNG suy ra p (phản ví dụ p = 0, q = 1)!',
    estimatedMinutes: 30,
    theoryMarkdown: `## Bài 03 · 8 Quy tắc suy diễn & Nhận diện ngụy biện (Mục 2.6, tr. 34–37)

> **Mạch kiến thức:** Sau khi thành thạo **13 luật tương đương (Bài 02)** để biến đổi nội bộ từng mệnh đề, **Bài 03** cho phép bạn **kết hợp nhiều tiền đề đúng** để rút ra kết luận mới — đây là dạng bài chắc chắn ra trong **Câu 1.2 Đề mẫu K26 (1,0đ)** và là nền móng cho **5 phương pháp chứng minh ở Bài 04**.

### 1. Danh sách đủ 8 quy tắc suy diễn chuẩn giáo trình
1. **2.6.1 Khẳng định (Modus Ponens):** $p \\to q,\\; p \\vdash q$.
2. **2.6.2 Phủ định (Modus Tollens):** $p \\to q,\\; \\neg q \\vdash \\neg p$.
3. **2.6.3 Tam đoạn luận (Hypothetical Syllogism):** $p \\to q,\\; q \\to r \\vdash p \\to r$.
4. **2.6.4 Tam đoạn luận rời (Disjunctive Syllogism):** $p \\lor q,\\; \\neg p \\vdash q$.
5. **2.6.5 Quy tắc cộng (Addition):** $p \\vdash p \\lor q$.
6. **2.6.6 Quy tắc rút gọn (Simplification):** $p \\land q \\vdash p$.
7. **2.6.7 Quy tắc kết hợp (Conjunction):** $p,\\; q \\vdash p \\land q$.
8. **2.6.8 Quy tắc phân giải (Resolution):** $p \\lor q,\\; \\neg p \\lor r \\vdash q \\lor r$.

### 2. Tư duy "lần ngược từ kết luận" cho phòng thi
- Nhìn vào kết luận cần chứng minh (ví dụ $\\neg p$) và tìm tiền đề nào chứa $p$ (ví dụ $p \\to (q \\land r)$).
- Muốn có $\\neg p$ bằng **Modus Tollens**, ta cần tạo ra $\\neg(q \\land r) \\equiv \\neg q \\lor \\neg r$ (nhờ De Morgan của Bài 02!).
- Muốn có $\\neg q \\lor \\neg r$ bằng **Quy tắc cộng**, ta chỉ cần chứng minh $\\neg q$ từ các tiền đề còn lại!

### 3. Hai ngụy biện chết người cần tránh (RR04)
- **Khẳng định hệ quả (SAI):** $p \\to q,\\; q \\not\\vdash p$ (phản ví dụ: $p = 0, q = 1$).
- **Phủ định tiền đề (SAI):** $p \\to q,\\; \\neg p \\not\\vdash \\neg q$ (phản ví dụ: $p = 0, q = 1$).`,
    comparisonTable: {
      title: 'Phân biệt nhanh Quy tắc hợp lệ vs Ngụy biện hay gặp',
      headers: ['Dạng suy luận', 'Hợp lệ?', 'Tên / Phản ví dụ'],
      rows: [
        ['$p \\to q,\\; p \\vdash q$', 'Hợp lệ', 'Modus Ponens (Khẳng định · 2.6.1)'],
        ['$p \\to q,\\; \\neg q \\vdash \\neg p$', 'Hợp lệ', 'Modus Tollens (Phủ định · 2.6.2)'],
        ['$p \\lor q,\\; \\neg p \\vdash q$', 'Hợp lệ', 'Tam đoạn luận rời (2.6.4)'],
        ['$p \\to q,\\; q \\vdash p$', '**SAI (Ngụy biện)**', 'Khẳng định hệ quả — phản ví dụ $p=0, q=1$'],
        ['$p \\to q,\\; \\neg p \\vdash \\neg q$', '**SAI (Ngụy biện)**', 'Phủ định tiền đề — phản ví dụ $p=0, q=1$'],
      ],
    },
    workedExamples: [
      {
        title: 'Ví dụ 1 (Đề mẫu K26 · Câu 1.2 · 1,0đ): Từ (1) p→(q∧r), (2) ¬q∨¬s, (3) s chứng minh ¬p',
        scenario: 'Trình bày đánh số từng bước, ghi rõ số dòng tiền đề và tên quy tắc áp dụng đạt trọn 4 × 0,25đ.',
        code: `Tiền đề:
(1) p → (q ∧ r)
(2) ¬q ∨ ¬s
(3) s

Chứng minh:
(4) ¬q            Từ (2) và (3), áp dụng Tam đoạn luận rời (vì s ≡ ¬¬s) [0,25đ]
(5) ¬q ∨ ¬r       Từ (4), áp dụng Quy tắc cộng                          [0,25đ]
(6) ¬(q ∧ r)      Từ (5), áp dụng Luật De Morgan                        [0,25đ]
(7) ¬p            Từ (1) và (6), áp dụng Modus Tollens (Phủ định)       [0,25đ]`,
        output: 'Kết luận ¬p là hợp lệ.',
        explanation:
          'Điểm mấu chốt của Câu 1.2 K26 là kết hợp **Quy tắc cộng** (`¬q ⊢ ¬q ∨ ¬r`) với **De Morgan** (Bài 02) để chế đúng phủ định vế phải `¬(q ∧ r)` cho Modus Tollens!',
      },
      {
        title: 'Ví dụ 2: Phát hiện và bác bỏ ngụy biện khẳng định hệ quả',
        scenario: 'Xét lập luận: "Nếu trời mưa ($p$) thì sân ướt ($q$). Sân đang ướt ($q$). Suy ra trời đã mưa ($p$)." Hợp lệ hay sai?',
        code: `Tiền đề: (1) p → q ; (2) q.   Kết luận thử: p.
Kiểm tra dòng phản ví dụ p = 0 (không mưa), q = 1 (sân ướt do tưới cây):
- (1) p → q = (0 → 1) = 1 (đúng)
- (2) q     = 1           (đúng)
- Kết luận p = 0          (SAI!)`,
        output: 'Lập luận KHÔNG hợp lệ (ngụy biện khẳng định hệ quả).',
        explanation:
          'Luôn kiểm tra được trong 3 giây bằng Logic Lab của ScholarOS (mã kiểm thử RR04).',
      },
    ],
    commonPitfalls: [
      'Nhầm ngụy biện khẳng định hệ quả ($p\\to q, q \\vdash p$) với Modus Ponens ($p\\to q, p \\vdash q$).',
      'Trình bày suy diễn mà quên ghi số dòng tiền đề (1), (2)... và tên quy tắc áp dụng.',
      'Quên dùng Quy tắc cộng ($\\neg q \\vdash \\neg q \\lor \\neg r$) khi cần biến đổi về dạng phủ định $\\neg(q \\land r)$.',
    ],
    exercises: [
      {
        id: 'disc-03-q1',
        difficulty: 'easy',
        title: 'Bắt lỗi ngụy biện khẳng định hệ quả (RR04)',
        prompt: 'Cho hai tiền đề $p \\to q$ và $q$. Phép gán nào chứng tỏ suy luận "$\\vdash p$" là **SAI**?',
        hint: 'Chọn $q = 1$ và $p = 0$.',
        solutionMarkdown: '**Đáp án đúng:** $p = 0,\\; q = 1$.',
        mcqExercise: {
          options: ['$p = 0,\\; q = 1$', '$p = 1,\\; q = 1$', '$p = 1,\\; q = 0$', '$p = 0,\\; q = 0$'],
          correctIndex: 0,
          optionExplanations: [
            'Đúng: $0 \\to 1 = 1$ và $q = 1$ đều đúng, nhưng $p = 0$ sai!',
            'Sai: dòng này làm $p$ đúng.',
            'Sai: dòng này làm $p \\to q$ sai.',
            'Sai: dòng này làm $q$ sai.',
          ],
          takeaway: 'Gặp $p \\to q$ và $q$: **KHÔNG** kết luận được $p$!',
        },
      },
      {
        id: 'disc-03-q2',
        difficulty: 'easy',
        title: 'Modus Tollens (2.6.2)',
        prompt: 'Từ $p \\to q$ và $\\neg q$, quy tắc phủ định (Modus Tollens) cho phép kết luận:',
        hint: 'Áp dụng phản đảo $\\neg q \\to \\neg p$.',
        solutionMarkdown: '**Đáp án đúng:** $\\neg p$.',
        mcqExercise: {
          options: ['$p$', '$\\neg p$', '$q$', '$p \\land q$'],
          correctIndex: 1,
          optionExplanations: [
            'Sai: mâu thuẫn với tiền đề.',
            'Đúng: $p \\to q, \\neg q \\vdash \\neg p$.',
            'Sai: đề đã cho $\\neg q$.',
            'Sai: sai cả hai vế.',
          ],
          takeaway: 'Nếu mưa thì đường ướt; đường không ướt $\\Rightarrow$ không mưa.',
        },
      },
      {
        id: 'disc-03-q3',
        difficulty: 'medium',
        title: 'Tam đoạn luận rời (2.6.4)',
        prompt: 'Từ $p \\lor q$ và $\\neg p$, ta suy ra được:',
        hint: 'Một trong hai phải đúng, mà $p$ đã sai.',
        solutionMarkdown: '**Đáp án đúng:** $q$.',
        mcqExercise: {
          options: ['$\\neg q$', '$p$', '$q$', '$p \\to q$'],
          correctIndex: 2,
          optionExplanations: [
            'Sai: sẽ làm $p \\lor q$ sai.',
            'Sai: trái với $\\neg p$.',
            'Đúng: tam đoạn luận rời.',
            'Sai: kết luận chặt đúng là $q$.',
          ],
          takeaway: 'Loại trừ nhánh sai trong phép tuyển.',
        },
      },
      {
        id: 'disc-03-q4',
        difficulty: 'hard',
        title: 'Quy tắc phân giải (2.6.8)',
        prompt: 'Áp dụng quy tắc phân giải lên $p \\lor q$ và $\\neg p \\lor r$ thu được:',
        hint: 'Triệt tiêu cặp đối ngẫu $p$ và $\\neg p$.',
        solutionMarkdown: '**Đáp án đúng:** $q \\lor r$.',
        mcqExercise: {
          options: ['$p \\lor r$', '$q \\land r$', '$\\neg p \\lor q$', '$q \\lor r$'],
          correctIndex: 3,
          optionExplanations: [
            'Sai: chưa triệt tiêu $p$.',
            'Sai: phân giải tạo phép tuyển $\\lor$, không phải hội.',
            'Sai: giữ sai cặp.',
            'Đúng: $(p \\lor q) \\land (\\neg p \\lor r) \\vdash q \\lor r$.',
          ],
          takeaway: 'Cơ sở của thuật toán chứng minh tự động & SAT solver!',
        },
      },
    ],
  },
  {
    id: 'disc-04-proof-methods',
    trackId: 'discrete',
    order: 4,
    chapterId: 'disc-c01',
    chapterTitle: 'C1 · Cơ sở logic',
    chapterLabel: 'C01 · Cơ sở logic',
    chapterAccent: 'violet',
    difficulty: 'Trung bình',
    title: 'Bài 04: 5 Phương pháp chứng minh & Quy nạp toán học (2.7)',
    summary:
      'Khép lại C01 (2.7.1–2.7.5, tr. 39–41): biết chọn đúng phương pháp (trực tiếp, phản đảo, chứng minh rỗng, phản chứng, quy nạp) và viết đủ 4 bước quy nạp chuẩn tự luận.',
    quickSummary:
      'Gặp "n² chẵn ⇒ n chẵn" dùng Phản đảo; gặp "vô lý / số vô tỷ" dùng Phản chứng; gặp "đúng ∀n ≥ n₀" dùng Quy nạp đủ 4 bước (Cơ sở → Giả thiết P(k) → Chứng minh P(k+1) → Kết luận).',
    estimatedMinutes: 30,
    theoryMarkdown: `## Bài 04 · 5 Phương pháp chứng minh & Quy nạp toán học (Mục 2.7, tr. 39–41)

> **Mạch kiến thức:** **Bài 04** tổng kết toàn bộ Chương 1: biến các luật tương đương (Bài 02) và quy tắc suy diễn (Bài 03) thành lập luận toán học hoàn chỉnh. Tư duy phản chứng và quy nạp ở đây sẽ dùng lại trực tiếp khi chứng minh **Nguyên lý Dirichlet (Bài 08)** và **điều kiện đồ thị Euler (Bài 12)**.

### 1. Năm phương pháp chứng minh chuẩn giáo trình (2.7.1–2.7.5)
1. **2.7.1 Chứng minh trực tiếp:** giả sử $p$ đúng, dùng định nghĩa và suy diễn trực tiếp để dẫn tới $q$ đúng.
2. **2.7.2 Gián tiếp qua phản đảo:** thay vì chứng minh $p \\to q$, ta chứng minh mệnh đề tương đương $\\neg q \\to \\neg p$ (cực hiệu quả khi vế trái là $n^2$ còn vế phải là $n$!).
3. **2.7.3 Chứng minh rỗng (Vacuous Proof):** chứng minh giả thiết $p$ luôn sai $\\Rightarrow p \\to q$ luôn đúng.
4. **2.7.4 Phản chứng:** giả sử mệnh đề cần chứng minh **sai** ($p \\land \\neg q$), biến đổi suy ra điều vô lý (mâu thuẫn) $\\Rightarrow$ điều giả sử sai $\\Rightarrow$ mệnh đề gốc đúng!
5. **2.7.5 Quy nạp toán học** (chứng minh $P(n)$ đúng $\\forall n \\ge n_0$):
   - **Bước 1 (Cơ sở):** thay $n = n_0$, kiểm tra $P(n_0)$ đúng.
   - **Bước 2 (Giả thiết quy nạp):** giả sử $P(k)$ đúng với một số nguyên $k \\ge n_0$ tùy ý.
   - **Bước 3 (Bước quy nạp):** dùng $P(k)$ chứng minh $P(k + 1)$ cũng đúng.
   - **Bước 4 (Kết luận):** theo nguyên lý quy nạp toán học, $P(n)$ đúng với mọi số nguyên $n \\ge n_0$.`,
    comparisonTable: {
      title: 'Cách nhận dạng nhanh: Gặp đề nào → Chọn phương pháp nào?',
      headers: ['Dấu hiệu nhận dạng trên đề', 'Phương pháp ưu tiên', 'Lý do chọn'],
      rows: [
        ['Giả thiết dễ viết dạng đại số ($n$ chẵn $\\Rightarrow n = 2k$)', 'Trực tiếp (2.7.1)', 'Thay trực tiếp ra ngay kết quả'],
        ['Vế đầu bậc cao/khó tách ($n^2$ lẻ $\\Rightarrow n$ lẻ)', 'Phản đảo (2.7.2)', 'Đảo sang "$n$ chẵn $\\Rightarrow n^2$ chẵn" siêu ngắn'],
        ['Khẳng định "không tồn tại", "là số vô tỷ", "ít nhất 1..."', 'Phản chứng (2.7.4)', 'Giả sử ngược lại tạo mâu thuẫn rất rõ'],
        ['Công thức tổng, chia hết hoặc bất đẳng thức $\\forall n \\ge n_0$', 'Quy nạp (2.7.5)', 'Chuyển từ bước $k$ sang $k+1$ mạch lạc'],
      ],
    },
    workedExamples: [
      {
        title: 'Ví dụ 1 (Phản đảo): Chứng minh với mọi số nguyên n, nếu n² lẻ thì n lẻ',
        scenario: 'Áp dụng phương pháp gián tiếp qua phản đảo $\\neg q \\to \\neg p$.',
        code: `Mệnh đề phản đảo cần chứng minh: "Nếu n chẵn thì n² chẵn."
- Giả sử n là số nguyên chẵn => tồn tại số nguyên k sao cho n = 2k.
- Khi đó: n² = (2k)² = 4k² = 2(2k²).
- Vì 2k² là số nguyên nên n² chia hết cho 2 (tức n² chẵn).
=> Mệnh đề phản đảo đúng => Mệnh đề gốc "n² lẻ ⇒ n lẻ" đúng.`,
        output: 'Chứng minh hoàn chỉnh trong 4 dòng gọn sạch.',
        explanation:
          'Nếu làm trực tiếp từ "$n^2 = 2m + 1$" sẽ rất khó rút ra $n$ lẻ. Đổi sang phản đảo chỉ cần bình phương $2k$!',
      },
      {
        title: 'Ví dụ 2 (Quy nạp đủ 4 bước): Chứng minh 1 + 2 + ... + n = n(n+1)/2 với mọi n ≥ 1',
        scenario: 'Mẫu trình bày quy nạp toán học đầy đủ từng ý không mất điểm barem.',
        code: `Đặt P(n): 1 + 2 + ... + n = n(n + 1) / 2, với miền n ∈ Z, n ≥ 1.
1. Bước cơ sở (n = 1): VT = 1; VP = 1·(1+1)/2 = 1 => P(1) đúng.
2. Giả thiết quy nạp: Giả sử P(k) đúng với k ≥ 1 nào đó, tức:
   1 + 2 + ... + k = k(k + 1) / 2.
3. Bước quy nạp (chứng minh P(k+1) đúng):
   VT(k+1) = (1 + 2 + ... + k) + (k + 1)
           = k(k + 1)/2 + (k + 1)          (dùng giả thiết quy nạp)
           = (k + 1)(k + 2) / 2 = VP(k+1).
4. Kết luận: Theo nguyên lý quy nạp, P(n) đúng với mọi số nguyên n ≥ 1.`,
        output: 'Đủ 4 bước chuẩn barem tự luận.',
        explanation:
          'Chú ý luôn chỉ rõ dòng nào đã sử dụng giả thiết quy nạp `P(k)` và ghi rõ miền `k ≥ n₀`!',
      },
    ],
    commonPitfalls: [
      'Thử vài giá trị $n = 1, 2, 3$ rồi kết luận mệnh đề đúng với mọi $n$ (ngụy biện quy nạp không hoàn toàn!).',
      'Trong chứng minh quy nạp quên ghi điều kiện miền $k \\ge n_0$ hoặc quên bước kết luận cuối cùng.',
      'Trong chứng minh phản đảo viết nhầm sang mệnh đề đảo ($q \\to p$) thay vì $\\neg q \\to \\neg p$.',
    ],
    exercises: [
      {
        id: 'disc-04-q1',
        difficulty: 'easy',
        title: 'Chứng minh phản chứng',
        prompt: 'Để chứng minh $p \\to q$ bằng phương pháp **phản chứng**, ta giả sử:',
        hint: 'Giả sử mệnh đề cần chứng minh là SAI.',
        solutionMarkdown: '**Đáp án đúng:** $p \\land \\neg q$ rồi suy ra mâu thuẫn.',
        mcqExercise: {
          options: ['$p \\land \\neg q$ rồi dẫn tới mâu thuẫn', '$\\neg p \\land q$', '$p \\land q$', '$\\neg p \\land \\neg q$'],
          correctIndex: 0,
          optionExplanations: [
            'Đúng: phủ định của $p \\to q$ chính là $p \\land \\neg q$.',
            'Sai: không phải phủ định của $p \\to q$.',
            'Sai: đó là giả sử điều cần chứng minh đúng.',
            'Sai: không dẫn tới mâu thuẫn mong muốn.',
          ],
          takeaway: 'Phản chứng = giả sử phủ định + tìm mâu thuẫn.',
        },
      },
      {
        id: 'disc-04-q2',
        difficulty: 'easy',
        title: 'Bước cơ sở quy nạp',
        prompt: 'Chứng minh bất đẳng thức $2^n > n^2$ đúng với mọi số nguyên $n \\ge 5$. Bước cơ sở cần kiểm tra:',
        hint: 'Thay giá trị đầu tiên của miền $n \\ge 5$.',
        solutionMarkdown: '**Đáp án đúng:** $n = 5$ ($32 > 25$).',
        mcqExercise: {
          options: ['$n = 1$', '$n = 5$ ($32 > 25$)', '$n = 4$ ($16 > 16$)', '$n = 0$'],
          correctIndex: 1,
          optionExplanations: [
            'Sai: miền bắt đầu từ $n = 5$.',
            'Đúng: $n_0 = 5$, $2^5 = 32 > 25 = 5^2$.',
            'Sai: tại $n = 4$ hai vế bằng nhau ($16 = 16$).',
            'Sai: nằm ngoài miền $n \\ge 5$.',
          ],
          takeaway: 'Luôn khớp $n_0$ đúng với đề bài.',
        },
      },
      {
        id: 'disc-04-q3',
        difficulty: 'medium',
        title: 'Nhận diện chứng minh phản đảo',
        prompt: 'Muốn chứng minh "Nếu $n^2$ lẻ thì $n$ lẻ", ta giả sử "$n$ chẵn" rồi chứng minh "$n^2$ chẵn". Đó là phương pháp:',
        hint: 'Chứng minh $\\neg q \\to \\neg p$.',
        solutionMarkdown: '**Đáp án đúng:** Chứng minh gián tiếp qua phản đảo.',
        mcqExercise: {
          options: ['Quy nạp', 'Chứng minh rỗng', 'Gián tiếp qua phản đảo', 'Phản ví dụ'],
          correctIndex: 2,
          optionExplanations: [
            'Sai: không có bước $k \\to k+1$.',
            'Sai: tiền đề không luôn sai.',
            'Đúng: $\\neg q \\to \\neg p \\equiv p \\to q$.',
            'Sai: phản ví dụ dùng để bác bỏ.',
          ],
          takeaway: 'Gặp "$n^2$ ... thì $n$ ..." luôn nghĩ ngay tới phản đảo!',
        },
      },
      {
        id: 'disc-04-q4',
        difficulty: 'medium',
        title: 'Lỗi ngụy biện quy nạp',
        prompt: 'Điều nào sau đây khiến lời giải chứng minh tổng quát **KHÔNG** hợp lệ?',
        hint: 'Chỉ thử hữu hạn trường hợp không chứng minh được cho vô hạn.',
        solutionMarkdown: '**Đáp án đúng:** Chỉ kiểm tra đúng với $n = 1, 2, 3$ rồi kết luận đúng với mọi $n$.',
        mcqExercise: {
          options: [
            'Dùng giả thiết $P(k)$ để suy ra $P(k+1)$',
            'Viết rõ bước cơ sở $n = n_0$',
            'Phân tách trường hợp chẵn và lẻ',
            'Chỉ thử $n = 1, 2, 3$ rồi kết luận cho mọi $n$',
          ],
          correctIndex: 3,
          optionExplanations: [
            'Sai: đây là bước quy nạp đúng.',
            'Sai: đây là bước cơ sở bắt buộc.',
            'Sai: chia trường hợp là hợp lệ.',
            'Đúng: thử vài giá trị chỉ là kiểm tra cảm tính (VD $n^2 + n + 41$ nguyên tố tới $n=39$ nhưng sai tại $n=40$!).',
          ],
          takeaway: 'Không dùng vài ví dụ thay thế bước quy nạp $P(k) \\Rightarrow P(k+1)$.',
        },
      },
    ],
  },

  // ==================== C02 · TẬP HỢP, ÁNH XẠ & PHÉP ĐẾM (4 bài) ====================
  {
    id: 'disc-05-sets-mappings-self',
    trackId: 'discrete',
    order: 5,
    chapterId: 'disc-c02',
    chapterTitle: 'C2 · Tập hợp & Phép đếm',
    chapterLabel: 'C02 · Tập hợp & Đếm',
    chapterAccent: 'indigo',
    difficulty: 'Cơ bản',
    title: 'Bài 05: Tập hợp, Phần bù, Tập lũy thừa & Ánh xạ [Tự học · Có trong Câu 2.1 K26]',
    isSelfStudy: true,
    summary:
      'Mục Tự học (RR02 — tách khỏi mẫu số chính khóa) nhưng phần Tập hợp, Phần bù Ā \\ B và Lực lượng tập lũy thừa |P(A ∩ B)| = 2^k xuất hiện trực tiếp ở Câu 2.1 Đề mẫu K26 (0,75đ)!',
    quickSummary:
      'Phần bù Ā = U \\ A luôn phụ thuộc tập vũ trụ U; lực lượng tập lũy thừa |P(S)| = 2^|S|. Với ánh xạ: kiểm tra mỗi nguồn có ĐÚNG 1 ảnh trước khi xét đơn/toàn/song ánh (RR05)!',
    estimatedMinutes: 25,
    theoryMarkdown: `## Bài 05 · Tập hợp, Tập lũy thừa & Ánh xạ (Mục 3.1–3.2, tr. 44+)

> **Mạch kiến thức & Lưu ý phạm vi (RR02):** Bài này giữ nhãn **Tự học** (không cộng vào mẫu số tiến độ chính khóa), nhưng phần **Phép toán tập hợp ($A \\cup B$, $\\overline{A} \\setminus B$, $|\\mathcal{P}(A \\cap B)|$)** có mặt trực tiếp trong **Câu 2.1 Đề mẫu K26 (0,75đ)** và là nền tảng cho **Nguyên lý bù trừ (Bài 06)** và **Biến cố Xác suất (Bài 09)**! Phần Ánh xạ học ở mức vừa đủ theo v1.1.

### 1. Phép toán tập hợp & Tập lũy thừa (Trọng tâm ôn Câu 2.1 K26)
- **Hợp:** $A \\cup B = \\{x \\mid x \\in A \\text{ hoặc } x \\in B\\}$.
- **Giao:** $A \\cap B = \\{x \\mid x \\in A \\text{ và } x \\in B\\}$.
- **Hiệu:** $A \\setminus B = \\{x \\mid x \\in A \\text{ và } x \\notin B\\}$.
- **Phần bù (trong tập vũ trụ $U$):** $\\overline{A} = U \\setminus A$.
- **Tập lũy thừa $\\mathcal{P}(S)$:** tập tất cả các tập con của $S$ (gồm cả $\\emptyset$ và chính $S$). Nếu $|S| = k$ thì:
  $$|\\mathcal{P}(S)| = 2^k$$
- **Tích Descartes:** $A \\times B = \\{(a, b) \\mid a \\in A, b \\in B\\}$, có $|A \\times B| = |A| \\cdot |B|$.

### 2. Ánh xạ $f: A \\to B$ (Mức vừa đủ · RR05)
- **Điều kiện tiên quyết:** mỗi phần tử $a \\in A$ phải có **đúng một** ảnh $f(a) \\in B$.
- **Đơn ánh:** $x_1 \\neq x_2 \\implies f(x_1) \\neq f(x_2)$ · **Toàn ánh:** mọi $y \\in B$ đều có tạo ảnh · **Song ánh:** vừa đơn ánh vừa toàn ánh ($|A| = |B|$).`,
    comparisonTable: {
      title: 'Phép toán tập hợp và công thức lực lượng hay gặp trong đề thi',
      headers: ['Ký hiệu', 'Ý nghĩa', 'Công thức / Lưu ý khi giải tay'],
      rows: [
        ['$A \\cup B$', 'Lấy hết phần tử thuộc $A$ hoặc $B$', 'Liệt kê tăng dần, không ghi trùng phần tử'],
        ['$\\overline{A} \\setminus B$', 'Thuộc $U$, KHÔNG thuộc $A$, KHÔNG thuộc $B$', 'Tính $\\overline{A} = U \\setminus A$ trước rồi gạch phần tử thuộc $B$'],
        ['$|\\mathcal{P}(S)|$', 'Số tập con của $S$', 'Đếm $|S| = k \\Rightarrow |\\mathcal{P}(S)| = 2^k$ (tính cả $\\emptyset$!)'],
        ['Ánh xạ $f: A \\to B$', 'Quy tắc gán từ nguồn sang đích', 'Kiểm tra mỗi nguồn có đúng 1 ảnh trước tiên (RR05)'],
      ],
    },
    workedExamples: [
      {
        title: 'Ví dụ 1 (Đề mẫu K26 · Câu 2.1 · 0,75đ): Tìm A ∪ B, Ā \\ B và |P(A ∩ B)|',
        scenario: 'Cho $U = \\{1,2,3,4,5,6,7,8,9\\}$, $A = \\{1,2,4,5,8\\}$, $B = \\{2,3,5,7,8\\}$. Trình bày từng ý đạt trọn 3 × 0,25đ.',
        code: `1) A ∪ B = {1, 2, 3, 4, 5, 7, 8}.                        [0,25đ]
2) Phần bù Ā = U \\ A = {3, 6, 7, 9}.
   Suy ra Ā \\ B = {3, 6, 7, 9} \\ {2, 3, 5, 7, 8}
                = {6, 9}.                                [0,25đ]
3) A ∩ B = {2, 5, 8} => |A ∩ B| = 3.
   Lực lượng tập lũy thừa: |P(A ∩ B)| = 2³ = 8.          [0,25đ]`,
        output: 'A ∪ B = {1,2,3,4,5,7,8}; Ā \\ B = {6,9}; |P(A ∩ B)| = 8.',
        explanation:
          'Chú ý bước 2 viết rõ trung gian `Ā = {3, 6, 7, 9}` trước khi trừ `B`, và bước 3 ghi rõ `A ∩ B = {2, 5, 8}` rồi mới suy ra `2³ = 8` — cực chắc điểm!',
      },
      {
        title: 'Ví dụ 2: Kiểm tra quy tắc nối có phải ánh xạ trước khi xét đơn/toàn ánh',
        scenario: 'Cho $A = \\{1, 2\\}, B = \\{a, b\\}$. So sánh $R_1 = \\{(1,a), (1,b), (2,a)\\}$ và $R_2 = \\{(1,a), (2,b)\\}$.',
        code: `- Với R₁: phần tử nguồn 1 nối tới HAI ảnh (a và b) => R₁ CHƯA PHẢI ÁNH XẠ!
- Với R₂: 1 ↦ a, 2 ↦ b (mỗi nguồn đúng 1 ảnh) => là ánh xạ.
  Không có 2 nguồn chung ảnh (đơn ánh) + phủ kín {a, b} (toàn ánh) => SONG ÁNH.`,
        output: 'R₁ không phải ánh xạ; R₂ là song ánh.',
        explanation:
          'Luôn kiểm tra bước 0 ("mỗi phần tử nguồn có đúng 1 ảnh") trước khi kết luận đơn ánh hay toàn ánh.',
      },
    ],
    commonPitfalls: [
      'Tính phần bù $\\overline{A}$ nhưng quên xác định tập vũ trụ $U$ hoặc bỏ sót phần tử nằm ngoài cả $A$ lẫn $B$ (như $6, 9$).',
      'Nhầm lực lượng tập lũy thừa $|\\mathcal{P}(S)|$ với $|S|$ hoặc quên tính tập rỗng $\\emptyset$ (viết nhầm $2^k - 1$).',
      'Xét đơn ánh/toàn ánh trước khi kiểm tra quy tắc nối có thật sự là ánh xạ hay không.',
    ],
    exercises: [
      {
        id: 'disc-05-q1',
        difficulty: 'easy',
        title: 'Điều kiện là ánh xạ (RR05)',
        prompt: 'Cho $A = \\{1, 2\\}, B = \\{a, b\\}$. Quan hệ nối $1 \\mapsto a,\\; 1 \\mapsto b,\\; 2 \\mapsto a$ là:',
        hint: 'Phần tử $1 \\in A$ có bao nhiêu ảnh?',
        solutionMarkdown: '**Đáp án đúng:** Chưa phải ánh xạ (vì $1$ có $2$ ảnh).',
        mcqExercise: {
          options: ['Chưa phải ánh xạ', 'Đơn ánh', 'Toàn ánh', 'Song ánh'],
          correctIndex: 0,
          optionExplanations: [
            'Đúng: vi phạm điều kiện mỗi phần tử nguồn có đúng 1 ảnh.',
            'Sai: chưa là ánh xạ thì không xét đơn ánh.',
            'Sai: chưa là ánh xạ thì không xét toàn ánh.',
            'Sai: chưa là ánh xạ thì không xét song ánh.',
          ],
          takeaway: 'Luôn kiểm tra "mỗi nguồn → đúng 1 ảnh" đầu tiên!',
        },
      },
      {
        id: 'disc-05-q2',
        difficulty: 'easy',
        title: 'Lực lượng tích Descartes',
        prompt: 'Nếu $|A| = 3$ và $|B| = 4$ thì $|A \\times B|$ bằng:',
        hint: 'Mỗi cặp $(a, b)$ chọn $a$ từ $A$, $b$ từ $B$.',
        solutionMarkdown: '**Đáp án đúng:** $3 \\times 4 = 12$.',
        mcqExercise: {
          options: ['$7$', '$12$', '$81$', '$64$'],
          correctIndex: 1,
          optionExplanations: [
            'Sai: đó là cộng.',
            'Đúng: $|A \\times B| = |A|\\cdot |B| = 12$.',
            'Sai: $3^4$ là số ánh xạ từ $B$ vào $A$.',
            'Sai: $4^3$ là số ánh xạ từ $A$ vào $B$.',
          ],
          takeaway: 'Tích Descartes nhân lực lượng hai tập.',
        },
      },
      {
        id: 'disc-05-q3',
        difficulty: 'medium',
        title: 'Tập lũy thừa & Song ánh',
        prompt: 'Điều kiện cần và đủ để tồn tại **song ánh** giữa hai tập hữu hạn $A$ và $B$ là:',
        hint: 'Vừa đơn ánh ($|A| \\le |B|$) vừa toàn ánh ($|A| \\ge |B|$).',
        solutionMarkdown: '**Đáp án đúng:** $|A| = |B|$.',
        mcqExercise: {
          options: ['$|A| < |B|$', '$|A| > |B|$', '$|A| = |B|$', '$A = B$'],
          correctIndex: 2,
          optionExplanations: [
            'Sai: không thể toàn ánh.',
            'Sai: không thể đơn ánh.',
            'Đúng: hai tập hữu hạn cùng số phần tử.',
            'Sai: không cần cùng phần tử (VD $\\{1,2\\}$ và $\\{a,b\\}$).',
          ],
          takeaway: 'Song ánh ⇔ ghép cặp 1–1 khít nhau.',
        },
      },
      {
        id: 'disc-05-q4',
        difficulty: 'medium',
        title: 'Phạm vi tiến độ bài 3.1–3.2',
        prompt: 'Trong lộ trình Toán Rời Rạc trên ScholarOS, mục **3.1–3.2** được phân loại là:',
        hint: 'Đối chiếu quy tắc RR02.',
        solutionMarkdown: '**Đáp án đúng:** Tự học (không cộng vào mẫu số tiến độ chính khóa).',
        mcqExercise: {
          options: [
            'Bắt buộc cộng vào đề thi',
            'Giảng viên bổ sung',
            'Mở rộng ngoài giáo trình',
            'Tự học (tách khỏi mẫu số chính khóa)',
          ],
          correctIndex: 3,
          optionExplanations: [
            'Sai: chỉ 3.3.1–3.3.4 và 3.3.6 là chính khóa ở C02.',
            'Sai: không phải nhãn giảng viên bổ sung.',
            'Sai: có trong sách nhưng thuộc nhóm Tự học.',
            'Đúng: hoàn thành bài này chỉ tăng tiến độ Tự học (RR02).',
          ],
          takeaway: 'Tách rõ Chính khóa vs Tự học để tránh ảo tưởng tiến độ.',
        },
      },
    ],
  },
  {
    id: 'disc-06-counting-inclusion-exclusion',
    trackId: 'discrete',
    order: 6,
    chapterId: 'disc-c02',
    chapterTitle: 'C2 · Tập hợp & Phép đếm',
    chapterLabel: 'C02 · Tập hợp & Đếm',
    chapterAccent: 'indigo',
    difficulty: 'Trung bình',
    title: 'Bài 06: Nguyên lý Cộng/Nhân, Bù trừ & Hoán vị–Chỉnh hợp–Tổ hợp (3.3.1–3.3.4)',
    summary:
      'Chính khóa trọng tâm Câu 2.2 Đề mẫu K26 (1,25đ): chia trường hợp rời nhau (ít nhất k người), hoán vị lặp (xếp chữ cái "TOANROI"), bù trừ 2–3 tập và mẹo bấm Casio fx-880BTG PLUS.',
    quickSummary:
      'Đặt 2 câu hỏi trước khi bấm máy: (1) Thứ tự có quan trọng không? (2) Có phần tử lặp không? Hoán vị lặp n chữ cái có n₁, n₂... ký tự giống nhau: n! / (n₁! · n₂! · ...).',
    estimatedMinutes: 35,
    theoryMarkdown: `## Bài 06 · Nguyên lý đếm, Bù trừ & Tổ hợp–Chỉnh hợp–Hoán vị (3.3.1–3.3.4)

> **Mạch kiến thức:** Từ khái niệm lực lượng tập hợp (**Bài 05**), **Bài 06** trang bị trọn bộ công cụ đếm chuẩn — chiếm **1,25 điểm** trong Câu 2.2 Đề mẫu K26, và là nền tảng trực tiếp để tính xác suất cổ điển ($P(A) = |A|/|\\Omega|$) ở **Chương 3: Xác suất (Bài 09–10)**!

### 1. Nguyên lý Cộng, Nhân & Bù trừ (3.3.1–3.3.2)
- **Nguyên lý cộng:** chia bài toán thành các **trường hợp rời nhau** (ví dụ: chọn ít nhất 2 nữ = đúng 2 nữ + đúng 3 nữ + đúng 4 nữ) $\\Rightarrow$ cộng số cách từng trường hợp.
- **Nguyên lý nhân:** chia một cách chọn thành **các công đoạn liên tiếp** (bước 1 chọn nữ, bước 2 chọn nam) $\\Rightarrow$ nhân số cách từng bước.
- **Bù trừ:** $|A \\cup B| = |A| + |B| - |A \\cap B|$; 3 tập thì cộng đơn, trừ giao đôi, cộng giao ba.

### 2. Hoán vị, Chỉnh hợp, Tổ hợp & Hoán vị lặp (3.3.3–3.3.4)
- **Hoán vị lặp (trọng tâm Câu 2.2.2 K26):** Sắp xếp $n$ đối tượng trong đó loại 1 lặp $n_1$ lần, loại 2 lặp $n_2$ lần, ... ($n_1 + n_2 + \\dots = n$):
  $$P(n; n_1, n_2, \\dots) = \\frac{n!}{n_1!\\,n_2!\\dots}$$

### 3. Mẹo bấm Casio fx-880BTG PLUS siêu nhanh
- Vào **HOME → Calculate**, bấm phím **CATALOG → Probability**:
  - Chọn **\`!\`** cho giai thừa $n!$, **\`P\`** ($nPr$) cho chỉnh hợp $A_n^k$, **\`C\`** ($nCr$) cho tổ hợp $C_n^k$.
  - Ví dụ kiểm tra nhanh Câu 2.2.1: \`4C2 × 6C2 + 4C3 × 6C1 + 4C4 = 115\`.`,
    comparisonTable: {
      title: 'Ma trận chọn nhanh công thức đếm (2 câu hỏi quyết định)',
      headers: ['Thứ tự có quan trọng?', 'Không lặp (các phần tử khác nhau)', 'Có lặp / Có phần tử giống nhau'],
      rows: [
        ['**Có thứ tự** (xếp hàng, chức vụ, mã PIN)', '$A_n^k = \\frac{n!}{(n-k)!}$ (dùng hết: $P_n = n!$)', 'Chọn có lặp: $n^k$ · Xếp hết có trùng: $\\frac{n!}{n_1! n_2! \\dots}$'],
        ['**Không thứ tự** (chọn nhóm, chọn ban)', '$C_n^k = \\binom{n}{k} = \\frac{n!}{k!(n-k)!}$', 'Tổ hợp lặp: $\\binom{n+k-1}{k}$'],
      ],
    },
    workedExamples: [
      {
        title: 'Ví dụ 1 (Đề mẫu K26 · Câu 2.2.1 · 0,75đ): Chọn nhóm 4 SV (6 nam, 4 nữ) có ít nhất 2 nữ',
        scenario: 'Chia đúng 3 trường hợp rời nhau theo số sinh viên nữ, tính từng bước bằng tổ hợp và cộng lại.',
        code: `Số nữ trong nhóm 4 người có ít nhất 2 nữ gồm 3 trường hợp rời nhau:
- TH1 (2 nữ và 2 nam): C(4, 2) × C(6, 2) = 6 × 15 = 90 cách.   [0,25đ]
- TH2 (3 nữ và 1 nam): C(4, 3) × C(6, 1) = 4 × 6  = 24 cách.   [0,25đ]
- TH3 (4 nữ và 0 nam): C(4, 4) × C(6, 0) = 1 × 1  =  1 cách.
Theo nguyên lý cộng: 90 + 24 + 1 = 115 cách chọn.              [0,25đ]`,
        output: 'Tổng cộng 115 cách chọn.',
        explanation:
          'Mẹo tự kiểm tra bằng phần bù: tổng số cách chọn 4 trong 10 người là `C(10,4) = 210`; trừ TH 0 nữ `C(6,4) = 15` và 1 nữ `4 × C(6,3) = 80` → `210 - 15 - 80 = 115` (khớp 100%!).',
      },
      {
        title: 'Ví dụ 2 (Đề mẫu K26 · Câu 2.2.2 · 0,5đ): Hoán vị lặp các chữ cái của từ "TOANROI"',
        scenario: 'Đếm số chuỗi ký tự khác nhau tạo từ đủ 7 chữ cái của từ "TOANROI".',
        code: `- Từ "TOANROI" gồm 7 chữ cái: T, O, A, N, R, O, I.
- Phân tích số lần xuất hiện: chữ O lặp 2 lần; các chữ T, A, N, R, I mỗi chữ 1 lần. [0,25đ]
- Áp dụng công thức hoán vị lặp:
  Số chuỗi khác nhau = 7! / 2! = 5040 / 2 = 2520 chuỗi.                             [0,25đ]`,
        output: '2520 chuỗi ký tự khác nhau.',
        explanation:
          'Luôn kiểm đếm lại tổng số chữ cái (`1+2+1+1+1+1 = 7`) và ghi rõ chữ nào bị lặp bao nhiêu lần để không sót chữ trùng!',
      },
    ],
    commonPitfalls: [
      'Nhầm $C_n^k$ (chọn nhóm không phân biệt vai trò) với $A_n^k$ (xếp thứ tự / phân công chức vụ).',
      'Xếp chuỗi có chữ cái trùng (như `"TOANROI"`) nhưng dùng nhầm $7! = 5040$ quên chia cho $2!$.',
      'Quên trừ giao $|A \\cap B|$ khi hai trường hợp không rời nhau.',
    ],
    exercises: [
      {
        id: 'disc-06-q1',
        difficulty: 'easy',
        title: 'Phân biệt tổ hợp vs chỉnh hợp (RR06)',
        prompt: 'Chọn $2$ trong $5$ phần tử khác nhau: số cách **không phân biệt thứ tự** và **có phân biệt thứ tự** lần lượt là:',
        hint: '$C_5^2$ và $A_5^2$.',
        solutionMarkdown: '**Đáp án đúng:** $10$ và $20$.',
        mcqExercise: {
          options: ['$10$ và $20$', '$20$ và $10$', '$25$ và $10$', '$5$ và $25$'],
          correctIndex: 0,
          optionExplanations: [
            'Đúng: $C_5^2 = 10$ và $A_5^2 = 5 \\times 4 = 20$.',
            'Sai: bị đảo thứ tự.',
            'Sai: $25 = 5^2$ là có thứ tự + có lặp.',
            'Sai: tính sai công thức.',
          ],
          takeaway: 'Có thứ tự luôn $\\ge$ không thứ tự ($A_n^k = k!\\,C_n^k$).',
        },
      },
      {
        id: 'disc-06-q2',
        difficulty: 'easy',
        title: 'Bù trừ 2 tập',
        prompt: 'Lớp có $30$ bạn thích C++, $25$ bạn thích Toán, $10$ bạn thích cả hai. Số bạn thích **ít nhất một** trong hai môn là:',
        hint: '$|A \\cup B| = |A| + |B| - |A \\cap B|$.',
        solutionMarkdown: '**Đáp án đúng:** $30 + 25 - 10 = 45$.',
        mcqExercise: {
          options: ['$55$', '$45$', '$35$', '$65$'],
          correctIndex: 1,
          optionExplanations: [
            'Sai: quên trừ $10$ bạn bị đếm hai lần.',
            'Đúng: $30 + 25 - 10 = 45$.',
            'Sai: trừ hai lần $10$.',
            'Sai: cộng sai dấu.',
          ],
          takeaway: 'Giao hai tập bị cộng đúp nên phải trừ $1$ lần.',
        },
      },
      {
        id: 'disc-06-q3',
        difficulty: 'medium',
        title: 'Số hoán vị có lặp',
        prompt: 'Có bao nhiêu cách sắp xếp $4$ chữ cái của từ `ABAB` (gồm $2$ chữ A và $2$ chữ B)?',
        hint: '$\\frac{4!}{2!\\,2!}$.',
        solutionMarkdown: '**Đáp án đúng:** $6$.',
        mcqExercise: {
          options: ['$24$', '$12$', '$6$', '$4$'],
          correctIndex: 2,
          optionExplanations: [
            'Sai: đó là $4!$ coi mọi chữ đều khác nhau.',
            'Sai: chỉ chia $2!$ một lần.',
            'Đúng: $\\frac{24}{2 \\cdot 2} = 6$.',
            'Sai: tính thiếu.',
          ],
          takeaway: 'Chia cho giai thừa số lần lặp của từng ký tự giống nhau.',
        },
      },
      {
        id: 'disc-06-q4',
        difficulty: 'medium',
        title: 'Chỉnh hợp lặp',
        prompt: 'Mật khẩu gồm $3$ chữ số lấy từ $\\{0, 1, \\dots, 9\\}$, được phép lặp và bắt đầu bằng $0$ hợp lệ. Tổng số mật khẩu là:',
        hint: 'Mỗi vị trí có $10$ lựa chọn độc lập.',
        solutionMarkdown: '**Đáp án đúng:** $10^3 = 1000$.',
        mcqExercise: {
          options: ['$720$', '$120$', '$30$', '$1000$'],
          correctIndex: 3,
          optionExplanations: [
            'Sai: $10\\cdot 9\\cdot 8 = 720$ là **không lặp**.',
            'Sai: $C_{10}^3 = 120$ là không thứ tự, không lặp.',
            'Sai: nhầm nguyên lý nhân sang cộng.',
            'Đúng: $10 \\times 10 \\times 10 = 1000$.',
          ],
          takeaway: 'Thứ tự quan trọng + có lặp $\\Rightarrow n^k$.',
        },
      },
    ],
  },
  {
    id: 'disc-07-lexicographic-gen-self',
    trackId: 'discrete',
    order: 7,
    chapterId: 'disc-c02',
    chapterTitle: 'C2 · Tập hợp & Phép đếm',
    chapterLabel: 'C02 · Tập hợp & Đếm',
    chapterAccent: 'indigo',
    difficulty: 'Trung bình',
    title: 'Bài 07: Sinh hoán vị & tổ hợp theo thứ tự từ điển (3.3.5) [Tự học · C++]',
    isSelfStudy: true,
    summary:
      'Mục Tự học (RR02 — tách khỏi mẫu số chính khóa, học ở mức vừa đủ theo v1.1): tách biệt sinh cấu hình khỏi đếm cấu hình và nối thẳng sang C++ std::next_permutation.',
    quickSummary:
      'Đếm cho ra SỐ LƯỢNG; Sinh liệt kê TỪNG CẤU HÌNH theo thứ tự từ điển (từ nhỏ nhất đến lớn nhất). Trong C++17 dùng sẵn std::next_permutation.',
    estimatedMinutes: 20,
    theoryMarkdown: `## Bài 07 · Sinh hoán vị & Tổ hợp theo thứ tự từ điển (Mục 3.3.5) [Tự học]

> **Mạch kiến thức & Phạm vi (RR02):** Bài 06 giúp bạn **đếm số lượng** cấu hình; Bài 07 (mức vừa đủ, Tự học — không cộng vào tiến độ chính khóa) cho biết cách máy tính **liệt kê lần lượt từng cấu hình** và nối trực tiếp sang bài Quay lui C++ (Bài 22 CS101).

### 1. Thuật toán sinh hoán vị kế tiếp (từ điển)
Cho hoán vị $a[0 \\dots n-1]$:
1. Tìm chỉ số $i$ **lớn nhất** sao cho $a[i] < a[i + 1]$. Nếu không có $\\Rightarrow$ dãy giảm hoàn toàn (cấu hình cuối cùng!).
2. Tìm chỉ số $j > i$ **lớn nhất** sao cho $a[j] > a[i]$, rồi đổi chỗ $a[i]$ với $a[j]$.
3. **Đảo ngược** toàn bộ đoạn đuôi $a[i + 1 \\dots n - 1]$ để đoạn sau đạt thứ tự nhỏ nhất.

### 2. Thuật toán sinh tổ hợp chập $k$ kế tiếp của $\\{1, \\dots, n\\}$
Cho tổ hợp tăng dần $a[1 \\dots k]$ (đánh số từ $1$):
1. Giá trị lớn nhất mà vị trí thứ $i$ có thể nhận là $n - k + i$.
2. Tìm $i$ **lớn nhất** sao cho $a[i] < n - k + i$ (không có $\\Rightarrow$ đã là cấu hình cuối).
3. Tăng $a[i]$ lên $1$, rồi đặt liên tiếp $a[t] = a[t - 1] + 1$ với mọi $t = i + 1, \\dots, k$.`,
    comparisonTable: {
      title: 'So sánh Sinh hoán vị vs Sinh tổ hợp theo thứ tự từ điển',
      headers: ['Tiêu chí', 'Sinh hoán vị của 1..n', 'Sinh tổ hợp chập k của 1..n'],
      rows: [
        ['Cấu hình đầu tiên', '`[1, 2, ..., n]`', '`[1, 2, ..., k]`'],
        ['Cấu hình cuối cùng', '`[n, n-1, ..., 1]`', '`[n-k+1, ..., n]`'],
        ['Điểm xoay $i$ lớn nhất', '$a[i] < a[i+1]$', '$a[i] < n - k + i$'],
        ['Thao tác đuôi sau $i$', 'Đổi $a[i] \\leftrightarrow a[j]$ rồi **đảo ngược** đuôi', 'Tăng $a[i]++$ rồi gán tăng đều $+1$'],
      ],
    },
    workedExamples: [
      {
        title: 'Ví dụ 1: Tìm hoán vị kế tiếp ngay sau [1, 3, 4, 2]',
        scenario: 'Áp dụng đúng 3 bước sinh hoán vị theo thứ tự từ điển.',
        code: `Hoán vị hiện tại: [1, 3, 4, 2]
- Bước 1: Tìm i lớn nhất có a[i] < a[i+1] => i = 1 (vì a[1] = 3 < a[2] = 4).
- Bước 2: Tìm j > 1 lớn nhất có a[j] > 3 => j = 2 (a[2] = 4 > 3).
          Đổi chỗ a[1] và a[2] => [1, 4, 3, 2].
- Bước 3: Đảo ngược đoạn đuôi [3, 2] thành [2, 3] => [1, 4, 2, 3].`,
        output: 'Hoán vị kế tiếp là [1, 4, 2, 3].',
        explanation:
          'Nếu quên bước 3 (đảo đuôi), bạn sẽ nhảy nhầm sang `[1, 4, 3, 2]` và bỏ sót `[1, 4, 2, 3]`!',
      },
      {
        title: 'Ví dụ 2: Tìm tổ hợp kế tiếp sau [1, 3, 5] với n = 5, k = 3',
        scenario: 'Áp dụng giới hạn tối đa $n - k + i$ cho từng vị trí 1-based.',
        code: `Giới hạn max của 3 vị trí (n=5, k=3): pos1 ≤ 3, pos2 ≤ 4, pos3 ≤ 5.
Cấu hình hiện tại: [1, 3, 5]
- Vị trí 3: a[3] = 5 (đã kịch trần 5).
- Vị trí 2: a[2] = 3 < 4 => chọn i = 2!
- Tăng a[2] lên 4, đặt a[3] = a[2] + 1 = 5 => [1, 4, 5].`,
        output: 'Tổ hợp kế tiếp là [1, 4, 5].',
        explanation:
          'Tương tự, cấu hình tiếp theo nữa sau `[1, 4, 5]` sẽ tăng vị trí 1 lên `2`, cho ra `[2, 3, 4]`.',
      },
    ],
    commonPitfalls: [
      'Nhầm mục tiêu sinh cấu hình (liệt kê từng dãy) với đếm cấu hình (chỉ tính số lượng).',
      'Quên đảo ngược đuôi $a[i+1..n-1]$ khi sinh hoán vị kế tiếp.',
      'Gọi `std::next_permutation` trong C++ khi mảng ban đầu chưa sắp xếp tăng dần → bỏ sót các cấu hình nhỏ hơn.',
    ],
    exercises: [
      {
        id: 'disc-07-q1',
        difficulty: 'easy',
        title: 'Hoán vị kế tiếp theo từ điển',
        prompt: 'Hoán vị kế tiếp ngay sau `[1, 3, 2]` theo thứ tự từ điển là:',
        hint: '$i = 0$ ($1 < 3$), đổi $1$ với $2$, đảo `[3, 1]` thành `[1, 3]`.',
        solutionMarkdown: '**Đáp án đúng:** `[2, 1, 3]`.',
        mcqExercise: {
          options: ['`[2, 1, 3]`', '`[2, 3, 1]`', '`[3, 1, 2]`', '`[1, 2, 3]`'],
          correctIndex: 0,
          optionExplanations: [
            'Đúng: `[1,2,3] → [1,3,2] → [2,1,3]`.',
            'Sai: nhảy qua `[2,1,3]`.',
            'Sai: `[3,1,2]` đứng sau `[2,3,1]`.',
            'Sai: `[1,2,3]` là cấu hình đầu.',
          ],
          takeaway: 'Sau khi đổi $a[i], a[j]$ phải đảo ngược đuôi để nhỏ nhất có thể.',
        },
      },
      {
        id: 'disc-07-q2',
        difficulty: 'medium',
        title: 'Tổ hợp kế tiếp của C(5, 3)',
        prompt: 'Với $n = 5, k = 3$, tổ hợp kế tiếp ngay sau `[1, 3, 5]` là:',
        hint: 'Phần tử cuối đạt max $5$; tăng phần tử giữa $3 \\to 4$, đặt cuối $= 4+1$.',
        solutionMarkdown: '**Đáp án đúng:** `[1, 4, 5]`.',
        mcqExercise: {
          options: ['`[2, 3, 4]`', '`[1, 4, 5]`', '`[1, 5, 4]`', '`[1, 4, 6]`'],
          correctIndex: 1,
          optionExplanations: [
            'Sai: chưa tăng hết nhánh bắt đầu bằng $1$.',
            'Đúng: $a[2] = 3 < 5 - 3 + 2 = 4$, tăng lên $4$, đặt $a[3] = 5$.',
            'Sai: không tăng dần.',
            'Sai: vượt quá $n = 5$.',
          ],
          takeaway: 'Giới hạn tối đa của phần tử thứ $i$ (1-based) là $n - k + i$.',
        },
      },
      {
        id: 'disc-07-q3',
        difficulty: 'easy',
        title: 'Hàm chuẩn STL C++17',
        prompt: 'Hàm nào trong `<algorithm>` hỗ trợ sinh hoán vị kế tiếp tại chỗ theo thứ tự từ điển?',
        hint: 'Khởi tạo mảng đã sắp xếp tăng dần trước khi gọi vòng lặp.',
        solutionMarkdown: '**Đáp án đúng:** `std::next_permutation`.',
        mcqExercise: {
          options: ['`std::sort`', '`std::reverse`', '`std::next_permutation`', '`std::unique`'],
          correctIndex: 2,
          optionExplanations: [
            'Sai: chỉ sắp xếp.',
            'Sai: chỉ đảo mảng.',
            'Đúng: có sẵn trong `<algorithm>` của C++17.',
            'Sai: chỉ lọc trùng liên tiếp.',
          ],
          takeaway: 'Dùng `do { ... } while (next_permutation(...))` từ mảng tăng dần.',
        },
      },
      {
        id: 'disc-07-q4',
        difficulty: 'easy',
        title: 'Cấu hình cuối của hoán vị',
        prompt: 'Hoán vị `[4, 3, 2, 1]` của $1..4$ là cấu hình:',
        hint: 'Dãy giảm hoàn toàn nên không còn chỉ số $i$ nào thỏa $a[i] < a[i+1]$.',
        solutionMarkdown: '**Đáp án đúng:** Cuối cùng (không có hoán vị kế tiếp lớn hơn).',
        mcqExercise: {
          options: ['Đầu tiên', 'Ở giữa', 'Lỗi dữ liệu', 'Cuối cùng'],
          correctIndex: 3,
          optionExplanations: [
            'Sai: đầu tiên là `[1, 2, 3, 4]`.',
            'Sai: dãy giảm nghiêm ngặt.',
            'Sai: hoàn toàn hợp lệ.',
            'Đúng: dãy giảm hoàn toàn là cấu hình lớn nhất.',
          ],
          takeaway: 'Điểm dừng sinh hoán vị: toàn bộ dãy giảm dần.',
        },
      },
    ],
  },
  {
    id: 'disc-08-dirichlet-pigeonhole',
    trackId: 'discrete',
    order: 8,
    chapterId: 'disc-c02',
    chapterTitle: 'C2 · Tập hợp & Phép đếm',
    chapterLabel: 'C02 · Tập hợp & Đếm',
    chapterAccent: 'indigo',
    difficulty: 'Trung bình',
    title: 'Bài 08: Nguyên lý Dirichlet cơ bản & tổng quát (3.3.6) [Trọng tâm Câu 2.3 K26]',
    summary:
      'Chính khóa trọng tâm Câu 2.3 Đề mẫu K26 (1,0đ): xác định vật–hộp, tính cận bảo đảm k(m−1)+1 và BẮT BUỘC chứng minh tính tối thiểu (k(m−1) vật chưa đủ) để đạt điểm tối đa.',
    quickSummary:
      'k hộp, muốn CHẮC CHẮN có hộp ≥ m vật ⇒ tối thiểu n = k(m − 1) + 1 vật. Trình bày tự luận luôn đủ 4 ý: Vật/Hộp → Ngưỡng k(m−1) → Chứng minh n đủ → Chỉ ra n−1 chưa đủ!',
    estimatedMinutes: 30,
    theoryMarkdown: `## Bài 08 · Nguyên lý Dirichlet cơ bản & tổng quát (Mục 3.3.6)

> **Mạch kiến thức:** Khép lại Chương 2, **Nguyên lý Dirichlet** kết hợp tư duy đếm (**Bài 06**) với chứng minh phản chứng (**Bài 04**). Đây là dạng bài **1,0 điểm** trong Câu 2.3 Đề mẫu K26! Học xong bài này, ta chuyển sang **Chương 3: Lý thuyết Xác suất (Bài 09–10)** — nơi phép đếm tổ hợp trở thành xác suất.

### 1. Hai phát biểu chuẩn & Hệ quả tìm số tối thiểu
- **Dạng cơ bản:** Xếp $k + 1$ vật vào $k$ hộp ($k \\in \\mathbb{Z}^+$) $\\implies$ có ít nhất $1$ hộp chứa $\\ge 2$ vật.
- **Dạng tổng quát:** Xếp $n$ vật vào $k$ hộp $\\implies$ có ít nhất $1$ hộp chứa ít nhất $\\lceil n/k \\rceil$ vật.
- **Hệ quả tìm $n_{\\min}$ (rất hay ra thi):** Để **chắc chắn** tồn tại ít nhất một hộp chứa từ $m$ vật trở lên ($m \\in \\mathbb{Z}^+$), số vật tối thiểu cần có là:
  $$n_{\\min} = k(m - 1) + 1$$

### 2. Khung trình bày tự luận 4 bước ăn trọn 1,0 điểm
1. **Xác định rõ Vật và Hộp:** nêu cụ thể số hộp $k$ và ngưỡng yêu cầu $m$.
2. **Xét trường hợp xấu nhất (tối đa chưa đạt):** mỗi hộp chứa tối đa $m - 1$ vật $\\Rightarrow$ tổng tối đa $k(m - 1)$ vật.
3. **Chứng minh $n = k(m - 1) + 1$ là ĐỦ:** theo Dirichlet tổng quát, $\\lceil n/k \\rceil = m$ (hoặc phản chứng nếu mọi hộp $\\le m-1$ thì tổng $\\le k(m-1) < n$, vô lý!).
4. **Chứng minh tính TỐI THIỂU ($n - 1$ chưa đủ):** với $k(m - 1)$ vật, chia đều mỗi hộp đúng $m - 1$ vật thì chưa hộp nào đạt $m$.`,
    comparisonTable: {
      title: 'Phân biệt nhanh 2 dạng bài Dirichlet thường gặp',
      headers: ['Câu hỏi trên đề', 'Công thức áp dụng', 'Ví dụ chuẩn'],
      rows: [
        ['Cho sẵn $n$ vật, $k$ hộp → hỏi ít nhất bao nhiêu vật chung hộp?', '$\\lceil n / k \\rceil$ (làm tròn lên)', '$25$ thư, $6$ hộp $\\Rightarrow \\lceil 25/6 \\rceil = 5$'],
        ['Cho $k$ hộp, ngưỡng $m$ → hỏi tối thiểu bao nhiêu vật để chắc chắn?', '$k(m - 1) + 1$ (chứng minh cả 2 chiều!)', '$9$ phòng, $m = 6 \\Rightarrow 9\\cdot 5 + 1 = 46$'],
      ],
    },
    workedExamples: [
      {
        title: 'Ví dụ 1 (Đề mẫu K26 · Câu 2.3 · 1,0đ): 9 phòng thi, chắc chắn có phòng ≥ 6 thí sinh',
        scenario: 'Một kỳ thi bố trí 9 phòng thi. Tìm số thí sinh tối thiểu để chắc chắn có ít nhất một phòng có từ 6 thí sinh trở lên.',
        code: `Bước 1: Coi mỗi thí sinh là 1 "vật", mỗi phòng thi là 1 "hộp" => k = 9 hộp, ngưỡng m = 6.
Bước 2: Áp dụng nguyên lý Dirichlet tổng quát: muốn có hộp ≥ 6 vật,
        số vật tối thiểu là n = k(m - 1) + 1 = 9 × (6 - 1) + 1 = 46 thí sinh.
Bước 3 (Chứng minh 46 đủ): Với n = 46, theo Dirichlet tồn tại phòng có ít nhất
        ⌈46 / 9⌉ = ⌈5,11...⌉ = 6 thí sinh.
Bước 4 (Chứng minh 45 chưa đủ): Nếu chỉ có 45 thí sinh, ta có thể xếp đều mỗi phòng
        đúng 5 thí sinh => không phòng nào có từ 6 thí sinh trở lên.`,
        output: 'Cần tối thiểu 46 thí sinh.',
        explanation:
          'Ghi đủ cả 4 bước (đặc biệt bước 4 chỉ ra 45 chưa đủ) giúp bạn giữ chắc trọn vẹn 1,0 điểm dù barem chi tiết có chấm khắt khe!',
      },
      {
        title: 'Ví dụ 2 (Bài mẫu chuẩn 3.3.6 · 12 tháng, ≥ 5 sinh viên cùng tháng)',
        scenario: 'Cần ít nhất bao nhiêu sinh viên để chắc chắn có ít nhất 5 người sinh cùng tháng (bất kể năm sinh)?',
        code: `Bước 1 (0,25đ): Vật = sinh viên; Hộp = 12 tháng trong năm (k = 12, m = 5).
Bước 2 (0,25đ): Nếu mỗi tháng có tối đa 4 người => tổng tối đa 12 × 4 = 48.
Bước 3 (0,25đ): Với 49 người, không thể xếp mỗi tháng ≤ 4 người
                => chắc chắn có ít nhất 1 tháng chứa ≥ 5 người.
Bước 4 (0,25đ): Với 48 người, chia đều mỗi tháng đúng 4 người
                => KHÔNG có tháng nào đạt 5 người (48 chưa đủ).`,
        output: 'Số sinh viên tối thiểu là 49.',
        explanation: 'Phân biệt thật rõ "có thể xảy ra" (chỉ cần 5 người may mắn) với "chắc chắn xảy ra" (phải 49 người).',
      },
    ],
    commonPitfalls: [
      'Chỉ chứng minh $n$ đủ mà quên chỉ ra cách chia đều $n - 1$ vật chưa đủ (mất 0,25đ tính tối thiểu!).',
      'Nhầm công thức $k(m-1)+1$ thành $k\\cdot m + 1$ (ra nhầm $55$ thay vì $46$, hoặc $61$ thay vì $49$).',
      'Đảo ngược vai trò Vật và Hộp khiến chia nhầm $k/n$.',
    ],
    exercises: [
      {
        id: 'disc-08-q1',
        difficulty: 'easy',
        title: 'Bài mẫu Dirichlet 48 vs 49 (RR07)',
        prompt: 'Cần ít nhất bao nhiêu sinh viên để **chắc chắn** có $\\ge 5$ người sinh cùng tháng (trong $12$ tháng)?',
        hint: '$12 \\times (5 - 1) + 1$.',
        solutionMarkdown: '**Đáp án đúng:** $49$ sinh viên.',
        mcqExercise: {
          options: ['$49$', '$48$', '$61$', '$5$'],
          correctIndex: 0,
          optionExplanations: [
            'Đúng: $12\\cdot 4 + 1 = 49$; và $48$ chia đều mỗi tháng $4$ người chưa đạt.',
            'Sai: $48$ vẫn chia đều mỗi tháng $4$ người được.',
            'Sai: dùng nhầm $k\\cdot m + 1$.',
            'Sai: $5$ chỉ là trường hợp may mắn "có thể xảy ra".',
          ],
          takeaway: 'Luôn kiểm tra đủ 2 chiều: $49$ đủ & $48$ chưa đủ.',
        },
      },
      {
        id: 'disc-08-q2',
        difficulty: 'easy',
        title: 'Cận trên ⌈n/k⌉',
        prompt: 'Xếp $25$ lá thư vào $6$ hộp thư. Chắc chắn có ít nhất một hộp chứa ít nhất bao nhiêu lá thư?',
        hint: '$\\lceil 25/6 \\rceil$.',
        solutionMarkdown: '**Đáp án đúng:** $5$ lá thư.',
        mcqExercise: {
          options: ['$4$', '$5$', '$6$', '$3$'],
          correctIndex: 1,
          optionExplanations: [
            'Sai: $6\\cdot 4 = 24 < 25$ nên còn dư 1 lá.',
            'Đúng: $\\lceil 25/6 \\rceil = \\lceil 4{,}166... \\rceil = 5$.',
            'Sai: không bắt buộc tới $6$.',
            'Sai: quá nhỏ.',
          ],
          takeaway: 'Hàm trần $\\lceil n/k \\rceil$ luôn làm tròn lên số nguyên tiếp theo.',
        },
      },
      {
        id: 'disc-08-q3',
        difficulty: 'medium',
        title: 'Ý nghĩa bước kiểm tra 48',
        prompt: 'Trong bài mẫu Dirichlet ($12$ tháng, $m = 5$), vì sao phải nêu cách xếp $48$ người mỗi tháng $4$ người?',
        hint: 'Chứng minh tính **tối thiểu** của con số $49$.',
        solutionMarkdown: '**Đáp án đúng:** Để chứng tỏ $48$ chưa đủ, khẳng định $49$ là số nhỏ nhất.',
        mcqExercise: {
          options: [
            'Để tính xác suất',
            'Để đổi hộp thành vật',
            'Để chứng minh $49$ là giá trị nhỏ nhất (48 chưa đủ)',
            'Không bắt buộc trong barem',
          ],
          correctIndex: 2,
          optionExplanations: [
            'Sai: Dirichlet là bài toán tổ hợp tất định, không phải xác suất.',
            'Sai: vai trò vật và hộp giữ nguyên.',
            'Đúng: thiếu bước này thường mất $0{,}25$đ trong barem 1đ.',
            'Sai: có trong barem 4×0,25đ.',
          ],
          takeaway: 'Tìm GTNN = chứng minh $n$ đủ VÀ $n-1$ chưa đủ.',
        },
      },
      {
        id: 'disc-08-q4',
        difficulty: 'medium',
        title: 'Xác định số hộp khi bốc tất',
        prompt: 'Ngăn kéo có tất đỏ, xanh, vàng (mỗi màu nhiều đôi). Cần bốc ít nhất bao nhiêu chiếc tất (không nhìn) để chắc chắn có $1$ đôi cùng màu?',
        hint: 'Có $k = 3$ màu (hộp), cần $m = 2$ chiếc cùng màu.',
        solutionMarkdown: '**Đáp án đúng:** $4$ chiếc ($3(2-1)+1 = 4$).',
        mcqExercise: {
          options: ['$2$', '$3$', '$6$', '$4$'],
          correctIndex: 3,
          optionExplanations: [
            'Sai: có thể bốc 1 đỏ 1 xanh.',
            'Sai: có thể bốc 1 đỏ, 1 xanh, 1 vàng.',
            'Sai: quá nhiều so với tối thiểu.',
            'Đúng: chiếc thứ 4 bắt buộc trùng với 1 trong 3 màu.',
          ],
          takeaway: '$k = 3$ màu, $m = 2 \\Rightarrow 3+1 = 4$.',
        },
      },
    ],
  },

  // ==================== C03 · LÝ THUYẾT XÁC SUẤT (2 BÀI MỚI — 2,5/10đ ĐỀ K26) ====================
  {
    id: 'disc-11-prob-total-bayes',
    trackId: 'discrete',
    order: 9,
    chapterId: 'disc-c03-prob',
    chapterTitle: 'C3 · Xác suất',
    chapterLabel: 'C03 · Xác suất',
    chapterAccent: 'amber',
    difficulty: 'Trung bình',
    title: 'Bài 09: Xác suất cơ bản, Xác suất có điều kiện, Xác suất toàn phần & Định lý Bayes',
    summary:
      'Bổ sung Chương Xác suất theo v1.1 & Câu 3.1 Đề mẫu K26 (1,25đ): định nghĩa cổ điển, xác suất có điều kiện, hệ đầy đủ biến cố, công thức Xác suất toàn phần và Định lý Bayes.',
    quickSummary:
      'Nhận diện nhanh: nhiều nguồn/dây chuyền tạo ra kết quả L ⇒ gọi hệ đầy đủ H₁, H₂... Tính P(L) dùng Toàn phần ∑ P(Hᵢ)·P(L|Hᵢ); biết L đã xảy ra, hỏi ngược từ nguồn Hⱼ dùng Bayes: P(Hⱼ|L) = P(Hⱼ)P(L|Hⱼ) / P(L)!',
    estimatedMinutes: 35,
    theoryMarkdown: `## Bài 09 · Xác suất cơ bản, Xác suất có điều kiện, Toàn phần & Bayes

> **Mạch kiến thức:** Ở Chương 2 (Bài 05–06), bạn đã làm chủ tập hợp và phép đếm tổ hợp. **Chương 3: Lý thuyết Xác suất** gắn xác suất cho các tập con (biến cố) và chiếm hẳn **2,5 / 10 điểm** trong Đề thi mẫu K26! Bài 09 xử lý trọn vẹn **Câu 3.1 (1,25đ)** về Xác suất toàn phần & Bayes, rồi **Bài 10** hoàn thiện **Câu 3.2 (1,25đ)** về Biến ngẫu nhiên rời rạc.

### 1. Xác suất cổ điển & Xác suất có điều kiện
- **Định nghĩa cổ điển (đồng khả năng):** $P(A) = \\dfrac{|A|}{|\\Omega|}$, với $0 \\le P(A) \\le 1$ và $P(\\overline{A}) = 1 - P(A)$.
- **Công thức cộng:** $P(A \\cup B) = P(A) + P(B) - P(A \\cap B)$ (nếu xung khắc $A \\cap B = \\emptyset$ thì $P(A \\cup B) = P(A) + P(B)$).
- **Xác suất có điều kiện** ($P(B) > 0$):
  $$P(A \\mid B) = \\frac{P(A \\cap B)}{P(B)} \\implies P(A \\cap B) = P(B)\\cdot P(A \\mid B)$$
  *(Nếu $A, B$ độc lập thì $P(A \\cap B) = P(A)\\cdot P(B)$.)*

### 2. Công thức Xác suất Toàn phần & Định lý Bayes (Trọng tâm Câu 3.1 K26)
Cho $H_1, H_2, \\dots, H_n$ là **hệ đầy đủ các biến cố** (đôi một xung khắc và $\\sum_{i=1}^n P(H_i) = 1$). Với mọi biến cố $L$:
- **Công thức Xác suất Toàn phần (tính xuôi từ nguyên nhân $\\to$ kết quả $L$):**
  $$P(L) = \\sum_{i=1}^n P(H_i)\\cdot P(L \\mid H_i)$$
- **Định lý Bayes (suy ngược: đã biết $L$ xảy ra, tính xác suất do nguyên nhân $H_j$):**
  $$P(H_j \\mid L) = \\frac{P(H_j)\\cdot P(L \\mid H_j)}{P(L)}$$

### 3. Quy trình trình bày tự luận đạt trọn 1,25đ + Mẹo Casio fx-880BTG PLUS
1. **Gọi tên biến cố rõ ràng** ($H_1, H_2, L$) và ghi đầy đủ xác suất đề cho ($P(H_1), P(H_2), P(L|H_1), P(L|H_2)$) — bước này luôn có **0,25đ** trong barem!
2. Nêu tên công thức ("Áp dụng công thức xác suất toàn phần..." / "Áp dụng định lý Bayes..."), thay số rõ ràng rồi kết luận.
3. **Casio fx-880BTG PLUS:** Gõ nguyên phân số $\\dfrac{0.4 \\times 0.03}{0.024}$, bấm **FORMAT → Decimal** (hoặc \`S⇔D\`) để đối chiếu cả dạng phân số tối giản lẫn số thập phân.`,
    comparisonTable: {
      title: 'Phân biệt nhanh 4 công thức xác suất cốt lõi',
      headers: ['Công thức', 'Câu hỏi nhận dạng trên đề', 'Biểu thức'],
      rows: [
        ['Cổ điển', 'Lấy ngẫu nhiên $k$ vật từ hộp $n$ vật', '$P(A) = |A| / |\\Omega|$ (dùng $C_n^k$ Bài 06)'],
        ['Có điều kiện', 'Tính $P(A)$ biết trước $B$ đã xảy ra', '$P(A \\mid B) = P(A \\cap B) / P(B)$'],
        ['Toàn phần', 'Nhiều dây chuyền/lô hàng → hỏi tỷ lệ lỗi chung $P(L)$', '$P(L) = \\sum P(H_i) P(L \\mid H_i)$'],
        ['Định lý Bayes', 'Biết sản phẩm ĐÃ BỊ LỖI → hỏi do dây chuyền nào?', '$P(H_j \\mid L) = P(H_j)P(L\\mid H_j) / P(L)$'],
      ],
    },
    workedExamples: [
      {
        title: 'Ví dụ 1 (Đề mẫu K26 · Câu 3.1 · 1,25đ): Hai dây chuyền chip cảm biến (Toàn phần + Bayes)',
        scenario: 'Dây chuyền I sản xuất 60% sản lượng (tỷ lệ lỗi 2%); Dây chuyền II sản xuất 40% sản lượng (tỷ lệ lỗi 3%). Lấy ngẫu nhiên 1 chip: (a) Tính xác suất chip bị lỗi; (b) Biết chip bị lỗi, tính xác suất do Dây chuyền II sản xuất.',
        code: `Gọi biến cố:
- H₁: "Sản phẩm do Dây chuyền I sản xuất"  => P(H₁) = 0,6 ; P(L | H₁) = 0,02.
- H₂: "Sản phẩm do Dây chuyền II sản xuất" => P(H₂) = 0,4 ; P(L | H₂) = 0,03.
- L : "Sản phẩm lấy được bị lỗi".   (H₁, H₂ lập thành hệ đầy đủ.)   [0,25đ]

(a) Áp dụng công thức xác suất toàn phần:
    P(L) = P(H₁)·P(L | H₁) + P(H₂)·P(L | H₂)
         = 0,6 × 0,02 + 0,4 × 0,03 = 0,012 + 0,012 = 0,024.          [0,50đ]

(b) Áp dụng định lý Bayes:
    P(H₂ | L) = [P(H₂)·P(L | H₂)] / P(L)
              = (0,4 × 0,03) / 0,024 = 0,012 / 0,024 = 0,5.          [0,50đ]`,
        output: 'P(L) = 0,024 (2,4%); P(H₂ | L) = 0,5 (50%).',
        explanation:
          'Nhận xét trực quan: Dây chuyền II chỉ làm 40% tổng sản lượng nhưng tỷ lệ lỗi cao hơn (3% so với 2%), nên đóng góp đúng 0,012 lỗi bằng Dây chuyền I → khi phát hiện lỗi, xác suất thuộc Dây chuyền II tăng từ 40% lên 50%!',
      },
      {
        title: 'Ví dụ 2: Kiểm tra nhanh kết quả Bayes bằng tính chất tổng xác suất hậu nghiệm = 1',
        scenario: 'Với bài toán 3 nhà cung cấp A (50%, lỗi 1%), B (30%, lỗi 2%), C (20%, lỗi 4%), tính P(L) và kiểm chứng tổng 3 xác suất Bayes.',
        code: `P(L) = 0,5·0,01 + 0,3·0,02 + 0,2·0,04 = 0,005 + 0,006 + 0,008 = 0,019.
- P(A | L) = 0,005 / 0,019 = 5/19
- P(B | L) = 0,006 / 0,019 = 6/19
- P(C | L) = 0,008 / 0,019 = 8/19
Kiểm tra: 5/19 + 6/19 + 8/19 = 19/19 = 1 (chính xác tuyệt đối!).`,
        output: 'P(L) = 0,019; tổng P(Hᵢ | L) = 1.',
        explanation:
          'Mẹo tự kiểm tra trong phòng thi: mọi xác suất Bayes phải nằm trong $[0, 1]$ và tổng $\\sum P(H_i \\mid L)$ LUÔN bằng $1$.',
      },
    ],
    commonPitfalls: [
      'Đổi phần trăm sai thập phân (ví dụ viết $2\\% = 0{,}2$ thay vì $0{,}02$ — sai lệch 10 lần!).',
      'Nhầm $P(H_2 \\mid L)$ với $P(L \\mid H_2)$ (viết thẳng $0{,}03$ thay vì dùng công thức Bayes!).',
      'Quên bước gọi tên các biến cố $H_1, H_2, L$ và ghi các xác suất đã cho ở đầu bài (mất ngay 0,25đ barem!).',
      'Không kiểm tra điều kiện tổng $\\sum P(H_i) = 1$ của hệ đầy đủ.',
    ],
    exercises: [
      {
        id: 'disc-11-q1',
        difficulty: 'easy',
        title: 'Xác suất toàn phần (mẫu K26 · 3.1.1)',
        prompt: 'Dây chuyền I sản xuất $60\\%$ sản lượng (lỗi $2\\%$), Dây chuyền II sản xuất $40\\%$ (lỗi $3\\%$). Xác suất lấy ngẫu nhiên $1$ sản phẩm bị lỗi là:',
        hint: '$P(L) = 0{,}6 \\times 0{,}02 + 0{,}4 \\times 0{,}03$.',
        solutionMarkdown: '**Đáp án đúng:** $0{,}024$.',
        mcqExercise: {
          options: ['$0{,}024$', '$0{,}05$', '$0{,}025$', '$0{,}24$'],
          correctIndex: 0,
          optionExplanations: [
            'Đúng: $0{,}012 + 0{,}012 = 0{,}024$.',
            'Sai: cộng thô $2\\% + 3\\%$.',
            'Sai: lấy trung bình cộng $(2\\% + 3\\%)/2$ mà bỏ qua trọng số $60\\% / 40\\%$.',
            'Sai: nhầm $2\\% = 0{,}2$.',
          ],
          takeaway: 'Nhớ đổi đúng $2\\% = 0{,}02$, rồi lấy tổng có trọng số $\\sum P(H_i)P(L|H_i)$.',
        },
      },
      {
        id: 'disc-11-q2',
        difficulty: 'medium',
        title: 'Định lý Bayes (mẫu K26 · 3.1.2)',
        prompt: 'Tiếp tục bài trên ($P(L) = 0{,}024$): biết sản phẩm lấy được **đã bị lỗi**, xác suất sản phẩm đó do Dây chuyền II sản xuất là:',
        hint: '$P(H_2 \\mid L) = \\dfrac{P(H_2)P(L \\mid H_2)}{P(L)}$.',
        solutionMarkdown: '**Đáp án đúng:** $0{,}5$.',
        mcqExercise: {
          options: ['$0{,}4$', '$0{,}5$', '$0{,}03$', '$0{,}012$'],
          correctIndex: 1,
          optionExplanations: [
            'Sai: $0{,}4$ là xác suất tiên nghiệm $P(H_2)$ trước khi biết lỗi.',
            'Đúng: $(0{,}4 \\times 0{,}03) / 0{,}024 = 0{,}012 / 0{,}024 = 0{,}5$.',
            'Sai: $0{,}03$ là $P(L \\mid H_2)$, bị ngược điều kiện!',
            'Sai: $0{,}012$ chỉ là tử số $P(H_2 \\cap L)$, quên chia $P(L)$.',
          ],
          takeaway: 'Bayes = (nhánh cần tìm) / (tổng toàn phần $P(L)$).',
        },
      },
      {
        id: 'disc-11-q3',
        difficulty: 'easy',
        title: 'Xác suất có điều kiện cơ bản',
        prompt: 'Cho $P(B) = 0{,}5$ và $P(A \\cap B) = 0{,}2$. Giá trị $P(A \\mid B)$ bằng:',
        hint: 'Chia $P(A \\cap B)$ cho $P(B)$.',
        solutionMarkdown: '**Đáp án đúng:** $0{,}2 / 0{,}5 = 0{,}4$.',
        mcqExercise: {
          options: ['$0{,}1$', '$0{,}3$', '$0{,}4$', '$0{,}7$'],
          correctIndex: 2,
          optionExplanations: [
            'Sai: nhân nhầm hai xác suất.',
            'Sai: trừ nhầm.',
            'Đúng: $P(A \\mid B) = 0{,}2 / 0{,}5 = 0{,}4$.',
            'Sai: cộng nhầm.',
          ],
          takeaway: 'Điều kiện đứng SAU dấu `|` luôn nằm ở **mẫu số**.',
        },
      },
      {
        id: 'disc-11-q4',
        difficulty: 'medium',
        title: 'Điều kiện hệ đầy đủ biến cố',
        prompt: 'Ba biến cố $H_1, H_2, H_3$ lập thành một **hệ đầy đủ** khi chúng đôi một xung khắc và:',
        hint: 'Một trong 3 biến cố chắc chắn phải xảy ra.',
        solutionMarkdown: '**Đáp án đúng:** $P(H_1) + P(H_2) + P(H_3) = 1$.',
        mcqExercise: {
          options: [
            '$P(H_1) = P(H_2) = P(H_3)$',
            '$P(H_1) \\cdot P(H_2) \\cdot P(H_3) = 1$',
            '$P(H_1) + P(H_2) + P(H_3) \\le 0{,}5$',
            '$P(H_1) + P(H_2) + P(H_3) = 1$',
          ],
          correctIndex: 3,
          optionExplanations: [
            'Sai: các nhánh không cần xác suất bằng nhau (VD $60\\%$ và $40\\%$).',
            'Sai: xác suất không nhân ra $1$.',
            'Sai: chưa phủ kín không gian mẫu.',
            'Đúng: phủ kín $\\Omega$ và đôi một không giao nhau.',
          ],
          takeaway: 'Hệ đầy đủ = không chồng lấn + tổng xác suất đúng bằng $1$.',
        },
      },
    ],
  },
  {
    id: 'disc-12-random-var-expectation',
    trackId: 'discrete',
    order: 10,
    chapterId: 'disc-c03-prob',
    chapterTitle: 'C3 · Xác suất',
    chapterLabel: 'C03 · Xác suất',
    chapterAccent: 'amber',
    difficulty: 'Trung bình',
    title: 'Bài 10: Biến ngẫu nhiên rời rạc, Kỳ vọng E(X), Phương sai V(X) & Độ lệch chuẩn σ(X)',
    summary:
      'Trọng tâm Câu 3.2 Đề mẫu K26 (1,25đ): lập bảng phân bố xác suất rời rạc bằng tổ hợp, tính nhanh E(X), V(X) = E(X²) − [E(X)]², σ(X) = √V(X) và kiểm chứng bằng Casio fx-880BTG PLUS.',
    quickSummary:
      'Lập bảng (xᵢ, pᵢ) xong PHẢI kiểm tra ∑pᵢ = 1! Tính E(X) = ∑xᵢpᵢ, E(X²) = ∑xᵢ²pᵢ, V(X) = E(X²) − [E(X)]² (luôn ≥ 0!) và σ(X) = √V(X).',
    estimatedMinutes: 35,
    theoryMarkdown: `## Bài 10 · Biến ngẫu nhiên rời rạc, Kỳ vọng, Phương sai & Độ lệch chuẩn

> **Mạch kiến thức:** Nối tiếp **Bài 09** và công thức tổ hợp $C_n^k$ (**Bài 06**), **Bài 10** giải quyết trọn vẹn **Câu 3.2 Đề mẫu K26 (1,25đ)**. Theo thống nhất v1.1, ta tập trung 100% vào **biến ngẫu nhiên rời rạc** (không lan man sang phân phối liên tục ngoài phạm vi giáo trình). Sau bài này, ta bước sang **Chương 4: Đồ thị (Bài 11–12)**!

### 1. Bảng phân bố xác suất rời rạc
Biến ngẫu nhiên rời rạc $X$ nhận các giá trị $x_1, x_2, \\dots, x_k$ với xác suất tương ứng $p_i = P(X = x_i)$:
- **Hai điều kiện bắt buộc:** $p_i \\ge 0$ với mọi $i$, và **$\\sum_{i=1}^k p_i = 1$** *(luôn cộng thử lại để tự phát hiện lỗi tính sai ngay tại bàn thi!)*.
- **Bài toán lấy đồng thời $m$ sản phẩm từ hộp có $A$ đạt chuẩn, $B$ bị lỗi:**
  - Số cách lấy tổng: $|\\Omega| = C_{A+B}^m$.
  - Xác suất lấy đúng $x$ sản phẩm lỗi:
    $$P(X = x) = \\frac{C_B^x \\cdot C_A^{m - x}}{C_{A+B}^m}$$

### 2. Ba số đặc trưng cốt lõi
- **Kỳ vọng (Giá trị trung bình):** $\\quad E(X) = \\sum_{i=1}^k x_i p_i$
- **Phương sai (Đo độ phân tán quanh $E(X)$ — luôn $\\ge 0$):**
  $$V(X) = E(X^2) - [E(X)]^2, \\quad \\text{với } E(X^2) = \\sum_{i=1}^k x_i^2 p_i$$
- **Độ lệch chuẩn:** $\\quad \\sigma(X) = \\sqrt{V(X)}$

### 3. Mẹo kiểm tra 10 giây bằng Casio fx-880BTG PLUS
1. Bấm **HOME → Statistics → 1-Variable**.
2. Bật cột tần số: **TOOLS → Frequency → On**.
3. Nhập các giá trị $x_i$ vào cột \`x\`, nhập xác suất $p_i$ vào cột \`Freq\`.
4. Bấm **EXE → 1-Var Results**: đọc ngay **\`x̄\` = $E(X)$**, **\`σ²x\` = $V(X)$**, **\`σx\` = $\\sigma(X)$**! *(Lưu ý đọc đúng \`σ²x\` và \`σx\` tổng thể, KHÔNG lấy \`s²x\` mẫu!)*`,
    comparisonTable: {
      title: 'Tóm tắt 3 số đặc trưng của biến ngẫu nhiên rời rạc & phím đọc Casio',
      headers: ['Đại lượng', 'Công thức tính tay', 'Ký hiệu trên Casio fx-880 (1-Var)', 'Kiểm tra hợp lý'],
      rows: [
        ['Kỳ vọng $E(X)$', '$\\sum x_i p_i$', '`x̄`', 'Luôn nằm giữa $\\min(x_i)$ và $\\max(x_i)$'],
        ['Phương sai $V(X)$', '$\\sum x_i^2 p_i - [E(X)]^2$', '`σ²x` (KHÔNG lấy `s²x`!)', 'LUÔN $\\ge 0$ (nếu ra âm là tính sai!)'],
        ['Độ lệch chuẩn $\\sigma(X)$', '$\\sqrt{V(X)}$', '`σx` (KHÔNG lấy `sx`!)', 'Cùng đơn vị với $X$, luôn $\\ge 0$'],
      ],
    },
    workedExamples: [
      {
        title: 'Ví dụ 1 (Đề mẫu K26 · Câu 3.2 · 1,25đ): Hộp 5 SP (3 đạt, 2 lỗi), lấy đồng thời 2 SP',
        scenario: 'Gọi $X$ là số sản phẩm lỗi trong 2 sản phẩm lấy ra. (a) Lập bảng phân bố xác suất; (b) Tính $E(X)$, $V(X)$ và $\\sigma(X)$.',
        code: `(a) Số phần tử không gian mẫu: |Ω| = C(5, 2) = 10 cặp đồng khả năng.
    Các giá trị có thể của X: X ∈ {0, 1, 2}.                         [0,25đ]
    - P(X = 0) = C(2,0)·C(3,2) / 10 = (1 × 3) / 10 = 0,3
    - P(X = 1) = C(2,1)·C(3,1) / 10 = (2 × 3) / 10 = 0,6
    - P(X = 2) = C(2,2)·C(3,0) / 10 = (1 × 1) / 10 = 0,1
    Kiểm tra: 0,3 + 0,6 + 0,1 = 1 (chuẩn!).
    Bảng phân bố:  X |  0  |  1  |  2
                   P | 0,3 | 0,6 | 0,1                               [0,50đ]

(b) Tính số đặc trưng:
    - E(X)  = 0·(0,3) + 1·(0,6) + 2·(0,1) = 0,8.                     [0,25đ]
    - E(X²) = 0²·(0,3) + 1²·(0,6) + 2²·(0,1) = 0,6 + 0,4 = 1.
    - V(X)  = E(X²) - [E(X)]² = 1 - 0,8² = 1 - 0,64 = 0,36.
    - σ(X)  = √0,36 = 0,6.                                           [0,25đ]`,
        output: 'E(X) = 0,8; V(X) = 0,36; σ(X) = 0,6.',
        explanation:
          'Bấm kiểm tra trên Casio fx-880 (1-Var, cột x: 0, 1, 2; Freq: 0.3, 0.6, 0.1): ra ngay `x̄ = 0.8`, `σ²x = 0.36`, `σx = 0.6` — yên tâm 100%!',
      },
      {
        title: 'Ví dụ 2: Tìm ẩn p còn thiếu trong bảng phân bố rồi tính phương sai',
        scenario: 'Cho bảng phân bố $X \\in \\{-1, 0, 2\\}$ với $P = \\{0{,}2,\\; p,\\; 0{,}5\\}$. Tìm $p$, $E(X)$ và $V(X)$.',
        code: `- Từ điều kiện ∑pᵢ = 1 => 0,2 + p + 0,5 = 1 => p = 0,3.
- E(X)  = (-1)·0,2 + 0·0,3 + 2·0,5 = -0,2 + 1,0 = 0,8.
- E(X²) = (-1)²·0,2 + 0²·0,3 + 2²·0,5 = 0,2 + 2,0 = 2,2.
- V(X)  = 2,2 - 0,8² = 2,2 - 0,64 = 1,56  => σ(X) = √1,56 ≈ 1,249.`,
        output: 'p = 0,3; E(X) = 0,8; V(X) = 1,56.',
        explanation:
          'Chú ý bình phương số âm `(-1)² = +1` khi tính `E(X²)` — rất nhiều bạn quên dấu ngoặc viết `-1² = -1` dẫn tới sai phương sai!',
      },
    ],
    commonPitfalls: [
      'Tính $E(X^2)$ nhưng bình phương nhầm cả xác suất $p_i^2$ (đúng phải là $\\sum x_i^2 \\cdot p_i$, KHÔNG bình phương $p_i$!).',
      'Quên trừ $[E(X)]^2$ khi tính phương sai $V(X)$, hoặc đọc nhầm `s²x` thay vì `σ²x` trên Casio.',
      'Quên kiểm tra tổng xác suất $\\sum p_i = 1$ sau khi lập bảng phân bố.',
      'Quên lấy căn bậc hai khi tính độ lệch chuẩn $\\sigma(X) = \\sqrt{V(X)}$.',
    ],
    exercises: [
      {
        id: 'disc-12-q1',
        difficulty: 'easy',
        title: 'Kỳ vọng E(X) (mẫu K26 · 3.2.2)',
        prompt: 'Biến ngẫu nhiên $X$ có bảng phân bố $X \\in \\{0, 1, 2\\}$ với xác suất tương ứng $0{,}3;\\; 0{,}6;\\; 0{,}1$. Kỳ vọng $E(X)$ bằng:',
        hint: '$0\\cdot 0{,}3 + 1\\cdot 0{,}6 + 2\\cdot 0{,}1$.',
        solutionMarkdown: '**Đáp án đúng:** $0{,}8$.',
        mcqExercise: {
          options: ['$0{,}8$', '$1{,}0$', '$0{,}6$', '$0{,}36$'],
          correctIndex: 0,
          optionExplanations: [
            'Đúng: $0 + 0{,}6 + 0{,}2 = 0{,}8$.',
            'Sai: $1{,}0$ là giá trị của $E(X^2)$, không phải $E(X)$.',
            'Sai: thiếu hạng tử $2 \\times 0{,}1$.',
            'Sai: $0{,}36$ là phương sai $V(X)$.',
          ],
          takeaway: '$E(X) = \\sum x_i p_i$.',
        },
      },
      {
        id: 'disc-12-q2',
        difficulty: 'medium',
        title: 'Phương sai V(X) & Độ lệch chuẩn σ(X)',
        prompt: 'Với cùng bảng phân bố ở câu trên ($E(X) = 0{,}8$, $E(X^2) = 1$), cặp $(V(X),\\; \\sigma(X))$ là:',
        hint: '$V(X) = E(X^2) - [E(X)]^2$, rồi lấy căn ra $\\sigma(X)$.',
        solutionMarkdown: '**Đáp án đúng:** $V(X) = 0{,}36$ và $\\sigma(X) = 0{,}6$.',
        mcqExercise: {
          options: ['$(0{,}2,\\; 0{,}45)$', '$(0{,}36,\\; 0{,}6)$', '$(0{,}6,\\; 0{,}36)$', '$(1{,}0,\\; 1{,}0)$'],
          correctIndex: 1,
          optionExplanations: [
            'Sai: lấy $1 - 0{,}8$ mà quên bình phương $E(X)$!',
            'Đúng: $V(X) = 1 - 0{,}8^2 = 0{,}36$ và $\\sigma(X) = \\sqrt{0{,}36} = 0{,}6$.',
            'Sai: đảo ngược phương sai và độ lệch chuẩn.',
            'Sai: quên trừ $[E(X)]^2$.',
          ],
          takeaway: 'Luôn trừ $[E(X)]^2$ (có bình phương!), rồi căn ra $\\sigma(X)$.',
        },
      },
      {
        id: 'disc-12-q3',
        difficulty: 'easy',
        title: 'Xác suất tổ hợp hộp linh kiện (mẫu K26 · 3.2.1)',
        prompt: 'Hộp có $3$ sản phẩm đạt chuẩn và $2$ sản phẩm lỗi. Lấy ngẫu nhiên đồng thời $2$ sản phẩm. Xác suất lấy được **đúng 1 sản phẩm lỗi** là:',
        hint: '$\\dfrac{C_2^1 \\cdot C_3^1}{C_5^2}$.',
        solutionMarkdown: '**Đáp án đúng:** $\\frac{2 \\times 3}{10} = 0{,}6$.',
        mcqExercise: {
          options: ['$0{,}1$', '$0{,}3$', '$0{,}6$', '$0{,}5$'],
          correctIndex: 2,
          optionExplanations: [
            'Sai: $0{,}1$ là xác suất lấy $2$ lỗi ($X = 2$).',
            'Sai: $0{,}3$ là xác suất lấy $0$ lỗi ($X = 0$).',
            'Đúng: $C_2^1 \\cdot C_3^1 / C_5^2 = 6/10 = 0{,}6$.',
            'Sai: nhầm công thức.',
          ],
          takeaway: 'Tổng $P(X=0) + P(X=1) + P(X=2) = 0{,}3 + 0{,}6 + 0{,}1 = 1$.',
        },
      },
      {
        id: 'disc-12-q4',
        difficulty: 'medium',
        title: 'Đọc kết quả trên Casio fx-880BTG PLUS',
        prompt: 'Khi nhập bảng phân bố $(x_i, p_i)$ vào chế độ `Statistics → 1-Variable` (cột `Freq = p_i`) trên Casio fx-880BTG PLUS, ký hiệu nào tương ứng với **phương sai $V(X)$**?',
        hint: 'Phân biệt tổng thể $\\sigma$ (có tổng tần số = 1) với mẫu $s$.',
        solutionMarkdown: '**Đáp án đúng:** `σ²x`.',
        mcqExercise: {
          options: ['`x̄`', '`s²x`', '`σx`', '`σ²x`'],
          correctIndex: 3,
          optionExplanations: [
            'Sai: `x̄` là kỳ vọng $E(X)$.',
            'Sai: `s²x` là phương sai mẫu (chia $n-1$, sẽ báo lỗi khi $\\sum Freq = 1$!).',
            'Sai: `σx` là độ lệch chuẩn $\\sigma(X)$.',
            'Đúng: `σ²x` chính là phương sai $V(X) = E(X^2) - [E(X)]^2$.',
          ],
          takeaway: 'Trên Casio: `x̄ = E(X)`, `σ²x = V(X)`, `σx = σ(X)`.',
        },
      },
    ],
  },

  // ==================== C04 · CƠ BẢN VỀ ĐỒ THỊ (2 bài: 4.1–4.6) ====================
  {
    id: 'disc-09-graph-basics-representations',
    trackId: 'discrete',
    order: 11,
    chapterId: 'disc-c03',
    chapterTitle: 'C4 · Đồ thị',
    chapterLabel: 'C04 · Đồ thị',
    chapterAccent: 'teal',
    difficulty: 'Cơ bản',
    title: 'Bài 11: Định nghĩa đồ thị, Danh sách kề, Ma trận kề, Bậc đỉnh & Liên thông (4.1–4.3)',
    summary:
      'Trọng tâm Câu 4.1 Đề mẫu K26 (0,75đ): chuyển tập cạnh thành danh sách kề sắp tăng dần, ma trận kề, xác định bậc từng đỉnh và kiểm chứng nhanh bằng Định lý bắt tay ∑deg(v) = 2|E|.',
    quickSummary:
      'Đồ thị vô hướng: mỗi cạnh (u, v) ghi ở CẢ 2 danh sách Adj(u) và Adj(v); luôn sắp tăng dần để chuẩn bị cho DFS/BFS ở Bài 12 và kiểm tra ∑deg(v) = 2|E|!',
    estimatedMinutes: 30,
    theoryMarkdown: `## Bài 11 · Biểu diễn đồ thị, Bậc đỉnh & Liên thông (Mục 4.1–4.3, tr. 82–88)

> **Mạch kiến thức:** Bước sang **Chương 4: Đồ thị** (chiếm **2,5 / 10 điểm** trong Câu 4 Đề mẫu K26), **Bài 11** giúp bạn biểu diễn đồ thị chuẩn xác thành **danh sách kề tăng dần** và **bảng bậc đỉnh**. Làm sai 1 cạnh ở Bài 11 (Câu 4.1) sẽ kéo sai cả **DFS, BFS và kết luận Euler ở Bài 12 (Câu 4.2–4.3)** — vì vậy bước kiểm tra bắt tay $\\sum \\deg(v) = 2|E|$ là "bảo hiểm" bắt buộc!

### 1. Khái niệm cơ bản (4.1)
- Đồ thị $G = (V, E)$ gồm tập đỉnh $V$ và tập cạnh $E$.
- **Đơn đồ thị vô hướng:** không có khuyên $(u, u)$ và giữa 2 đỉnh có tối đa 1 cạnh; cạnh $(u, v)$ đồng nhất với $(v, u)$.

### 2. Bốn cách biểu diễn đồ thị (4.2)
- **Danh sách kề (Trọng tâm Câu 4.1 K26):** với mỗi đỉnh $u$, liệt kê các đỉnh kề $u$ theo **thứ tự tăng dần** (rất tiện duyệt tay DFS/BFS!).
- **Ma trận kề $A$ ($|V|\\times |V|$):** $A[u][v] = 1$ nếu có cạnh $(u, v)$, ngược lại $0$. Với đơn đồ thị vô hướng, $A$ đối xứng qua đường chéo chính và đường chéo chính toàn $0$.
- **Danh sách cạnh** & **Ma trận liên thuộc ($|V|\\times |E|$)**.

### 3. Bậc đỉnh, Định lý bắt tay & Liên thông (4.3)
- Bậc $\\deg(v)$ của đỉnh $v$ (vô hướng) là số cạnh kề với $v$ (= độ dài danh sách kề \`Adj(v)\`).
- **Định lý bắt tay:**
  $$\\sum_{v \\in V} \\deg(v) = 2|E|$$
  Hệ quả: **số đỉnh bậc lẻ luôn là số chẵn** (kiểm tra cực nhanh ở phòng thi!).
- **Liên thông:** giữa mọi cặp đỉnh đều có đường đi nối với nhau.`,
    comparisonTable: {
      title: 'So sánh 4 cách biểu diễn đồ thị phổ biến',
      headers: ['Cách biểu diễn', 'Bộ nhớ', 'Ưu điểm chính', 'Khi nào ưu tiên dùng?'],
      rows: [
        ['**Danh sách kề**', '$O(|V| + |E|)$', 'Gọn nhẹ cho đồ thị thưa, duyệt kề siêu nhanh', 'Câu 4.1 K26, duyệt DFS/BFS tay & code C++'],
        ['Ma trận kề', '$O(|V|^2)$', 'Kiểm tra cạnh $(u, v)$ trong $O(1)$', 'Đồ thị dày, $|V|$ nhỏ'],
        ['Danh sách cạnh', '$O(|E|)$', 'Đọc/lưu trực tiếp theo đề bài', 'Đầu vào đề bài, thuật toán duyệt cạnh'],
        ['Ma trận liên thuộc', '$O(|V|\\cdot |E|)$', 'Biểu diễn được cả đa đồ thị', 'Theo câu hỏi lý thuyết giáo trình'],
      ],
    },
    workedExamples: [
      {
        title: 'Ví dụ 1 (Đề mẫu K26 · Câu 4.1 · 0,75đ): Danh sách kề tăng dần & Bậc đỉnh của G (6 đỉnh, 8 cạnh)',
        scenario: 'Cho $V = \\{1,2,3,4,5,6\\}$ và $E = \\{(1,2),(1,3),(2,4),(2,5),(3,5),(4,5),(4,6),(5,6)\\}$. Lập danh sách kề tăng dần và bảng bậc đỉnh.',
        code: `Danh sách kề (sắp tăng dần):                      Bậc từng đỉnh:
- Adj(1) = {2, 3}               [0,50đ]           - deg(1) = 2
- Adj(2) = {1, 4, 5}                              - deg(2) = 3 (lẻ)
- Adj(3) = {1, 5}                                 - deg(3) = 2
- Adj(4) = {2, 5, 6}                              - deg(4) = 3 (lẻ)
- Adj(5) = {2, 3, 4, 6}                           - deg(5) = 4
- Adj(6) = {4, 5}                                 - deg(6) = 2    [0,25đ]

Kiểm tra Định lý bắt tay:
∑deg(v) = 2 + 3 + 2 + 3 + 4 + 2 = 16 = 2 × 8 = 2|E| (Khớp tuyệt đối!).`,
        output: 'Đủ 6 danh sách kề tăng dần, tổng bậc = 16 = 2|E| (2 đỉnh bậc lẻ: 2 và 4).',
        explanation:
          'Luôn kiểm tra `∑deg(v) == 2|E|` ngay sau khi lập danh sách kề! Nhìn bảng bậc thấy ngay chỉ có đúng 2 đỉnh bậc lẻ (`2` và `4`), chuẩn bị luôn câu trả lời cho Câu 4.3 (đồ thị nửa Euler)!',
      },
      {
        title: 'Ví dụ 2: Kiểm tra dãy bậc có tồn tại đơn đồ thị vô hướng hay không',
        scenario: 'Xét hai dãy bậc: (a) $(3, 3, 3, 2, 2)$ và (b) $(2, 2, 2, 2)$. Dãy nào không thể là dãy bậc của đồ thị vô hướng?',
        code: `- Dãy (a): tổng bậc = 3 + 3 + 3 + 2 + 2 = 13 (số LẺ, có 3 đỉnh bậc lẻ)
  => KHÔNG tồn tại đồ thị vô hướng nào có dãy bậc này (vi phạm định lý bắt tay).
- Dãy (b): tổng bậc = 8 (chẵn) => Tồn tại (chính là chu trình C₄ gồm 4 đỉnh, 4 cạnh).`,
        output: '(a) Không tồn tại; (b) Tồn tại (C₄).',
        explanation: 'Đây là dạng trắc nghiệm/tự luận nhanh kinh điển áp dụng thẳng hệ quả của định lý bắt tay.',
      },
    ],
    commonPitfalls: [
      'Với đồ thị vô hướng, gặp cạnh $(2, 5)$ chỉ ghi $5$ vào `Adj(2)` mà quên ghi $2$ vào `Adj(5)` → sai tổng bậc!',
      'Quên sắp xếp các đỉnh trong từng danh sách kề tăng dần (làm sai thứ tự duyệt DFS/BFS ở Câu 4.2!).',
      'Quên kiểm tra lại tổng $\\sum \\deg(v) = 2|E|$ sau khi đếm bậc.',
    ],
    exercises: [
      {
        id: 'disc-09-q1',
        difficulty: 'easy',
        title: 'Định lý bắt tay',
        prompt: 'Một đơn đồ thị vô hướng có $6$ đỉnh, bậc lần lượt là $2, 2, 3, 3, 4, 2$. Số cạnh $|E|$ bằng:',
        hint: 'Tổng bậc chia $2$.',
        solutionMarkdown: '**Đáp án đúng:** $(2+2+3+3+4+2)/2 = 16/2 = 8$ cạnh.',
        mcqExercise: {
          options: ['$8$', '$16$', '$6$', '$10$'],
          correctIndex: 0,
          optionExplanations: [
            'Đúng: tổng bậc $= 16 = 2|E| \\implies |E| = 8$.',
            'Sai: quên chia $2$.',
            'Sai: đó là số đỉnh $|V|$.',
            'Sai: cộng sai.',
          ],
          takeaway: '$|E| = \\frac{1}{2}\\sum \\deg(v)$.',
        },
      },
      {
        id: 'disc-09-q2',
        difficulty: 'easy',
        title: 'Dãy bậc có tồn tại không?',
        prompt: 'Đơn đồ thị vô hướng nào **KHÔNG** thể tồn tại dựa theo định lý bắt tay?',
        hint: 'Kiểm tra tổng bậc có chẵn không.',
        solutionMarkdown: '**Đáp án đúng:** Dãy bậc $(3, 3, 3, 2, 2)$ có tổng $13$ (lẻ!).',
        mcqExercise: {
          options: ['$(2, 2, 2, 2)$', '$(3, 3, 3, 2, 2)$', '$(3, 3, 2, 2)$', '$(1, 1, 2, 2)$'],
          correctIndex: 1,
          optionExplanations: [
            'Sai: tổng $= 8$ chẵn (chu trình $C_4$).',
            'Đúng: tổng $= 13$ lẻ, vô lý!',
            'Sai: tổng $= 10$ chẵn (vẽ được).',
            'Sai: tổng $= 6$ chẵn (đường đi $P_4$).',
          ],
          takeaway: 'Có **số lẻ đỉnh bậc lẻ** $\\Rightarrow$ không tồn tại!',
        },
      },
      {
        id: 'disc-09-q3',
        difficulty: 'medium',
        title: 'Tính chất ma trận kề vô hướng',
        prompt: 'Ma trận kề của một đơn đồ thị **vô hướng** (không khuyên) luôn thỏa mãn:',
        hint: 'Cạnh $(u, v)$ cũng là $(v, u)$ và không có $(u, u)$.',
        solutionMarkdown: '**Đáp án đúng:** Đối xứng qua đường chéo chính và đường chéo chính toàn $0$.',
        mcqExercise: {
          options: [
            'Chỉ có $1$ trên đường chéo chính',
            'Không đối xứng',
            'Đối xứng và đường chéo chính toàn $0$',
            'Mọi hàng có tổng bằng $1$',
          ],
          correctIndex: 2,
          optionExplanations: [
            'Sai: đơn đồ thị không có khuyên.',
            'Sai: đó là đồ thị có hướng.',
            'Đúng: $A[u][v] = A[v][u]$ và $A[u][u] = 0$.',
            'Sai: tổng hàng bằng bậc đỉnh.',
          ],
          takeaway: 'Ma trận kề vô hướng đơn giản: đối xứng + chéo 0.',
        },
      },
      {
        id: 'disc-09-q4',
        difficulty: 'medium',
        title: 'Độ lớn danh sách kề',
        prompt: 'Đồ thị vô hướng có $|V|$ đỉnh, $|E|$ cạnh thưa ($|E| \\ll |V|^2$). Biểu diễn nào tiết kiệm bộ nhớ nhất?',
        hint: 'So sánh $O(|V|^2)$ với $O(|V| + |E|)$.',
        solutionMarkdown: '**Đáp án đúng:** Danh sách kề ($O(|V| + |E|)$).',
        mcqExercise: {
          options: ['Ma trận kề', 'Ma trận liên thuộc', 'Mảng 3 chiều', 'Danh sách kề'],
          correctIndex: 3,
          optionExplanations: [
            'Sai: tốn $O(|V|^2)$.',
            'Sai: tốn $O(|V|\\cdot |E|)$.',
            'Sai: không dùng cho đồ thị.',
            'Đúng: danh sách kề chỉ lưu $2|E|$ mục.',
          ],
          takeaway: 'Đồ thị thưa → danh sách kề (`vector<vector<int>>`).',
        },
      },
    ],
  },
  {
    id: 'disc-10-dfs-bfs-euler-hamilton-dijkstra',
    trackId: 'discrete',
    order: 12,
    chapterId: 'disc-c03',
    chapterTitle: 'C4 · Đồ thị',
    chapterLabel: 'C04 · Đồ thị',
    chapterAccent: 'teal',
    difficulty: 'Nâng cao',
    title: 'Bài 12: Duyệt DFS/BFS, Đồ thị Euler/Nửa Euler, Hamilton & Dijkstra (4.4–4.6)',
    summary:
      'Trọng tâm Câu 4.2 & 4.3 Đề mẫu K26 (1,75đ): duyệt DFS/BFS theo quy ước đỉnh nhỏ hơn, phân biệt Euler/Nửa Euler (0 vs 2 đỉnh bậc lẻ), Hamilton (RR10) và Dijkstra (RR09).',
    quickSummary:
      'DFS đi sâu rồi quay lui; BFS đi hết từng tầng (đánh dấu ngay khi đưa vào hàng đợi!). Đồ thị liên thông vô hướng: 0 đỉnh bậc lẻ ⇒ Euler (có chu trình); đúng 2 đỉnh bậc lẻ ⇒ Nửa Euler (đường đi nối 2 đỉnh bậc lẻ đó)!',
    estimatedMinutes: 40,
    theoryMarkdown: `## Bài 12 · Duyệt DFS/BFS, Euler/Hamilton & Dijkstra (Mục 4.4–4.6, tr. 95–111)

> **Mạch kiến thức:** Đây là **bài khép lại trọn vẹn 4 chương Toán rời rạc**, dùng thẳng **Danh sách kề tăng dần & Bảng bậc đỉnh từ Bài 11** để giải **Câu 4.2 (1,0đ)** và **Câu 4.3 (0,75đ)** của Đề mẫu K26! *(Lưu ý v1.1: Hamilton & Dijkstra giữ gọn trong kho học theo giáo trình, trọng tâm đề K26 nằm ở DFS, BFS và Euler/Nửa Euler.)*

### 1. Duyệt DFS vs BFS (Mục 4.4 · Quy ước chọn đỉnh chỉ số nhỏ hơn)
- **DFS (Đi sâu — Đệ quy / Ngăn xếp):** Từ đỉnh hiện tại $u$, chọn đỉnh kề **chưa thăm có chỉ số nhỏ nhất**, đi sâu tới khi không còn kề chưa thăm thì quay lui.
- **BFS (Theo chiều rộng — Hàng đợi Queue):** Đưa đỉnh đầu vào hàng đợi và **đánh dấu đã thăm NGAY KHI ĐƯA VÀO QUEUE**; lấy từng đỉnh ra và đẩy toàn bộ kề chưa thăm theo thứ tự tăng dần.
- *(RR08 trên đồ thị $AB, AC, BD, CD$ từ $A$):* BFS hợp lệ là **\`ABCD\`** hoặc **\`ACBD\`**; còn DFS hợp lệ là **\`ABDC\`** hoặc **\`ACDB\`**!

### 2. Đồ thị Euler, Nửa Euler & Hamilton (Mục 4.5)
Xét đồ thị vô hướng **liên thông** (bỏ đỉnh cô lập bậc $0$):
- **Đồ thị Euler (có chu trình Euler đi qua mọi CẠNH đúng 1 lần rồi về điểm đầu):** **mọi đỉnh đều bậc chẵn** (0 đỉnh bậc lẻ).
- **Đồ thị nửa Euler (có đường đi Euler đi qua mọi CẠNH đúng 1 lần, không khép vòng):** có **đúng 2 đỉnh bậc lẻ** — đường đi Euler **bắt buộc bắt đầu tại 1 đỉnh bậc lẻ và kết thúc tại đỉnh bậc lẻ còn lại**!
- **Hamilton (xét ĐỈNH — RR10):** Đồ thị nơ (2 tam giác chung 1 đỉnh khớp $c$, bậc $4,2,2,2,2$) **CÓ chu trình Euler**, **KHÔNG có chu trình Hamilton**, nhưng **CÓ đường đi Hamilton**.

### 3. Đường đi ngắn nhất — Dijkstra (Mục 4.6 · RR09)
- Điều kiện bắt buộc: **mọi trọng số cạnh $w \\ge 0$**. Có cạnh âm phải **cảnh báo và dừng**.
- Nếu nhiều đường đạt cùng tổng chi phí nhỏ nhất (VD $AB=1, AC=1, BD=2, CD=2$: \`ABD\` và \`ACD\` cùng $= 3$), mọi đường tối ưu đều hợp lệ.`,
    comparisonTable: {
      title: 'Phân biệt nhanh DFS vs BFS và Euler vs Hamilton',
      headers: ['Cặp khái niệm', 'Đặc trưng cốt lõi', 'Cấu trúc / Điều kiện kiểm tra'],
      rows: [
        ['**DFS** (Chiều sâu)', 'Đi sâu hết nhánh rồi quay lui', 'Đệ quy / Stack; trên Câu 4 K26: `1→2→4→5→3→6`'],
        ['**BFS** (Chiều rộng)', 'Loang hết từng lớp kề gần nhất', 'Queue (đánh dấu khi push); trên Câu 4 K26: `1→2→3→4→5→6`'],
        ['**Euler / Nửa Euler**', 'Đi qua **MỌI CẠNH** đúng 1 lần', 'Liên thông + `0` đỉnh lẻ (Euler) hoặc `2` đỉnh lẻ (Nửa Euler)'],
        ['**Hamilton**', 'Đi qua **MỌI ĐỈNH** đúng 1 lần', 'Xét đỉnh khớp / định lý Dirac; phân biệt chu trình vs đường đi'],
      ],
    },
    workedExamples: [
      {
        title: 'Ví dụ 1 (Đề mẫu K26 · Câu 4.2 · 1,0đ): Duyệt DFS & BFS từ đỉnh 1 (ưu tiên đỉnh nhỏ hơn)',
        scenario: 'Với đồ thị 6 đỉnh từ Bài 11: Adj(1)={2,3}, Adj(2)={1,4,5}, Adj(3)={1,5}, Adj(4)={2,5,6}, Adj(5)={2,3,4,6}, Adj(6)={4,5}.',
        code: `1) Duyệt DFS từ đỉnh 1 (ưu tiên đỉnh nhỏ hơn):
   - Thăm 1 -> kề nhỏ nhất là 2
   - Thăm 2 -> kề chưa thăm nhỏ nhất là 4
   - Thăm 4 -> kề chưa thăm nhỏ nhất là 5
   - Thăm 5 -> kề chưa thăm nhỏ nhất là 3 (thăm 3 -> hết kề chưa thăm, quay lui về 5)
   - Từ 5   -> kề chưa thăm còn lại là 6 -> Thăm 6.
   => Thứ tự DFS: 1 → 2 → 4 → 5 → 3 → 6.                       [0,50đ]

2) Duyệt BFS từ đỉnh 1 (Queue, đánh dấu ngay khi push):
   - Queue=[1], thăm 1 -> đẩy kề 2, 3  => Queue=[2, 3]
   - Lấy 2 -> đẩy kề chưa thăm 4, 5    => Queue=[3, 4, 5]
   - Lấy 3 -> mọi kề (1, 5) đã đánh dấu
   - Lấy 4 -> đẩy kề chưa thăm 6       => Queue=[5, 6]
   - Lấy 5, lấy 6 -> hoàn tất!
   => Thứ tự BFS: 1 → 2 → 3 → 4 → 5 → 6.                       [0,50đ]`,
        output: 'DFS: 1, 2, 4, 5, 3, 6  |  BFS: 1, 2, 3, 4, 5, 6.',
        explanation:
          'Bí quyết không nhầm DFS ở đỉnh 5: danh sách kề `Adj(5) = {2, 3, 4, 6}` có `3 < 6` nên DFS phải rẽ vào `3` TRƯỚC khi qua `6`!',
      },
      {
        title: 'Ví dụ 2 (Đề mẫu K26 · Câu 4.3 · 0,75đ): Kết luận Nửa Euler & Chỉ ra đường đi Euler',
        scenario: 'Dựa vào bảng bậc của đồ thị 6 đỉnh, kết luận đồ thị là Euler hay nửa Euler và nêu 1 đường đi Euler hợp lệ (đủ 8 cạnh).',
        code: `- Đồ thị G liên thông và có đúng 2 đỉnh bậc lẻ là đỉnh 2 (bậc 3) và đỉnh 4 (bậc 3);
  các đỉnh còn lại (1, 3, 5, 6) đều có bậc chẵn.                        [0,25đ]
- Do đó, G là ĐỒ THỊ NỬA EULER (có đường đi Euler, KHÔNG có chu trình Euler). [0,25đ]
- Đường đi Euler (bắt đầu từ đỉnh lẻ 2, kết thúc ở đỉnh lẻ 4, đủ 8 cạnh):
  2 → 1 → 3 → 5 → 2 → 4 → 6 → 5 → 4.                                    [0,25đ]

Tự kiểm tra số cạnh: (2,1), (1,3), (3,5), (5,2), (2,4), (4,6), (6,5), (5,4)
=> Đủ 8/8 cạnh, không lặp cạnh nào!`,
        output: 'Đồ thị nửa Euler; đường đi Euler: 2-1-3-5-2-4-6-5-4.',
        explanation:
          'Mọi đường đi bắt đầu ở 2 (hoặc 4), kết thúc ở 4 (hoặc 2) đi qua đúng 8 cạnh mỗi cạnh 1 lần đều được chấm trọn điểm!',
      },
    ],
    commonPitfalls: [
      'Gộp nhầm thứ tự BFS (`ABCD`) làm đáp án đúng của DFS (`ABDC`/`ACDB`), hoặc quên quy ước chọn đỉnh chỉ số nhỏ hơn.',
      'Viết đường đi Euler nhưng quên đếm lại xem đã đi đủ $|E|$ cạnh (8 cạnh) và không lặp cạnh nào chưa!',
      'Nói "đồ thị nơ không có Hamilton" mà không phân biệt **chu trình** (không) vs **đường đi** (có!).',
      'Vẫn chạy Dijkstra khi xuất hiện cạnh có trọng số âm.',
    ],
    exercises: [
      {
        id: 'disc-10-q1',
        difficulty: 'medium',
        title: 'Phân biệt thứ tự BFS vs DFS (RR08)',
        prompt: 'Trên đồ thị vô hướng cạnh $AB, AC, BD, CD$ xuất phát từ $A$, cặp thứ tự nào là **BFS hợp lệ**?',
        hint: 'BFS đi hết hàng xóm tầng 1 ($B, C$) rồi mới sang tầng 2 ($D$).',
        solutionMarkdown: '**Đáp án đúng:** `ABCD` và `ACBD` (còn `ABDC`, `ACDB` là của **DFS**).',
        mcqExercise: {
          options: ['`ABCD` và `ACBD`', '`ABDC` và `ACDB`', '`ABCD` và `ABDC`', '`ADBC` và `ACBD`'],
          correctIndex: 0,
          optionExplanations: [
            'Đúng: cả $B$ và $C$ ở tầng 1 nên được thăm trước $D$ (tầng 2).',
            'Sai: đó là thứ tự **DFS** (đi sâu xuống $D$ trước).',
            'Sai: trộn BFS với DFS.',
            'Sai: từ $A$ không có cạnh nối trực tiếp tới $D$.',
          ],
          takeaway: 'BFS: theo tầng (queue). DFS: đi sâu rồi quay lui (stack).',
        },
      },
      {
        id: 'disc-10-q2',
        difficulty: 'medium',
        title: 'Đồ thị nơ: Euler vs Hamilton (RR10)',
        prompt: 'Đồ thị vô hướng gồm **2 tam giác chung đúng 1 đỉnh $c$** thỏa mãn mệnh đề nào?',
        hint: 'Mọi đỉnh có bậc chẵn ($4,2,2,2,2$), nhưng $c$ là đỉnh khớp.',
        solutionMarkdown: '**Đáp án đúng:** Có chu trình Euler, KHÔNG có chu trình Hamilton (nhưng CÓ đường đi Hamilton).',
        mcqExercise: {
          options: [
            'Có cả chu trình Euler và chu trình Hamilton',
            'Có chu trình Euler, KHÔNG có chu trình Hamilton (có đường đi Hamilton)',
            'Không có chu trình Euler, có chu trình Hamilton',
            'Không có đường đi Hamilton lẫn chu trình Euler',
          ],
          correctIndex: 1,
          optionExplanations: [
            'Sai: quay về đỉnh xuất phát phải đi qua đỉnh khớp $c$ 2 lần nên không có chu trình Hamilton.',
            'Đúng: kiểm tra chính xác cả 3 tính chất (RR10).',
            'Sai: liên thông và mọi bậc chẵn nên có chu trình Euler.',
            'Sai: vẫn đi qua đủ 5 đỉnh dạng $u_1\\to u_2\\to c\\to v_1\\to v_2$.',
          ],
          takeaway: 'Phân biệt kỹ **chu trình** Hamilton và **đường đi** Hamilton!',
        },
      },
      {
        id: 'disc-10-q3',
        difficulty: 'easy',
        title: 'Điều kiện áp dụng Dijkstra (RR09)',
        prompt: 'Khi phát hiện đồ thị có **cạnh trọng số âm**, ta nên xử lý thế nào với thuật toán Dijkstra?',
        hint: 'Dijkstra dựa trên giả định cộng thêm cạnh không bao giờ làm đường ngắn đi.',
        solutionMarkdown: '**Đáp án đúng:** Cảnh báo không áp dụng được Dijkstra và dừng.',
        mcqExercise: {
          options: [
            'Chạy bình thường',
            'Đổi dấu mọi cạnh thành dương',
            'Cảnh báo và dừng (không áp dụng Dijkstra)',
            'Bỏ qua cạnh âm',
          ],
          correctIndex: 2,
          optionExplanations: [
            'Sai: cho kết quả sai ngay cả khi không có chu trình âm.',
            'Sai: làm thay đổi hoàn toàn bài toán.',
            'Đúng: dùng Bellman–Ford (mở rộng) khi có cạnh âm.',
            'Sai: làm mất đường đi hợp lệ.',
          ],
          takeaway: 'Dijkstra $\\iff$ mọi trọng số $w \\ge 0$.',
        },
      },
      {
        id: 'disc-10-q4',
        difficulty: 'hard',
        title: 'Đồng chi phí tối ưu trong Dijkstra (RR09)',
        prompt: 'Với các cạnh $AB=1, AC=1, BD=2, CD=2$, các đường đi ngắn nhất từ $A$ đến $D$ là:',
        hint: 'So sánh tổng trọng số $A\\to B\\to D$ và $A\\to C\\to D$.',
        solutionMarkdown: '**Đáp án đúng:** Cả `ABD` và `ACD` đều tối ưu với tổng chi phí bằng $3$.',
        mcqExercise: {
          options: [
            'Chỉ duy nhất `ABD`',
            'Chỉ duy nhất `ACD`',
            'Chi phí tối ưu bằng $4$',
            'Cả `ABD` và `ACD` (đều có tổng chi phí $3$)',
          ],
          correctIndex: 3,
          optionExplanations: [
            'Sai: bỏ sót đường đồng chi phí `ACD`.',
            'Sai: bỏ sót đường đồng chi phí `ABD`.',
            'Sai: $1 + 2 = 3$.',
            'Đúng: chấm theo thuộc tính tối ưu chấp nhận mọi đường đạt chi phí $3$.',
          ],
          takeaway: 'Đường ngắn nhất không nhất thiết duy nhất!',
        },
      },
    ],
  },
];

const DISCRETE_R49_MAP = {
  ...DISCRETE_R49_PART_A,
  ...DISCRETE_R49_PART_B,
};

export const DISCRETE_CURRICULUM_LESSONS: CurriculumLesson[] = DISCRETE_BASE_LESSONS.map(
  (lesson) => {
    const ext = DISCRETE_R49_MAP[lesson.id];
    if (!ext) return lesson;
    return {
      ...lesson,
      theoryMarkdown: `${lesson.theoryMarkdown}\n\n${ext.theoryExtraMarkdown}`,
      mindmapNodes: ext.mindmapNodes,
      workedExamples: [...(lesson.workedExamples || []), ...ext.extraWorkedExamples],
      commonPitfalls: ext.extraPitfalls
        ? [...(lesson.commonPitfalls || []), ...ext.extraPitfalls]
        : lesson.commonPitfalls,
      exercises: [...lesson.exercises, ...ext.extraExercises],
    };
  }
);

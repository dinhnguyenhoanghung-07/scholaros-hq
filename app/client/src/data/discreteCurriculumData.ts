import type { CurriculumLesson } from './curriculumData';

/**
 * MATH201 — Toán Rời Rạc (3 chương C01–C03, 16 mục lớn theo ScholarOS-ToanRoiRac-v1.0.md
 * + phản biện độc lập P0/P1/P2 của Gemini Neon Cao).
 *
 * Quy ước phạm vi:
 * - Tự học (isSelfStudy: true — KHÔNG tính vào mẫu số tiến độ chính khóa): 3.1–3.2, 3.3.5.
 * - Chính khóa: C01 (2.1–2.7), C02 (3.3.1–3.3.4, 3.3.6 Dirichlet), C03 (4.1–4.6 phạm vi luyện dự kiến).
 * - Đáp án 40 câu MCQ cân bằng hoàn hảo: [10, 10, 10, 10].
 */
export const DISCRETE_CURRICULUM_LESSONS: CurriculumLesson[] = [
  // ==================== C01 · CƠ SỞ LOGIC (7 mục: 2.1–2.7) ====================
  {
    id: 'disc-01-propositions-connectives',
    trackId: 'discrete',
    order: 1,
    chapterId: 'disc-c01',
    chapterTitle: 'C01 · Cơ sở logic (Chương 2, tr. 22–41)',
    chapterLabel: 'C01 · Cơ sở logic',
    chapterAccent: 'violet',
    difficulty: 'Cơ bản',
    title: '2.1–2.4 · Mệnh đề, Phép toán logic, Dạng mệnh đề & Tương đương',
    summary:
      'Phủ C01 mục 2.1–2.4 (tr. 22–26): nhận diện mệnh đề, 6 phép toán (¬, ∧, ∨, ⊕, →, ↔), hằng đúng/hằng sai và kiểm tra tương đương bằng bảng chân trị.',
    quickSummary:
      'p → q CHỈ SAI khi p = 1, q = 0. Kiểm tra tương đương: lập đủ 2^n dòng; nếu khác chỉ 1 dòng là đủ phản ví dụ bác bỏ!',
    estimatedMinutes: 30,
    theoryMarkdown: `## Phạm vi C01 · Mục 2.1–2.4 (Chương 2, tr. 22–26)

### 2.1. Mệnh đề
- Là câu khẳng định có giá trị chân lý xác định: **đúng (1 / T)** hoặc **sai (0 / F)**, không thể vừa đúng vừa sai.
- Câu hỏi, mệnh lệnh, cảm thán, hoặc câu chứa biến tự do (chưa gán giá trị như "$x + 1 = 3$") **không phải** mệnh đề.

### 2.2. Sáu phép toán logic cơ bản
| Ký hiệu | Tên | Khi nào đúng (1)? |
|---|---|---|
| $\\neg p$ | Phủ định | Khi $p = 0$ |
| $p \\land q$ | Hội (và) | Khi **cả hai** đều bằng $1$ |
| $p \\lor q$ | Tuyển (hoặc) | Khi **ít nhất một** bằng $1$ |
| $p \\oplus q$ | Tuyển loại (XOR) | Khi $p \\neq q$ |
| $p \\to q$ | Kéo theo | **Chỉ sai khi $p = 1, q = 0$** |
| $p \\leftrightarrow q$ | Hai chiều | Khi $p = q$ |

### 2.3–2.4. Dạng mệnh đề & Tương đương logic
- Thứ tự ưu tiên toán tử: **$\\neg > \\land > \\oplus > \\lor > \\to > \\leftrightarrow$** (nên dùng ngoặc rõ ràng khi trình bày tự luận).
- **Hằng đúng (Tautology):** đúng với mọi phép gán · **Hằng sai (Contradiction):** sai với mọi phép gán.
- Hai công thức $E \\equiv F$ khi hai cột chân trị trùng nhau hoàn toàn trên mọi dòng; nếu khác, chỉ cần nêu **1 dòng phản ví dụ**.`,
    commonPitfalls: [
      'Nhầm $p \\to q$ sai khi $p = 0$: thực tế $0 \\to 0$ và $0 \\to 1$ đều bằng $1$!',
      'Nhầm $p \\to q$ tương đương với đảo $q \\to p$ (đúng phải là phản đảo $\\neg q \\to \\neg p$).',
      'Thiếu dòng trong bảng chân trị ($n$ biến phải có đúng $2^n$ dòng).',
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
    chapterTitle: 'C01 · Cơ sở logic (Chương 2, tr. 22–41)',
    chapterLabel: 'C01 · Cơ sở logic',
    chapterAccent: 'violet',
    difficulty: 'Trung bình',
    title: '2.5 (2.5.1–2.5.13) · 13 Luật tương đương logic theo thứ tự giáo trình',
    summary:
      'Đủ 13 luật tương đương (2.5.1–2.5.13, tr. 31–32): lũy đẳng, giao hoán, kết hợp, phân phối, kéo theo, phủ định kép, De Morgan, phản đảo, tương đương, trung hòa, bù, thống trị, hấp thụ.',
    quickSummary:
      'Khi biến đổi tương đương tự luận: mỗi dòng ghi rõ TÊN LUẬT áp dụng (đặc biệt kéo theo, De Morgan, phân phối, hấp thụ).',
    estimatedMinutes: 35,
    theoryMarkdown: `## Phạm vi C01 · Mục 2.5 (13 luật theo thứ tự sách, tr. 31–32)

| STT | Tên luật | Dạng tiêu biểu |
|---|---|---|
| 2.5.1 | Lũy đẳng | $p \\land p \\equiv p;\\; p \\lor p \\equiv p$ |
| 2.5.2 | Giao hoán | $p \\land q \\equiv q \\land p;\\; p \\lor q \\equiv q \\lor p$ |
| 2.5.3 | Kết hợp | $(p \\land q) \\land r \\equiv p \\land (q \\land r)$ |
| 2.5.4 | Phân phối | $p \\land (q \\lor r) \\equiv (p \\land q) \\lor (p \\land r)$ |
| 2.5.5 | Kéo theo | $p \\to q \\equiv \\neg p \\lor q$ |
| 2.5.6 | Phủ định của phủ định | $\\neg(\\neg p) \\equiv p$ |
| 2.5.7 | De Morgan | $\\neg(p \\land q) \\equiv \\neg p \\lor \\neg q;\\; \\neg(p \\lor q) \\equiv \\neg p \\land \\neg q$ |
| 2.5.8 | Phản đảo | $p \\to q \\equiv \\neg q \\to \\neg p$ |
| 2.5.9 | Tương đương | $p \\leftrightarrow q \\equiv (p \\to q) \\land (q \\to p)$ |
| 2.5.10 | Trung hòa | $p \\land 1 \\equiv p;\\; p \\lor 0 \\equiv p$ |
| 2.5.11 | Phần tử bù | $p \\land \\neg p \\equiv 0;\\; p \\lor \\neg p \\equiv 1$ |
| 2.5.12 | Thống trị | $p \\lor 1 \\equiv 1;\\; p \\land 0 \\equiv 0$ |
| 2.5.13 | Hấp thụ | $p \\lor (p \\land q) \\equiv p;\\; p \\land (p \\lor q) \\equiv p$ |

> **Liên kết C++:** Biến \`bool\` trong C++ tuân theo các luật trên (\`!\`, \`&&\`, \`||\`), **khác** với toán tử bit (\`~\`, \`&\`, \`|\`) thao tác từng bit số nguyên.`,
    commonPitfalls: [
      'Phủ định $\\neg(p \\to q)$ nhầm thành $\\neg p \\to \\neg q$ (đúng phải là $p \\land \\neg q$!).',
      'Áp dụng De Morgan nhưng quên đổi $\\land \\leftrightarrow \\lor$.',
      'Ghi tắt nhiều bước mà không nêu tên luật (bị trừ điểm trình bày tự luận).',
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
    chapterTitle: 'C01 · Cơ sở logic (Chương 2, tr. 22–41)',
    chapterLabel: 'C01 · Cơ sở logic',
    chapterAccent: 'violet',
    difficulty: 'Trung bình',
    title: '2.6 (2.6.1–2.6.8) · 8 Quy tắc suy diễn & Bẫy ngụy biện khẳng định hệ quả',
    summary:
      'Ghi rõ số dòng tiền đề và tên quy tắc (Modus Ponens, Modus Tollens, tam đoạn luận, tam đoạn luận rời, cộng, rút gọn, kết hợp, phân giải); bắt bẫy RR04.',
    quickSummary:
      'Nhớ cảnh báo kinh điển: từ (p → q) và q KHÔNG ĐƯỢC suy ra p (phản ví dụ: p = 0, q = 1).',
    estimatedMinutes: 30,
    theoryMarkdown: `## Phạm vi C01 · Mục 2.6 (8 quy tắc suy diễn, tr. 34–37)
1. **2.6.1 Khẳng định (Modus Ponens):** $p \\to q,\\; p \\vdash q$.
2. **2.6.2 Phủ định (Modus Tollens):** $p \\to q,\\; \\neg q \\vdash \\neg p$.
3. **2.6.3 Tam đoạn luận:** $p \\to q,\\; q \\to r \\vdash p \\to r$.
4. **2.6.4 Tam đoạn luận rời:** $p \\lor q,\\; \\neg p \\vdash q$.
5. **2.6.5 Quy tắc cộng:** $p \\vdash p \\lor q$.
6. **2.6.6 Quy tắc rút gọn:** $p \\land q \\vdash p$.
7. **2.6.7 Quy tắc kết hợp:** $p,\\; q \\vdash p \\land q$.
8. **2.6.8 Quy tắc phân giải:** $p \\lor q,\\; \\neg p \\lor r \\vdash q \\lor r$.

### ⚠️ Bẫy ngụy biện hay gặp (RR04)
- **Khẳng định hệ quả (SAI):** từ $p \\to q$ và $q$ **không đủ** suy ra $p$. Phản ví dụ: $p = 0, q = 1$ làm cả hai tiền đề đúng nhưng kết luận $p$ sai!
- **Phủ định tiền đề (SAI):** từ $p \\to q$ và $\\neg p$ **không đủ** suy ra $\\neg q$ (phản ví dụ: $p = 0, q = 1$).`,
    commonPitfalls: [
      'Nhầm khẳng định hệ quả ($p\\to q, q \\vdash p$) với Modus Ponens ($p\\to q, p \\vdash q$).',
      'Trình bày suy diễn mà quên ghi số dòng tiền đề và tên quy tắc.',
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
    chapterTitle: 'C01 · Cơ sở logic (Chương 2, tr. 22–41)',
    chapterLabel: 'C01 · Cơ sở logic',
    chapterAccent: 'violet',
    difficulty: 'Trung bình',
    title: '2.7 (2.7.1–2.7.5) · 5 Phương pháp chứng minh & Quy nạp toán học',
    summary:
      'Phủ 2.7.1–2.7.5 (tr. 39–41): trực tiếp, gián tiếp qua phản đảo, chứng minh rỗng, phản chứng và quy nạp (miền n, cơ sở, giả thiết, bước quy nạp, kết luận).',
    quickSummary:
      'Quy nạp phải đủ 4 phần: bước cơ sở → giả thiết quy nạp → chứng minh cho k+1 → kết luận. Thử vài giá trị KHÔNG phải chứng minh!',
    estimatedMinutes: 30,
    theoryMarkdown: `## Phạm vi C01 · Mục 2.7 (5 phương pháp chứng minh, tr. 39–41)
1. **2.7.1 Chứng minh trực tiếp:** giả sử $p$ đúng, biến đổi suy ra $q$ đúng.
2. **2.7.2 Chứng minh gián tiếp (phản đảo):** giả sử $\\neg q$ đúng, suy ra $\\neg p$ đúng.
3. **2.7.3 Chứng minh rỗng:** chỉ ra tiền đề $p$ luôn sai nên $p \\to q$ luôn đúng.
4. **2.7.4 Phản chứng:** giả sử điều cần chứng minh sai ($p \\land \\neg q$), dẫn tới **mâu thuẫn**.
5. **2.7.5 Quy nạp toán học** (để chứng minh $P(n)$ đúng $\\forall n \\ge n_0$):
   - **Bước cơ sở:** kiểm tra $P(n_0)$ đúng.
   - **Giả thiết quy nạp:** giả sử $P(k)$ đúng với $k \\ge n_0$ nào đó.
   - **Bước quy nạp:** dùng $P(k)$ chứng minh $P(k + 1)$ đúng.
   - **Kết luận:** $P(n)$ đúng $\\forall n \\ge n_0$.`,
    commonPitfalls: [
      'Thử vài giá trị $n = 1, 2, 3$ rồi kết luận mệnh đề đúng với mọi $n$.',
      'Trong chứng minh quy nạp quên ghi điều kiện miền $k \\ge n_0$ hoặc không thực sự sử dụng giả thiết $P(k)$.',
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

  // ==================== C02 · TẬP HỢP, ÁNH XẠ & PHÉP ĐẾM (3 mục lớn) ====================
  {
    id: 'disc-05-sets-mappings-self',
    trackId: 'discrete',
    order: 5,
    chapterId: 'disc-c02',
    chapterTitle: 'C02 · Tập hợp, ánh xạ & Phép đếm (Chương 3, tr. 44+)',
    chapterLabel: 'C02 · Tập hợp & Đếm',
    chapterAccent: 'indigo',
    difficulty: 'Cơ bản',
    title: '3.1–3.2 · Tập hợp & Ánh xạ [Tự học — không cộng tiến độ chính khóa]',
    isSelfStudy: true,
    summary:
      'Mục Tự học (RR02 — KHÔNG tính vào mẫu số chính khóa): hợp/giao/hiệu/bù, tích Descartes và ánh xạ (đơn ánh, toàn ánh, song ánh). Lưu ý ảnh quét thiếu số 3.1.3.',
    quickSummary:
      'Tự học: phải kiểm tra mỗi phần tử nguồn có ĐÚNG 1 ảnh trước khi xét đơn/toàn/song ánh (RR05)!',
    estimatedMinutes: 25,
    theoryMarkdown: `## [Tự học] Phạm vi C02 · Mục 3.1–3.2 (Chương 3, tr. 44+)

> **Lưu ý phạm vi (RR02):** Mục **3.1** và **3.2** được đánh dấu **Tự học** — hoàn thành bài này **không** làm tăng % tiến độ chính khóa. *(Ghi chú biên tập: ảnh mục lục thiếu số 3.1.3, giữ nguyên các số mục đã thấy.)*

### 3.1. Phép toán tập hợp
- Hợp $A \\cup B$, Giao $A \\cap B$, Hiệu $A \\setminus B$, Phần bù $\\overline{A} = U \\setminus A$ (bắt buộc nêu tập vũ trụ $U$!), Hiệu đối xứng $A \\triangle B = (A\\setminus B)\\cup(B\\setminus A)$, Tích Descartes $A \\times B$.

### 3.2. Ánh xạ $f: A \\to B$
- **Điều kiện tiên quyết (RR05):** mỗi $a \\in A$ phải có **đúng một** ảnh $f(a) \\in B$. Nếu một nguồn nối tới 2 ảnh $\\implies$ **chưa phải ánh xạ**!
- **Đơn ánh:** $f(x_1) = f(x_2) \\implies x_1 = x_2$ (không 2 nguồn chung 1 ảnh).
- **Toàn ánh:** $\\forall y \\in B, \\exists x \\in A: f(x) = y$ (phủ kín tập đích).
- **Song ánh:** vừa đơn ánh vừa toàn ánh ($|A| = |B|$ nếu hữu hạn).`,
    commonPitfalls: [
      'Xét đơn ánh/toàn ánh trước khi kiểm tra quy tắc nối có thật sự là ánh xạ hay không.',
      'Tính phần bù $\\overline{A}$ mà quên xác định tập vũ trụ $U$.',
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
    chapterTitle: 'C02 · Tập hợp, ánh xạ & Phép đếm (Chương 3, tr. 44+)',
    chapterLabel: 'C02 · Tập hợp & Đếm',
    chapterAccent: 'indigo',
    difficulty: 'Trung bình',
    title: '3.3.1–3.3.4 · Nguyên lý cộng/nhân, Bù trừ & Hoán vị–Chỉnh hợp–Tổ hợp',
    summary:
      'Chính khóa C02: cộng (rời nhau), nhân (công đoạn), bù trừ 2–3 tập, phân biệt có/không thứ tự & có/không lặp (RR06: n=5, k=2 → 10 vs 20).',
    quickSummary:
      'Hỏi 2 câu trước khi chọn công thức: (1) Thứ tự có quan trọng không? (2) Có được phép lặp không?',
    estimatedMinutes: 35,
    theoryMarkdown: `## Phạm vi C02 · Mục 3.3.1–3.3.4 [Chính khóa]
- **3.3.1 Cộng & Nhân:** trường hợp **rời nhau** thì cộng; chia **công đoạn liên tiếp** thì nhân.
- **3.3.2 Nguyên lý bù trừ:**
  - 2 tập: $|A \\cup B| = |A| + |B| - |A \\cap B|$.
  - 3 tập: $|A \\cup B \\cup C| = |A|+|B|+|C| - |A\\cap B|-|B\\cap C|-|C\\cap A| + |A\\cap B\\cap C|$.
- **3.3.3–3.3.4 Hoán vị, Chỉnh hợp, Tổ hợp (kể cả dạng lặp):**

| Có thứ tự? | Không lặp | Có lặp |
|---|---|---|
| **Có thứ tự** | $A_n^k = \\frac{n!}{(n-k)!}$ (dùng hết: $P_n = n!$) | $n^k$ |
| **Không thứ tự** | $C_n^k = \\binom{n}{k} = \\frac{n!}{k!(n-k)!}$ | $\\binom{n+k-1}{k}$ |`,
    commonPitfalls: [
      'Nhầm $C_n^k$ (không thứ tự, VD chọn ban 2 người) với $A_n^k$ (có thứ tự, VD xếp lớp trưởng–lớp phó).',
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
    chapterTitle: 'C02 · Tập hợp, ánh xạ & Phép đếm (Chương 3, tr. 44+)',
    chapterLabel: 'C02 · Tập hợp & Đếm',
    chapterAccent: 'indigo',
    difficulty: 'Trung bình',
    title: '3.3.5 · Sinh hoán vị & tổ hợp theo thứ tự từ điển [Tự học · C++]',
    isSelfStudy: true,
    summary:
      'Mục Tự học (không cộng tiến độ chính khóa): tách biệt sinh cấu hình khỏi đếm cấu hình; liên kết C++ next_permutation và quay lui.',
    quickSummary:
      'Tự học: Đếm cho ra SỐ LƯỢNG; Sinh liệt kê TỪNG CẤU HÌNH theo thứ tự từ điển!',
    estimatedMinutes: 20,
    theoryMarkdown: `## [Tự học] Phạm vi C02 · Mục 3.3.5 (Sinh cấu hình)
> **Lưu ý phạm vi (RR02):** Mục **3.3.5** thuộc nhóm **Tự học** — tách khỏi mẫu số chính khóa.

- **Sinh hoán vị kế tiếp (C++ \`std::next_permutation\`):**
  1. Tìm chỉ số $i$ lớn nhất sao cho $a[i] < a[i+1]$ (không có $\\Rightarrow$ đã là cấu hình cuối).
  2. Tìm $j > i$ lớn nhất sao cho $a[j] > a[i]$, đổi chỗ $a[i], a[j]$.
  3. Đảo ngược đoạn $a[i+1 \\dots n-1]$.
- **Sinh tổ hợp $k$ phần tử từ $1..n$:** tìm $i$ lớn nhất sao cho $a[i] < n - k + i$, tăng $a[i]$ lên $1$ và đặt $a[t] = a[t-1] + 1$ cho $t > i$.`,
    commonPitfalls: [
      'Nhầm mục tiêu sinh cấu hình (phải in ra từng dãy) với đếm cấu hình (chỉ cần số lượng).',
      'Quên đảo ngược đuôi $a[i+1..n-1]$ khi sinh hoán vị kế tiếp.',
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
    chapterTitle: 'C02 · Tập hợp, ánh xạ & Phép đếm (Chương 3, tr. 44+)',
    chapterLabel: 'C02 · Tập hợp & Đếm',
    chapterAccent: 'indigo',
    difficulty: 'Trung bình',
    title: '3.3.6 · Nguyên lý Dirichlet cơ bản & tổng quát [Chính khóa]',
    summary:
      'Xác định rõ vật, hộp, cận đảm bảo k(m−1)+1 và BẮT BUỘC chứng minh k(m−1) vật chưa đủ (bài mẫu 49 sinh viên / 12 tháng, barem 1đ).',
    quickSummary:
      'k hộp, muốn CHẮC CHẮN có hộp ≥ m vật ⇒ cần tối thiểu k(m−1)+1 vật. Tự luận PHẢI chứng minh cả k(m−1) chưa đủ!',
    estimatedMinutes: 30,
    theoryMarkdown: `## Phạm vi C02 · Mục 3.3.6 [Chính khóa]
- **Dạng cơ bản:** Xếp $k + 1$ vật vào $k$ hộp ($k \\in \\mathbb{Z}^+$) $\\implies$ có ít nhất $1$ hộp chứa $\\ge 2$ vật.
- **Dạng tổng quát:** Xếp $n$ vật vào $k$ hộp $\\implies$ có ít nhất $1$ hộp chứa $\\ge \\lceil n/k \\rceil$ vật.
- **Hệ quả tìm số vật tối thiểu:** Để **chắc chắn** tồn tại hộp chứa $\\ge m$ vật ($m \\in \\mathbb{Z}^+$), cần tối thiểu:
  $$n_{\\min} = k(m - 1) + 1$$
- **Quy tắc barem tự luận 1 điểm (4 × 0,25đ):** (1) chỉ rõ **vật & hộp**, (2) tính ngưỡng $k(m-1)$, (3) chứng minh $k(m-1)+1$ **đủ**, (4) chỉ ra cách chia đều khiến $k(m-1)$ **chưa đủ**!`,
    workedExamples: [
      {
        title: 'Bài mẫu 3.3.6 · 12 tháng, cần chắc chắn ≥ 5 sinh viên cùng tháng (Barem 1đ)',
        scenario: 'Cần ít nhất bao nhiêu sinh viên để chắc chắn có ít nhất 5 người sinh cùng tháng (bất kể năm sinh)?',
        code: `Bước 1 (0,25đ): Vật = sinh viên; Hộp = 12 tháng trong năm (k = 12, m = 5).
Bước 2 (0,25đ): Nếu mỗi tháng có tối đa 4 người => tổng tối đa 12 × 4 = 48.
Bước 3 (0,25đ): Với 49 người, không thể xếp mỗi tháng ≤ 4 người
                => chắc chắn có ít nhất 1 tháng chứa ≥ 5 người.
Bước 4 (0,25đ): Với 48 người, chia đều mỗi tháng đúng 4 người
                => KHÔNG có tháng nào đạt 5 người (48 chưa đủ).`,
        output: 'Số sinh viên tối thiểu là 49.',
        explanation: 'Chú ý phân biệt "có thể xảy ra" (chỉ cần 5 người!) với "chắc chắn xảy ra" (cần 49 người).',
      },
    ],
    commonPitfalls: [
      'Chỉ chứng minh $49$ đủ mà quên chỉ ra phản ví dụ chia đều $48$ người (mất 0,25đ tính tối thiểu!).',
      'Lẫn $k(m-1)+1$ với $km + 1$ (ra nhầm $61$ thay vì $49$).',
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

  // ==================== C03 · CƠ BẢN VỀ ĐỒ THỊ (6 mục: 4.1–4.6) ====================
  {
    id: 'disc-09-graph-basics-representations',
    trackId: 'discrete',
    order: 9,
    chapterId: 'disc-c03',
    chapterTitle: 'C03 · Cơ bản về đồ thị (Chương 4, tr. 82–111 · Dự kiến)',
    chapterLabel: 'C03 · Đồ thị',
    chapterAccent: 'teal',
    difficulty: 'Cơ bản',
    title: '4.1–4.3 · Định nghĩa, Biểu diễn, Bậc đỉnh & Liên thông',
    summary:
      'Phủ 4.1–4.3 (tr. 82–88): G=(V,E), ma trận kề, danh sách kề/cạnh, ma trận liên thuộc và Định lý bắt tay ∑deg(v) = 2|E|.',
    quickSummary:
      'Đồ thị vô hướng: ∑deg(v) = 2|E| luôn CHẴN ⇒ số đỉnh bậc lẻ luôn là số chẵn!',
    estimatedMinutes: 30,
    theoryMarkdown: `## Phạm vi C03 · Mục 4.1–4.3 (tr. 82–88 · Phạm vi luyện dự kiến)
- **4.1 Định nghĩa:** $G = (V, E)$ — vô hướng vs có hướng, đơn đồ thị vs đa đồ thị, có trọng số.
- **4.2 Bốn cách biểu diễn:** Ma trận kề $A$ ($|V|\\times|V|$), Ma trận liên thuộc ($|V|\\times|E|$), Danh sách kề, Danh sách cạnh.
- **4.3 Bậc đỉnh & Định lý bắt tay (vô hướng):**
  $$\\sum_{v \\in V} \\deg(v) = 2|E|$$
  Hệ quả: số đỉnh bậc lẻ **luôn chẵn**. Với đồ thị có hướng: $\\sum \\deg^+(v) = \\sum \\deg^-(v) = |E|$.`,
    commonPitfalls: [
      'Quên đối xứng trên ma trận kề của đồ thị vô hướng.',
      'Tính thiếu cạnh 2 lần trong $\\sum \\deg(v)$ dẫn tới kết luận sai số cạnh.',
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
    order: 10,
    chapterId: 'disc-c03',
    chapterTitle: 'C03 · Cơ bản về đồ thị (Chương 4, tr. 82–111 · Dự kiến)',
    chapterLabel: 'C03 · Đồ thị',
    chapterAccent: 'teal',
    difficulty: 'Nâng cao',
    title: '4.4–4.6 · Duyệt DFS/BFS, Euler/Hamilton & Dijkstra',
    summary:
      'Phủ 4.4–4.6 (tr. 95–111): tách chuẩn BFS vs DFS (RR08), Euler (cạnh) vs Hamilton (đỉnh — RR10 bowtie), Dijkstra không cạnh âm & đồng chi phí (RR09).',
    quickSummary:
      'RR08: BFS (ABCD/ACBD) ≠ DFS (ABDC/ACDB)! RR10: 2 tam giác chung 1 đỉnh có chu trình Euler, KHÔNG có chu trình Hamilton (có đường đi Hamilton).',
    estimatedMinutes: 40,
    theoryMarkdown: `## Phạm vi C03 · Mục 4.4–4.6 (tr. 95, 97, 105–106, 111)

### 4.4. Duyệt BFS vs DFS *(đã tách chuẩn theo kiểm toán Gemini Pro — RR08)*
Trên đồ thị vô hướng cạnh $AB, AC, BD, CD$ bắt đầu từ $A$:
- **BFS (Hàng đợi — đi hết từng tầng):** đánh dấu ngay khi **đưa vào queue** $\\implies$ hợp lệ: **\`ABCD\`**, **\`ACBD\`**.
- **DFS (Ngăn xếp / Quay lui — đi sâu trước):** $\\implies$ hợp lệ: **\`ABDC\`**, **\`ACDB\`**. *(Tuyệt đối KHÔNG chấp nhận \`ABCD\` cho DFS!)*

### 4.5. Euler (xét CẠNH) vs Hamilton (xét ĐỈNH) — RR10
- **Chu trình Euler (vô hướng):** liên thông (bỏ đỉnh cô lập bậc $0$) và **mọi đỉnh đều bậc chẵn**.
- **Đồ thị nơ (2 tam giác chung 1 đỉnh khớp $c$):**
  - Bậc: $4, 2, 2, 2, 2$ (đều chẵn!) $\\implies$ **CÓ chu trình Euler**.
  - Bỏ đỉnh khớp $c$ đồ thị bị ngắt $\\implies$ **KHÔNG có chu trình Hamilton**.
  - **CÓ đường đi Hamilton** (VD $u_1 \\to u_2 \\to c \\to v_1 \\to v_2$). *(Luôn ghi rõ "chu trình" hay "đường đi"!)*

### 4.6. Đường đi ngắn nhất — Dijkstra (RR09)
- Chỉ áp dụng khi **mọi trọng số cạnh KHÔNG âm ($w \\ge 0$)**. Có cạnh âm phải **cảnh báo và dừng**.
- Nếu nhiều đường cùng tổng chi phí tối ưu (VD $AB=1, AC=1, BD=2, CD=2$: cả \`ABD\` và \`ACD\` đều $= 3$), mọi đường tối ưu đều được công nhận!`,
    commonPitfalls: [
      'Gộp nhầm thứ tự BFS (`ABCD`) làm đáp án đúng của DFS (`ABDC`/`ACDB`).',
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

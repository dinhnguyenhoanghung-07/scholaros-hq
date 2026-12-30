import type {
  CurriculumExercise,
  CurriculumMindmapNode,
  WorkedExample,
} from './curriculumData';

export interface DiscreteLessonExpansion {
  theoryExtraMarkdown: string;
  mindmapNodes: CurriculumMindmapNode[];
  extraWorkedExamples: WorkedExample[];
  extraExercises: CurriculumExercise[];
  extraPitfalls?: string[];
}

export const DISCRETE_R49_PART_A: Record<string, DiscreteLessonExpansion> = {
  'disc-01-propositions-connectives': {
    theoryExtraMarkdown: `### 4. Mệnh đề Đảo, Phản, Phản đảo & Phủ định kéo theo (Mở rộng trọng tâm)
Từ mệnh đề kéo theo gốc **$p \\to q$**, ta lập được 3 mệnh đề liên quan hay ra trong trắc nghiệm:
- **Mệnh đề đảo:** $q \\to p$ (**KHÔNG** tương đương với $p \\to q$).
- **Mệnh đề phản:** $\\neg p \\to \\neg q$ (tương đương với mệnh đề đảo $q \\to p$).
- **Mệnh đề phản đảo:** $\\neg q \\to \\neg p$ (**LUÔN TƯƠNG ĐƯƠNG** với $p \\to q$!).
- **Phủ định câu điều kiện:** $\\neg(p \\to q) \\equiv p \\land \\neg q$ *(chú ý: phủ định của "Nếu học chăm thì đỗ" KHÔNG phải "Nếu không học chăm thì trượt", mà là **"Học chăm nhưng vẫn trượt"**!)*.

### 5. Biểu diễn XOR & Bảng chân trị 3 biến
- Phép tuyển loại: **$p \\oplus q \\equiv (p \\land \\neg q) \\lor (\\neg p \\land q) \\equiv \\neg(p \\leftrightarrow q)$**.
- Với công thức có **$3$ biến** $(p, q, r)$, bảng chân trị luôn có **$2^3 = 8$ dòng**. Mẹo viết không sót dòng:
  - Cột $p$: 4 số \`0\`, 4 số \`1\`.
  - Cột $q$: luân phiên \`00, 11, 00, 11\`.
  - Cột $r$: luân phiên \`0, 1, 0, 1, 0, 1, 0, 1\`.

### 6. Checklist tự kiểm tra bài bảng chân trị
1. Đếm đúng số biến phân biệt ($n$) và kiểm tra đủ $2^n$ dòng.
2. Đặt ngoặc đầy đủ khi gặp $\\neg p \\land q$ (ưu tiên $\\neg$ trước $\\land$).
3. Soát lại mọi dòng có $p = 0$ trong phép kéo theo $p \\to q$ (phải điền \`1\`, không được điền \`0\`).`,
    mindmapNodes: [
      { label: 'Mệnh đề & Câu mở', children: ['Chỉ đúng (1) hoặc sai (0)', 'Câu hỏi/mệnh lệnh: loại', 'Biến tự do x: vị từ'] },
      { label: '6 Phép toán', children: ['Ưu tiên: ¬ > ∧ > ⊕ > ∨ > → > ↔', 'p → q chỉ sai tại (1,0)', 'p ⊕ q đúng khi p ≠ q'] },
      { label: 'Đảo · Phản · Phản đảo', children: ['Phản đảo: ¬q → ¬p ≡ p → q', 'Đảo: q → p ≢ p → q', 'Phủ định: ¬(p → q) ≡ p ∧ ¬q'] },
      { label: 'Bảng chân trị', children: ['n biến cần đúng 2^n dòng', 'Tất cả 1: Hằng đúng', 'Bác bỏ: nêu 1 phản ví dụ'] },
    ],
    extraWorkedExamples: [
      {
        title: 'Ví dụ 3: Phủ định câu điều kiện & Tìm mệnh đề phản đảo',
        scenario: 'Cho mệnh đề: "Nếu $n$ chia hết cho $4$ thì $n$ là số chẵn." Hãy viết (a) mệnh đề phản đảo và (b) mệnh đề phủ định.',
        code: `Đặt p = "n chia hết cho 4",  q = "n là số chẵn".
(a) Mệnh đề phản đảo (¬q → ¬p):
    "Nếu n KHÔNG phải số chẵn (n lẻ) thì n KHÔNG chia hết cho 4."
    => Luôn có cùng giá trị đúng/sai với mệnh đề gốc!

(b) Mệnh đề phủ định ¬(p → q) ≡ p ∧ ¬q:
    "n chia hết cho 4 NHƯNG n là số lẻ."
    => Mệnh đề này hiển nhiên Sai, khớp với mệnh đề gốc là Đúng.`,
        output: 'Phản đảo: ¬q → ¬p | Phủ định: p ∧ ¬q.',
        explanation:
          'Rất nhiều bạn phủ định "Nếu p thì q" thành "Nếu ¬p thì ¬q" — đó là mệnh đề phản, KHÔNG phải phủ định!',
      },
    ],
    extraExercises: [
      {
        id: 'disc-01-q5',
        difficulty: 'easy',
        title: 'Mệnh đề phản đảo tương đương',
        prompt: 'Mệnh đề nào sau đây **luôn tương đương logic** với $p \\to q$?',
        hint: 'Đổi chỗ hai vế đồng thời phủ định cả hai vế.',
        solutionMarkdown: '**Đáp án đúng:** $\\neg q \\to \\neg p$ (mệnh đề phản đảo).',
        mcqExercise: {
          options: ['$\\neg p \\to \\neg q$', '$q \\to p$', '$\\neg q \\to \\neg p$', '$p \\land \\neg q$'],
          correctIndex: 2,
          optionExplanations: [
            'Sai: đây là mệnh đề phản (tương đương với đảo).',
            'Sai: đây là mệnh đề đảo.',
            'Đúng: phản đảo luôn tương đương mệnh đề gốc.',
            'Sai: đây là mệnh đề phủ định của $p \\to q$.',
          ],
          takeaway: '$p \\to q \\equiv \\neg q \\to \\neg p$.',
        },
      },
      {
        id: 'disc-01-q6',
        difficulty: 'medium',
        title: 'Phủ định mệnh đề kéo theo',
        prompt: 'Phủ định của câu *"Nếu trời mưa thì đường trơn"* là:',
        hint: 'Dùng $\\neg(p \\to q) \\equiv p \\land \\neg q$.',
        solutionMarkdown: '**Đáp án đúng:** *"Trời mưa nhưng đường không trơn."*',
        mcqExercise: {
          options: [
            'Trời mưa nhưng đường không trơn.',
            'Nếu trời không mưa thì đường không trơn.',
            'Nếu đường trơn thì trời mưa.',
            'Trời không mưa và đường không trơn.',
          ],
          correctIndex: 0,
          optionExplanations: [
            'Đúng: đúng mẫu $p \\land \\neg q$.',
            'Sai: đây là mệnh đề phản.',
            'Sai: đây là mệnh đề đảo.',
            'Sai: phủ định của $p \\to q$ không phủ định $p$.',
          ],
          takeaway: 'Phủ định "nếu p thì q" luôn biến thành phép VÀ (`p ∧ ¬q`).',
        },
      },
      {
        id: 'disc-01-q7',
        difficulty: 'medium',
        title: 'Giá trị phép tuyển loại XOR',
        prompt: 'Với $p = 1, q = 1, r = 0$, giá trị của $(p \\oplus q) \\to r$ bằng:',
        hint: 'Tính $1 \\oplus 1$ trước, rồi suy ra phép kéo theo.',
        solutionMarkdown: '**Đáp án đúng:** $1$ (vì $1 \\oplus 1 = 0$, mà $0 \\to 0 = 1$).',
        mcqExercise: {
          options: ['$0$', '$1$', 'Không xác định', 'Tùy thứ tự ngoặc'],
          correctIndex: 1,
          optionExplanations: [
            'Sai: nhầm $1 \\oplus 1 = 1$.',
            'Đúng: $p \\oplus q = 0 \\implies 0 \\to 0 = 1$.',
            'Sai: mọi phép gán đều cho giá trị xác định.',
            'Sai: đề đã đặt ngoặc rõ ràng.',
          ],
          takeaway: 'Giống nhau thì XOR bằng `0`; `0 → bất kỳ` luôn bằng `1`.',
        },
      },
      {
        id: 'disc-01-q8',
        difficulty: 'hard',
        title: 'Hằng đúng kinh điển',
        prompt: 'Dạng mệnh đề nào dưới đây là **hằng đúng (Tautology)** với mọi giá trị $p, q$?',
        hint: 'Thử trường hợp $p = 1, q = 0$ để loại nhanh các đáp án sai.',
        solutionMarkdown: '**Đáp án đúng:** $(p \\land q) \\to p$.',
        mcqExercise: {
          options: [
            '$p \\to (p \\land q)$',
            '$(p \\lor q) \\to p$',
            '$p \\leftrightarrow \\neg p$',
            '$(p \\land q) \\to p$',
          ],
          correctIndex: 3,
          optionExplanations: [
            'Sai khi $p=1, q=0$: $1 \\to 0 = 0$.',
            'Sai khi $p=0, q=1$: $1 \\to 0 = 0$.',
            'Sai: đây là hằng sai (mâu thuẫn).',
            'Đúng: khi $p \\land q = 1$ thì chắc chắn $p = 1$.',
          ],
          takeaway: 'Luật rút gọn logic: $p \\land q$ luôn kéo theo từng thành phần.',
        },
      },
    ],
  },

  'disc-02-logical-laws': {
    theoryExtraMarkdown: `### 4. Chiến thuật 3 hướng chứng minh $E \\equiv F$ KHÔNG lập bảng chân trị (Câu 1.1 K26)
1. **Hướng thuận ($VT \\to VP$):** Khử sạch $\\to, \\leftrightarrow$, đẩy phủ định vào sát biến bằng De Morgan, dùng Phân phối/Hấp thụ rút gọn dần về $VP$.
2. **Hướng ngược ($VP \\to VT$):** Khi $VP$ phức tạp hơn $VT$, biến đổi từ $VP$ cho gọn dần về $VT$.
3. **Hướng gặp nhau ở giữa:** Rút gọn cả $VT$ và $VP$ về cùng một **dạng chuẩn tắc (DNF/CNF)** đơn giản rồi kết luận $VT \\equiv M \\equiv VP$.

### 5. Bảng mẹo nhận diện nhanh luật cần gọi tên
| Khi thấy mẫu này... | Gọi ngay luật... |
| :--- | :--- |
| $p \\to q$ hoặc $p \\leftrightarrow q$ | **Khử kéo theo / hai chiều** |
| $\\neg(p \\land q)$ hoặc $\\neg(p \\lor q)$ | **De Morgan** (đổi $\\land \\leftrightarrow \\lor$) |
| $p \\lor (p \\land q)$ hoặc $p \\land (p \\lor q)$ | **Hấp thụ (Absorption)** → ra ngay $p$! |
| $p \\lor (\\neg p \\land q)$ | **Phân phối** rồi **Phần tử bù** → ra $p \\lor q$ |
| $p \\lor 1 \\equiv 1,\\; p \\land 0 \\equiv 0$ | **Nuốt (Domination)** |
| $p \\lor 0 \\equiv p,\\; p \\land 1 \\equiv p$ | **Trung hòa (Identity)** |

### 6. Lưu ý mất điểm oan khi thi tự luận
- **Mỗi dòng biến đổi ghi đúng tên luật bên phải** trong ngoặc vuông \`[De Morgan]\`, \`[Phân phối]\`, \`[Hấp thụ]\`.
- Không được dùng song song "nếu thấy giống thì bỏ qua" — nếu dùng $p \\lor (\\neg p \\land q) \\equiv p \\lor q$, hãy bung đủ bước phân phối để chắc chắn nhận trọn 100% barem!`,
    mindmapNodes: [
      { label: 'Nhóm khử phép toán', children: ['p → q ≡ ¬p ∨ q', 'p ↔ q ≡ (p→q) ∧ (q→p)', 'Luôn khử trước khi đẩy ¬'] },
      { label: 'Nhóm phủ định', children: ['Phủ định kép: ¬¬p ≡ p', 'De Morgan: ¬(p∧q) ≡ ¬p∨¬q', 'Phần tử bù: p∨¬p ≡ 1, p∧¬p ≡ 0'] },
      { label: 'Nhóm rút gọn mạnh', children: ['Hấp thụ: p ∨ (p∧q) ≡ p', 'Lũy đẳng: p ∨ p ≡ p', 'Nuốt & Trung hòa'] },
      { label: 'Chiến thuật K26', children: ['Mỗi dòng 1 bước rõ ràng', 'Ghi tên luật trong [ ... ]', 'Không lập bảng chân trị'] },
    ],
    extraWorkedExamples: [
      {
        title: 'Ví dụ 3: Chứng minh (p → q) ∧ (p → r) ≡ p → (q ∧ r)',
        scenario: 'Dùng các luật tương đương (không lập bảng chân trị) để rút gọn vế trái về vế phải.',
        code: `VT = (p → q) ∧ (p → r)
   ≡ (¬p ∨ q) ∧ (¬p ∨ r)   [Khử phép kéo theo]
   ≡ ¬p ∨ (q ∧ r)          [Phân phối ngược ∨ theo ∧]
   ≡ p → (q ∧ r) = VP      [Viết lại phép kéo theo]`,
        output: '(p → q) ∧ (p → r) ≡ p → (q ∧ r).',
        explanation:
          'Nhớ chiều **phân phối ngược**: thấy cùng thừa số `¬p ∨ (...)` ở hai ngoặc thì rút ra ngoài ngay chỉ trong 1 bước!',
      },
    ],
    extraExercises: [
      {
        id: 'disc-02-q5',
        difficulty: 'easy',
        title: 'Rút gọn bằng luật Hấp thụ',
        prompt: 'Dạng mệnh đề $p \\land (p \\lor q)$ tương đương với biểu thức nào?',
        hint: 'Luật Hấp thụ (Absorption) rút gọn về biến lặp lại.',
        solutionMarkdown: '**Đáp án đúng:** $p$.',
        mcqExercise: {
          options: ['$p$', '$q$', '$p \\lor q$', '$p \\land q$'],
          correctIndex: 0,
          optionExplanations: [
            'Đúng: $p \\land (p \\lor q) \\equiv p$ (Hấp thụ).',
            'Sai: biến $q$ bị hấp thụ hoàn toàn.',
            'Sai: nếu $p=0, q=1$ thì VT=0 nhưng $p \\lor q = 1$.',
            'Sai: nếu $p=1, q=0$ thì VT=1 nhưng $p \\land q = 0$.',
          ],
          takeaway: 'Cả $p \\lor (p \\land q)$ và $p \\land (p \\lor q)$ đều rút gọn thành $p$.',
        },
      },
      {
        id: 'disc-02-q6',
        difficulty: 'medium',
        title: 'Áp dụng De Morgan + Phủ định kép',
        prompt: 'Áp dụng luật De Morgan rồi phủ định kép cho $\\neg(p \\lor \\neg q)$ ta được:',
        hint: 'Đổi $\\lor$ sang $\\land$ và phủ định từng thành phần.',
        solutionMarkdown: '**Đáp án đúng:** $\\neg p \\land q$.',
        mcqExercise: {
          options: ['$\\neg p \\lor q$', '$\\neg p \\land q$', '$p \\land \\neg q$', '$\\neg p \\land \\neg q$'],
          correctIndex: 1,
          optionExplanations: [
            'Sai: quên đổi dấu $\\lor$ thành $\\land$.',
            'Đúng: $\\neg p \\land \\neg\\neg q \\equiv \\neg p \\land q$.',
            'Sai: đảo nhầm vị trí dấu phủ định.',
            'Sai: quên áp dụng phủ định kép cho $\\neg\\neg q$.',
          ],
          takeaway: 'Luật De Morgan luôn lật dấu `∨ ↔ ∧`.',
        },
      },
      {
        id: 'disc-02-q7',
        difficulty: 'medium',
        title: 'Nhận diện luật Nuốt (Domination)',
        prompt: 'Rút gọn biểu thức $(p \\land \\neg p) \\lor (q \\land 1)$ cho kết quả:',
        hint: '$p \\land \\neg p \\equiv 0$ và $q \\land 1 \\equiv q$.',
        solutionMarkdown: '**Đáp án đúng:** $q$.',
        mcqExercise: {
          options: ['$0$', '$1$', '$q$', '$p \\lor q$'],
          correctIndex: 2,
          optionExplanations: [
            'Sai: chỉ vế trái bằng $0$.',
            'Sai: chỉ đúng nếu $q = 1$.',
            'Đúng: $0 \\lor q \\equiv q$ (Trung hòa).',
            'Sai: biến $p$ đã bị triệt tiêu hoàn toàn.',
          ],
          takeaway: 'Thấy $p \\land \\neg p$ thay ngay bằng `0`; thấy $q \\land 1$ thay bằng `q`.',
        },
      },
      {
        id: 'disc-02-q8',
        difficulty: 'hard',
        title: 'Tương đương phân phối kéo theo',
        prompt: 'Dạng mệnh đề $p \\to (q \\to r)$ tương đương với biểu thức nào?',
        hint: 'Khử cả hai dấu $\\to$ rồi gom bằng kết hợp.',
        solutionMarkdown: '**Đáp án đúng:** $(p \\land q) \\to r$.',
        mcqExercise: {
          options: [
            '$(p \\lor q) \\to r$',
            '$(p \\to q) \\to r$',
            '$q \\to (p \\land r)$',
            '$(p \\land q) \\to r$',
          ],
          correctIndex: 3,
          optionExplanations: [
            'Sai: $\\neg(p \\lor q) = \\neg p \\land \\neg q$ khác $\\neg p \\lor \\neg q$.',
            'Sai: phép kéo theo không có tính kết hợp.',
            'Sai: khác hoàn toàn bảng chân trị.',
            'Đúng: $\\neg p \\lor (\\neg q \\lor r) \\equiv \\neg(p \\land q) \\lor r \\equiv (p \\land q) \\to r$.',
          ],
          takeaway: 'Luật Xuất/Nhập (Exportation): $p \\to (q \\to r) \\equiv (p \\land q) \\to r$.',
        },
      },
    ],
  },

  'disc-03-inference-rules': {
    theoryExtraMarkdown: `### 4. Cách giải nhanh & chắc bài Suy diễn nhiều tiền đề (Câu 1.2 K26)
1. **Tìm tiền đề đơn (chỉ 1 biến)** trước (ví dụ $\\neg r$ hoặc $s$) — đây luôn là "mồi lửa" khởi động chuỗi suy diễn.
2. Ghép biến đơn đó với dòng kéo theo chứa nó để kích hoạt **Modus Ponens (MP)** hoặc **Modus Tollens (MT)**.
3. Nếu thấy $a \\lor b$ mà vừa chứng minh được $\\neg a$, gọi ngay **Tam đoạn luận rời (DS)** để thu được $b$.
4. Cần tách $a$ từ $a \\land b$? Gọi **Rút gọn (Simplification)**. Cần ghép $a$ và $b$ thành $a \\land b$? Gọi **Hội (Conjunction)**.
5. Kết luận dạng $x \\lor y$ mà đã có $x$? Gọi ngay **Quy tắc cộng (Addition)**: $x \\vdash x \\lor y$!

### 5. Hai ngụy biện (Fallacies) hay cài bẫy nhất
- **Khẳng định hệ quả (SAI!):** Từ $p \\to q$ và $q$ mà suy ra $p$. *Phản ví dụ:* $p = 0, q = 1$ (tiền đề đều đúng nhưng $p$ sai!).
- **Phủ định tiền đề (SAI!):** Từ $p \\to q$ và $\\neg p$ mà suy ra $\\neg q$. *Phản ví dụ:* $p = 0, q = 1$ (nếu trời mưa đường trơn, trời không mưa vẫn có thể do ai đó tưới nước!).

### 6. Quy tắc Phân giải (Resolution) — nền tảng AI & Prolog
Từ **$p \\lor q$** và **$\\neg p \\lor r$** suy ra **$q \\lor r$**. Chỉ cần nhìn cặp đối ngẫu $p$ và $\\neg p$ rồi "triệt tiêu" chúng đi!`,
    mindmapNodes: [
      { label: 'Bộ đôi cốt lõi', children: ['MP: p→q, p ⊢ q', 'MT: p→q, ¬q ⊢ ¬p', 'HS (bắc cầu): p→q, q→r ⊢ p→r'] },
      { label: 'Xử lý ∧ và ∨', children: ['DS: p∨q, ¬p ⊢ q', 'Cộng: p ⊢ p∨q', 'Rút gọn: p∧q ⊢ p'] },
      { label: '2 Ngụy biện cấm dùng', children: ['Khẳng định hệ quả: p→q, q ⊢ p', 'Phủ định tiền đề: p→q, ¬p ⊢ ¬q', 'Bác bỏ bằng p=0, q=1'] },
      { label: 'Trình bày K26', children: ['Đánh số tiếp theo tiền đề', 'Ghi rõ [từ (i),(j), tên QT]', 'Khởi động từ tiền đề đơn'] },
    ],
    extraWorkedExamples: [
      {
        title: 'Ví dụ 3: Dùng phản ví dụ bác bỏ ngụy biện "Phủ định tiền đề"',
        scenario: 'Kiểm tra tính hợp lệ của suy diễn: Tiền đề (1) $p \\to q$, (2) $\\neg p$; Kết luận: $\\neg q$.',
        code: `Thử gán: p = 0, q = 1.
- Tiền đề (1): p → q = (0 → 1) = 1  (ĐÚNG)
- Tiền đề (2): ¬p    = ¬0      = 1  (ĐÚNG)
- Kết luận:    ¬q    = ¬1      = 0  (SAI!)

Vì tồn tại phép gán làm TẤT CẢ tiền đề đúng nhưng kết luận sai,
nên suy diễn này KHÔNG HỢP LỆ (ngụy biện phủ định tiền đề).`,
        output: 'Suy diễn KHÔNG hợp lệ (phản ví dụ: p = 0, q = 1).',
        explanation:
          'Luôn kiểm tra bằng phép gán `(p=0, q=1)` khi nghi ngờ một suy diễn bị cài bẫy ngụy biện.',
      },
    ],
    extraExercises: [
      {
        id: 'disc-03-q5',
        difficulty: 'easy',
        title: 'Tên gọi quy tắc Modus Tollens',
        prompt: 'Từ hai tiền đề $p \\to q$ và $\\neg q$, ta kết luận $\\neg p$ theo quy tắc nào?',
        hint: 'Phủ định kết luận để suy ra phủ định giả thiết.',
        solutionMarkdown: '**Đáp án đúng:** Modus Tollens (MT).',
        mcqExercise: {
          options: ['Modus Ponens', 'Modus Tollens', 'Quy tắc cộng', 'Tam đoạn luận giả định'],
          correctIndex: 1,
          optionExplanations: [
            'Sai: MP dùng $p \\to q$ và $p$ để suy ra $q$.',
            'Đúng: $p \\to q,\\; \\neg q \\vdash \\neg p$.',
            'Sai: Quy tắc cộng là $p \\vdash p \\lor q$.',
            'Sai: HS nối $p \\to q$ và $q \\to r$.',
          ],
          takeaway: 'Thấy $\\neg q$ đi kèm $p \\to q$ → gọi ngay Modus Tollens.',
        },
      },
      {
        id: 'disc-03-q6',
        difficulty: 'medium',
        title: 'Nhận diện ngụy biện phủ định tiền đề',
        prompt: 'Suy diễn: *(1) $p \\to q$, (2) $\\neg p$ $\\vdash$ $\\neg q$* là:',
        hint: 'Thử $p = 0, q = 1$ để kiểm tra.',
        solutionMarkdown: '**Đáp án đúng:** Không hợp lệ (ngụy biện phủ định tiền đề).',
        mcqExercise: {
          options: [
            'Hợp lệ theo Modus Tollens',
            'Hợp lệ theo tam đoạn luận rời',
            'Không hợp lệ (phản ví dụ $p=0, q=1$)',
            'Hợp lệ nếu thêm tiền đề $q \\to r$',
          ],
          correctIndex: 2,
          optionExplanations: [
            'Sai: MT đòi $\\neg q$, không phải $\\neg p$.',
            'Sai: không có tuyển $p \\lor q$.',
            'Đúng: $p=0, q=1$ cho cả hai tiền đề đúng nhưng kết luận sai.',
            'Sai: thêm $q \\to r$ vẫn không cứu được ngụy biện.',
          ],
          takeaway: 'Phủ định tiền đề luôn là ngụy biện!',
        },
      },
      {
        id: 'disc-03-q7',
        difficulty: 'medium',
        title: 'Áp dụng quy tắc Phân giải',
        prompt: 'Áp dụng quy tắc phân giải (Resolution) cho $p \\lor q$ và $\\neg p \\lor r$, ta thu được:',
        hint: 'Triệt tiêu cặp đối ngẫu $p$ và $\\neg p$.',
        solutionMarkdown: '**Đáp án đúng:** $q \\lor r$.',
        mcqExercise: {
          options: ['$q \\lor r$', '$q \\land r$', '$p \\lor r$', '$\\neg q \\lor r$'],
          correctIndex: 0,
          optionExplanations: [
            'Đúng: triệt tiêu $p$ và $\\neg p$ còn $q \\lor r$.',
            'Sai: kết quả phân giải là phép tuyển ($\\lor$).',
            'Sai: $p$ đã bị triệt tiêu.',
            'Sai: dấu của $q$ không đổi.',
          ],
          takeaway: '$p \\lor q,\\; \\neg p \\lor r \\vdash q \\lor r$.',
        },
      },
      {
        id: 'disc-03-q8',
        difficulty: 'easy',
        title: 'Quy tắc rút gọn hội',
        prompt: 'Từ tiền đề $p \\land q$, kết luận nào sau đây hợp lệ nhờ **Quy tắc rút gọn**?',
        hint: 'Một mệnh đề hội đúng khi từng vế đều đúng.',
        solutionMarkdown: '**Đáp án đúng:** $p$ (hoặc $q$).',
        mcqExercise: {
          options: ['$\\neg p$', '$p \\to \\neg q$', '$\\neg q$', '$p$'],
          correctIndex: 3,
          optionExplanations: [
            'Sai: mâu thuẫn với $p \\land q$.',
            'Sai: sai khi $p=1, q=1$.',
            'Sai: mâu thuẫn với $p \\land q$.',
            'Đúng: $p \\land q \\vdash p$ (Simplification).',
          ],
          takeaway: 'Thấy tiền đề dạng AND (`p ∧ q`) → tách tự do từng biến!',
        },
      },
    ],
  },

  'disc-04-proof-methods': {
    theoryExtraMarkdown: `### 4. Khung trình bày chuẩn 3 bước Quy nạp toán học (Dễ ăn trọn điểm)
Để chứng minh mệnh đề $P(n)$ đúng với mọi số nguyên $n \\ge n_0$:
1. **Bước cơ sở:** Thay $n = n_0$ vào hai vế, chỉ rõ $VT = VP$ (hoặc chia hết) $\\implies P(n_0)$ đúng.
2. **Giả thiết quy nạp:** Giả sử $P(k)$ đúng với một số nguyên $k \\ge n_0$ nào đó.
3. **Bước quy nạp:** Chứng minh $P(k + 1)$ cũng đúng bằng cách **khéo léo tách biểu thức của $P(k)$** từ $P(k + 1)$ để sử dụng giả thiết quy nạp! Kết luận: theo nguyên lý quy nạp toán học, $P(n)$ đúng với mọi $n \\ge n_0$.

### 5. Quy nạp mạnh (Strong Induction) — khi cần lùi nhiều bước
Thay vì chỉ giả sử $P(k)$ đúng, ta giả sử **$P(n_0), P(n_0+1), \\dots, P(k)$ đều đúng** rồi chứng minh $P(k+1)$. Cực hữu ích cho bài toán Fibonacci, phân tích thừa số nguyên tố và thuật toán đệ quy!

### 6. Khi nào chọn Phản đảo vs Phản chứng?
- Thấy **"Nếu $n^2$ chẵn thì $n$ chẵn"** → **Phản đảo** ($n$ lẻ $\\Rightarrow n^2$ lẻ) ngắn hơn gấp 3 lần!
- Thấy **"Chứng minh $\\sqrt{2}$ vô tỷ / có vô hạn số nguyên tố"** → **Phản chứng** (giả sử ngược lại để đẩy tới mâu thuẫn $a, b$ cùng chia hết cho 2).`,
    mindmapNodes: [
      { label: 'Trực tiếp & Phản đảo', children: ['Trực tiếp: giả sử p ⇒ q', 'Phản đảo: giả sử ¬q ⇒ ¬p', 'Hợp bài chẵn/lẻ, chia hết'] },
      { label: 'Phản chứng', children: ['Giả sử mệnh đề SAI', 'Suy ra điều mâu thuẫn', 'Kinh điển: √2 vô tỷ'] },
      { label: 'Chia TH & Phản ví dụ', children: ['Chia hết mọi TH (n chẵn/lẻ)', 'Bác bỏ ∀x chỉ cần 1 x₀', 'Không lấy ví dụ thay CM'] },
      { label: 'Quy nạp 3 bước', children: ['1. Cơ sở n = n₀', '2. Giả sử P(k) đúng', '3. Tách P(k) để CM P(k+1)'] },
    ],
    extraWorkedExamples: [
      {
        title: 'Ví dụ 3: Chứng minh bằng Quy nạp: n³ − n chia hết cho 3 với mọi n ∈ ℕ',
        scenario: 'Áp dụng đủ 3 bước chuẩn tự luận (cơ sở, giả thiết quy nạp, bước quy nạp).',
        code: `Đặt P(n): "n³ - n chia hết cho 3" (với n ≥ 0).
- Bước 1 (Cơ sở n = 0): 0³ - 0 = 0 chia hết cho 3 => P(0) đúng.
- Bước 2 (GTQN): Giả sử P(k) đúng, tức k³ - k = 3m (m ∈ ℤ).
- Bước 3 (CM P(k+1)):
    (k+1)³ - (k+1) = (k³ + 3k² + 3k + 1) - k - 1
                   = (k³ - k) + 3(k² + k)
                   = 3m + 3(k² + k) = 3(m + k² + k) ⋮ 3!
=> P(k+1) đúng. Theo nguyên lý quy nạp, n³ - n ⋮ 3 với mọi n ≥ 0.`,
        output: 'Điều phải chứng minh: n³ − n ⋮ 3 ∀n ∈ ℕ.',
        explanation:
          'Bí quyết bước quy nạp luôn là gom lại đúng cụm của giả thiết quy nạp `(k³ − k)`!',
      },
    ],
    extraExercises: [
      {
        id: 'disc-04-q5',
        difficulty: 'easy',
        title: 'Thứ tự bước chứng minh quy nạp',
        prompt: 'Trong chứng minh quy nạp toán học cho mọi $n \\ge 1$, **bước đầu tiên** bắt buộc phải kiểm tra gì?',
        hint: 'Nếu không có viên gạch đầu tiên thì cả chuỗi domino không đổ được.',
        solutionMarkdown: '**Đáp án đúng:** Kiểm tra mệnh đề đúng tại giá trị cơ sở $n = 1$.',
        mcqExercise: {
          options: [
            'Kiểm tra $P(1)$ đúng (bước cơ sở)',
            'Thử $n = 100$',
            'Giả sử $P(n)$ đúng với mọi $n$',
            'Chứng minh $P(k) \\to P(k-1)$',
          ],
          correctIndex: 0,
          optionExplanations: [
            'Đúng: thiếu bước cơ sở thì quy nạp sai hoàn toàn (ví dụ giả thuyết sai $n = n+1$!).',
            'Sai: chỉ kiểm tra $1$ giá trị lớn không chứng minh được cơ sở.',
            'Sai: đó là ngụy biện vòng tròn (giả sử đúng điều cần chứng minh).',
            'Sai: chiều quy nạp phải tiến từ $k$ sang $k+1$.',
          ],
          takeaway: 'Luôn kiểm tra đủ: Cơ sở → Giả thiết quy nạp → Bước quy nạp.',
        },
      },
      {
        id: 'disc-04-q6',
        difficulty: 'medium',
        title: 'Phương pháp chứng minh √2 vô tỷ',
        prompt: 'Cách chứng minh kinh điển rằng $\\sqrt{2}$ là số vô tỷ sử dụng phương pháp nào?',
        hint: 'Giả sử $\\sqrt{2} = a/b$ tối giản rồi đẩy tới cả $a, b$ cùng chẵn.',
        solutionMarkdown: '**Đáp án đúng:** Chứng minh bằng **phản chứng**.',
        mcqExercise: {
          options: [
            'Quy nạp toán học',
            'Chứng minh phản chứng',
            'Chứng minh bằng phản ví dụ',
            'Vét cạn hữu hạn',
          ],
          correctIndex: 1,
          optionExplanations: [
            'Sai: không có tham số nguyên $n$ để quy nạp.',
            'Đúng: dẫn đến mâu thuẫn phân số $a/b$ chưa tối giản.',
            'Sai: chỉ dùng phản ví dụ để bác bỏ mệnh đề.',
            'Sai: tập số hữu tỷ là vô hạn.',
          ],
          takeaway: 'Chứng minh "không tồn tại / vô tỷ / vô hạn" → ưu tiên phản chứng.',
        },
      },
      {
        id: 'disc-04-q7',
        difficulty: 'medium',
        title: 'Chứng minh trực tiếp số lẻ bình phương',
        prompt: 'Để chứng minh *"Nếu $n$ lẻ thì $n^2$ lẻ"*, ta đặt $n = 2k + 1$ ($k \\in \\mathbb{Z}$). Khi đó $n^2$ bằng:',
        hint: 'Bình phương $(2k+1)^2$ và rút nhân tử $2$.',
        solutionMarkdown: '**Đáp án đúng:** $2(2k^2 + 2k) + 1$ (rõ ràng là số lẻ).',
        mcqExercise: {
          options: [
            '$4k^2 + 1$',
            '$2(k^2 + k) + 1$',
            '$2(2k^2 + 2k) + 1$',
            '$4k^2 + 2k + 1$',
          ],
          correctIndex: 2,
          optionExplanations: [
            'Sai: thiếu số hạng chéo $4k$.',
            'Sai: $2k^2 + 2k$ chỉ bằng nửa đúng ($4k^2 + 4k$).',
            'Đúng: $(2k+1)^2 = 4k^2 + 4k + 1 = 2(2k^2 + 2k) + 1$.',
            'Sai: số hạng giữa phải là $4k$, không phải $2k$.',
          ],
          takeaway: 'Đừng quên $2ab$ khi khai triển hằng đẳng thức $(a+b)^2$!',
        },
      },
      {
        id: 'disc-04-q8',
        difficulty: 'hard',
        title: 'Bác bỏ mệnh đề với lượng từ ∀',
        prompt: 'Để bác bỏ mệnh đề *"Với mọi số nguyên tố $p$, $2^p - 1$ là số nguyên tố"*, ta cần làm gì?',
        hint: 'Thử $p = 11$: $2^{11} - 1 = 2047 = 23 \\times 89$.',
        solutionMarkdown: '**Đáp án đúng:** Nêu đúng 1 phản ví dụ như $p = 11$ ($2047 = 23 \\cdot 89$).',
        mcqExercise: {
          options: [
            'Chứng minh bằng quy nạp',
            'Kiểm tra $p = 2, 3, 5, 7$',
            'Phải bác bỏ với vô hạn số nguyên tố',
            'Chỉ ra 1 phản ví dụ (như $p = 11$)',
          ],
          correctIndex: 3,
          optionExplanations: [
            'Sai: mệnh đề sai nên không quy nạp được.',
            'Sai: với $p=2,3,5,7$ đều đúng ($3,7,31,127$) nhưng chưa kết luận được.',
            'Sai: phủ định $\\forall$ chỉ cần $\\exists$ đúng 1 phần tử sai.',
            'Đúng: $p = 11 \\implies 2^{11}-1 = 2047 = 23\\cdot 89$ (hợp số).',
          ],
          takeaway: 'Thấy $\\forall$ bị nghi sai → tìm ngay 1 phản ví dụ cụ thể!',
        },
      },
    ],
  },

  'disc-05-sets-mappings-self': {
    theoryExtraMarkdown: `### 4. Các phép toán tập hợp & Luật De Morgan cho tập hợp
- **Hợp ($A \\cup B$):** thuộc $A$ hoặc $B$. **Giao ($A \\cap B$):** thuộc cả $A$ và $B$.
- **Hiệu ($A \\setminus B$):** thuộc $A$ nhưng KHÔNG thuộc $B$ (chú ý $A \\setminus B \\neq B \\setminus A$).
- **Hiệu đối xứng ($A \\oplus B$):** $(A \\setminus B) \\cup (B \\setminus A) = (A \\cup B) \\setminus (A \\cap B)$.
- **Phần bù trong vũ trụ $U$:** $\\bar{A} = U \\setminus A$.
- **De Morgan tập hợp:** $\\overline{A \\cup B} = \\bar{A} \\cap \\bar{B}$ và $\\overline{A \\cap B} = \\bar{A} \\cup \\bar{B}$.
- **Tích Đề-các ($A \\times B$):** tập cặp có thứ tự $(a, b)$; số phần tử **$|A \\times B| = |A| \\cdot |B|$**.

### 5. Tập lũy thừa $\\mathcal{P}(A)$ — bẫy hay quên tập rỗng!
- $\\mathcal{P}(A)$ gồm **MỌI tập con** của $A$, bao gồm cả **$\\emptyset$** và **chính $A$**.
- Nếu $|A| = n$ thì **$|\\mathcal{P}(A)| = 2^n$**. (Ví dụ $|\\emptyset| = 0 \\implies |\\mathcal{P}(\\emptyset)| = 2^0 = 1$, vì $\\mathcal{P}(\\emptyset) = \\{\\emptyset\\}$!)

### 6. Phân biệt nhanh Đơn ánh · Toàn ánh · Song ánh ($f: X \\to Y$)
- **Đơn ánh (1-1):** hai đầu vào khác nhau cho hai đầu ra khác nhau ($|X| \\le |Y|$).
- **Toàn ánh (Onto):** mọi $y \\in Y$ đều có ít nhất 1 $x$ bắn tới ($|X| \\ge |Y|$).
- **Song ánh (Bijection):** vừa đơn ánh vừa toàn ánh ($|X| = |Y|$) $\\iff$ **có ánh xạ ngược $f^{-1}$**. Khi $|X| = |Y| = n$, số song ánh đúng bằng **$n!$**.`,
    mindmapNodes: [
      { label: 'Phép toán tập hợp', children: ['∪, ∩, \\, phần bù Ā = U\\A', 'Đối xứng: A⊕B = (A\\B)∪(B\\A)', 'De Morgan đổi ∪ ↔ ∩'] },
      { label: 'Tập lũy thừa & Đề-các', children: ['|P(A)| = 2^|A| (có cả ∅)', '|P(∅)| = 1', '|A × B| = |A| · |B|'] },
      { label: 'Ánh xạ f: X → Y', children: ['Đơn ánh: không trùng ảnh', 'Toàn ánh: phủ kín Y', 'Song ánh: vừa đơn vừa toàn'] },
      { label: 'Đếm song ánh nhanh', children: ['|X| = |Y| = n', 'Số song ánh = n!', 'Tồn tại ngược f⁻¹'] },
    ],
    extraWorkedExamples: [
      {
        title: 'Ví dụ 3: Tính hiệu đối xứng, tích Đề-các & kiểm tra ánh xạ',
        scenario: 'Cho $A = \\{1, 2, 3\\}$, $B = \\{2, 3, 4\\}$, và ánh xạ $f: \\{1,2,3\\} \\to \\{a,b,c\\}$ xác định bởi $f(1)=b, f(2)=a, f(3)=c$.',
        code: `1) Hiệu đối xứng: A ⊕ B = (A \\ B) ∪ (B \\ A) = {1} ∪ {4} = {1, 4}.
2) Số phần tử tích Đề-các: |A × B| = 3 · 3 = 9 cặp có thứ tự.
3) Số tập con của A: |P(A)| = 2³ = 8 tập con (gồm ∅, {1}, ..., {1,2,3}).
4) Xét f: mỗi đầu ra a, b, c có đúng 1 đầu vào => f vừa đơn ánh vừa toàn ánh
   => f là SONG ÁNH, có ánh xạ ngược f⁻¹(a)=2, f⁻¹(b)=1, f⁻¹(c)=3.`,
        output: 'A ⊕ B = {1, 4} | |A × B| = 9 | |P(A)| = 8 | f song ánh.',
        explanation:
          'Nhớ `|P(A)| = 2^n` luôn tính cả `∅` và chính `A` — câu hỏi nhỏ trong Câu 2.1 K26 rất hay chấm điểm chi tiết ý này!',
      },
    ],
    extraExercises: [
      {
        id: 'disc-05-q5',
        difficulty: 'easy',
        title: 'Số phần tử tập lũy thừa P(∅)',
        prompt: 'Tập lũy thừa $\\mathcal{P}(\\emptyset)$ có bao nhiêu phần tử?',
        hint: 'Dùng $|\\mathcal{P}(A)| = 2^{|A|}$ với $|\\emptyset| = 0$.',
        solutionMarkdown: '**Đáp án đúng:** $1$ (vì $\\mathcal{P}(\\emptyset) = \\{\\emptyset\\}$).',
        mcqExercise: {
          options: ['$0$', '$1$', '$2$', 'Không tồn tại'],
          correctIndex: 1,
          optionExplanations: [
            'Sai: chính tập rỗng $\\emptyset$ là 1 tập con của $\\emptyset$.',
            'Đúng: $2^0 = 1$.',
            'Sai: $2^1 = 2$ là cho tập 1 phần tử.',
            'Sai: $\\mathcal{P}(\\emptyset) = \\{\\emptyset\\}$ hoàn toàn xác định.',
          ],
          takeaway: '$|\\mathcal{P}(\\emptyset)| = 2^0 = 1$.',
        },
      },
      {
        id: 'disc-05-q6',
        difficulty: 'medium',
        title: 'Hiệu đối xứng của hai tập hợp',
        prompt: 'Với $A = \\{1, 2, 3\\}$ và $B = \\{2, 3, 4\\}$, tập $A \\oplus B$ bằng:',
        hint: 'Lấy các phần tử chỉ thuộc đúng 1 trong 2 tập.',
        solutionMarkdown: '**Đáp án đúng:** $\\{1, 4\\}$.',
        mcqExercise: {
          options: ['$\\{2, 3\\}$', '$\\{1, 2, 3, 4\\}$', '$\\{1, 4\\}$', '$\\{1\\}$'],
          correctIndex: 2,
          optionExplanations: [
            'Sai: đó là giao $A \\cap B$.',
            'Sai: đó là hợp $A \\cup B$.',
            'Đúng: $(A \\setminus B) \\cup (B \\setminus A) = \\{1, 4\\}$.',
            'Sai: mới lấy $A \\setminus B$, thiếu $B \\setminus A$.',
          ],
          takeaway: 'Hiệu đối xứng = Hợp trừ Giao.',
        },
      },
      {
        id: 'disc-05-q7',
        difficulty: 'easy',
        title: 'Lực lượng tích Đề-các',
        prompt: 'Nếu $|A| = 2$ và $|B| = 3$ thì $|A \\times B|$ bằng:',
        hint: 'Áp dụng quy tắc nhân cho cặp $(a, b)$.',
        solutionMarkdown: '**Đáp án đúng:** $6$.',
        mcqExercise: {
          options: ['$6$', '$5$', '$8$', '$9$'],
          correctIndex: 0,
          optionExplanations: [
            'Đúng: $|A \\times B| = 2 \\cdot 3 = 6$.',
            'Sai: cộng thay vì nhân.',
            'Sai: $2^3 = 8$ là số hàm từ $B$ đến $A$.',
            'Sai: $3^2 = 9$ là số hàm từ $A$ đến $B$.',
          ],
          takeaway: '$|A \\times B| = |A|\\cdot |B|$, còn số hàm $A \\to B$ là $|B|^{|A|}$.',
        },
      },
      {
        id: 'disc-05-q8',
        difficulty: 'medium',
        title: 'Đếm số song ánh hữu hạn',
        prompt: 'Có bao nhiêu **song ánh** từ tập $X = \\{1, 2, 3\\}$ đến tập $Y = \\{a, b, c\\}$?',
        hint: 'Mỗi song ánh tương ứng 1 hoán vị của 3 phần tử đích.',
        solutionMarkdown: '**Đáp án đúng:** $3! = 6$.',
        mcqExercise: {
          options: ['$3$', '$9$', '$27$', '$6$'],
          correctIndex: 3,
          optionExplanations: [
            'Sai: mới chỉ đếm trường hợp tịnh tiến.',
            'Sai: $3^2 = 9$.',
            'Sai: $27 = 3^3$ là tổng số hàm (kể cả không đơn ánh).',
            'Đúng: $3! = 6$ song ánh.',
          ],
          takeaway: 'Số song ánh giữa hai tập $n$ phần tử là $n!$.',
        },
      },
    ],
  },

  'disc-06-counting-inclusion-exclusion': {
    theoryExtraMarkdown: `### 4. Bù trừ 3 tập hợp (Inclusion-Exclusion)
$$|A \\cup B \\cup C| = |A| + |B| + |C| - |A \\cap B| - |A \\cap C| - |B \\cap C| + |A \\cap B \\cap C|$$
Mẹo nhớ dấu đan xen: **+ đơn, − đôi, + ba**!

### 5. Bài toán Chia kẹo Euler (Tổ hợp lặp) — cực hay gặp!
- **Nghiệm nguyên KHÔNG âm ($x_1 + x_2 + \\dots + x_k = n,\\; x_i \\ge 0$):**
  $$C(n + k - 1,\\; k - 1) = C(n + k - 1,\\; n)$$
- **Nghiệm nguyên DƯƠNG ($x_1 + x_2 + \\dots + x_k = n,\\; x_i \\ge 1$):**
  Phát trước mỗi biến $1$ đơn vị (còn lại $n - k$) rồi chia tự do: **$C(n - 1,\\; k - 1)$**!

### 6. Hoán vị lặp & Đếm bù (ít nhất 1)
- Từ có $n$ chữ cái trong đó các chữ giống nhau lặp $n_1, n_2, \\dots$ lần: **$\\dfrac{n!}{n_1!\\, n_2! \\dots}$** *(ví dụ \`MAMA\`: $\\dfrac{4!}{2!2!} = 6$).*
- Khi đề hỏi **"có ít nhất 1..."**, hãy nghĩ ngay tới **Đếm bù = Tổng tất cả − Trường hợp KHÔNG có cái nào** (ngắn hơn rất nhiều so với chia 3–4 trường hợp!).`,
    mindmapNodes: [
      { label: 'Cộng · Nhân · Bù', children: ['Chia TH rời nhau: cộng', 'Làm nối tiếp bước: nhân', 'Ít nhất 1 = Tổng − Không có'] },
      { label: 'Chọn có/không thứ tự', children: ['Xếp hết n: P(n) = n!', 'Có thứ tự k/n: A(n,k)', 'Không thứ tự: C(n,k)'] },
      { label: 'Bù trừ 2 & 3 tập', children: ['2 tập: |A|+|B|−|A∩B|', '3 tập: +đơn −đôi +ba', 'Tránh đếm trùng phần giao'] },
      { label: 'Lặp & Chia kẹo', children: ['Hoán vị lặp: n!/(n₁!n₂!)', 'Nghiệm ≥ 0: C(n+k−1, k−1)', 'Nghiệm ≥ 1: C(n−1, k−1)'] },
    ],
    extraWorkedExamples: [
      {
        title: 'Ví dụ 3: Chia kẹo Euler & Bù trừ 3 tập hợp',
        scenario: '(a) Đếm số nghiệm nguyên không âm và nguyên dương của $x_1 + x_2 + x_3 = 6$. (b) Tính $|A\\cup B\\cup C|$ biết $|A|=30, |B|=25, |C|=20$, giao đôi là $10, 8, 7$, giao ba là $3$.',
        code: `(a) Chia kẹo Euler (n = 6, k = 3):
    - Nghiệm ≥ 0: C(6 + 3 - 1, 3 - 1) = C(8, 2) = 28 nghiệm.
    - Nghiệm ≥ 1: C(6 - 1, 3 - 1)     = C(5, 2) = 10 nghiệm.

(b) Nguyên lý Bù trừ 3 tập:
    |A ∪ B ∪ C| = (30 + 25 + 20) - (10 + 8 + 7) + 3
                = 75 - 25 + 3 = 53 phần tử.`,
        output: '(a) 28 nghiệm ≥ 0; 10 nghiệm ≥ 1  |  (b) |A∪B∪C| = 53.',
        explanation:
          'Luôn kiểm tra kỹ đề viết "nguyên KHÔNG âm ($x_i \\ge 0$)" hay "nguyên DƯƠNG ($x_i \\ge 1$)" — sai 1 chữ là lệch công thức ngay!',
      },
    ],
    extraExercises: [
      {
        id: 'disc-06-q5',
        difficulty: 'medium',
        title: 'Bù trừ 3 tập hợp',
        prompt: 'Cho $|A|=30, |B|=25, |C|=20$, các giao đôi lần lượt $10, 8, 7$, và $|A\\cap B\\cap C|=3$. Tính $|A\\cup B\\cup C|$.',
        hint: 'Áp dụng: cộng đơn, trừ đôi, cộng lại phần giao ba.',
        solutionMarkdown: '**Đáp án đúng:** $53$.',
        mcqExercise: {
          options: ['$50$', '$53$', '$47$', '$75$'],
          correctIndex: 1,
          optionExplanations: [
            'Sai: quên cộng lại phần giao ba ($+3$).',
            'Đúng: $30+25+20 - 10-8-7 + 3 = 53$.',
            'Sai: trừ nhầm phần giao ba thay vì cộng.',
            'Sai: chưa trừ phần đếm trùng.',
          ],
          takeaway: 'Công thức bù trừ 3 tập: $+đơn - đôi + ba$.',
        },
      },
      {
        id: 'disc-06-q6',
        difficulty: 'hard',
        title: 'Số nghiệm nguyên không âm (Chia kẹo)',
        prompt: 'Phương trình $x_1 + x_2 + x_3 = 6$ có bao nhiêu **nghiệm nguyên không âm** ($x_i \\ge 0$)?',
        hint: 'Dùng $C(n + k - 1, k - 1)$ với $n = 6, k = 3$.',
        solutionMarkdown: '**Đáp án đúng:** $C(8, 2) = 28$.',
        mcqExercise: {
          options: ['$10$', '$21$', '$28$', '$36$'],
          correctIndex: 2,
          optionExplanations: [
            'Sai: $10 = C(5,2)$ là số nghiệm nguyên dương ($x_i \\ge 1$).',
            'Sai: $21 = C(7,2)$ là tính nhầm $n+k-2$.',
            'Đúng: $C(6+3-1, 2) = C(8,2) = 28$.',
            'Sai: $36 = C(9,2)$.',
          ],
          takeaway: 'Nghiệm $\\ge 0$: $C(n+k-1, k-1)$; nghiệm $\\ge 1$: $C(n-1, k-1)$.',
        },
      },
      {
        id: 'disc-06-q7',
        difficulty: 'medium',
        title: 'Số nghiệm nguyên dương',
        prompt: 'Cũng phương trình $x_1 + x_2 + x_3 = 6$, có bao nhiêu **nghiệm nguyên dương** ($x_i \\ge 1$)?',
        hint: 'Đặt $y_i = x_i - 1 \\ge 0 \\implies y_1 + y_2 + y_3 = 3$.',
        solutionMarkdown: '**Đáp án đúng:** $C(5, 2) = 10$.',
        mcqExercise: {
          options: ['$10$', '$15$', '$28$', '$6$'],
          correctIndex: 0,
          optionExplanations: [
            'Đúng: $C(6-1, 3-1) = C(5,2) = 10$.',
            'Sai: $15 = C(6,2)$.',
            'Sai: $28$ là nghiệm không âm.',
            'Sai: chỉ đếm vài bộ nghiệm.',
          ],
          takeaway: 'Nghiệm dương luôn nhỏ hơn nghiệm không âm vì phải phát trước $1$ cho mỗi biến.',
        },
      },
      {
        id: 'disc-06-q8',
        difficulty: 'easy',
        title: 'Hoán vị lặp chữ cái',
        prompt: 'Có bao nhiêu cách sắp xếp phân biệt các chữ cái trong từ **`MAMA`**?',
        hint: 'Có 4 chữ cái, trong đó `M` lặp 2 lần và `A` lặp 2 lần.',
        solutionMarkdown: '**Đáp án đúng:** $\\frac{4!}{2!2!} = 6$ cách.',
        mcqExercise: {
          options: ['$4$', '$12$', '$24$', '$6$'],
          correctIndex: 3,
          optionExplanations: [
            'Sai: quá ít.',
            'Sai: mới chia $2!$ một chữ.',
            'Sai: $24 = 4!$ chưa chia phần lặp.',
            'Đúng: $24 / 4 = 6$.',
          ],
          takeaway: 'Chia cho giai thừa số lần lặp của từng ký tự giống nhau!',
        },
      },
    ],
  },
};

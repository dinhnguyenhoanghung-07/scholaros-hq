import type { CurriculumLesson } from './curriculumData';

export const CALCULUS_PART1_LESSONS: CurriculumLesson[] = [
  // =========================================================================
  // C01 · LƯỢNG GIÁC (Phụ lục 10, tr. 224+) — 9 mục lớn
  // HARD RULE: Bỏ mục tổng 2π & tuần hoàn (kể cả trong bảng ôn).
  // HARD RULE: Nhân ba CHỈ gồm sin và cos (không thêm tan/cot nhân ba).
  // =========================================================================
  {
    id: 'calc-01-trig-foundations',
    trackId: 'calculus',
    order: 1,
    chapterId: 'calc-c01',
    chapterTitle: 'C01 · Lượng giác (Phụ lục 10, tr. 224+)',
    chapterLabel: 'C01 · Lượng giác',
    chapterAccent: 'amber',
    difficulty: 'Cơ bản',
    title: 'Hệ thức lượng giác cơ bản & Cung liên quan đặc biệt',
    summary:
      'Phủ C01 mục (1)–(2): điều kiện xác định, góc đặc biệt theo độ/radian, dấu theo góc phần tư và cung −a, π−a, π/2−a, π+a, π/2+a, a+kπ.',
    quickSummary:
      'Nhớ "Nhất cả, Nhì sin, Tam tan, Tứ cos" và quy tắc cung a+kπ: sin/cos nhân (−1)^k, tan/cot giữ nguyên tại nơi xác định.',
    estimatedMinutes: 25,
    theoryMarkdown: `## Phạm vi C01 · Mục (1)–(2) (Phụ lục 10, tr. 224+)

> **Mạch kiến thức:** **Lượng giác (C01)** là nền tảng tính toán cho toàn khóa Toán cao cấp: dấu của $\\sin, \\cos$ và các cung đặc biệt sẽ dùng lặp lại ở **đạo hàm/tích phân lượng giác (C02)**, **tích phân kép trong tọa độ cực (C04)** và **ma trận quay 2D $R_\\alpha$ (C06)**!

> **Lưu ý bám sát đề cương:** Phần ôn tập không tách mục riêng về tổng $2\\pi$ và tính tuần hoàn (kể cả trong bảng tổng hợp).

### 1. Điều kiện xác định (ĐKXĐ) & Hệ thức cơ bản
- $\\sin^2 a + \\cos^2 a = 1$ (đúng với mọi $a \\in \\mathbb{R}$).
- $\\tan a = \\frac{\\sin a}{\\cos a}$ xác định khi $\\cos a \\neq 0 \\iff a \\neq \\frac{\\pi}{2} + k\\pi$ ($k \\in \\mathbb{Z}$).
- $\\cot a = \\frac{\\cos a}{\\sin a}$ xác định khi $\\sin a \\neq 0 \\iff a \\neq k\\pi$ ($k \\in \\mathbb{Z}$).
- $1 + \\tan^2 a = \\frac{1}{\\cos^2 a}$ (khi $\\cos a \\neq 0$); $\\quad 1 + \\cot^2 a = \\frac{1}{\\sin^2 a}$ (khi $\\sin a \\neq 0$).
- $\\tan a \\cdot \\cot a = 1$ (khi $\\sin 2a \\neq 0$, tức cả hai đều xác định).

### 2. Chuyển đổi Độ $\\leftrightarrow$ Radian & Dấu theo góc phần tư
$$\\alpha_{\\text{rad}} = \\alpha_{\\text{deg}} \\cdot \\frac{\\pi}{180}, \\qquad \\alpha_{\\text{deg}} = \\alpha_{\\text{rad}} \\cdot \\frac{180}{\\pi}$$

| Góc phần tư | Khoảng góc | $\\sin a$ | $\\cos a$ | $\\tan a, \\cot a$ |
| --- | --- | --- | --- | --- |
| **I** | $(0; \\frac{\\pi}{2})$ | $+$ | $+$ | $+$ |
| **II** | $(\\frac{\\pi}{2}; \\pi)$ | $+$ | $-$ | $-$ |
| **III** | $(\\pi; \\frac{3\\pi}{2})$ | $-$ | $-$ | $+$ |
| **IV** | $(\\frac{3\\pi}{2}; 2\\pi)$ | $-$ | $+$ | $-$ |

### 3. Cung liên quan đặc biệt & Quy tắc $a + k\\pi$ ($k \\in \\mathbb{Z}$)
- **Đối nhau ($-a$):** $\\cos(-a) = \\cos a$, $\\sin(-a) = -\\sin a$, $\\tan(-a) = -\\tan a$, $\\cot(-a) = -\\cot a$.
- **Bù nhau ($\\pi - a$):** $\\sin(\\pi - a) = \\sin a$, $\\cos(\\pi - a) = -\\cos a$, $\\tan(\\pi - a) = -\\tan a$, $\\cot(\\pi - a) = -\\cot a$.
- **Phụ nhau ($\\frac{\\pi}{2} - a$):** $\\sin(\\frac{\\pi}{2} - a) = \\cos a$, $\\cos(\\frac{\\pi}{2} - a) = \\sin a$, $\\tan(\\frac{\\pi}{2} - a) = \\cot a$, $\\cot(\\frac{\\pi}{2} - a) = \\tan a$.
- **Hơn kém $\\pi$ ($\\pi + a$):** $\\sin(\\pi + a) = -\\sin a$, $\\cos(\\pi + a) = -\\cos a$, $\\tan(\\pi + a) = \\tan a$, $\\cot(\\pi + a) = \\cot a$.
- **Hơn kém $\\frac{\\pi}{2}$ ($\\frac{\\pi}{2} + a$):** $\\sin(\\frac{\\pi}{2} + a) = \\cos a$, $\\cos(\\frac{\\pi}{2} + a) = -\\sin a$, $\\tan(\\frac{\\pi}{2} + a) = -\\cot a$, $\\cot(\\frac{\\pi}{2} + a) = -\\tan a$.
- **Dạng tổng quát $a + k\\pi$ ($k \\in \\mathbb{Z}$):**
  $$\\sin(a + k\\pi) = (-1)^k \\sin a, \\qquad \\cos(a + k\\pi) = (-1)^k \\cos a$$
  $$\\tan(a + k\\pi) = \\tan a \\; (\\cos a \\neq 0), \\qquad \\cot(a + k\\pi) = \\cot a \\; (\\sin a \\neq 0)$$

### 4. Mẹo kiểm tra bằng Casio fx-880BTG PLUS
- Trong \`SETTINGS\` $\\rightarrow$ \`Angle Unit\`, khóa **\`Rad\`** trước khi kiểm tra biểu thức theo radian; chỉ chuyển **\`Deg\`** khi đề cho độ.
- Thay một góc lẻ không đặc biệt (ví dụ $a = 0{,}37\\text{ rad}$) vào hiệu $\\text{VT} - \\text{VP}$: kết quả xấp xỉ $0$ giúp phát hiện ngay lỗi nhầm dấu. *(Cần xác minh trực tiếp nhãn menu tiếng Việt/Anh trên đúng firmware bản PLUS.)*`,
    comparisonTable: {
      title: 'Bảng đối chiếu cung liên quan đặc biệt (tránh nhầm dấu)',
      headers: ['Cung', 'sin', 'cos', 'tan (khi XĐ)', 'cot (khi XĐ)'],
      rows: [
        ['$-a$', '$-\\sin a$', '$\\cos a$', '$-\\tan a$', '$-\\cot a$'],
        ['$\\pi - a$', '$\\sin a$', '$-\\cos a$', '$-\\tan a$', '$-\\cot a$'],
        ['$\\frac{\\pi}{2} - a$', '$\\cos a$', '$\\sin a$', '$\\cot a$', '$\\tan a$'],
        ['$\\pi + a$', '$-\\sin a$', '$-\\cos a$', '$\\tan a$', '$\\cot a$'],
        ['$\\frac{\\pi}{2} + a$', '$\\cos a$', '$-\\sin a$', '$-\\cot a$', '$-\\tan a$'],
        ['$a + k\\pi\\ (k \\in \\mathbb{Z})$', '$(-1)^k \\sin a$', '$(-1)^k \\cos a$', '$\\tan a$', '$\\cot a$'],
      ],
    },
    commonPitfalls: [
      'Quên ghi ĐKXĐ $\\cos a \\neq 0$ cho $\\tan$ và $\\sin a \\neq 0$ cho $\\cot$ trước khi rút gọn $\\tan a \\cdot \\cot a = 1$ hoặc áp dụng $\\tan(a+k\\pi)=\\tan a$.',
      'Nhầm dấu $\\cos(\\frac{\\pi}{2}+a)$: khi $a$ nhọn, $\\frac{\\pi}{2}+a$ ở góc phần tư II nên $\\cos < 0$, do đó $\\cos(\\frac{\\pi}{2}+a) = -\\sin a$.',
      'Quên xét dấu căn bậc hai khi tính $\\cos a = \\pm \\sqrt{1 - \\sin^2 a}$ theo góc phần tư đã cho.',
      'Để máy Casio ở chế độ \`Deg\` khi bấm $\\sin(\\frac{\\pi}{2})$ hoặc $\\tan(1{,}2)$ gây sai kết quả.',
    ],
    workedExamples: [
      {
        title: 'Ví dụ 1 · Rút gọn biểu thức có cung a + kπ và tính giá trị lượng giác',
        scenario:
          'Cho $\\sin a = \\frac{3}{5}$ với $\\frac{\\pi}{2} < a < \\pi$. Tính $\\cos a$, $\\tan a$ và rút gọn $P = \\sin(a + 3\\pi) + \\cos(\\frac{\\pi}{2} + a)$.',
        code: `Bước 1 (ĐKXĐ & Góc phần tư — 0,5đ):
  Vì π/2 < a < π (góc phần tư II) => cos a < 0 và sin a ≠ 0, cos a ≠ 0.

Bước 2 (Tính cos a, tan a — 0,75đ):
  cos a = -√(1 - sin²a) = -√(1 - 9/25) = -4/5.
  tan a = sin a / cos a = (3/5) / (-4/5) = -3/4.

Bước 3 (Áp dụng cung liên quan — 0,5đ):
  sin(a + 3π) = (-1)³ sin a = -sin a.
  cos(π/2 + a) = -sin a.
  => P = -2 sin a.

Bước 4 (Thay số & Kết luận — 0,25đ):
  P = -2 · (3/5) = -6/5.`,
        output: 'cos a = -4/5, tan a = -3/4, P = -6/5',
        explanation:
          'Luôn chốt dấu từ góc phần tư trước khi khai căn. Với $a = 0{,}37\\text{ rad}$, thử trên Casio thấy $\\sin(a+3\\pi) + \\cos(\\frac{\\pi}{2}+a) + 2\\sin a = 0$.',
      },
      {
        title: 'Ví dụ 2: Tính nhanh các cung đặc biệt a + kπ và góc phần tư II–III',
        scenario: 'Biết $\\cos a = -\\frac{3}{5}$ và $\\frac{\\pi}{2} < a < \\pi$. Tính $\\sin a$, $\\tan a$ và $\\cos(\\pi - a)$.',
        code: `Bước 1: Vì π/2 < a < π (góc phần tư II) nên sin a > 0.
Bước 2: sin a = +√(1 - cos²a) = √(1 - 9/25) = 4/5.
Bước 3: tan a = sin a / cos a = (4/5) / (-3/5) = -4/3.
Bước 4: Dùng cung bù: cos(π - a) = -cos a = 3/5.`,
        output: 'sin a = 4/5; tan a = -4/3; cos(π - a) = 3/5.',
        explanation:
          'Luôn kiểm tra dấu theo góc phần tư TRƯỚC khi lấy căn bậc hai $\\pm\\sqrt{1 - \\cos^2 a}$ — đây là chỗ dễ mất điểm nhất ở trắc nghiệm C01!',
      },
    ],
    mindmapNodes: [
      { label: 'Hệ thức & ĐKXĐ', children: ['sin²+cos²=1', 'tan: cos≠0', 'cot: sin≠0'] },
      { label: 'Cung đặc biệt', children: ['-a, π-a, π+a', 'π/2±a (đổi hàm)', 'a+kπ: (-1)^k'] },
      { label: 'Casio check', children: ['Khóa Rad', 'Thử a=0.37 rad'] },
    ],
    exercises: [
      {
        id: 'calc-01-q1',
        difficulty: 'easy',
        title: 'Bẫy dấu góc phần tư khi tìm cos a',
        prompt: 'Cho $\\sin a = \\frac{4}{5}$ và $\\frac{\\pi}{2} < a < \\pi$. Giá trị đúng của $\\cos a$ là:',
        hint: 'Xác định dấu của $\\cos a$ ở góc phần tư II trước khi khai căn.',
        solutionMarkdown:
          '**Đáp án đúng:** $-\\frac{3}{5}$.\n\nỞ góc phần tư II ($\\frac{\\pi}{2} < a < \\pi$), $\\cos a < 0$. Do đó $\\cos a = -\\sqrt{1 - \\frac{16}{25}} = -\\frac{3}{5}$.',
        mcqExercise: {
          options: ['$-\\frac{3}{5}$', '$\\frac{3}{5}$', '$-\\frac{4}{3}$', '$\\frac{3}{4}$'],
          correctIndex: 0,
          optionExplanations: [
            'Đúng: góc phần tư II cho $\\cos a < 0$ nên $\\cos a = -\\sqrt{1 - 16/25} = -3/5$.',
            'Sai: bỏ sót dấu trừ của $\\cos$ ở góc phần tư II.',
            'Sai: đây là giá trị của $\\tan a = \\sin a / \\cos a$, không phải $\\cos a$.',
            'Sai: đây là $-\\cot a$, nhầm định nghĩa hàm.',
          ],
          takeaway: 'Luôn ghi rõ dấu theo góc phần tư trước khi lấy căn bậc hai.',
        },
      },
      {
        id: 'calc-01-q2',
        difficulty: 'easy',
        title: 'Biểu thức cung liên quan a + kπ',
        prompt: 'Với mọi $k \\in \\mathbb{Z}$ và $a \\in \\mathbb{R}$, giá trị của $\\cos(a + k\\pi)$ bằng:',
        hint: 'Thử $k = 1$ ($\\cos(a+\\pi) = -\\cos a$) và $k = 2$.',
        solutionMarkdown:
          '**Đáp án đúng:** $(-1)^k \\cos a$.\n\nMỗi lần cộng $\\pi$ thì $\\cos$ đổi dấu một lần, nên cộng $k\\pi$ sẽ nhân $(-1)^k$.',
        mcqExercise: {
          options: ['$\\cos a$', '$(-1)^k \\cos a$', '$(-1)^{k+1} \\cos a$', '$\\sin a$'],
          correctIndex: 1,
          optionExplanations: [
            'Sai: chỉ đúng khi $k$ chẵn, sai khi $k$ lẻ (ví dụ $k=1$).',
            'Đúng: cộng $k\\pi$ làm $\\cos$ đổi dấu theo $(-1)^k$.',
            'Sai: khi $k=0$ sẽ cho $-\\cos a \\neq \\cos a$.',
            'Sai: chỉ các cung lệch $\\frac{\\pi}{2}$ mới đổi chéo $\\cos \\leftrightarrow \\sin$.',
          ],
          takeaway: 'Cung $a + k\\pi$: sin và cos nhân $(-1)^k$; tan và cot giữ nguyên khi XĐ.',
        },
      },
      {
        id: 'calc-01-q3',
        difficulty: 'medium',
        title: 'Rút gọn cung π/2 + a',
        prompt: 'Biểu thức $\\sin\\left(\\frac{\\pi}{2} + a\\right) + \\cos\\left(\\frac{\\pi}{2} + a\\right)$ bằng:',
        hint: 'Đổi chéo $\\sin \\leftrightarrow \\cos$ và kiểm tra dấu khi $a$ là góc nhọn.',
        solutionMarkdown:
          '**Đáp án đúng:** $\\cos a - \\sin a$.\n\nTa có $\\sin(\\frac{\\pi}{2}+a) = \\cos a$ và $\\cos(\\frac{\\pi}{2}+a) = -\\sin a$.',
        mcqExercise: {
          options: ['$-\\cos a - \\sin a$', '$\\cos a + \\sin a$', '$\\cos a - \\sin a$', '$\\sin a - \\cos a$'],
          correctIndex: 2,
          optionExplanations: [
            'Sai: nhầm dấu $\\sin(\\frac{\\pi}{2}+a)$, thực tế góc phần tư II có $\\sin > 0$.',
            'Sai: quên dấu trừ của $\\cos(\\frac{\\pi}{2}+a) = -\\sin a$.',
            'Đúng: $\\sin(\\frac{\\pi}{2}+a) = \\cos a$ và $\\cos(\\frac{\\pi}{2}+a) = -\\sin a$.',
            'Sai: ngược dấu cả hai hạng tử.',
          ],
          takeaway: 'Thử nhanh $a = 0$ để soi dấu tức thì: $\\sin(\\pi/2)+\\cos(\\pi/2)=1=\\cos 0-\\sin 0$.',
        },
      },
      {
        id: 'calc-01-q4',
        difficulty: 'medium',
        title: 'Điều kiện xác định của tan(a + kπ)',
        prompt: 'Khẳng định $\\tan(a + k\\pi) = \\tan a$ ($k \\in \\mathbb{Z}$) chỉ hợp lệ khi:',
        hint: 'Mẫu số của $\\tan a = \\frac{\\sin a}{\\cos a}$ phải khác $0$.',
        solutionMarkdown:
          '**Đáp án đúng:** $a \\neq \\frac{\\pi}{2} + m\\pi$ ($m \\in \\mathbb{Z}$).\n\nĐó là điều kiện $\\cos a \\neq 0$ để cả hai vế đều xác định.',
        mcqExercise: {
          options: [
            '$a \\neq m\\pi$ ($m \\in \\mathbb{Z}$)',
            '$a > 0$ và $a \\neq \\pi$',
            'Mọi $a \\in \\mathbb{R}$ không cần điều kiện',
            '$a \\neq \\frac{\\pi}{2} + m\\pi$ ($m \\in \\mathbb{Z}$)',
          ],
          correctIndex: 3,
          optionExplanations: [
            'Sai: đó là ĐKXĐ của $\\cot a$ ($\\sin a \\neq 0$), không phải $\\tan a$.',
            'Sai: $\\tan a$ hoàn toàn xác định với góc âm nếu $\\cos a \\neq 0$.',
            'Sai: tại $a = \\frac{\\pi}{2}$ cả hai vế đều không xác định (KXĐ).',
            'Đúng: $\\tan a$ và $\\tan(a+k\\pi)$ cùng xác định khi $\\cos a \\neq 0$.',
          ],
          takeaway: 'Mọi biến đổi chứa $\\tan/\\cot$ đều phải kiểm tra mẫu khác $0$.',
        },
      },
    ],
  },
  {
    id: 'calc-02-trig-formulas-apps',
    trackId: 'calculus',
    order: 2,
    chapterId: 'calc-c01',
    chapterTitle: 'C01 · Lượng giác (Phụ lục 10, tr. 224+)',
    chapterLabel: 'C01 · Lượng giác',
    chapterAccent: 'amber',
    difficulty: 'Trung bình',
    title: 'Công thức biến đổi lượng giác & Ứng dụng thực tế',
    summary:
      'Phủ C01 mục (3)–(9): cộng/trừ sin–cos–tan–cot, nhân đôi (3 dạng cos 2a), hạ bậc 2 & 3, nhân ba (chỉ sin/cos), tích↔tổng và ứng dụng đo đạc.',
    quickSummary:
      'Giữ đủ 3 dạng cos 2a, hạ bậc 2/3 để tính tích phân C02, nhớ thứ tự cos(a−b)−cos(a+b) ở sin·sin; không đưa tan/cot nhân ba.',
    estimatedMinutes: 35,
    theoryMarkdown: `## Phạm vi C01 · Mục (3)–(9) (Phụ lục 10, tr. 224+)

> **Mạch kiến thức:** Nối tiếp **Bài 01 (Hệ thức & Cung đặc biệt)**, công thức **hạ bậc** ($\\sin^2 a, \\cos^2 a$) và **biến đổi tích thành tổng** ở bài này là vũ khí số 1 để tính **nguyên hàm & tích phân lượng giác ở Bài 04** cũng như **tích phân tọa độ cực ở Bài 10**!

> **Lưu ý bám sát đề cương:** Phần công thức nhân ba **chỉ gồm $\\sin 3a$ và $\\cos 3a$** (không thêm $\\tan 3a, \\cot 3a$).

### 3. Công thức cộng và trừ
- $\\sin(a \\pm b) = \\sin a \\cos b \\pm \\cos a \\sin b$
- $\\cos(a \\pm b) = \\cos a \\cos b \\mp \\sin a \\sin b$
- $\\tan(a \\pm b) = \\frac{\\tan a \\pm \\tan b}{1 \\mp \\tan a \\tan b}$ (khi các biểu thức xác định)
- $\\cot(a \\pm b) = \\frac{\\cot a \\cot b \\mp 1}{\\cot b \\pm \\cot a}$ (khi các biểu thức xác định)

### 4. Công thức nhân đôi (đủ 3 dạng của $\\cos 2a$)
$$\\sin 2a = 2\\sin a \\cos a, \\qquad \\tan 2a = \\frac{2\\tan a}{1 - \\tan^2 a}$$
$$\\cos 2a = \\cos^2 a - \\sin^2 a = 2\\cos^2 a - 1 = 1 - 2\\sin^2 a$$

### 5. Hạ bậc 2 và Hạ bậc 3 (xương sống khi tính nguyên hàm C02)
- **Hạ bậc 2:** $\\sin^2 a = \\frac{1 - \\cos 2a}{2}$, $\\quad \\cos^2 a = \\frac{1 + \\cos 2a}{2}$, $\\quad \\tan^2 a = \\frac{1 - \\cos 2a}{1 + \\cos 2a}$ ($\\cos 2a \\neq -1$).
- **Hạ bậc 3:** $\\sin^3 a = \\frac{3\\sin a - \\sin 3a}{4}$, $\\quad \\cos^3 a = \\frac{3\\cos a + \\cos 3a}{4}$.

### 6. Công thức nhân ba (chỉ $\\sin$ và $\\cos$)
$$\\sin 3a = 3\\sin a - 4\\sin^3 a, \\qquad \\cos 3a = 4\\cos^3 a - 3\\cos a$$

### 7. Tích thành tổng (chú ý thứ tự $a - b$!)
- $\\cos a \\cos b = \\frac{1}{2}[\\cos(a - b) + \\cos(a + b)]$
- $\\sin a \\sin b = \\frac{1}{2}[\\cos(a - b) - \\cos(a + b)]$ *(rất hay đảo nhầm dấu thành $\\cos(a+b)-\\cos(a-b)$!)*
- $\\sin a \\cos b = \\frac{1}{2}[\\sin(a - b) + \\sin(a + b)]$

### 8. Tổng thành tích (gồm cả $\\tan, \\cot$)
- $\\cos u + \\cos v = 2\\cos\\frac{u+v}{2}\\cos\\frac{u-v}{2}$, $\\quad \\cos u - \\cos v = -2\\sin\\frac{u+v}{2}\\sin\\frac{u-v}{2}$
- $\\sin u + \\sin v = 2\\sin\\frac{u+v}{2}\\cos\\frac{u-v}{2}$, $\\quad \\sin u - \\sin v = 2\\cos\\frac{u+v}{2}\\sin\\frac{u-v}{2}$
- $\\tan a \\pm \\tan b = \\frac{\\sin(a \\pm b)}{\\cos a \\cos b}$, $\\quad \\cot a \\pm \\cot b = \\frac{\\sin(b \\pm a)}{\\sin a \\sin b}$ (khi mẫu $\\neq 0$).

### 9. Ứng dụng thực tế (Đo chiều cao, khoảng cách, độ dốc)
- Luôn **vẽ hình tam giác vuông**, ghi rõ **đơn vị đo** (m, cm) và khóa đúng chế độ góc **\`Deg\`** khi đề cho độ (ví dụ $30^\\circ, 42^\\circ$).
- Phân biệt rõ bài toán **độ dốc** định nghĩa theo $\\tan\\alpha = \\frac{\\Delta h}{d_{\\text{ngang}}}$ (phổ biến trong xây dựng/đường bộ) hay $\\sin\\alpha = \\frac{\\Delta h}{L_{\\text{dốc}}}$.`,
    comparisonTable: {
      title: 'Nhóm công thức biến đổi hay dùng nhất trong bài thi & tích phân',
      headers: ['Nhóm', 'Công thức', 'Lưu ý chống mất điểm'],
      rows: [
        ['Nhân đôi', '$\\cos 2a = 1 - 2\\sin^2 a = 2\\cos^2 a - 1$', 'Chọn đúng dạng để triệt tiêu số $1$'],
        ['Hạ bậc 2', '$\\sin^2 a = \\frac{1-\\cos 2a}{2},\\; \\cos^2 a = \\frac{1+\\cos 2a}{2}$', 'Dùng trực tiếp cho $\\int \\sin^2 x\\,dx$'],
        ['Hạ bậc 3', '$\\sin^3 a = \\frac{3\\sin a - \\sin 3a}{4},\\; \\cos^3 a = \\frac{3\\cos a + \\cos 3a}{4}$', 'Dấu $-$ ở $\\sin^3$, dấu $+$ ở $\\cos^3$'],
        ['Tích $\\to$ Tổng', '$\\sin a\\sin b = \\frac{1}{2}[\\cos(a-b) - \\cos(a+b)]$', 'Đứng trước luôn là $\\cos(a-b)$'],
        ['Tổng tan/cot', '$\\tan a - \\tan b = \\frac{\\sin(a-b)}{\\cos a\\cos b}$, $\\cot a - \\cot b = \\frac{\\sin(b-a)}{\\sin a\\sin b}$', 'Chú ý đảo $b-a$ ở $\\cot$!'],
      ],
    },
    commonPitfalls: [
      'Viết ngược dấu thành $\\sin a \\sin b = \\frac{1}{2}[\\cos(a+b) - \\cos(a-b)]$ dẫn tới sai luôn nguyên hàm $\\int \\sin(3x)\\sin(x)\\,dx$ ở C02.',
      'Nhầm thứ tự tử số ở $\\cot a - \\cot b$: phải là $\\frac{\\sin(b - a)}{\\sin a \\sin b}$ (không phải $\\sin(a - b)$).',
      'Quên đổi chế độ Casio về \`Deg\` khi tính chiều cao $h = d \\cdot \\tan(35^\\circ)$, hoặc nhầm độ dốc $\\tan\\alpha$ với $\\sin\\alpha$.',
      'Viết sai dấu công thức nhân ba: $\\sin 3a = 3\\sin a - 4\\sin^3 a$ (3 trước 4), còn $\\cos 3a = 4\\cos^3 a - 3\\cos a$ (4 trước 3).',
    ],
    workedExamples: [
      {
        title: 'Ví dụ · Biến đổi tích thành tổng & Ứng dụng đo chiều cao cột cờ',
        scenario:
          'Phần A: Rút gọn $E = 2\\sin 3x \\sin x + \\cos 4x$. Phần B: Đứng cách chân cột cờ $20\\text{ m}$ (mắt ngang mặt đất), đo góc nâng tới đỉnh là $30^\\circ$. Tính chiều cao cột cờ.',
        code: `Phần A — Biến đổi (barem 1,0đ):
  Áp dụng sin a sin b = (1/2)[cos(a - b) - cos(a + b)] với a = 3x, b = x:
    2 sin(3x) sin(x) = cos(2x) - cos(4x).
  => E = cos(2x) - cos(4x) + cos(4x) = cos(2x).
  (Thử Casio Rad với x = 0,37: 2sin(1,11)sin(0,37)+cos(1,48)-cos(0,74) ≈ 0.)

Phần B — Đo chiều cao (barem 1,0đ):
  Tam giác vuông tại chân cột: h = 20 · tan(30°) [khóa Deg].
  => h = 20 · (√3 / 3) = (20√3)/3 ≈ 11,55 m.`,
        output: 'E = cos(2x); h = 20√3/3 ≈ 11,55 m',
        explanation:
          'Phần A kiểm tra đúng dấu $a - b$ ở công thức tích thành tổng; Phần B rèn vẽ hình, ghi đơn vị m và phân biệt \`Deg\` / \`Rad\`.',
      },
      {
        title: 'Ví dụ 2: Ứng dụng hạ bậc và tích thành tổng để chuẩn bị tính tích phân',
        scenario: 'Rút gọn $A = \\sin^2 x + \\sin 3x \\cdot \\cos x$ về tổng các hàm bậc nhất theo $\\sin, \\cos$.',
        code: `Bước 1 (Hạ bậc):   sin²x = (1 - cos 2x) / 2.
Bước 2 (Tích→Tổng): sin 3x · cos x = 1/2 · [sin(3x + x) + sin(3x - x)]
                                   = 1/2 · (sin 4x + sin 2x).
Bước 3 (Gộp gọn):  A = 1/2 - (1/2)cos 2x + (1/2)sin 4x + (1/2)sin 2x.`,
        output: 'A = 1/2 - (1/2)cos 2x + (1/2)sin 2x + (1/2)sin 4x.',
        explanation:
          'Sau khi hạ bậc và đổi tích thành tổng, mọi số hạng đều là bậc 1 nên ở Chương 2 bạn lấy nguyên hàm từng số hạng trong 5 giây!',
      },
    ],
    mindmapNodes: [
      { label: 'Nhân đôi & Hạ bậc', children: ['3 dạng cos 2a', 'sin²=(1-cos2a)/2', 'cos³=(3cos+cos3)/4'] },
      { label: 'Nhân ba', children: ['sin 3a = 3s - 4s³', 'cos 3a = 4c³ - 3c'] },
      { label: 'Tích ↔ Tổng', children: ['sin·sin: cos(a-b)-cos(a+b)', 'cot a - cot b: sin(b-a)'] },
    ],
    exercises: [
      {
        id: 'calc-02-q1',
        difficulty: 'easy',
        title: 'Thứ tự dấu trong công thức tích thành tổng sin a sin b',
        prompt: 'Công thức đúng của $\\sin a \\sin b$ là:',
        hint: 'Thử $a = b = \\frac{\\pi}{2}$: vế trái bằng $1$.',
        solutionMarkdown:
          '**Đáp án đúng:** $\\frac{1}{2}[\\cos(a-b) - \\cos(a+b)]$.\n\nKiểm tra nhanh tại $a = b = \\frac{\\pi}{2}$: $\\frac{1}{2}[\\cos 0 - \\cos \\pi] = \\frac{1}{2}(1 - (-1)) = 1$.',
        mcqExercise: {
          options: [
            '$\\frac{1}{2}[\\cos(a+b) - \\cos(a-b)]$',
            '$\\frac{1}{2}[\\cos(a-b) - \\cos(a+b)]$',
            '$\\frac{1}{2}[\\cos(a-b) + \\cos(a+b)]$',
            '$\\frac{1}{2}[\\sin(a+b) - \\sin(a-b)]$',
          ],
          correctIndex: 1,
          optionExplanations: [
            'Sai: ngược dấu; thử $a=b=\\pi/2$ cho $-1$ thay vì $+1$.',
            'Đúng: đứng trước là $\\cos(a-b)$, sau là $-\\cos(a+b)$.',
            'Sai: đó là công thức của $\\cos a \\cos b$.',
            'Sai: đó là công thức của $\\cos a \\sin b$.',
          ],
          takeaway: 'Luôn kiểm tra bằng $a = b = \\pi/2$ khi sợ đảo dấu $\\sin a \\sin b$.',
        },
      },
      {
        id: 'calc-02-q2',
        difficulty: 'easy',
        title: 'Hạ bậc ba của cos³a',
        prompt: 'Khai triển hạ bậc đúng của $\\cos^3 a$ là:',
        hint: 'Từ $\\cos 3a = 4\\cos^3 a - 3\\cos a$, rút $\\cos^3 a$.',
        solutionMarkdown:
          '**Đáp án đúng:** $\\frac{3\\cos a + \\cos 3a}{4}$.\n\nThử $a = 0$: $\\frac{3 + 1}{4} = 1 = \\cos^3 0$.',
        mcqExercise: {
          options: [
            '$\\frac{3\\cos a - \\cos 3a}{4}$',
            '$\\frac{3\\sin a - \\sin 3a}{4}$',
            '$\\frac{3\\cos a + \\cos 3a}{4}$',
            '$\\frac{4\\cos a + \\cos 3a}{3}$',
          ],
          correctIndex: 2,
          optionExplanations: [
            'Sai: thử $a = 0$ cho $2/4 = 1/2 \\neq 1$.',
            'Sai: đó là hạ bậc của $\\sin^3 a$.',
            'Đúng: suy trực tiếp từ $\\cos 3a = 4\\cos^3 a - 3\\cos a$.',
            'Sai: hoán đổi nhầm hệ số 3 và 4.',
          ],
          takeaway: 'Thử $a = 0$ kiểm chứng ngay: $\\cos^3 0 = 1$, $\\frac{3+1}{4} = 1$.',
        },
      },
      {
        id: 'calc-02-q3',
        difficulty: 'medium',
        title: 'Hiệu hai hàm cot',
        prompt: 'Khi $\\sin a \\neq 0$ và $\\sin b \\neq 0$, hiệu $\\cot a - \\cot b$ bằng:',
        hint: 'Quy đồng $\\frac{\\cos a}{\\sin a} - \\frac{\\cos b}{\\sin b}$ rồi thu gọn tử số.',
        solutionMarkdown:
          '**Đáp án đúng:** $\\frac{\\sin(b - a)}{\\sin a \\sin b}$.\n\nTử số là $\\cos a \\sin b - \\sin a \\cos b = \\sin(b - a)$.',
        mcqExercise: {
          options: [
            '$\\frac{\\sin(a - b)}{\\sin a \\sin b}$',
            '$\\frac{\\sin(a + b)}{\\sin a \\sin b}$',
            '$\\frac{\\cos(b - a)}{\\sin a \\sin b}$',
            '$\\frac{\\sin(b - a)}{\\sin a \\sin b}$',
          ],
          correctIndex: 3,
          optionExplanations: [
            'Sai: ngược dấu tử số; thử $a=\\pi/6, b=\\pi/3$ thấy $\\cot a - \\cot b > 0$.',
            'Sai: đó là công thức của tổng $\\cot a + \\cot b$.',
            'Sai: tử số phải là hàm $\\sin$, không phải $\\cos$.',
            'Đúng: $\\frac{\\sin b\\cos a - \\cos b\\sin a}{\\sin a\\sin b} = \\frac{\\sin(b-a)}{\\sin a\\sin b}$.',
          ],
          takeaway: 'Nhớ mẹo "cot trừ ngược góc": $\\cot a - \\cot b$ có tử là $\\sin(b-a)$.',
        },
      },
      {
        id: 'calc-02-q4',
        difficulty: 'medium',
        title: 'Ứng dụng độ dốc và góc nâng thực tế',
        prompt: 'Một con dốc dài theo phương ngang $120\\text{ m}$ và cao thêm $15\\text{ m}$. Theo quy ước xây dựng, độ dốc theo $\\tan\\alpha$ bằng:',
        hint: 'Độ dốc theo phương ngang là tỉ số độ chênh cao chia hình chiếu ngang.',
        solutionMarkdown:
          '**Đáp án đúng:** $12{,}5\\%$.\n\nTa có $\\tan\\alpha = \\frac{15}{120} = \\frac{1}{8} = 0{,}125 = 12{,}5\\%$.',
        mcqExercise: {
          options: ['$12{,}5\\%$', '$8\\%$', '$15\\%$', '$12\\%$'],
          correctIndex: 0,
          optionExplanations: [
            'Đúng: $\\tan\\alpha = 15/120 = 0{,}125 = 12{,}5\\%$.',
            'Sai: nghịch đảo tỉ số $120/15$ rồi hiểu nhầm sang phần trăm.',
            'Sai: lấy thẳng độ cao $15$ làm phần trăm mà chưa chia $120$.',
            'Sai: làm tròn/tính nhẩm sai phép chia $15/120$.',
          ],
          takeaway: 'Luôn kiểm tra rõ đơn vị và quy ước độ dốc ($\\tan\\alpha$ vs $\\sin\\alpha$).',
        },
      },
    ],
  },

  // =========================================================================
  // C02 · HÀM SỐ MỘT BIẾN (Chương 3, tr. 43) — 6 mục (3.1–3.6)
  // =========================================================================
  {
    id: 'calc-03-single-diff',
    trackId: 'calculus',
    order: 3,
    chapterId: 'calc-c02',
    chapterTitle: 'C02 · Hàm số một biến (Chương 3, tr. 43)',
    chapterLabel: 'C02 · Hàm số một biến',
    chapterAccent: 'teal',
    difficulty: 'Cơ bản',
    title: '3.1–3.2 · Đạo hàm (Cơ bản ↔ Hàm hợp, Cấp cao) & Vi phân',
    summary:
      'Phủ C02 mục 3.1 (tr. 44–47) & 3.2 (tr. 47, 49): quy tắc đạo hàm, bảng đặt cạnh hàm cơ bản và hàm hợp, đạo hàm cấp cao và vi phân cấp 1–2.',
    quickSummary:
      'Luôn nhân thêm u′ khi gặp hàm hợp; ghi nhớ d²y = y″dx² chỉ đúng khi x là biến độc lập (không bất biến dạng).',
    estimatedMinutes: 30,
    theoryMarkdown: `## Phạm vi C02 · Mục 3.1–3.2 (tr. 44–49)

> **Mạch kiến thức:** Bước vào **Chương 2 (Giải tích 1 biến)**, kỹ năng đạo hàm hàm hợp $(f(u))' = f'(u)\\cdot u'$ và vi phân $dy = y'dx$ không chỉ dùng cho bài tối ưu ở **Bài 05**, mà còn là nền tảng trực tiếp cho **đổi biến tích phân (Bài 04)** và **đạo hàm riêng hàm 2 biến (Bài 07)**!

### Quy trình tính đạo hàm không bao giờ thiếu nhân tử $u'$ + Kiểm chứng Casio
1. **Nhận diện vỏ ngoài cùng** (mũ $u^\\alpha$, $e^u$, $\\ln u$, $\\sin u$, $\\arctan u$) rồi "bóc từng lớp" từ ngoài vào trong, mỗi lớp nhân thêm đạo hàm phần ruột $u'$.
2. **Đạo hàm cấp 2 & vi phân cấp 2:** $d^2 y = y''(x)\\,dx^2$ (khi $x$ là biến độc lập).
3. **Kiểm tra nhanh trên Casio fx-880BTG PLUS:** \`CATALOG → Func Analysis → Derivative (d/dx)\`, bấm giá trị đạo hàm tại $x = 1.23$ rồi so với biểu thức bạn vừa tính tay (khóa chế độ Rad nếu có hàm lượng giác!).

### 3.1. Định nghĩa & Quy tắc tính đạo hàm
- Định nghĩa tại $x_0$: $f'(x_0) = \\lim_{\\Delta x \\to 0} \\frac{f(x_0 + \\Delta x) - f(x_0)}{\\Delta x}$.
- Tuyến tính & Tích/Thương: $(u \\pm v)' = u' \\pm v'$, $(ku)' = ku'$, $(uv)' = u'v + uv'$, $\\left(\\frac{u}{v}\\right)' = \\frac{u'v - uv'}{v^2}$ ($v \\neq 0$).
- **Quy tắc dây chuyền (hàm hợp):** $[f(u(x))]' = f'(u) \\cdot u'(x)$.
- **Đạo hàm cấp cao:** $y^{(n)} = (y^{(n-1)})'$. Ví dụ $(e^{kx})^{(n)} = k^n e^{kx}$; $(\\sin x)^{(n)} = \\sin(x + \\frac{n\\pi}{2})$.

### 3.2. Vi phân cấp một và cấp cao
- **Vi phân cấp một:** $dy = y'(x)\\,dx = f'(x)\\,dx$ *(có tính bất biến dạng: $dy = f'(u)\\,du$ ngay cả khi $u = u(x)$)*.
- **Vi phân cấp hai (với $x$ là biến độc lập):** $d^2 y = d(dy) = y''(x)\\,(dx)^2 = y''(x)\\,dx^2$.
- **Cấp $n$ (với $x$ độc lập):** $d^n y = y^{(n)}(x)\\,dx^n$.
- **Bẫy tự luận:** Vi phân cấp 2 **không** có tính bất biến dạng khi $u = u(x)$: $d^2 y = f''(u)(du)^2 + f'(u)\\,d^2 u$ (thường bị quên số hạng thứ hai!).`,
    comparisonTable: {
      title: 'Bảng đạo hàm cơ bản ↔ hàm hợp đặt cạnh nhau (tr. 44–47)',
      headers: ['Hàm cơ bản ($x$)', 'Đạo hàm theo $x$', 'Hàm hợp ($u = u(x)$)', 'Đạo hàm theo $x$'],
      rows: [
        ['$x^\\alpha$', '$\\alpha x^{\\alpha-1}$', '$u^\\alpha$', '$\\alpha u^{\\alpha-1} \\cdot u\'$'],
        ['$\\sqrt{x}$', '$\\frac{1}{2\\sqrt{x}}$', '$\\sqrt{u}$', '$\\frac{u\'}{2\\sqrt{u}}$'],
        ['$e^x$', '$e^x$', '$e^u$', '$e^u \\cdot u\'$'],
        ['$\\ln x$', '$\\frac{1}{x}$', '$\\ln u$', '$\\frac{u\'}{u}$'],
        ['$\\sin x$ / $\\cos x$', '$\\cos x$ / $-\\sin x$', '$\\sin u$ / $\\cos u$', '$u\'\\cos u$ / $-u\'\\sin u$'],
        ['$\\tan x$ / $\\cot x$', '$\\frac{1}{\\cos^2 x}$ / $-\\frac{1}{\\sin^2 x}$', '$\\tan u$ / $\\cot u$', '$\\frac{u\'}{\\cos^2 u}$ / $-\\frac{u\'}{\\sin^2 u}$'],
        ['$\\arcsin x$ / $\\arctan x$', '$\\frac{1}{\\sqrt{1-x^2}}$ / $\\frac{1}{1+x^2}$', '$\\arcsin u$ / $\\arctan u$', '$\\frac{u\'}{\\sqrt{1-u^2}}$ / $\\frac{u\'}{1+u^2}$'],
      ],
    },
    commonPitfalls: [
      'Quên nhân $u\'$ khi lấy đạo hàm hàm hợp (VD: viết $(\\sin 3x)\' = \\cos 3x$ thay vì $3\\cos 3x$).',
      'Ghi thiếu $dx$ trong vi phân cấp một ($dy = 2x$ thay vì $dy = 2x\\,dx$) hoặc thiếu $dx^2$ ở $d^2 y$.',
      'Ngộ nhận vi phân cấp hai bất biến dạng khi $u = u(x)$: quên cộng $f\'(u)\\,d^2 u$.',
      'Đạo hàm $\\ln|u|$ vẫn bằng $\\frac{u\'}{u}$ (với $u \\neq 0$), đừng giữ lại dấu giá trị tuyệt đối ở mẫu.',
    ],
    workedExamples: [
      {
        title: 'Ví dụ · Đạo hàm hàm hợp & Vi phân cấp 2 của y = x·e^(2x)',
        scenario: 'Tính $y\'$, $y\'\'$ và vi phân $dy, d^2 y$ (với $x$ là biến độc lập) của $y = x e^{2x}$.',
        code: `Bước 1 (Đạo hàm cấp 1 — 0,5đ):
  y' = (x)' e^(2x) + x (e^(2x))' = e^(2x) + 2x e^(2x) = (1 + 2x) e^(2x).

Bước 2 (Vi phân cấp 1 — 0,5đ):
  dy = (1 + 2x) e^(2x) dx.

Bước 3 (Đạo hàm cấp 2 — 0,75đ):
  y'' = (1 + 2x)' e^(2x) + (1 + 2x)(e^(2x))'
      = 2e^(2x) + 2(1 + 2x)e^(2x) = (4 + 4x) e^(2x).

Bước 4 (Vi phân cấp 2 & Kiểm tra Casio — 0,25đ):
  d²y = 4(1 + x) e^(2x) dx².
  Casio (Rad): kiểm tra d/dx(x·e^(2x))|_{x=1} = 3e² ≈ 22,1672.`,
        output: "y' = (1+2x)e^(2x); d²y = 4(1+x)e^(2x) dx²",
        explanation:
          'Luôn gom nhân tử chung $e^{2x}$ trước khi tính tiếp đạo hàm cấp 2 để tránh nhân nhầm nhiều hạng tử.',
      },
      {
        title: 'Ví dụ 2: Tính đạo hàm cấp 2 và vi phân cấp 2 của hàm hợp y = e^(2x) · sin x',
        scenario: 'Áp dụng quy tắc tích $(uv)' + "'" + ' = u' + "'" + 'v + uv' + "'" + '$ kết hợp đạo hàm hàm hợp $(e^{2x})' + "'" + ' = 2e^{2x}$.',
        code: `Bước 1 (Đạo hàm cấp 1):
  y' = (e^(2x))'·sin x + e^(2x)·(sin x)'
     = 2e^(2x)sin x + e^(2x)cos x = e^(2x)(2sin x + cos x).
Bước 2 (Đạo hàm cấp 2):
  y'' = 2e^(2x)(2sin x + cos x) + e^(2x)(2cos x - sin x)
      = e^(2x)(3sin x + 4cos x).
Bước 3 (Vi phân cấp 2):
  d²y = y'' dx² = e^(2x)(3sin x + 4cos x) dx².`,
        output: 'y′ = e^(2x)(2sin x + cos x); d²y = e^(2x)(3sin x + 4cos x) dx².',
        explanation:
          'Luôn đặt nhân tử chung `e^(2x)` ngay sau bước 1 để tính `y″` gọn gấp đôi và ít nhầm dấu!',
      },
    ],
    mindmapNodes: [
      { label: 'Đạo hàm (3.1)', children: ['Tích/Thương', 'Hàm hợp ×u′', 'Cấp cao y^(n)'] },
      { label: 'Vi phân (3.2)', children: ['dy = y′dx (bất biến)', 'd²y = y″dx² (x độc lập)'] },
    ],
    exercises: [
      {
        id: 'calc-03-q1',
        difficulty: 'easy',
        title: 'Bẫy quên nhân u′ trong hàm hợp',
        prompt: 'Đạo hàm của $y = \\ln(x^2 + 1)$ là:',
        hint: 'Áp dụng $(\\ln u)\' = \\frac{u\'}{u}$ với $u = x^2 + 1$.',
        solutionMarkdown:
          '**Đáp án đúng:** $\\frac{2x}{x^2 + 1}$.\n\nVì $u = x^2 + 1 > 0$ và $u\' = 2x$.',
        mcqExercise: {
          options: ['$\\frac{1}{x^2 + 1}$', '$\\frac{2}{x^2 + 1}$', '$\\frac{2x}{x^2 + 1}$', '$\\frac{x}{x^2 + 1}$'],
          correctIndex: 2,
          optionExplanations: [
            'Sai: quên nhân đạo hàm của hàm trong $u\' = 2x$.',
            'Sai: đạo hàm của $x^2$ là $2x$, không phải $2$.',
            'Đúng: $(\\ln u)\' = u\'/u = 2x/(x^2 + 1)$.',
            'Sai: thiếu hệ số $2$ của $(x^2)\'$.',
          ],
          takeaway: 'Thấy hàm lồng nhau là phản xạ viết thêm $\\cdot u\'$ ngay.',
        },
      },
      {
        id: 'calc-03-q2',
        difficulty: 'easy',
        title: 'Đạo hàm cấp 3 của hàm mũ',
        prompt: 'Với $y = e^{-2x}$, đạo hàm cấp ba $y\'\'\'(x)$ bằng:',
        hint: 'Mỗi lần đạo hàm nhân thêm hệ số $-2$.',
        solutionMarkdown:
          '**Đáp án đúng:** $-8e^{-2x}$.\n\nÁp dụng $(e^{kx})^{(n)} = k^n e^{kx}$ với $k = -2, n = 3$: $(-2)^3 = -8$.',
        mcqExercise: {
          options: ['$8e^{-2x}$', '$-6e^{-2x}$', '$6e^{-2x}$', '$-8e^{-2x}$'],
          correctIndex: 3,
          optionExplanations: [
            'Sai: $(-2)^3$ phải mang dấu âm.',
            'Sai: nhân $-2 \\times 3$ thay vì lũy thừa $(-2)^3$.',
            'Sai: vừa nhầm phép nhân vừa nhầm dấu.',
            'Đúng: $(-2)^3 e^{-2x} = -8e^{-2x}$.',
          ],
          takeaway: 'Đạo hàm cấp $n$ của $e^{kx}$ nhân lũy thừa $k^n$, không phải $nk$.',
        },
      },
      {
        id: 'calc-03-q3',
        difficulty: 'medium',
        title: 'Tính không bất biến của vi phân cấp 2',
        prompt: 'Nếu $y = f(u)$ và $u = u(x)$ là một hàm khả vi cấp hai theo biến độc lập $x$, biểu thức đúng của $d^2 y$ là:',
        hint: 'Lấy vi phân của tích $dy = f\'(u)\\,du$ theo quy tắc tích.',
        solutionMarkdown:
          '**Đáp án đúng:** $f\'\'(u)(du)^2 + f\'(u)\\,d^2 u$.\n\nVì $du = u\'(x)\\,dx$ phụ thuộc $x$, nên $d(f\'(u)du) = f\'\'(u)(du)^2 + f\'(u)d^2 u$.',
        mcqExercise: {
          options: [
            '$f\'\'(u)(du)^2 + f\'(u)\\,d^2 u$',
            '$f\'\'(u)(du)^2$',
            '$f\'(u)\\,d^2 u$',
            '$f\'\'(u)\\,d^2 u$',
          ],
          correctIndex: 0,
          optionExplanations: [
            'Đúng: lấy vi phân quy tắc tích trên $dy = f\'(u)\\,du$.',
            'Sai: chỉ đúng khi $u$ là biến độc lập ($d^2 u = 0$).',
            'Sai: thiếu số hạng $f\'\'(u)(du)^2$.',
            'Sai: sai cả quy tắc tích lẫn lũy thừa vi phân.',
          ],
          takeaway: 'Vi phân cấp 1 bất biến dạng, vi phân cấp 2 thì KHÔNG.',
        },
      },
      {
        id: 'calc-03-q4',
        difficulty: 'medium',
        title: 'Đạo hàm hàm lượng giác ngược',
        prompt: 'Đạo hàm của $y = \\arctan(2x)$ là:',
        hint: 'Dùng $(\\arctan u)\' = \\frac{u\'}{1 + u^2}$ với $u = 2x$.',
        solutionMarkdown:
          '**Đáp án đúng:** $\\frac{2}{1 + 4x^2}$.\n\nThay $u = 2x \\implies u^2 = 4x^2$ và $u\' = 2$.',
        mcqExercise: {
          options: ['$\\frac{2}{1 + 2x^2}$', '$\\frac{2}{1 + 4x^2}$', '$\\frac{1}{1 + 4x^2}$', '$\\frac{2}{\\sqrt{1 - 4x^2}}$'],
          correctIndex: 1,
          optionExplanations: [
            'Sai: quên bình phương hệ số $2$ trong $(2x)^2 = 4x^2$.',
            'Đúng: $u\' = 2$ và $1 + u^2 = 1 + 4x^2$.',
            'Sai: quên nhân $u\' = 2$ ở tử số.',
            'Sai: đây là mẫu thức của $\\arcsin(2x)$, không phải $\\arctan(2x)$.',
          ],
          takeaway: 'Nhớ bình phương trọn cả biểu thức $u = 2x$ thành $4x^2$.',
        },
      },
    ],
  },
  {
    id: 'calc-04-integrals',
    trackId: 'calculus',
    order: 4,
    chapterId: 'calc-c02',
    chapterTitle: 'C02 · Hàm số một biến (Chương 3, tr. 43)',
    chapterLabel: 'C02 · Hàm số một biến',
    chapterAccent: 'teal',
    difficulty: 'Trung bình',
    title: '3.3–3.4 · Nguyên hàm & Tích phân xác định (Đổi biến, Từng phần)',
    summary:
      'Phủ C02 mục 3.3 (tr. 51–53, tách riêng nguyên hàm) & 3.4 (tr. 53–55): bảng nguyên hàm cơ bản (+C, ln|x|), Newton–Leibniz, đổi biến và từng phần.',
    quickSummary:
      'Nguyên hàm luôn có +C và ln|x|; tích phân xác định đổi biến PHẢI đổi cận ngay; từng phần nhớ thứ tự LIATE.',
    estimatedMinutes: 35,
    theoryMarkdown: `## Phạm vi C02 · Mục 3.3–3.4 (tr. 51–55)

> **Mạch kiến thức:** **Tích phân** là phép toán ngược của đạo hàm (**Bài 03**): dùng ngay vi phân $du = u'(x)dx$ cho phương pháp đổi biến và quy tắc tích cho tích phân từng phần. Thành thạo bài này là điều kiện bắt buộc để tính **tích phân lặp 2 lớp ở Chương 4 (Bài 08–10)** và **giải PTVP ở Chương 5 (Bài 11–13)**!

### 3.3. Nguyên hàm (Mục riêng biệt)
- $F(x)$ là một nguyên hàm của $f(x)$ trên $K$ nếu $F'(x) = f(x),\\; \\forall x \\in K$. Họ tất cả nguyên hàm: $\\int f(x)\\,dx = F(x) + C$.
- **Bảng cốt lõi bắt buộc thuộc:**
  - $\\int x^\\alpha\\,dx = \\frac{x^{\\alpha+1}}{\\alpha+1} + C$ ($\\alpha \\neq -1$); $\\quad \\int \\frac{dx}{x} = \\ln|x| + C$ *(nhớ dấu trị tuyệt đối!)*.
  - $\\int e^{kx}\\,dx = \\frac{1}{k}e^{kx} + C$; $\\quad \\int a^x\\,dx = \\frac{a^x}{\\ln a} + C$ ($a>0, a\\neq 1$).
  - $\\int \\sin(kx)\\,dx = -\\frac{1}{k}\\cos(kx) + C$; $\\quad \\int \\cos(kx)\\,dx = \\frac{1}{k}\\sin(kx) + C$.
  - $\\int \\frac{dx}{\\cos^2 x} = \\tan x + C$; $\\quad \\int \\frac{dx}{\\sin^2 x} = -\\cot x + C$.
  - $\\int \\frac{dx}{x^2 + a^2} = \\frac{1}{a}\\arctan\\frac{x}{a} + C$; $\\quad \\int \\frac{dx}{\\sqrt{a^2 - x^2}} = \\arcsin\\frac{x}{a} + C$ ($a > 0$).

### 3.4. Tích phân xác định & Phương pháp tính
- **Công thức Newton–Leibniz:** $\\int_a^b f(x)\\,dx = F(x)\\big|_a^b = F(b) - F(a)$ (khi $f$ liên tục trên $[a,b]$).
- **Tính chất:** $\\int_a^a = 0$; đổi cận thêm dấu trừ $\\int_b^a = -\\int_a^b$; cộng đoạn $\\int_a^b = \\int_a^c + \\int_c^b$.
- **Phương pháp đổi biến:** Đặt $u = \\varphi(x) \\implies du = \\varphi'(x)\\,dx$. **Bắt buộc đổi cận** $x = a \\to u(a)$, $x = b \\to u(b)$ ngay khi viết tích phân theo $u$!
- **Tích phân từng phần:**
  $$\\int_a^b u\\,dv = (uv)\\Big|_a^b - \\int_a^b v\\,du$$
  Thứ tự ưu tiên đặt $u$ (**LIATE**): **L**ogarit $\\to$ **I**nverse trig $\\to$ **A**lgebraic (đa thức) $\\to$ **T**rig $\\to$ **E**xponential.

### Kiểm tra nhanh bằng Casio fx-880BTG PLUS
- **Nguyên hàm:** Chọn số lẻ $x_0$ (tránh điểm không XĐ), bấm $\\left.\\frac{d}{dx}F(x)\\right|_{x_0}$ so với $f(x_0)$.
- **Tích phân xác định:** Khóa \`Rad\` rồi bấm trực tiếp phím \`∫\` để đối chiếu giá trị thập phân.`,
    comparisonTable: {
      title: 'Chọn nhanh phương pháp cho Nguyên hàm & Tích phân xác định',
      headers: ['Dạng gặp trong đề', 'Phương pháp', 'Thao tác chống mất điểm'],
      rows: [
        ['$\\int g(u(x))\\,u\'(x)\\,dx$', 'Đổi biến loại 1', 'Ghi rõ $du$ và **đổi cận** nếu có cận $[a,b]$'],
        ['$\\int P(x)\\ln x\\,dx$ / $P(x)\\arctan x$', 'Từng phần (LIATE)', 'Đặt $u = \\ln x$ (hoặc $\\arctan x$), $dv = P(x)dx$'],
        ['$\\int P(x)e^{kx}\\,dx$ / $P(x)\\sin kx$', 'Từng phần (LIATE)', 'Đặt $u = P(x)$, $dv = e^{kx}dx$ hoặc $\\sin kx\\,dx$'],
        ['$\\int \\sin^2 x\\,dx$, $\\int \\sin ax \\sin bx\\,dx$', 'Hạ bậc / Tích $\\to$ Tổng', 'Dùng đúng dấu từ C01 trước khi lấy nguyên hàm'],
      ],
    },
    commonPitfalls: [
      'Quên cộng $+C$ khi tìm nguyên hàm (thường bị trừ 0,25đ).',
      'Quên dấu trị tuyệt đối trong $\\int \\frac{dx}{x} = \\ln|x| + C$ (đặc biệt nguy hiểm khi giải PTVP phân ly ở C05!).',
      'Đổi biến trong tích phân xác định nhưng **giữ nguyên cận cũ của $x$** cho biến mới $u$.',
      'Sai dấu nguyên hàm lượng giác: $\\int \\sin x\\,dx = -\\cos x + C$, $\\int \\cos x\\,dx = +\\sin x + C$.',
    ],
    workedExamples: [
      {
        title: 'Ví dụ · Tích phân từng phần ∫₀¹ x·e^x dx & Đổi biến ∫₁ᵉ (ln x)/x dx',
        scenario: 'Tính $I = \\int_0^1 x e^x\\,dx$ và $J = \\int_1^e \\frac{\\ln x}{x}\\,dx$.',
        code: `I = ∫₀¹ x e^x dx (từng phần — 1,0đ):
  Đặt u = x => du = dx;  dv = e^x dx => v = e^x.
  I = (x e^x)|₀¹ - ∫₀¹ e^x dx = (1·e - 0) - (e - 1) = 1.

J = ∫₁ᵉ (ln x)/x dx (đổi biến + đổi cận — 1,0đ):
  Đặt u = ln x => du = (1/x) dx.
  Đổi cận: x = 1 => u = 0;  x = e => u = 1.
  J = ∫₀¹ u du = (u²/2)|₀¹ = 1/2.`,
        output: 'I = 1, J = 1/2',
        explanation:
          'Thử lại bằng phím \`∫\` trên Casio fx-880BTG PLUS cho đúng $1$ và $0{,}5$.',
      },
      {
        title: 'Ví dụ 2 (Từng phần theo quy tắc LIATE): Tính I = ∫₀¹ x · e^(2x) dx',
        scenario: 'Chọn $u = x$ (đa thức) và $dv = e^{2x}dx$ (hàm mũ) để giảm bậc $x$ sau một bước.',
        code: `Đặt: u = x         => du = dx
     dv = e^(2x)dx => v = (1/2)e^(2x)
Áp dụng công thức từng phần:
I = [ (1/2)x·e^(2x) ]₀¹ - (1/2) ∫₀¹ e^(2x) dx
  = (1/2)e² - (1/4)[ e^(2x) ]₀¹
  = (1/2)e² - (1/4)(e² - 1) = (e² + 1) / 4 ≈ 2,0973.`,
        output: 'I = (e² + 1) / 4 ≈ 2,0973.',
        explanation:
          'Kiểm tra 3 giây trên Casio fx-880 (`CATALOG → Func Analysis → Integration`): khớp chính xác `2.097264...`!',
      },
    ],
    mindmapNodes: [
      { label: 'Nguyên hàm (3.3)', children: ['Luôn có +C', 'ln|x|', '1/(x²+a²): (1/a)arctan(x/a)'] },
      { label: 'TP xác định (3.4)', children: ['Newton-Leibniz', 'Đổi biến = Đổi cận', 'Từng phần LIATE'] },
    ],
    exercises: [
      {
        id: 'calc-04-q1',
        difficulty: 'easy',
        title: 'Bẫy trị tuyệt đối trong nguyên hàm 1/x',
        prompt: 'Trên mỗi khoảng không chứa $0$, họ nguyên hàm đúng của $f(x) = \\frac{1}{x}$ là:',
        hint: 'Xét trường hợp $x < 0$.',
        solutionMarkdown:
          '**Đáp án đúng:** $\\ln|x| + C$.\n\nNếu viết $\\ln x$ sẽ không xác định trên khoảng $(-\\infty; 0)$.',
        mcqExercise: {
          options: ['$\\ln x + C$', '$-\\frac{1}{x^2} + C$', '$\\ln|x| + C$', '$\\frac{1}{\\ln x} + C$'],
          correctIndex: 2,
          optionExplanations: [
            'Sai: thiếu trị tuyệt đối nên sai trên miền $x < 0$.',
            'Sai: đó là đạo hàm của $1/x$, không phải nguyên hàm.',
            'Đúng: $(\\ln|x|)\' = 1/x$ với mọi $x \\neq 0$.',
            'Sai: đạo hàm không cho $1/x$.',
          ],
          takeaway: 'Luôn viết $\\ln|x| + C$ khi chưa biết dấu của $x$.',
        },
      },
      {
        id: 'calc-04-q2',
        difficulty: 'easy',
        title: 'Nguyên hàm chuẩn arctan',
        prompt: 'Nguyên hàm $\\int \\frac{dx}{x^2 + 9}$ bằng:',
        hint: 'Áp dụng $\\int \\frac{dx}{x^2 + a^2} = \\frac{1}{a}\\arctan\\frac{x}{a} + C$ với $a = 3$.',
        solutionMarkdown:
          '**Đáp án đúng:** $\\frac{1}{3}\\arctan\\frac{x}{3} + C$.\n\nKiểm tra lại: $\\left(\\frac{1}{3}\\arctan\\frac{x}{3}\\right)\' = \\frac{1}{3} \\cdot \\frac{1/3}{1 + x^2/9} = \\frac{1}{x^2 + 9}$.',
        mcqExercise: {
          options: [
            '$\\arctan\\frac{x}{3} + C$',
            '$\\frac{1}{9}\\arctan\\frac{x}{3} + C$',
            '$\\ln(x^2 + 9) + C$',
            '$\\frac{1}{3}\\arctan\\frac{x}{3} + C$',
          ],
          correctIndex: 3,
          optionExplanations: [
            'Sai: quên hệ số $\\frac{1}{a} = \\frac{1}{3}$ phía trước.',
            'Sai: nhầm $\\frac{1}{a^2}$ thay vì $\\frac{1}{a}$.',
            'Sai: tử số không có $2x$ nên không ra $\\ln(x^2+9)$.',
            'Đúng: $a^2 = 9 \\implies a = 3$.',
          ],
          takeaway: 'Hạ hệ số $\\frac{1}{a}$ (không phải $\\frac{1}{a^2}$) phía trước $\\arctan\\frac{x}{a}$.',
        },
      },
      {
        id: 'calc-04-q3',
        difficulty: 'medium',
        title: 'Đổi cận khi đổi biến tích phân xác định',
        prompt: 'Khi đặt $u = x^2 + 1$ để tính $I = \\int_0^2 x(x^2 + 1)^3\\,dx$, biểu thức theo $u$ đúng là:',
        hint: 'Từ $du = 2x\\,dx \\implies x\\,dx = \\frac{1}{2}du$, và đổi cả cận $0 \\to 1, 2 \\to 5$.',
        solutionMarkdown:
          '**Đáp án đúng:** $\\frac{1}{2}\\int_1^5 u^3\\,du$.\n\nKhi $x=0 \\implies u=1$; $x=2 \\implies u=5$.',
        mcqExercise: {
          options: [
            '$\\frac{1}{2}\\int_1^5 u^3\\,du$',
            '$\\frac{1}{2}\\int_0^2 u^3\\,du$',
            '$2\\int_1^5 u^3\\,du$',
            '$\\int_1^5 u^3\\,du$',
          ],
          correctIndex: 0,
          optionExplanations: [
            'Đúng: có hệ số $\\frac{1}{2}$ và đổi cận $[0,2] \\to [1,5]$.',
            'Sai: quên đổi cận sang biến $u$.',
            'Sai: $x\\,dx = \\frac{1}{2}du$, không phải $2du$.',
            'Sai: thiếu hệ số $\\frac{1}{2}$ từ $du = 2x\\,dx$.',
          ],
          takeaway: 'Đổi biến là phải đổi cả vi phân $dx$ lẫn 2 cận ngay lập tức.',
        },
      },
      {
        id: 'calc-04-q4',
        difficulty: 'medium',
        title: 'Ưu tiên chọn u trong tích phân từng phần',
        prompt: 'Để tính $K = \\int_1^e x^2 \\ln x\\,dx$ bằng từng phần hiệu quả nhất, nên chọn:',
        hint: 'Theo thứ tự LIATE, Logarit đứng trước Đa thức (Algebraic).',
        solutionMarkdown:
          '**Đáp án đúng:** $u = \\ln x$, $dv = x^2\\,dx$.\n\nKhi đó $du = \\frac{1}{x}dx$ và $v = \\frac{x^3}{3}$, làm mất hẳn hàm $\\ln x$.',
        mcqExercise: {
          options: [
            '$u = x^2,\\; dv = \\ln x\\,dx$',
            '$u = \\ln x,\\; dv = x^2\\,dx$',
            '$u = x^2\\ln x,\\; dv = dx$',
            '$u = x,\\; dv = x\\ln x\\,dx$',
          ],
          correctIndex: 1,
          optionExplanations: [
            'Sai: tìm $v = \\int \\ln x\\,dx$ phức tạp không cần thiết.',
            'Đúng: LIATE ưu tiên đặt $u = \\ln x$ để khử logarit sau khi vi phân.',
            'Sai: biến đổi quay vòng, không giảm độ phức tạp.',
            'Sai: vẫn phải tích phân $\\ln x$ ở $dv$.',
          ],
          takeaway: 'Gặp $\\ln x$ nhân đa thức: hầu như luôn đặt $u = \\ln x$.',
        },
      },
    ],
  },
  {
    id: 'calc-05-single-apps',
    trackId: 'calculus',
    order: 5,
    chapterId: 'calc-c02',
    chapterTitle: 'C02 · Hàm số một biến (Chương 3, tr. 43)',
    chapterLabel: 'C02 · Hàm số một biến',
    chapterAccent: 'teal',
    difficulty: 'Nâng cao',
    title: '3.5–3.6 · Ứng dụng đạo hàm, vi phân, tích phân & Tổng ôn',
    summary:
      'Phủ C02 mục 3.5 (tr. 56–72) & 3.6 (tr. 74, 77): xấp xỉ gần đúng bằng vi phân cấp 1, diện tích, thể tích khối tròn xoay, vật lý và bài toán bảo dưỡng máy móc.',
    quickSummary:
      'Xấp xỉ f(x₀+Δx) ≈ f(x₀)+f′(x₀)Δx; thể tích tròn xoay quanh Ox là π∫|f²−g²|dx (tuyệt đối không viết π∫(f−g)²dx!).',
    estimatedMinutes: 35,
    theoryMarkdown: `## Phạm vi C02 · Mục 3.5–3.6 (tr. 56–77)

> **Mạch kiến thức:** **Bài 05** tổng hợp trọn bộ Chương 2: dùng vi phân (**Bài 03**) để xấp xỉ gần đúng, dùng đạo hàm tìm cực trị chi phí tối ưu và dùng tích phân (**Bài 04**) tính diện tích hình phẳng / thể tích tròn xoay — khép lại hàm 1 biến để mở sang **Hàm hai biến ở Chương 3 (Bài 06)**!

### 1. Tính gần đúng bằng vi phân cấp một
$$f(x_0 + \\Delta x) \\approx f(x_0) + f'(x_0)\\,\\Delta x$$
Chọn $x_0$ đẹp gần $x$ nhất (ví dụ tính $\\sqrt{16{,}08}$ chọn $x_0 = 16, \\Delta x = 0{,}08$).

### 2. Diện tích hình phẳng & Thể tích khối tròn xoay quanh $Ox$
- **Diện tích** giới hạn bởi $y = f(x)$, $y = g(x)$ và $x = a, x = b$:
  $$S = \\int_a^b |f(x) - g(x)|\\,dx$$
  *(Giải $f(x) = g(x)$ tìm giao điểm chia đoạn nếu hai đường cắt nhau trong $(a, b)$.)*
- **Thể tích khối tròn xoay** quay miền giữa $y = f(x), y = g(x)$ quanh trục $Ox$:
  $$V_{Ox} = \\pi \\int_a^b \\left|f^2(x) - g^2(x)\\right|\\,dx$$
  *(Lưu ý: với $f, g \\ge 0$ hay $f, g \\le 0$ không cắt nhau xuyên qua $Ox$; công thức hay bị sai thành $\\pi\\int(f-g)^2\\,dx$!)*

### 3. Ứng dụng vật lý, thực tế & Bảo dưỡng máy móc (3.5–3.6)
- **Vật lý:** Vận tốc $v(t) = s'(t)$, gia tốc $a(t) = v'(t) = s''(t)$; quãng đường đi được $s = \\int_{t_1}^{t_2} |v(t)|\\,dt$; độ dịch chuyển $\\Delta s = \\int_{t_1}^{t_2} v(t)\\,dt$.
- **Bảo dưỡng máy móc / chi phí tối ưu:** Tìm cực tiểu hàm tổng chi phí trung bình $C(T)$ trên $T > 0$ bằng cách giải $C'(T) = 0$ và **lập bảng biến thiên / kiểm tra $C''(T) > 0$** (tuyệt đối không dừng ở $C'(T) = 0$ rồi kết luận ngay cực tiểu!).

> **Ghi chú mở rộng (tách khỏi tiến độ chính khóa):** L'Hôpital, Taylor–Maclaurin, phương pháp Newton tìm nghiệm, tích phân suy rộng, công thức hình thang/Simpson và Gradient Descent sẽ để ở phần mở rộng riêng.`,
    comparisonTable: {
      title: 'Phân biệt nhanh các công thức ứng dụng C02 dễ nhầm',
      headers: ['Đại lượng', 'Công thức đúng', 'Lỗi sai kinh điển'],
      rows: [
        ['Xấp xỉ vi phân', '$f(x_0+\\Delta x) \\approx f(x_0) + f\'(x_0)\\Delta x$', 'Quên dấu âm của $\\Delta x$ khi $x < x_0$'],
        ['Diện tích phẳng', '$S = \\int_a^b |f(x) - g(x)|\\,dx$', 'Bỏ trị tuyệt đối làm diện tích ra âm'],
        ['Thể tích quanh $Ox$', '$V = \\pi\\int_a^b |f^2(x) - g^2(x)|\\,dx$', 'Quên $\\pi$ hoặc viết $(f - g)^2$'],
        ['Quãng đường vs Độ dời', '$\\int |v(t)|\\,dt$ vs $\\int v(t)\\,dt$', 'Dùng $\\int v(t)dt$ khi vật đổi chiều'],
      ],
    },
    commonPitfalls: [
      'Viết thể tích tròn xoay thành $\\pi\\int_a^b (f(x) - g(x))^2\\,dx$ thay vì $\\pi\\int_a^b |f^2(x) - g^2(x)|\\,dx$ (mất 0,5–0,75đ!).',
      'Quên dấu $\\pi$ ở công thức thể tích tròn xoay.',
      'Giải bài tối ưu chi phí bảo dưỡng: quên kiểm tra $C\'\'(T^*) > 0$ hoặc bảng biến thiên để chứng minh là cực tiểu toàn cục trên miền $T > 0$.',
      'Khi tính gần đúng $\\sqrt{15{,}92}$, chọn $\\Delta x = +0{,}08$ thay vì $\\Delta x = -0{,}08$.',
    ],
    workedExamples: [
      {
        title: 'Ví dụ · Xấp xỉ √16,08 & Thể tích tròn xoay giữa y = √x và y = x',
        scenario:
          'Phần A: Tính gần đúng $\\sqrt{16{,}08}$ bằng vi phân cấp 1. Phần B: Tính thể tích khối tròn xoay khi quay miền giới hạn bởi $y = \\sqrt{x}$ và $y = x$ ($x \\in [0, 1]$) quanh trục $Ox$.',
        code: `Phần A — Xấp xỉ vi phân (barem 1,0đ):
  Xét f(x) = √x => f'(x) = 1/(2√x).
  Chọn x₀ = 16, Δx = 0,08:
    √16,08 ≈ √16 + [1/(2√16)] · 0,08 = 4 + (1/8) · 0,08 = 4,01.

Phần B — Thể tích tròn xoay quanh Ox (barem 1,0đ):
  Giao điểm: √x = x => x = 0 hoặc x = 1. Trên [0, 1], √x ≥ x ≥ 0.
  V = π ∫₀¹ [(√x)² - x²] dx = π ∫₀¹ (x - x²) dx
    = π [x²/2 - x³/3]|₀¹ = π (1/2 - 1/3) = π/6 (đvtt).`,
        output: '√16,08 ≈ 4,01; V = π/6 đvtt',
        explanation:
          'Chú ý $((\\sqrt{x})^2 - x^2) = x - x^2$, khác hoàn toàn $(\\sqrt{x} - x)^2 = x - 2x^{3/2} + x^2$ (sẽ cho $\\pi/30$ — sai!).',
      },
      {
        title: 'Ví dụ 2: Tính diện tích hình phẳng giới hạn bởi y = x² và y = 2x',
        scenario: 'Tìm giao điểm trước rồi lấy tích phân trị tuyệt đối $\\int |f(x) - g(x)|dx$.',
        code: `Bước 1 (Giao điểm): x² = 2x <=> x(x - 2) = 0 => x = 0 hoặc x = 2.
Bước 2 (Xét dấu trên [0, 2]): 2x ≥ x² nên |2x - x²| = 2x - x².
Bước 3 (Tính diện tích):
  S = ∫₀² (2x - x²) dx = [ x² - x³/3 ]₀² = 4 - 8/3 = 4/3 (đvdt).`,
        output: 'S = 4/3 (đơn vị diện tích).',
        explanation:
          'Nhớ luôn kiểm tra xem hai đường có cắt nhau ở giữa đoạn hay không để không bị triệt tiêu phần diện tích âm/dương!',
      },
    ],
    mindmapNodes: [
      { label: 'Vi phân', children: ['f(x₀)+f′(x₀)Δx', 'Chú ý dấu Δx'] },
      { label: 'Hình học', children: ['S = ∫|f-g|', 'V = π∫|f²-g²|'] },
      { label: 'Tối ưu / Bảo dưỡng', children: ['C′(T)=0', 'Chứng minh C″>0 / BBT'] },
    ],
    exercises: [
      {
        id: 'calc-05-q1',
        difficulty: 'easy',
        title: 'Xấp xỉ gần đúng bằng vi phân khi Δx âm',
        prompt: 'Dùng vi phân cấp 1 tính gần đúng $\\sqrt{8{,}94}$ với $x_0 = 9$ được kết quả:',
        hint: '$\\Delta x = 8{,}94 - 9 = -0{,}06$ và $f\'(9) = \\frac{1}{2\\sqrt{9}} = \\frac{1}{6}$.',
        solutionMarkdown:
          '**Đáp án đúng:** $2{,}99$.\n\n$f(8{,}94) \\approx 3 + \\frac{1}{6}(-0{,}06) = 3 - 0{,}01 = 2{,}99$.',
        mcqExercise: {
          options: ['$2{,}99$', '$3{,}01$', '$2{,}94$', '$2{,}97$'],
          correctIndex: 0,
          optionExplanations: [
            'Đúng: $3 + \\frac{1}{6}(-0{,}06) = 2{,}99$.',
            'Sai: nhầm dấu $\\Delta x$ thành $+0{,}06$.',
            'Sai: quên nhân đạo hàm $f\'(9) = 1/6$.',
            'Sai: nhầm $f\'(9) = 1/2$ thay vì $1/(2\\sqrt{9}) = 1/6$.',
          ],
          takeaway: 'Luôn viết rõ $\\Delta x = x - x_0$ để giữ chính xác dấu âm/dương.',
        },
      },
      {
        id: 'calc-05-q2',
        difficulty: 'medium',
        title: 'Bẫy công thức thể tích tròn xoay giữa 2 đường',
        prompt: 'Quay miền giới hạn bởi $y = 2x$ và $y = x^2$ (với $0 \\le x \\le 2$) quanh trục $Ox$. Công thức đúng tính thể tích $V$ là:',
        hint: 'Hiệu hai bình phương bán kính ngoài và trong nhân $\\pi$.',
        solutionMarkdown:
          '**Đáp án đúng:** $\\pi\\int_0^2 (4x^2 - x^4)\\,dx$.\n\nTrên $[0, 2]$, $2x \\ge x^2 \\ge 0$ nên $f^2 - g^2 = (2x)^2 - (x^2)^2 = 4x^2 - x^4$.',
        mcqExercise: {
          options: [
            '$\\pi\\int_0^2 (2x - x^2)^2\\,dx$',
            '$\\pi\\int_0^2 (4x^2 - x^4)\\,dx$',
            '$\\int_0^2 (4x^2 - x^4)\\,dx$',
            '$\\pi\\int_0^2 (2x - x^2)\\,dx$',
          ],
          correctIndex: 1,
          optionExplanations: [
            'Sai: viết nhầm $(f-g)^2$ thay vì $f^2 - g^2$.',
            'Đúng: phương pháp vòng đệm $\\pi\\int(R^2 - r^2)\\,dx$.',
            'Sai: quên hệ số $\\pi$.',
            'Sai: đây là công thức diện tích nhân $\\pi$, không phải thể tích.',
          ],
          takeaway: 'Thể tích vòng đệm quanh $Ox$: luôn lấy $R^2 - r^2$, KHÔNG phải $(R-r)^2$.',
        },
      },
      {
        id: 'calc-05-q3',
        difficulty: 'medium',
        title: 'Quãng đường khi vật đổi chiều chuyển động',
        prompt: 'Một chất điểm chuyển động với $v(t) = t - 2$ ($\\text{m/s}$) trên đoạn $[0, 4]$. Tổng quãng đường đi được là:',
        hint: '$v(t)$ đổi dấu tại $t = 2$; phải tách $\\int_0^4 |t - 2|\\,dt$.',
        solutionMarkdown:
          '**Đáp án đúng:** $4\\text{ m}$.\n\n$\\int_0^2 (2-t)dt + \\int_2^4 (t-2)dt = 2 + 2 = 4\\text{ m}$.',
        mcqExercise: {
          options: ['$0\\text{ m}$', '$2\\text{ m}$', '$4\\text{ m}$', '$8\\text{ m}$'],
          correctIndex: 2,
          optionExplanations: [
            'Sai: đó là độ dịch chuyển $\\int_0^4 (t-2)dt = 0$, không phải quãng đường.',
            'Sai: chỉ tính một nửa hành trình $[2,4]$ hoặc $[0,2]$.',
            'Đúng: $\\int_0^4 |t-2|dt = 2 + 2 = 4\\text{ m}$.',
            'Sai: tính thiếu hệ số $1/2$ khi nguyên hàm của $t$.',
          ],
          takeaway: 'Hỏi "quãng đường" luôn đặt $|v(t)|$ và tách tại điểm $v(t)=0$.',
        },
      },
      {
        id: 'calc-05-q4',
        difficulty: 'hard',
        title: 'Điều kiện kết luận cực tiểu bài toán bảo dưỡng máy móc',
        prompt: 'Hàm chi phí trung bình bảo dưỡng $C(T) = \\frac{100}{T} + 4T$ ($T > 0$ tháng). Chu kỳ $T^*$ tối ưu để $C(T)$ nhỏ nhất và lý do đủ chuẩn tự luận là:',
        hint: 'Giải $C\'(T) = 0$ trên $T > 0$ rồi kiểm tra dấu $C\'\'(T^*)$.',
        solutionMarkdown:
          '**Đáp án đúng:** $T^* = 5$ tháng vì $C\'(5) = 0$ và $C\'\'(T) = \\frac{200}{T^3} > 0$ với mọi $T > 0$.',
        mcqExercise: {
          options: [
            '$T^* = 25$ tháng vì $C\'(25) = 0$',
            '$T^* = 5$ tháng chỉ cần dựa vào nghiệm $C\'(T) = 0$',
            '$T^* = \\pm 5$ tháng vì phương trình $T^2 = 25$',
            '$T^* = 5$ tháng vì $C\'(5) = 0$ và $C\'\'(T) = \\frac{200}{T^3} > 0$',
          ],
          correctIndex: 3,
          optionExplanations: [
            'Sai: quên khai căn từ $T^2 = 100/4 = 25$.',
            'Sai: thiếu bước kiểm tra cực tiểu ($C\'\' > 0$ hoặc bảng biến thiên) nên mất điểm tự luận.',
            'Sai: thời gian bảo dưỡng $T > 0$, phải loại nghiệm âm $-5$.',
            'Đúng: loại $T < 0$, tìm $T^* = 5$ và khẳng định cực tiểu bằng $C\'\'(T) > 0$.',
          ],
          takeaway: 'Bài tối ưu tự luận bắt buộc kiểm tra miền ($T > 0$) và chứng minh cực trị.',
        },
      },
    ],
  },

  // =========================================================================
  // C03 · HÀM SỐ HAI BIẾN (Chương 7, tr. 167) — 4 mục (7.1–7.4)
  // HARD RULE: KHÔNG đặt tích phân kép tại đây!
  // =========================================================================
  {
    id: 'calc-06-bivariate-domain-graph',
    trackId: 'calculus',
    order: 6,
    chapterId: 'calc-c03',
    chapterTitle: 'C03 · Hàm số hai biến (Chương 7, tr. 167)',
    chapterLabel: 'C03 · Hàm số hai biến',
    chapterAccent: 'violet',
    difficulty: 'Cơ bản',
    title: '7.1–7.2 · Định nghĩa, Miền xác định & Đồ thị mặt cong',
    summary:
      'Phủ C03 mục 7.1–7.2 (tr. 167+): điều kiện xác định (biên nét liền vs nét đứt), mô tả hình học miền phẳng D và trực quan mặt cong 3D.',
    quickSummary:
      'Phân biệt biên nét liền (≤, ≥) và nét đứt (<, >) khi vẽ miền D; mở Không gian 3D để quan sát mặt z = f(x, y).',
    estimatedMinutes: 25,
    theoryMarkdown: `## Phạm vi C03 · Mục 7.1–7.2 (Chương 7, tr. 167)

> **Mạch kiến thức:** Chuyển từ hàm 1 biến $y = f(x)$ (Chương 2) sang **Hàm hai biến $z = f(x, y)$**: hình dung miền xác định $D \\subset \\mathbb{R}^2$ (đường biên liền vs nét đứt) là bước chuẩn bị trực tiếp cho việc **tính đạo hàm riêng ở Bài 07** và **vẽ miền phẳng $D$ ở Chương 4**!

> **Lưu ý bám sát đề cương:** Chương C03 chỉ gồm định nghĩa, miền xác định, đồ thị và đạo hàm riêng (cấp 1–2). **Tích phân kép nằm riêng ở C04**, không đặt tại đây.

### 7.1. Định nghĩa & Miền xác định $D \\subset \\mathbb{R}^2$
Hàm số hai biến $z = f(x, y)$ gán mỗi cặp $(x, y) \\in D$ với đúng một số thực $z$. Cách tìm miền xác định $D$:
1. **Biểu thức căn bậc chẵn $\\sqrt{u(x,y)}$:** cần $u(x, y) \\ge 0$ *(nếu căn nằm ở mẫu thì **nghiêm ngặt** $u(x, y) > 0$)*.
2. **Biểu thức logarit $\\ln u(x,y)$:** cần $u(x, y) > 0$.
3. **Biểu thức phân thức $\\frac{P(x,y)}{Q(x,y)}$:** cần $Q(x, y) \\neq 0$.
4. **Hàm $\\arcsin u, \\arccos u$:** cần $-1 \\le u(x, y) \\le 1$.

**Quy ước bắt buộc khi vẽ miền $D$ trên mặt phẳng $Oxy$:**
- Bất đẳng thức không ngặt ($\\le, \\ge$): vẽ đường biên bằng **nét liền** (thuộc $D$).
- Bất đẳng thức ngặt ($<, >$) hoặc mẫu $\\neq 0$: vẽ đường biên bằng **nét đứt** (không thuộc $D$).
- Nêu rõ tên hình (trong/ngoài đường tròn, nửa mặt phẳng, dải) và gạch phần **loại** (hoặc tô phần **lấy** kèm chú thích rõ!).

### 7.2. Đồ thị hàm số hai biến (Mặt cong trong $\\mathbb{R}^3$)
Đồ thị của $z = f(x, y)$ là tập hợp điểm $M(x, y, f(x, y)) \\in \\mathbb{R}^3$. Khi phác hình, cắt mặt cong bởi các mặt phẳng:
- **Đường mức ($z = c$):** chiếu giao tuyến lên $Oxy$ (ví dụ $z = x^2 + y^2$ cho các đường tròn đồng tâm bán kính $\\sqrt{c}$).
- **Lát cắt $x = x_0$ hoặc $y = y_0$:** chuyển về đồ thị 1 biến quen thuộc (Parabol, đường thẳng).
- *Mẹo ScholarOS:* Anh có thể mở mục **Không gian 3D** (ở menu Công cụ) để xoay trực tiếp các mặt cong như Paraboloid $z = x^2 + y^2$ hay mặt yên ngựa $z = x^2 - y^2$.`,
    comparisonTable: {
      title: 'Quy tắc biên khi vẽ miền xác định D của hàm 2 biến',
      headers: ['Điều kiện', 'Đường biên', 'Ý nghĩa hình học'],
      rows: [
        ['$x^2 + y^2 \\le 4$', 'Nét liền', 'Hình tròn đóng tâm $O$, bán kính $2$ (lấy cả viền)'],
        ['$x^2 + y^2 < 4$', 'Nét đứt', 'Hình tròn mở tâm $O$, bán kính $2$ (bỏ viền)'],
        ['$y > x$', 'Nét đứt', 'Nửa mặt phẳng nằm phía trên đường thẳng $y = x$'],
        ['$\\sqrt{x+y}$ ở mẫu', 'Nét đứt ($x+y>0$)', 'Tránh mất điểm vì viết nhầm $x+y \\ge 0$'],
      ],
    },
    commonPitfalls: [
      'Viết nhầm $\\frac{1}{\\sqrt{4 - x^2 - y^2}}$ có điều kiện $4 - x^2 - y^2 \\ge 0$ (phải là $> 0$ vì nằm ở mẫu!).',
      'Vẽ đường biên nét liền cho điều kiện ngặt $\\ln(y - x^2)$ ($y > x^2$).',
      'Tô/gạch miền không có chú thích đâu là phần lấy $D$, đâu là phần bị loại.',
    ],
    workedExamples: [
      {
        title: 'Ví dụ · Tìm & mô tả miền xác định của z = ln(y − x) / √(9 − x² − y²)',
        scenario: 'Tìm miền xác định $D$, mô tả đường biên nét liền/nét đứt.',
        code: `Bước 1 (Thiết lập hệ ĐK — 0,75đ):
  • Biểu thức ln(y - x) xác định <=> y - x > 0 <=> y > x.
  • Căn √(9 - x² - y²) nằm ở mẫu <=> 9 - x² - y² > 0 <=> x² + y² < 9.

Bước 2 (Mô tả & kết luận D — 0,75đ):
  D = { (x, y) ∈ ℝ² | x² + y² < 9 và y > x }.
  Hình học: phần mặt phẳng bên trong hình tròn tâm O(0,0), bán kính R = 3,
  nằm phía trên đường thẳng y = x.

Bước 3 (Kiểm tra biên — 0,5đ):
  Cả đường tròn x² + y² = 9 và đường thẳng y = x đều vẽ NÉT ĐỨT (không thuộc D).`,
        output: 'D = {(x,y) : x² + y² < 9, y > x} (biên nét đứt)',
        explanation:
          'Luôn kiểm tra một điểm thử (ví dụ $(0, 1)$: $1 > 0$ và $1 < 9$ nên thuộc $D$) để tránh gạch nhầm phía nửa mặt phẳng.',
      },
      {
        title: 'Ví dụ 2: Xác định đường mức và hình dạng mặt cong z = x² + y²',
        scenario: 'Mô tả các đường mức $z = c$ để hình dung mặt paraboloid tròn xoay trong không gian 3D.',
        code: `- Miền xác định: D = R² (mọi (x, y)).
- Tập giá trị: vì x² + y² ≥ 0 nên z ≥ 0.
- Đường mức z = c:
  • Với c < 0: không có điểm nào.
  • Với c = 0: đúng 1 điểm là gốc tọa độ O(0, 0).
  • Với c > 0: đường tròn tâm O(0, 0), bán kính R = √c.`,
        output: 'Mặt paraboloid tròn xoay đỉnh O(0,0,0), mở lên trên.',
        explanation:
          'Kỹ thuật cắt lát theo đường mức $z = c$ giúp bạn đọc nhanh hình học mặt cong (hình tròn, elip, đường thẳng) mà không cần vẽ 3D phức tạp!',
      },
    ],
    mindmapNodes: [
      { label: 'Miền xác định (7.1)', children: ['Căn ≥ 0 (mẫu: >0)', 'ln > 0', 'Biên liền vs đứt'] },
      { label: 'Đồ thị (7.2)', children: ['Mặt z=f(x,y)', 'Đường mức z=c', 'Lát cắt x=x₀, y=y₀'] },
    ],
    exercises: [
      {
        id: 'calc-06-q1',
        difficulty: 'easy',
        title: 'Bẫy căn bậc hai nằm ở mẫu số',
        prompt: 'Miền xác định của $z = \\frac{1}{\\sqrt{4 - x^2 - y^2}}$ là:',
        hint: 'Biểu thức dưới căn phải không âm VÀ khác $0$ vì nằm ở mẫu.',
        solutionMarkdown:
          '**Đáp án đúng:** $x^2 + y^2 < 4$ (hình tròn mở, biên nét đứt).',
        mcqExercise: {
          options: ['$x^2 + y^2 < 4$', '$x^2 + y^2 \\le 4$', '$x^2 + y^2 > 4$', '$x^2 + y^2 \\neq 4$'],
          correctIndex: 0,
          optionExplanations: [
            'Đúng: $4 - x^2 - y^2 > 0 \\iff x^2 + y^2 < 4$.',
            'Sai: nếu dấu bằng xảy ra thì mẫu số bằng $0$.',
            'Sai: khi đó biểu thức trong căn âm.',
            'Sai: vẫn cho phép $x^2+y^2 > 4$ làm căn âm.',
          ],
          takeaway: 'Căn ở tử $\\implies \\ge 0$; căn ở mẫu $\\implies > 0$ (vẽ nét đứt).',
        },
      },
      {
        id: 'calc-06-q2',
        difficulty: 'easy',
        title: 'Nhận dạng đường mức z = c',
        prompt: 'Các đường mức $z = c$ ($c > 0$) của mặt cong $z = x^2 + y^2$ trên mặt phẳng $Oxy$ là:',
        hint: 'Thay $z = c$ được phương trình $x^2 + y^2 = c$.',
        solutionMarkdown:
          '**Đáp án đúng:** Các đường tròn đồng tâm $O(0,0)$ có bán kính $\\sqrt{c}$.',
        mcqExercise: {
          options: [
            'Các đường thẳng song song trục $Ox$',
            'Các đường tròn đồng tâm $O$ bán kính $\\sqrt{c}$',
            'Các đường tròn đồng tâm $O$ bán kính $c$',
            'Các parabol nhận $Oy$ làm trục đối xứng',
          ],
          correctIndex: 1,
          optionExplanations: [
            'Sai: đường thẳng song song là đường mức của hàm tuyến tính $z = ay + b$.',
            'Đúng: $x^2 + y^2 = c = (\\sqrt{c})^2$.',
            'Sai: nhầm bán kính là $c$ thay vì $\\sqrt{c}$.',
            'Sai: parabol xuất hiện ở lát cắt $x=x_0$ hoặc $y=y_0$, không phải đường mức $z=c$.',
          ],
          takeaway: 'Bán kính của đường tròn $x^2 + y^2 = c$ là $\\sqrt{c}$.',
        },
      },
      {
        id: 'calc-06-q3',
        difficulty: 'medium',
        title: 'Kết hợp điều kiện ln và căn',
        prompt: 'Miền xác định của $z = \\ln(x + y) + \\sqrt{1 - y^2}$ gồm:',
        hint: 'Cần đồng thời $x + y > 0$ và $1 - y^2 \\ge 0$.',
        solutionMarkdown:
          '**Đáp án đúng:** $x + y > 0$ (nét đứt) và $-1 \\le y \\le 1$ (hai đường $y=\\pm 1$ nét liền).',
        mcqExercise: {
          options: [
            '$x + y \\ge 0$ và $-1 \\le y \\le 1$',
            '$x + y > 0$ và $y > 1$',
            '$x + y > 0$ và $-1 \\le y \\le 1$',
            '$x + y > 0$ và $-1 < y < 1$',
          ],
          correctIndex: 2,
          optionExplanations: [
            'Sai: $\\ln(x+y)$ không nhận $x+y=0$.',
            'Sai: khi $y > 1$ thì $1 - y^2 < 0$.',
            'Đúng: logarit dùng dấu ngặt $> 0$, căn ở tử dùng dấu không ngặt $\\ge 0$.',
            'Sai: bỏ sót hai đường biên $y = \\pm 1$ vẫn hợp lệ với $\\sqrt{1-y^2}$.',
          ],
          takeaway: 'Kiểm tra từng biểu thức riêng rẽ trước khi lấy giao.',
        },
      },
      {
        id: 'calc-06-q4',
        difficulty: 'medium',
        title: 'Lát cắt mặt yên ngựa z = x² − y²',
        prompt: 'Cắt mặt yên ngựa $z = x^2 - y^2$ bởi mặt phẳng $x = 0$ sẽ thu được đường cong:',
        hint: 'Thế $x = 0$ vào phương trình mặt cong.',
        solutionMarkdown:
          '**Đáp án đúng:** Parabol $z = -y^2$ quay bề lõm xuống dưới (trong mặt phẳng $Oyz$).',
        mcqExercise: {
          options: [
            'Parabol $z = y^2$ mở lên trên',
            'Đường thẳng $z = -y$',
            'Đường tròn $y^2 + z^2 = 1$',
            'Parabol $z = -y^2$ mở xuống dưới',
          ],
          correctIndex: 3,
          optionExplanations: [
            'Sai: đó là trường hợp mất dấu trừ trước $y^2$.',
            'Sai: thiếu bậc hai của $y$.',
            'Sai: không hề có $z^2$ trong phương trình.',
            'Đúng: thay $x = 0$ được $z = -y^2$ quay xuống dưới.',
          ],
          takeaway: 'Lát cắt theo $x=0$ và $y=0$ mở ngược chiều nhau chính là hình yên ngựa.',
        },
      },
    ],
  },
  {
    id: 'calc-07-partial-derivatives',
    trackId: 'calculus',
    order: 7,
    chapterId: 'calc-c03',
    chapterTitle: 'C03 · Hàm số hai biến (Chương 7, tr. 167)',
    chapterLabel: 'C03 · Hàm số hai biến',
    chapterAccent: 'violet',
    difficulty: 'Trung bình',
    title: '7.3–7.4 · Đạo hàm riêng cấp 1–2 (Định lý Schwarz) & Bài tập',
    summary:
      'Phủ C03 mục 7.3–7.4 (tr. 167+): quy tắc giữ biến còn lại làm hằng số, thứ tự đọc z″_xy vs ∂²z/∂x∂y, định lý Schwarz và liên kết vi phân cấp 1 sang 9.2.4.',
    quickSummary:
      'Tính z′_x coi y là hằng số; đọc z″_xy trái→phải còn ∂²z/∂x∂y phải→trái; dùng Schwarz để tự kiểm tra chéo!',
    estimatedMinutes: 30,
    theoryMarkdown: `## Phạm vi C03 · Mục 7.3–7.4 (Chương 7, tr. 167)

> **Mạch kiến thức:** **Đạo hàm riêng** giữ 1 biến làm hằng rồi áp dụng nguyên vẹn bảng đạo hàm 1 biến ở **Bài 03**. Đặc biệt, kiểm tra chéo $z''_{xy} = z''_{yx}$ (Định lý Schwarz) chính là chiếc chìa khóa kiểm tra điều kiện $M'_y = N'_x$ của **Phương trình vi phân toàn phần ở Bài 12**!

### Mẹo không bao giờ nhầm khi đạo hàm theo từng biến
- Khi tính $z'_x$: hãy tự nhẩm *"mọi chữ $y$ lúc này chỉ là một con số như số 5!"* $\\Rightarrow (y^3)'_x = 0$, $(x^2 y)'_x = 2xy$.
- Khi tính $z'_y$: ngược lại, coi toàn bộ $x$ là hằng số $\\Rightarrow (e^{xy})'_y = x\\,e^{xy}$.
- **Tự kiểm tra bằng Định lý Schwarz:** nếu tính ra $z''_{xy} \\neq z''_{yx}$ với hàm sơ cấp trơn (đa thức, lượng giác, mũ) $\\Rightarrow$ chắc chắn đã tính nhầm ở 1 trong 2 nhánh!

### 7.3. Đạo hàm riêng cấp một và cấp hai
- **Đạo hàm riêng cấp 1:**
  - $z'_x = \\frac{\\partial z}{\\partial x}$: coi **$y$ là hằng số**, lấy đạo hàm theo $x$.
  - $z'_y = \\frac{\\partial z}{\\partial y}$: coi **$x$ là hằng số**, lấy đạo hàm theo $y$.
- **Đạo hàm riêng cấp 2 (4 hàm):**
  - $z''_{xx} = \\frac{\\partial^2 z}{\\partial x^2} = (z'_x)'_x$, $\\qquad z''_{yy} = \\frac{\\partial^2 z}{\\partial y^2} = (z'_y)'_y$.
  - **Hỗn hợp (chú ý thứ tự đọc ký hiệu!):**
    $$z''_{xy} = (z'_x)'_y \\; (\\text{đọc trái} \\to \\text{phải}), \\qquad \\frac{\\partial^2 z}{\\partial x \\partial y} = \\frac{\\partial}{\\partial x}\\!\\left(\\frac{\\partial z}{\\partial y}\\right) \\; (\\text{đọc phải} \\to \\text{trái})$$
- **Định lý Schwarz:** Nếu $z''_{xy}$ và $z''_{yx}$ cùng **liên tục** trên miền mở chứa $(x_0, y_0)$ thì:
  $$z''_{xy}(x_0, y_0) = z''_{yx}(x_0, y_0)$$
  *(Mẹo phòng thi: tính cả hai cách $z''_{xy}$ và $z''_{yx}$ — nếu không khớp thì chắc chắn sai ở đâu đó!)*

### Liên kết nhẹ sang C05 · 9.2.4 (không bắt học bài mở rộng)
Biểu thức vi phân toàn phần cấp một $dF = F'_x\\,dx + F'_y\\,dy$ chính là nền tảng để nhận diện phương trình vi phân toàn phần $M\\,dx + N\\,dy = 0$ với $M_y = N_x$ ở chương C05 (mục 9.2.4).`,
    comparisonTable: {
      title: 'Tránh nhầm thứ tự lấy đạo hàm riêng hỗn hợp',
      headers: ['Ký hiệu', 'Thứ tự tính đúng', 'Chiều đọc'],
      rows: [
        ['$z\'\'_{xy}$ (hoặc $f_{xy}$)', 'Lấy theo $x$ trước, rồi lấy theo $y$', 'Trái $\\to$ Phải'],
        ['$z\'\'_{yx}$ (hoặc $f_{yx}$)', 'Lấy theo $y$ trước, rồi lấy theo $x$', 'Trái $\\to$ Phải'],
        ['$\\frac{\\partial^2 z}{\\partial x\\partial y}$', '$\\frac{\\partial}{\\partial x}\\left(\\frac{\\partial z}{\\partial y}\\right)$ (theo $y$ trước, $x$ sau)', 'Phải $\\to$ Trái'],
        ['$\\frac{\\partial^2 z}{\\partial y\\partial x}$', '$\\frac{\\partial}{\\partial y}\\left(\\frac{\\partial z}{\\partial x}\\right)$ (theo $x$ trước, $y$ sau)', 'Phải $\\to$ Trái'],
      ],
    },
    commonPitfalls: [
      'Khi tính $\\frac{\\partial}{\\partial x}(x^y)$ hoặc $\\frac{\\partial}{\\partial y}(x^y)$ bị nhầm công thức hàm lũy thừa với hàm mũ! (Theo $x$: $y x^{y-1}$; theo $y$: $x^y \\ln x$.)',
      'Quên rằng đạo hàm riêng của hàm chỉ phụ thuộc $y$ (ví dụ $\\sin y + 5$) theo $x$ bằng $0$.',
      'Khẳng định $z\'\'_{xy} = z\'\'_{yx}$ luôn đúng mọi nơi mà quên điều kiện **liên tục** của định lý Schwarz.',
    ],
    workedExamples: [
      {
        title: 'Ví dụ · Tính đủ 4 đạo hàm riêng cấp 2 của z = x²y + e^(xy)',
        scenario: 'Tính $z\'_x, z\'_y$ và kiểm chứng Schwarz cho $z = x^2 y + e^{xy}$.',
        code: `Bước 1 (Cấp 1 — 0,75đ):
  z'_x = 2xy + y e^(xy)   (coi y là hằng số)
  z'_y = x² + x e^(xy)    (coi x là hằng số)

Bước 2 (Thuần cấp 2 — 0,5đ):
  z''_xx = 2y + y² e^(xy)
  z''_yy = x² e^(xy)

Bước 3 (Hỗn hợp & Kiểm tra Schwarz — 0,75đ):
  z''_xy = (z'_x)'_y = 2x + (1·e^(xy) + y·x e^(xy)) = 2x + (1 + xy) e^(xy).
  z''_yx = (z'_y)'_x = 2x + (1·e^(xy) + x·y e^(xy)) = 2x + (1 + xy) e^(xy).
  => z''_xy = z''_yx (khớp hoàn toàn, các hàm liên tục trên ℝ²).`,
        output: 'z″_xy = z″_yx = 2x + (1 + xy)e^(xy)',
        explanation:
          'Để ý khi lấy $(y e^{xy})\'_y$ phải dùng quy tắc tích $(uv)\'$ vì cả $y$ và $e^{xy}$ đều chứa biến $y$!',
      },
      {
        title: 'Ví dụ 2: Kiểm chứng Định lý Schwarz trên hàm mũ z = x · e^(xy)',
        scenario: 'Tính đủ 4 đạo hàm riêng cấp 2 ($z^{\prime\prime}_{xx}, z^{\prime\prime}_{yy}, z^{\prime\prime}_{xy}, z^{\prime\prime}_{yx}$) và kiểm tra hai đạo hàm hỗn hợp bằng nhau.',
        code: `Bước 1 (Cấp 1):
  z'_x = e^(xy) + x·y·e^(xy) = (1 + xy)e^(xy)
  z'_y = x·(x·e^(xy)) = x²·e^(xy)
Bước 2 (Cấp 2 hỗn hợp):
  z''_xy = (z'_x)'_y = x·e^(xy) + (1 + xy)·x·e^(xy) = (2x + x²y)e^(xy)
  z''_yx = (z'_y)'_x = 2x·e^(xy) + x²·y·e^(xy)      = (2x + x²y)e^(xy)
=> z''_xy = z''_yx (Khớp Định lý Schwarz 100%!).`,
        output: 'z″_xy = z″_yx = (2x + x²y)e^(xy).',
        explanation:
          'Luôn dùng `z″_xy == z″_yx` làm phép thử bắt lỗi ngay trong phòng thi!',
      },
    ],
    mindmapNodes: [
      { label: 'Cấp 1', children: ['z′_x: giữ y hằng', 'z′_y: giữ x hằng', 'Liên kết dF -> 9.2.4'] },
      { label: 'Cấp 2 (7.3)', children: ['z″_xy: trái->phải', '∂²z/∂x∂y: phải->trái', 'Schwarz (liên tục)'] },
    ],
    exercises: [
      {
        id: 'calc-07-q1',
        difficulty: 'easy',
        title: 'Phân biệt hàm lũy thừa và hàm mũ theo từng biến',
        prompt: 'Với $z = x^y$ ($x > 0$), đạo hàm riêng $\\frac{\\partial z}{\\partial y}$ bằng:',
        hint: 'Coi $x$ là hằng số (giống $a^y$ với $a$ cố định).',
        solutionMarkdown:
          '**Đáp án đúng:** $x^y \\ln x$.\n\nCoi $x = a$ cố định thì $(a^y)\' = a^y \\ln a$.',
        mcqExercise: {
          options: ['$x^y \\ln x$', '$y x^{y-1}$', '$x^y \\ln y$', '$x^{y-1}$'],
          correctIndex: 0,
          optionExplanations: [
            'Đúng: coi $x$ là cơ số cố định nên $(x^y)\'_y = x^y \\ln x$.',
            'Sai: đó là đạo hàm riêng theo biến $x$ (coi $y$ cố định).',
            'Sai: không phải lấy $\\ln$ của số mũ.',
            'Sai: thiếu nhân tử $y$ và lấy nhầm biến.',
          ],
          takeaway: 'Thấy $x^y$: theo $x$ dùng quy tắc lũy thừa, theo $y$ dùng quy tắc hàm mũ.',
        },
      },
      {
        id: 'calc-07-q2',
        difficulty: 'easy',
        title: 'Đạo hàm riêng theo x của biểu thức chứa cả xy',
        prompt: 'Với $z = \\sin(xy) + y^3$, giá trị $z\'_x(1, \\pi)$ bằng:',
        hint: 'Coi $y$ là hằng số, đạo hàm $(y^3)\'_x = 0$.',
        solutionMarkdown:
          '**Đáp án đúng:** $-\\pi$.\n\n$z\'_x = y\\cos(xy) \\implies z\'_x(1, \\pi) = \\pi\\cos\\pi = -\\pi$.',
        mcqExercise: {
          options: ['$\\pi$', '$-\\pi$', '$3\\pi^2 - \\pi$', '$-1$'],
          correctIndex: 1,
          optionExplanations: [
            'Sai: $\\cos\\pi = -1$, không phải $+1$.',
            'Đúng: $z\'_x = y\\cos(xy)$, thế $(1,\\pi)$ được $\\pi(-1) = -\\pi$.',
            'Sai: lỡ đạo hàm cả $y^3$ thành $3y^2$ dù đang lấy theo $x$.',
            'Sai: quên hệ số $y = \\pi$ từ hàm hợp $(xy)\'_x = y$.',
          ],
          takeaway: 'Hạng tử chỉ chứa $y$ luôn có đạo hàm riêng theo $x$ bằng $0$.',
        },
      },
      {
        id: 'calc-07-q3',
        difficulty: 'medium',
        title: 'Thứ tự đọc ký hiệu ∂²z/∂x∂y',
        prompt: 'Theo quy ước chuẩn trong giải tích nhiều biến, ký hiệu $\\frac{\\partial^2 z}{\\partial x \\partial y}$ có nghĩa là:',
        hint: 'Ký hiệu phân số đọc từ phải sang trái (từ trong ra ngoài).',
        solutionMarkdown:
          '**Đáp án đúng:** $\\frac{\\partial}{\\partial x}\\left(\\frac{\\partial z}{\\partial y}\\right)$ (đạo hàm theo $y$ trước, theo $x$ sau).',
        mcqExercise: {
          options: [
            '$\\frac{\\partial}{\\partial y}\\left(\\frac{\\partial z}{\\partial x}\\right)$',
            '$\\frac{\\partial z}{\\partial x} \\cdot \\frac{\\partial z}{\\partial y}$',
            '$\\frac{\\partial}{\\partial x}\\left(\\frac{\\partial z}{\\partial y}\\right)$',
            '$\\left(\\frac{\\partial z}{\\partial x}\\right)^2$',
          ],
          correctIndex: 2,
          optionExplanations: [
            'Sai: đó là ký hiệu $\\frac{\\partial^2 z}{\\partial y \\partial x}$ (tuy bằng nhau khi thỏa Schwarz nhưng khác định nghĩa thứ tự).',
            'Sai: tích hai đạo hàm riêng cấp 1 không phải đạo hàm riêng cấp 2.',
            'Đúng: toán tử $\\frac{\\partial}{\\partial x}$ tác động lên $\\frac{\\partial z}{\\partial y}$.',
            'Sai: không phải bình phương đạo hàm.',
          ],
          takeaway: 'Mẹo nhớ: $z\'\'_{xy}$ trái $\\to$ phải, $\\frac{\\partial^2 z}{\\partial x\\partial y}$ phải $\\to$ trái.',
        },
      },
      {
        id: 'calc-07-q4',
        difficulty: 'medium',
        title: 'Điều kiện áp dụng định lý Schwarz',
        prompt: 'Định lý Schwarz bảo đảm $z\'\'_{xy}(x_0, y_0) = z\'\'_{yx}(x_0, y_0)$ khi:',
        hint: 'Không chỉ tồn tại mà còn cần tính chất trơn (liên tục) của các đạo hàm riêng hỗn hợp.',
        solutionMarkdown:
          '**Đáp án đúng:** $z\'\'_{xy}$ và $z\'\'_{yx}$ cùng tồn tại và liên tục trong một lân cận mở của $(x_0, y_0)$.',
        mcqExercise: {
          options: [
            'Mọi hàm hai biến bất kỳ không cần điều kiện',
            'Chỉ cần $z$ xác định tại $(x_0, y_0)$',
            'Chỉ cần $z\'_x$ và $z\'_y$ bằng $0$ tại $(x_0, y_0)$',
            '$z\'\'_{xy}$ và $z\'\'_{yx}$ liên tục trên miền mở chứa $(x_0, y_0)$',
          ],
          correctIndex: 3,
          optionExplanations: [
            'Sai: tồn tại phản ví dụ kinh điển khiến $z\'\'_{xy}(0,0) \\neq z\'\'_{yx}(0,0)$.',
            'Sai: xác định chưa đủ bảo đảm khả vi hay bằng nhau.',
            'Sai: đó là điều kiện điểm dừng, không phải Schwarz.',
            'Đúng: tính liên tục của hai đạo hàm riêng hỗn hợp đủ đảm bảo bằng nhau.',
          ],
          takeaway: 'Với hàm sơ cấp thông thường, điều kiện liên tục luôn đúng trên miền xác định.',
        },
      },
    ],
  },
];

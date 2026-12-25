import type { CurriculumLesson } from './curriculumData';

export const CALCULUS_PART2_LESSONS: CurriculumLesson[] = [
  // =========================================================================
  // C04 · TÍCH PHÂN KÉP (Chương 8, tr. 175) — 6 mục (8.1–8.6)
  // =========================================================================
  {
    id: 'calc-08-double-integral-cartesian',
    trackId: 'calculus',
    order: 8,
    chapterId: 'calc-c04',
    chapterTitle: 'C04 · Tích phân kép (Chương 8, tr. 175)',
    chapterLabel: 'C04 · Tích phân kép',
    chapterAccent: 'indigo',
    difficulty: 'Cơ bản',
    title: '8.1–8.4 · Thể tích trụ cong, Định nghĩa & Hệ tọa độ Descartes',
    summary:
      'Phủ C04 mục 8.1–8.4 (tr. 176–181): bài toán thể tích, tích phân có dấu vs thể tích hình học, tính chất và công thức Fubini trong hệ Descartes.',
    quickSummary:
      'Tích phân kép có thể âm/0; thể tích chỉ bằng ∬f dA khi f ≥ 0 trên D (tổng quát dùng z_trên − z_dưới).',
    estimatedMinutes: 30,
    theoryMarkdown: `## Phạm vi C04 · Mục 8.1–8.4 (Chương 8, tr. 176–181)

> **Mạch kiến thức:** Kết hợp hình học miền phẳng $D$ (**Bài 06**) với kỹ thuật tích phân 1 biến (**Bài 04**), **Tích phân kép** tính trực tiếp bằng hai tích phân lặp lồng nhau (đây chính là dạng **Câu TL3 Đề mẫu K26-001** trên hình chữ nhật $D = [0; 3,9] \\times [0; 4,7]$!). Khi cận ban đầu khó lấy nguyên hàm, ta dùng **Đổi thứ tự ở Bài 09** hoặc **Tọa độ cực ở Bài 10**.

### 8.1–8.3. Bài toán thể tích, Định nghĩa & Tính chất
- Nếu $f(x, y) \\ge 0$ trên miền đóng bị chặn $D$, tích phân kép $\\iint_D f(x,y)\\,dA$ biểu diễn **thể tích vật thể hình trụ cong** đáy $D$, nắp $z = f(x,y)$.
- **Phân biệt sống còn — Tích phân có dấu vs Thể tích hình học:**
  - $\\iint_D f(x,y)\\,dA$ là giá trị **có dấu** (có thể **âm hoặc bằng $0$** nếu $f$ đổi dấu trên $D$).
  - Thể tích hình học giữa hai mặt $z_{\\text{dưới}} \\le z_{\\text{trên}}$ luôn không âm:
    $$V = \\iint_D \\left(z_{\\text{trên}}(x,y) - z_{\\text{dưới}}(x,y)\\right)\\,dA \\ge 0$$
- **Tính chất:** Tuyến tính, cộng miền ($D = D_1 \\cup D_2$ chỉ chung biên), so sánh ($f \\le g \\implies \\iint_D f \\le \\iint_D g$), diện tích miền $S(D) = \\iint_D 1\\,dA$.

### 8.4. Tính tích phân kép trong hệ Descartes (Định lý Fubini)
- **Miền $D$ chiếu lên $Ox$:** $a \\le x \\le b$, $\\varphi_1(x) \\le y \\le \\varphi_2(x)$:
  $$\\iint_D f(x,y)\\,dx\\,dy = \\int_a^b dx \\int_{\\varphi_1(x)}^{\\varphi_2(x)} f(x,y)\\,dy$$
- **Miền $D$ chiếu lên $Oy$:** $c \\le y \\le d$, $\\psi_1(y) \\le x \\le \\psi_2(y)$:
  $$\\iint_D f(x,y)\\,dx\\,dy = \\int_c^d dy \\int_{\\psi_1(y)}^{\\psi_2(y)} f(x,y)\\,dx$$
- *Nguyên tắc:* Cận **ngoài** luôn là **hằng số**; tích phân trong lấy theo biến nào thì coi biến còn lại là hằng số!`,
    comparisonTable: {
      title: 'Tích phân kép có dấu vs Thể tích hình học',
      headers: ['Yêu cầu đề', 'Công thức', 'Dấu kết quả'],
      rows: [
        ['Tính $I = \\iint_D f(x,y)\\,dx\\,dy$', 'Giữ nguyên hàm $f(x,y)$', 'Có thể $+$, $-$ hoặc $0$'],
        ['Tính thể tích với $f \\ge 0$ trên $D$', '$V = \\iint_D f(x,y)\\,dx\\,dy$', 'Luôn $\\ge 0$'],
        ['Thể tích giữa hai mặt $z_1, z_2$', '$V = \\iint_D (z_{\\text{trên}} - z_{\\text{dưới}})\\,dx\\,dy$', 'Luôn $\\ge 0$'],
      ],
    },
    commonPitfalls: [
      'Đặt cận ngoài chứa biến (VD: viết $\\int_0^x dx \\int_0^1 dy$) — cận ngoài bắt buộc là hằng số!',
      'Đánh đồng $\\iint_D f(x,y)\\,dA$ luôn là thể tích dương ngay cả khi $f(x,y) < 0$ trên một phần hoặc toàn bộ miền $D$.',
      'Khi tính tích phân theo $y$ nhưng lại lấy nguyên hàm của $x$ (nhầm biến tích phân).',
    ],
    workedExamples: [
      {
        title: 'Ví dụ chuẩn T05 · I = ∬_D (x² + y²) dA trên hình vuông đơn vị [0,1]×[0,1]',
        scenario: 'Tính $I = \\iint_D (x^2 + y^2)\\,dx\\,dy$ với $D = [0,1] \\times [0,1]$ theo cả hai thứ tự.',
        code: `Cách 1 (tính theo y trước, x sau — 1,0đ):
  I = ∫₀¹ [ ∫₀¹ (x² + y²) dy ] dx
    = ∫₀¹ [ x²y + y³/3 ]|₀¹ dx = ∫₀¹ (x² + 1/3) dx
    = [ x³/3 + x/3 ]|₀¹ = 1/3 + 1/3 = 2/3.

Cách 2 (đổi thứ tự: x trước, y sau — 1,0đ):
  I = ∫₀¹ [ ∫₀¹ (x² + y²) dx ] dy = ∫₀¹ (1/3 + y²) dy = 2/3.
  (Cả hai thứ tự khớp 2/3; do x²+y² ≥ 0 nên V = 2/3 đvtt.)`,
        output: 'I = 2/3 (khớp cả hai thứ tự dx dy và dy dx)',
        explanation:
          'Với miền hình chữ nhật $[a,b] \\times [c,d]$, ta có thể đổi thẳng cận hai tích phân cho nhau. Riêng miền tam giác/cong phải vẽ hình (xem bài tiếp theo!).',
      },
      {
        title: 'Ví dụ 2 (Dạng Câu TL3 Đề mẫu K26-001): Tích phân kép tách biến trên hình chữ nhật',
        scenario: 'Tính $I = \\iint_D x^2 y\\,dx\\,dy$ trên hình chữ nhật $D = [0, 2] \\times [0, 3]$ bằng tính chất tách tích.',
        code: `Vì D = [0, 2] × [0, 3] là hình chữ nhật và hàm f(x, y) = x² · y tách riêng được x và y:
I = (∫₀² x² dx) · (∫₀³ y dy)
  = [ x³/3 ]₀² · [ y²/2 ]₀³
  = (8/3) · (9/2) = 12.`,
        output: 'I = 12.',
        explanation:
          'Mẹo tiết kiệm nửa thời gian làm bài: khi miền $D = [a,b]\\times[c,d]$ là hình chữ nhật VÀ $f(x,y) = g(x)\\cdot h(y)$, tách thẳng thành tích 2 tích phân 1 biến độc lập!',
      },
    ],
    mindmapNodes: [
      { label: 'Bản chất (8.1-8.3)', children: ['Có dấu vs Thể tích', 'V=∬(z_trên-z_dưới)', 'Diện tích = ∬1 dA'] },
      { label: 'Descartes (8.4)', children: ['Cận ngoài: hằng số', 'Giữ biến kia làm hằng'] },
    ],
    exercises: [
      {
        id: 'calc-08-q1',
        difficulty: 'easy',
        title: 'Bẫy tích phân kép có dấu vs thể tích',
        prompt: 'Trên miền $D = [0, 1] \\times [0, 1]$, giá trị của $I = \\iint_D (-2)\\,dx\\,dy$ là:',
        hint: 'Tích phân kép là đại lượng có dấu, không tự lấy trị tuyệt đối.',
        solutionMarkdown:
          '**Đáp án đúng:** $-2$.\n\n$I = -2 \\cdot S(D) = -2 \\cdot 1 = -2$. Nếu hỏi thể tích nằm giữa $z=0$ và $z=-2$ thì mới lấy $V = 2$.',
        mcqExercise: {
          options: ['$-2$', '$2$', '$0$', '$-1$'],
          correctIndex: 0,
          optionExplanations: [
            'Đúng: hàm $f = -2 < 0$ nên tích phân kép bằng $-2$.',
            'Sai: nhầm sang thể tích hình học nên tự bỏ dấu trừ.',
            'Sai: hàm khác $0$ khắp miền nên không bằng $0$.',
            'Sai: diện tích hình vuông $[0,1]^2$ là $1$, không phải $1/2$.',
          ],
          takeaway: 'Chỉ thể tích mới luôn $\\ge 0$; tích phân kép $\\iint_D f\\,dA$ hoàn toàn có thể âm.',
        },
      },
      {
        id: 'calc-08-q2',
        difficulty: 'easy',
        title: 'Kiểm tra cận ngoài trong tích phân lặp',
        prompt: 'Biểu thức tích phân lặp nào sau đây có **cấu trúc cận hợp lệ**?',
        hint: 'Cận ngoài cùng luôn phải là hai hằng số thực.',
        solutionMarkdown:
          '**Đáp án đúng:** $\\int_0^1 dx \\int_0^x (x+y)\\,dy$.\n\nCận ngoài $[0,1]$ là hằng số, cận trong phụ thuộc $x$.',
        mcqExercise: {
          options: [
            '$\\int_0^x dx \\int_0^1 (x+y)\\,dy$',
            '$\\int_0^1 dx \\int_0^x (x+y)\\,dy$',
            '$\\int_0^y dx \\int_0^1 (x+y)\\,dy$',
            '$\\int_0^1 dx \\int_0^y (x+y)\\,dy$',
          ],
          correctIndex: 1,
          optionExplanations: [
            'Sai: cận ngoài chứa biến $x$.',
            'Đúng: cận ngoài là hằng số $[0,1]$, cận trong phụ thuộc biến ngoài $x$.',
            'Sai: cận ngoài chứa biến $y$.',
            'Sai: tích phân trong theo $dy$ thì cận không được chứa chính $y$.',
          ],
          takeaway: 'Cận ngoài = hằng số; cận trong = chỉ phụ thuộc biến tích phân ngoài.',
        },
      },
      {
        id: 'calc-08-q3',
        difficulty: 'medium',
        title: 'Tính tích phân kép tách biến trên hình chữ nhật',
        prompt: 'Giá trị của $I = \\iint_{[0,1]\\times[0,2]} x y\\,dx\\,dy$ là:',
        hint: 'Trên hình chữ nhật, $\\iint f(x)g(y)\\,dx\\,dy = (\\int f\\,dx)(\\int g\\,dy)$.',
        solutionMarkdown:
          '**Đáp án đúng:** $1$.\n\n$\\left(\\int_0^1 x\\,dx\\right)\\left(\\int_0^2 y\\,dy\\right) = \\frac{1}{2} \\cdot 2 = 1$.',
        mcqExercise: {
          options: ['$2$', '$\\frac{1}{2}$', '$1$', '$4$'],
          correctIndex: 2,
          optionExplanations: [
            'Sai: quên chia $2$ ở $\\int_0^1 x\\,dx = 1/2$.',
            'Sai: tính nhầm $\\int_0^2 y\\,dy = 1$ thay vì $2$.',
            'Đúng: $(1/2) \\cdot (4/2) = 1$.',
            'Sai: tính thiếu chia $2$ ở cả hai tích phân.',
          ],
          takeaway: 'Chỉ được tách tích khi miền là hình chữ nhật và hàm dạng $f(x)g(y)$.',
        },
      },
      {
        id: 'calc-08-q4',
        difficulty: 'medium',
        title: 'Thể tích giữa hai mặt cong z_trên và z_dưới',
        prompt: 'Thể tích khối giới hạn phía trên bởi $z = 4 - x - y$ và phía dưới bởi $z = 1$ trên miền $D = [0,1]\\times[0,1]$ là:',
        hint: 'Tính $\\iint_D [(4 - x - y) - 1]\\,dx\\,dy = \\iint_D (3 - x - y)\\,dx\\,dy$.',
        solutionMarkdown:
          '**Đáp án đúng:** $2$.\n\nTrên $D$, $4 - x - y \\ge 2 > 1$. Ta có $\\int_0^1\\int_0^1 (3 - x - y)dy\\,dx = 3 - \\frac{1}{2} - \\frac{1}{2} = 2$.',
        mcqExercise: {
          options: ['$3$', '$\\frac{5}{2}$', '$1$', '$2$'],
          correctIndex: 3,
          optionExplanations: [
            'Sai: quên trừ mặt đáy $z = 1$ (ra $\\iint (4-x-y) = 3$).',
            'Sai: chỉ trừ $1/2$ thay vì trừ cả $1/2$ từ $x$ và $1/2$ từ $y$.',
            'Sai: trừ nhầm hai lần mặt đáy $z=1$.',
            'Đúng: $3 - 1/2 - 1/2 = 2$.',
          ],
          takeaway: 'Thể tích giữa 2 mặt: luôn lấy $z_{\\text{trên}} - z_{\\text{dưới}}$.',
        },
      },
    ],
  },
  {
    id: 'calc-09-change-order',
    trackId: 'calculus',
    order: 9,
    chapterId: 'calc-c04',
    chapterTitle: 'C04 · Tích phân kép (Chương 8, tr. 175)',
    chapterLabel: 'C04 · Tích phân kép',
    chapterAccent: 'indigo',
    difficulty: 'Trung bình',
    title: '8.6 (nhóm 1–2) · Đổi thứ tự tích phân & Bài tập Descartes',
    summary:
      'Phủ C04 mục 8.6 nhóm đổi thứ tự & tính theo Descartes (tr. 198–200): quy trình 4 bước vẽ miền D, tìm giao điểm biên và tách miền khi cần.',
    quickSummary:
      'TUYỆT ĐỐI không đổi thứ tự chỉ bằng cách nhìn bất đẳng thức — luôn vẽ miền D và tìm giao điểm biên trước!',
    estimatedMinutes: 30,
    theoryMarkdown: `## Phạm vi C04 · Mục 8.6 (nhóm 1–2, tr. 198–200)

> **Mạch kiến thức:** Ở **Bài 08**, bạn đã biết đưa tích phân kép về hai tích phân lặp. Nhưng nhiều bài (như $\\int e^{x^2}dx$ hay $\\int \\frac{\\sin y}{y}dy$) **không có nguyên hàm sơ cấp** theo thứ tự cũ — **Bài 09 (Đổi thứ tự lấy tích phân)** chính là cách gỡ bí chỉ trong 4 bước chuẩn!

### Quy trình 4 bước ĐỔI THỨ TỰ tích phân chuẩn tự luận (barem 2,0đ)
1. **Đọc miền $D$** từ cận cũ (ghi rõ dạng hệ bất đẳng thức của $x$ và $y$).
2. **Vẽ phác miền $D$ trên $Oxy$** và tìm tọa độ chính xác **mọi giao điểm** giữa các đường biên *(0,50đ)*.
3. **Chiếu miền $D$ sang trục còn lại** (từ $Ox \\leftrightarrow Oy$); kẻ tia song song trục mới để đọc đường **vào** (cận dưới) và đường **ra** (cận trên). Nếu bị đổi đường biên thì **tách thành $D_1 \\cup D_2$** *(0,75đ)*.
4. **Tính tích phân mới** (thường gọn hẳn — ví dụ xuất hiện $e^{x^2}$ đi kèm nhân tử $x$ để đổi biến!) và kết luận *(0,75đ)*.

### Mẹo nhận diện khi nào BẮT BUỘC phải đổi thứ tự
Nếu tích phân trong chứa hàm **không có nguyên hàm sơ cấp** như $\\int e^{y^2}\\,dy$, $\\int \\frac{\\sin x}{x}\\,dx$, $\\int \\sqrt{1 + x^3}\\,dx$, hãy nghĩ ngay đến việc **đổi thứ tự** để xuất hiện vi phân tự nhiên!`,
    comparisonTable: {
      title: 'Ví dụ đối chiếu 2 cách quét cùng miền tam giác x ≥ 0, y ≥ 0, x + y ≤ 1',
      headers: ['Thứ tự', 'Cận ngoài', 'Cận trong', 'Đường vào → ra'],
      rows: [
        ['Quét dọc ($dy$ trước)', '$0 \\le x \\le 1$', '$0 \\le y \\le 1 - x$', 'Từ $y=0$ lên $y=1-x$'],
        ['Quét ngang ($dx$ trước)', '$0 \\le y \\le 1$', '$0 \\le x \\le 1 - y$', 'Từ $x=0$ sang $x=1-y$'],
      ],
    },
    commonPitfalls: [
      'Đổi cận bằng cách đảo trực tiếp hai dấu tích phân $\\int_0^1 dx \\int_x^1 dy \\to \\int_x^1 dy \\int_0^1 dx$ (sai hoàn toàn vì cận ngoài chứa biến!).',
      'Quên đổi phương trình biên từ $y = x^2$ sang $x = \\sqrt{y}$ (và quên kiểm tra dấu $+$ hay $-$ theo góc phần tư!).',
      'Khi biên trái hoặc phải bị gãy khúc nhưng quên tách thành tổng 2 tích phân $I = I_1 + I_2$.',
    ],
    workedExamples: [
      {
        title: 'Ví dụ · Đổi thứ tự để tính ∫₀¹ dy ∫_y¹ e^(x²) dx',
        scenario: 'Tính $I = \\int_0^1 dy \\int_y^1 e^{x^2}\\,dx$ (hàm $e^{x^2}$ không có nguyên hàm sơ cấp theo $x$!).',
        code: `Bước 1 (Đọc miền D — 0,5đ):
  D: { 0 ≤ y ≤ 1,  y ≤ x ≤ 1 }
  => Tam giác đỉnh (0,0), (1,0), (1,1), nằm dưới đường y = x.

Bước 2 (Đổi thứ tự quét dọc — 0,75đ):
  Chiếu lên Ox: 0 ≤ x ≤ 1. Với mỗi x, y đi từ 0 đến y = x.
  I = ∫₀¹ dx ∫₀ˣ e^(x²) dy.

Bước 3 (Tính tích phân trong & ngoài — 0,75đ):
  ∫₀ˣ e^(x²) dy = x · e^(x²).
  => I = ∫₀¹ x e^(x²) dx = (1/2) ∫₀¹ e^(x²) d(x²)
       = (1/2)(e¹ - e⁰) = (e - 1)/2.`,
        output: 'I = (e - 1)/2',
        explanation:
          'Ngay sau khi đổi thứ tự, nhân tử $x$ tự sinh ra đúng bằng $\\frac{1}{2}d(x^2)$ giúp giải gọn trong 2 dòng!',
      },
      {
        title: 'Ví dụ 2: Đổi thứ tự để giải được tích phân không có nguyên hàm sơ cấp ∫₀¹ dy ∫_y¹ e^(x²) dx',
        scenario: 'Theo thứ tự cũ phải tính $\\int e^{x^2}dx$ (bất khả thi bằng hàm sơ cấp); đổi thứ tự thành `dx dy` sẽ giải ra trong 3 dòng!',
        code: `Bước 1 (Hệ BĐT cũ): 0 ≤ y ≤ 1 và y ≤ x ≤ 1 (tam giác tạo bởi y=0, x=1, y=x).
Bước 2 (Đọc lại theo x ngoài, y trong):
  - Chiếu lên Ox: 0 ≤ x ≤ 1.
  - Tia đứng từ dưới lên: vào ở y = 0, ra ở y = x => 0 ≤ y ≤ x.
Bước 3 (Tính tích phân mới):
  I = ∫₀¹ dx ∫₀ˣ e^(x²) dy = ∫₀¹ x·e^(x²) dx
    = [ (1/2)e^(x²) ]₀¹ = (e - 1) / 2.`,
        output: 'I = (e - 1) / 2 ≈ 0,8591.',
        explanation:
          'Nhờ tích phân theo `dy` sinh thêm nhân tử `x`, biểu thức `x·e^(x²)` trở nên đổi biến `u = x²` cực dễ!',
      },
    ],
    mindmapNodes: [
      { label: 'Quy trình 4 bước', children: ['Đọc hệ BĐT', 'Vẽ D + giao điểm', 'Đọc tia vào→ra', 'Tách D₁∪D₂ nếu gãy'] },
    ],
    exercises: [
      {
        id: 'calc-09-q1',
        difficulty: 'easy',
        title: 'Đổi thứ tự trên tam giác dưới y = x',
        prompt: 'Đổi thứ tự tích phân $I = \\int_0^1 dx \\int_0^x f(x,y)\\,dy$ ta thu được:',
        hint: 'Miền $D$ là tam giác với $0 \\le y \\le x \\le 1$.',
        solutionMarkdown:
          '**Đáp án đúng:** $\\int_0^1 dy \\int_y^1 f(x,y)\\,dx$.\n\nKẻ tia ngang: vào tại $x = y$, ra tại $x = 1$.',
        mcqExercise: {
          options: [
            '$\\int_0^1 dy \\int_y^1 f(x,y)\\,dx$',
            '$\\int_0^1 dy \\int_0^y f(x,y)\\,dx$',
            '$\\int_0^x dy \\int_0^1 f(x,y)\\,dx$',
            '$\\int_0^1 dy \\int_0^1 f(x,y)\\,dx$',
          ],
          correctIndex: 0,
          optionExplanations: [
            'Đúng: tia ngang từ trái qua phải gặp $x=y$ trước rồi $x=1$.',
            'Sai: đó là tam giác phía trên đường $y=x$ ($x \\le y$).',
            'Sai: cận ngoài không được chứa biến $x$.',
            'Sai: biến tam giác thành cả hình vuông $[0,1]^2$.',
          ],
          takeaway: 'Luôn vẽ đường $y = x$ và kiểm tra 1 điểm thử (vd $(0{,}8; 0{,}2)$).',
        },
      },
      {
        id: 'calc-09-q2',
        difficulty: 'medium',
        title: 'Đổi thứ tự với biên cong parabol y = x²',
        prompt: 'Đổi thứ tự tích phân $I = \\int_0^2 dx \\int_{x^2}^4 f(x,y)\\,dy$ ta được:',
        hint: 'Từ $y = x^2$ với $x \\ge 0$ rút ra $x = \\sqrt{y}$.',
        solutionMarkdown:
          '**Đáp án đúng:** $\\int_0^4 dy \\int_0^{\\sqrt{y}} f(x,y)\\,dx$.\n\nVới $0 \\le y \\le 4$, tia ngang đi từ trục $Oy$ ($x=0$) tới nhánh phải parabol ($x=\\sqrt{y}$).',
        mcqExercise: {
          options: [
            '$\\int_0^2 dy \\int_0^{\\sqrt{y}} f(x,y)\\,dx$',
            '$\\int_0^4 dy \\int_0^{\\sqrt{y}} f(x,y)\\,dx$',
            '$\\int_0^4 dy \\int_{\\sqrt{y}}^2 f(x,y)\\,dx$',
            '$\\int_0^4 dy \\int_{-\\sqrt{y}}^{\\sqrt{y}} f(x,y)\\,dx$',
          ],
          correctIndex: 1,
          optionExplanations: [
            'Sai: giá trị lớn nhất của $y$ là $2^2 = 4$, không phải $2$.',
            'Đúng: $0 \\le y \\le 4$ và $0 \\le x \\le \\sqrt{y}$.',
            'Sai: đó là miền nằm dưới parabol ($y \\le x^2$).',
            'Sai: miền ban đầu chỉ có $x \\ge 0$, không lấy nhánh âm.',
          ],
          takeaway: 'Nhớ tính tung độ giao điểm ($2^2 = 4$) và giữ đúng dấu $x \\ge 0$.',
        },
      },
      {
        id: 'calc-09-q3',
        difficulty: 'medium',
        title: 'Giá trị tích phân đổi thứ tự chứa sin(y²)',
        prompt: 'Đổi thứ tự để tính $I = \\int_0^{\\sqrt{\\pi}} dx \\int_x^{\\sqrt{\\pi}} \\sin(y^2)\\,dy$, kết quả đúng là:',
        hint: 'Miền $0 \\le x \\le y \\le \\sqrt{\\pi}$ đổi thành $\\int_0^{\\sqrt{\\pi}} dy \\int_0^y \\sin(y^2)\\,dx = \\int_0^{\\sqrt{\\pi}} y\\sin(y^2)\\,dy$.',
        solutionMarkdown:
          '**Đáp án đúng:** $1$.\n\n$I = \\int_0^{\\sqrt{\\pi}} y\\sin(y^2)\\,dy = \\frac{1}{2}[-\\cos(y^2)]_0^{\\sqrt{\\pi}} = \\frac{1}{2}(-\\cos\\pi + \\cos 0) = \\frac{1}{2}(1 + 1) = 1$.',
        mcqExercise: {
          options: ['$0$', '$2$', '$1$', '$\\frac{1}{2}$'],
          correctIndex: 2,
          optionExplanations: [
            'Sai: quên $\\cos 0 = 1$, thực tế $-\\cos\\pi - (-\\cos 0) = 1 + 1 = 2$.',
            'Sai: quên hệ số $\\frac{1}{2}$ khi đặt $u = y^2 \\implies du = 2y\\,dy$.',
            'Đúng: $\\frac{1}{2}[-\\cos(\\pi) + \\cos(0)] = \\frac{1}{2}(1 + 1) = 1$.',
            'Sai: nhầm $\\cos\\pi = 0$ thay vì $-1$.',
          ],
          takeaway: 'Kiểm tra đúng dấu $-\\cos\\pi = +1$ và hệ số $1/2$ của $d(y^2)$.',
        },
      },
      {
        id: 'calc-09-q4',
        difficulty: 'hard',
        title: 'Khi nào cần tách 2 tích phân khi đổi thứ tự?',
        prompt: 'Miền $D$ giới hạn bởi $y = 0$, $y = x$ và $x + y = 2$. Nếu viết theo thứ tự **$dy$ trước, $dx$ sau** ($\\int dx \\int dy$) thì cần:',
        hint: 'Vẽ tam giác đỉnh $(0,0), (2,0), (1,1)$ — biên trên đổi tại $x = 1$.',
        solutionMarkdown:
          '**Đáp án đúng:** Tách làm 2 tích phân: $\\int_0^1 dx \\int_0^x dy + \\int_1^2 dx \\int_0^{2-x} dy$.\n\nNếu đổi sang $dx$ trước $dy$ thì chỉ cần 1 tích phân duy nhất $\\int_0^1 dy \\int_y^{2-y} dx$!',
        mcqExercise: {
          options: [
            'Chỉ 1 tích phân: $\\int_0^2 dx \\int_0^x dy$',
            'Chỉ 1 tích phân: $\\int_0^2 dx \\int_x^{2-x} dy$',
            'Tách 2 tích phân tại $y = 1$',
            'Tách 2 tích phân tại $x = 1$: $[0,1]$ dưới $y=x$, $[1,2]$ dưới $y=2-x$',
          ],
          correctIndex: 3,
          optionExplanations: [
            'Sai: trên $[1,2]$ đường biên trên là $y=2-x$, không phải $y=x$.',
            'Sai: tại $x = 1{,}5$ thì cận dưới $1{,}5 >$ cận trên $0{,}5$.',
            'Sai: đang tích phân ngoài theo $dx$ nên phải tách tại giá trị của $x$, không phải $y$.',
            'Đúng: đỉnh tam giác ở $(1,1)$ nên biên trên đổi từ $y=x$ sang $y=2-x$ tại $x=1$.',
          ],
          takeaway: 'Luôn chọn hướng quét nào KHÔNG gãy biên để khỏi tách 2 tích phân.',
        },
      },
    ],
  },
  {
    id: 'calc-10-polar-double-integral',
    trackId: 'calculus',
    order: 10,
    chapterId: 'calc-c04',
    chapterTitle: 'C04 · Tích phân kép (Chương 8, tr. 175)',
    chapterLabel: 'C04 · Tích phân kép',
    chapterAccent: 'indigo',
    difficulty: 'Nâng cao',
    title: '8.5 & 8.6 (nhóm 3) · Tích phân kép trong tọa độ cực',
    summary:
      'Phủ C04 mục 8.5 (tr. 189) & 8.6 nhóm cực (tr. 198–200): đổi biến dA = r dr dθ, góc θ từ tia Ox+, hai đường tròn lệch tâm kinh điển.',
    quickSummary:
      'Đổi cực BẮT BUỘC nhân r: dA = r dr dθ; nhớ cận tròn lệch tâm x²+y² ≤ 2ax (θ∈[−π/2,π/2]) và ≤ 2ay (θ∈[0,π]).',
    estimatedMinutes: 35,
    theoryMarkdown: `## Phạm vi C04 · Mục 8.5 & 8.6 nhóm 3 (tr. 189, 198–200)

> **Mạch kiến thức:** Khi miền $D$ là hình tròn, hình quạt hay vành khuyên ($x^2 + y^2 \\le R^2$), tính bằng tọa độ Descartes (**Bài 08–09**) sẽ dính căn thức $\\sqrt{R^2 - x^2}$ rất cồng kềnh. **Tọa độ cực (Bài 10)** kết hợp **Lượng giác (Bài 01–02)** biến hình tròn thành hình chữ nhật đơn giản — nhớ nhân hệ số Jacobian **$r$** trong $dA = r\\,dr\\,d\\theta$!

### 1. Công thức đổi sang tọa độ cực
$$\\begin{cases} x = r\\cos\\theta \\\\ y = r\\sin\\theta \\end{cases} \\implies x^2 + y^2 = r^2, \\qquad \\mathbf{dA = dx\\,dy = r\\,dr\\,d\\theta}$$
- **$r \\ge 0$** đo khoảng cách từ **gốc tọa độ $O(0,0)$** tới điểm $(x,y)$.
- **$\\theta$** là góc quay ngược chiều kim đồng hồ từ tia **$Ox^+$**.
$$\\iint_D f(x,y)\\,dx\\,dy = \\iint_{D_{r\\theta}} f(r\\cos\\theta, r\\sin\\theta)\\cdot \\mathbf{r}\\,dr\\,d\\theta$$

### 2. Bảng nhận diện miền tròn (tâm tại $O$ và lệch tâm)
| Bất đẳng thức miền $D$ | Miền góc $\\theta$ | Miền bán kính $r$ |
| --- | --- | --- |
| $x^2 + y^2 \\le R^2$ (cả hình tròn tâm $O$) | $[0; 2\\pi]$ | $0 \\le r \\le R$ |
| $R_1^2 \\le x^2 + y^2 \\le R_2^2$ (hình vành khăn) | $[0; 2\\pi]$ | $R_1 \\le r \\le R_2$ |
| $x^2 + y^2 \\le 2ax$ ($a > 0$, lệch phải trục $Oy$) | $[-\\frac{\\pi}{2}; \\frac{\\pi}{2}]$ | $0 \\le r \\le 2a\\cos\\theta$ |
| $x^2 + y^2 \\le 2ay$ ($a > 0$, lệch trên trục $Ox$) | $[0; \\pi]$ | $0 \\le r \\le 2a\\sin\\theta$ |

*(Lưu ý: với miền lệch tâm, nếu ghi $\\theta \\in [0; 2\\pi]$ là SAI vì làm $\\cos\\theta$ hoặc $\\sin\\theta$ âm, dẫn tới $r < 0$!)*

> **Mở rộng (tách riêng ngoài tiến độ chính khóa):** Đổi biến tổng quát với định thức Jacobi, tính khối lượng/trọng tâm, tích phân ba lớp và xác suất.`,
    comparisonTable: {
      title: 'Hai bẫy lớn nhất khi làm tọa độ cực',
      headers: ['Lỗi thường gặp', 'Cách sửa đúng', 'Điểm mất'],
      rows: [
        ['Quên nhân $r$ ($dA = dr\\,d\\theta$)', 'Luôn viết $dA = \\mathbf{r}\\,dr\\,d\\theta$ bằng bút đậm', '$-0{,}5$ đến $-1{,}0$đ'],
        ['Lấy $\\theta \\in [0, 2\\pi]$ cho $x^2+y^2 \\le 2ax$', 'Đặt điều kiện $r = 2a\\cos\\theta \\ge 0 \\implies \\theta \\in [-\\frac{\\pi}{2}, \\frac{\\pi}{2}]$', '$-0{,}5$đ'],
      ],
    },
    commonPitfalls: [
      'Quên nhân Jacobian $r$ trong $dA = r\\,dr\\,d\\theta$ — lỗi mất điểm số 1 ở C04!',
      'Dùng $\\theta \\in [0, 2\\pi]$ cho hình tròn lệch tâm $x^2 + y^2 \\le 2ax$ thay vì $[-\\frac{\\pi}{2}, \\frac{\\pi}{2}]$.',
      'Với góc phần tư I ($x \\ge 0, y \\ge 0$) nhưng lại quên đổi cận $\\theta$ về $[0, \\frac{\\pi}{2}]$.',
    ],
    workedExamples: [
      {
        title: 'Ví dụ · Tính I = ∬_D √(x²+y²) dx dy với D: x² + y² ≤ 2x (lệch tâm)',
        scenario: 'Áp dụng tọa độ cực cho đường tròn lệch tâm phải $(x-1)^2 + y^2 \\le 1$.',
        code: `Bước 1 (Vẽ miền & xác định cận — 0,5đ):
  x² + y² ≤ 2x  <=>  r² ≤ 2r cos θ  <=>  0 ≤ r ≤ 2 cos θ.
  Vì r ≥ 0 => cos θ ≥ 0 => θ ∈ [-π/2, π/2].

Bước 2 (Chuyển đổi tích phân — 0,75đ):
  √(x² + y²) = r,  dA = r dr dθ  =>  hàm dưới dấu là r · r = r²!
  I = ∫_{-π/2}^{π/2} dθ ∫₀^{2 cos θ} r² dr.

Bước 3 (Tính tích phân trong & ngoài — 0,5đ):
  ∫₀^{2 cos θ} r² dr = (8/3) cos³θ.
  I = (8/3) ∫_{-π/2}^{π/2} cos³θ dθ = (16/3) ∫₀^{π/2} (1 - sin²θ) d(sin θ)
    = (16/3) [1 - 1/3] = 32/9.

Bước 4 (Kết luận — 0,25đ):
  I = 32/9.`,
        output: 'I = 32/9',
        explanation:
          'Bấm Casio \`∫\` cho $\\frac{16}{3}\\int_0^{\\pi/2} \\cos^3\\theta\\,d\\theta$ (chế độ \`Rad\`) sẽ ra xấp xỉ $3{,}5556 = 32/9$!',
      },
      {
        title: 'Ví dụ 2: Tính tích phân kép trên hình vành khuyên D = {1 ≤ x² + y² ≤ 4, y ≥ 0}',
        scenario: 'Nửa vành khuyên phía trên trục $Ox$ với hàm $f(x, y) = x^2 + y^2$.',
        code: `Bước 1 (Đổi sang tọa độ cực):
  - Vì y ≥ 0 (nửa mặt phẳng trên): 0 ≤ θ ≤ π.
  - Vì 1 ≤ r² ≤ 4 và r ≥ 0:        1 ≤ r ≤ 2.
  - Hàm f(r cosθ, r sinθ) = r²; phần tử diện tích dA = r dr dθ.
Bước 2 (Tính tích phân tách biến):
  I = ∫₀^π dθ · ∫₁² r² · r dr = π · [ r⁴/4 ]₁² = π · (16 - 1)/4 = 15π / 4.`,
        output: 'I = 15π / 4.',
        explanation:
          'Lỗi hay mất điểm nhất là quên nhân thêm Jacobian `r` (viết nhầm `r² dr` thay vì `r³ dr`)!',
      },
    ],
    mindmapNodes: [
      { label: 'Biến đổi cực', children: ['x=r cosθ, y=r sinθ', 'dA = r dr dθ', 'r ≥ 0 từ gốc O'] },
      { label: 'Đường tròn lệch tâm', children: ['≤2ax: θ∈[-π/2, π/2]', '≤2ay: θ∈[0, π]'] },
    ],
    exercises: [
      {
        id: 'calc-10-q1',
        difficulty: 'easy',
        title: 'Bẫy quên Jacobian r khi đổi sang tọa độ cực',
        prompt: 'Chuyển tích phân $I = \\iint_{x^2+y^2 \\le 4} e^{x^2+y^2}\\,dx\\,dy$ sang tọa độ cực được:',
        hint: 'Đừng quên nhân $r$ vào $dA = r\\,dr\\,d\\theta$.',
        solutionMarkdown:
          '**Đáp án đúng:** $\\int_0^{2\\pi} d\\theta \\int_0^2 r e^{r^2}\\,dr$.\n\nVì $x^2+y^2 = r^2$, bán kính $R = 2$ và $dA = r\\,dr\\,d\\theta$.',
        mcqExercise: {
          options: [
            '$\\int_0^{2\\pi} d\\theta \\int_0^2 r e^{r^2}\\,dr$',
            '$\\int_0^{2\\pi} d\\theta \\int_0^2 e^{r^2}\\,dr$',
            '$\\int_0^{2\\pi} d\\theta \\int_0^4 r e^{r^2}\\,dr$',
            '$\\int_0^{\\pi} d\\theta \\int_0^2 r e^{r^2}\\,dr$',
          ],
          correctIndex: 0,
          optionExplanations: [
            'Đúng: $R = \\sqrt{4} = 2$, $\\theta \\in [0, 2\\pi]$, và có nhân $r$.',
            'Sai: quên nhân $r$ trong $dA = r\\,dr\\,d\\theta$.',
            'Sai: nhầm bán kính $R = 4$ thay vì $\\sqrt{4} = 2$.',
            'Sai: $\\theta \\in [0, \\pi]$ chỉ là nửa trên hình tròn.',
          ],
          takeaway: 'Cứ viết "tọa độ cực" là viết ngay `r dr dθ` trước khi thay hàm.',
        },
      },
      {
        id: 'calc-10-q2',
        difficulty: 'medium',
        title: 'Cận góc θ của đường tròn lệch tâm x² + y² ≤ 2ay',
        prompt: 'Với miền $D: x^2 + y^2 \\le 2ay$ ($a > 0$), cận đúng của $(r, \\theta)$ là:',
        hint: 'Thay cực được $r \\le 2a\\sin\\theta$; điều kiện $r \\ge 0$ đòi hỏi $\\sin\\theta \\ge 0$.',
        solutionMarkdown:
          '**Đáp án đúng:** $0 \\le \\theta \\le \\pi$ và $0 \\le r \\le 2a\\sin\\theta$.\n\nHình tròn tâm $(0, a)$ nằm toàn bộ phía trên trục $Ox$.',
        mcqExercise: {
          options: [
            '$-\\frac{\\pi}{2} \\le \\theta \\le \\frac{\\pi}{2},\\; 0 \\le r \\le 2a\\sin\\theta$',
            '$0 \\le \\theta \\le \\pi,\\; 0 \\le r \\le 2a\\sin\\theta$',
            '$0 \\le \\theta \\le 2\\pi,\\; 0 \\le r \\le 2a\\sin\\theta$',
            '$0 \\le \\theta \\le \\pi,\\; 0 \\le r \\le 2a\\cos\\theta$',
          ],
          correctIndex: 1,
          optionExplanations: [
            'Sai: đó là cận góc của $2a\\cos\\theta$ (bên phải trục $Oy$).',
            'Đúng: $\\sin\\theta \\ge 0 \\iff \\theta \\in [0, \\pi]$.',
            'Sai: với $\\theta \\in (\\pi, 2\\pi)$ thì $\\sin\\theta < 0$ làm $r$ âm.',
            'Sai: $y = r\\sin\\theta$ chứ không phải $r\\cos\\theta$.',
          ],
          takeaway: 'Đường tròn lệch trên $Oy$ dùng $\\sin\\theta \\ge 0 \\implies [0, \\pi]$.',
        },
      },
      {
        id: 'calc-10-q3',
        difficulty: 'medium',
        title: 'Tính tích phân trên hình vành khăn',
        prompt: 'Diện tích hình vành khăn $1 \\le x^2 + y^2 \\le 9$ tính bằng tích phân cực là:',
        hint: 'Lấy $\\int_0^{2\\pi} d\\theta \\int_1^3 r\\,dr$.',
        solutionMarkdown:
          '**Đáp án đúng:** $8\\pi$.\n\n$2\\pi \\cdot \\left[\\frac{r^2}{2}\\right]_1^3 = 2\\pi \\cdot \\frac{9 - 1}{2} = 8\\pi$.',
        mcqExercise: {
          options: ['$4\\pi$', '$9\\pi$', '$8\\pi$', '$16\\pi$'],
          correctIndex: 2,
          optionExplanations: [
            'Sai: tính nhầm $(3-1)^2\\pi = 4\\pi$.',
            'Sai: quên trừ phần hình tròn trong bán kính $1$.',
            'Đúng: $(R_2^2 - R_1^2)\\pi = (9 - 1)\\pi = 8\\pi$.',
            'Sai: quên chia $2$ khi nguyên hàm $r\\,dr = r^2/2$.',
          ],
          takeaway: 'Kiểm chứng nhanh bằng hình học sơ cấp: $\\pi R_2^2 - \\pi R_1^2 = 8\\pi$.',
        },
      },
      {
        id: 'calc-10-q4',
        difficulty: 'hard',
        title: 'Cận góc θ ở góc phần tư I với đường thẳng y = x',
        prompt: 'Miền $D$ là phần hình tròn $x^2 + y^2 \\le 4$ nằm trong góc phần tư I và **phía trên** đường thẳng $y = x$. Cận của $\\theta$ là:',
        hint: 'Đường $y = x$ có góc $\\theta = \\frac{\\pi}{4}$, trục $Oy^+$ có góc $\\theta = \\frac{\\pi}{2}$.',
        solutionMarkdown:
          '**Đáp án đúng:** $\\frac{\\pi}{4} \\le \\theta \\le \\frac{\\pi}{2}$.',
        mcqExercise: {
          options: [
            '$0 \\le \\theta \\le \\frac{\\pi}{4}$',
            '$0 \\le \\theta \\le \\frac{\\pi}{2}$',
            '$\\frac{\\pi}{4} \\le \\theta \\le \\pi$',
            '$\\frac{\\pi}{4} \\le \\theta \\le \\frac{\\pi}{2}$',
          ],
          correctIndex: 3,
          optionExplanations: [
            'Sai: đó là phần nằm phía DƯỚI đường $y = x$.',
            'Sai: lấy cả phần phía dưới $y = x$.',
            'Sai: lấn sang góc phần tư II ($x < 0$).',
            'Đúng: phía trên $y=x$ và trong góc phần tư I là $[\\frac{\\pi}{4}, \\frac{\\pi}{2}]$.',
          ],
          takeaway: 'Kiểm tra điểm thử $(0, 1)$ ($\\theta = \\pi/2$, $y > x$) để chắc chắn đúng vùng.',
        },
      },
    ],
  },

  // =========================================================================
  // C05 · PHƯƠNG TRÌNH VI PHÂN (Chương 9, tr. 202) — 4 mục (9.1–9.4)
  // HARD RULE: Gắn nhãn "Giảng viên bổ sung" cho định luật nguội dần Newton.
  // HARD RULE: Footnote biên tập cho 9.2.2 & 9.2.3.
  // =========================================================================
  {
    id: 'calc-11-ode-separable-linear',
    trackId: 'calculus',
    order: 11,
    chapterId: 'calc-c05',
    chapterTitle: 'C05 · Phương trình vi phân (Chương 9, tr. 202)',
    chapterLabel: 'C05 · Phương trình vi phân',
    chapterAccent: 'rose',
    difficulty: 'Trung bình',
    title: '9.1, 9.2.1–9.2.3 · Đại cương, PT Phân ly & Tuyến tính cấp 1',
    summary:
      'Phủ C05 mục 9.1 (tr. 203), 9.2.1, 9.2.2 & 9.2.3 (tr. 204–210): nghiệm mất khi chia, chuẩn hóa a(x), công thức A/B của sách và Mẫu 1 đã kiểm toán.',
    quickSummary:
      '9.2.2 chia f(y) PHẢI xét nhánh f(y)=0; 9.2.3 chia a(x) trước khi đọc p(x), q(x), chọn A=e^(−P), B=∫q/A dx.',
    estimatedMinutes: 35,
    theoryMarkdown: `## Phạm vi C05 · Mục 9.1 & 9.2.1–9.2.3 (tr. 203–210)

> **Mạch kiến thức:** Sang **Chương 5 (Phương trình vi phân cấp 1)**, bạn biến kỹ năng lấy nguyên hàm (**Bài 04**) thành công cụ tìm hàm ẩn $y(x)$ từ đạo hàm $y'$. **Bài 11** xử lý 2 dạng hay gặp nhất (Phân ly & Tuyến tính cấp 1), đặt nền móng cho **PTVP Toàn phần (Bài 12)** và **bài toán Nguội dần Newton (Bài 13 · Câu TL4 K26-001)**!

### 9.1 & 9.2.1. Đại cương PTVP cấp 1
- **Cấp PTVP:** là cấp cao nhất của đạo hàm xuất hiện trong phương trình.
- **Nghiệm tổng quát** (chứa hằng số tùy ý $C$) $\\to$ thay điều kiện đầu $y(x_0) = y_0$ tìm được **nghiệm riêng**.
- Dạng tổng quát cấp 1: $F(x, y, y') = 0$, khi giải được theo $y'$: $y' = f(x, y)$.
- *Ví dụ chuẩn 9.2.1:* $y' - y = 0,\\; y(0) = 2 \\implies y = Ce^x \\implies y(0) = 2 \\implies y = 2e^x$.

### 9.2.2. Phương trình biến số phân ly: $h(y)\\,y' = g(x)$
- Dạng $y' = g(x)f(y)$: **BẮT BUỘC làm theo 2 nhánh** để không mất nghiệm hằng!
  1. **Nhánh 1:** Xét $f(y) = 0 \\implies$ tìm các nghiệm hằng $y = y_0$ (kiểm tra thỏa phương trình gốc).
  2. **Nhánh 2:** Với $f(y) \\neq 0$, chia hai vế: $\\frac{dy}{f(y)} = g(x)\\,dx \\implies H(y) = G(x) + C$ (với $H' = h, G' = g$).
- Chú ý $\\int \\frac{dy}{y} = \\ln|y| \\implies |y| = e^{C_1}e^{G(x)} \\implies y = Ce^{G(x)}$ ($C \\neq 0$). Chỉ sau khi **gộp nghiệm $y = 0$** từ nhánh 1 mới được viết $C \\in \\mathbb{R}$.

> *Ghi chú biên tập (đối chiếu bản in):* Bản chụp giáo trình 9.2.2 có chỗ in nhầm $h(x)$ ở vế trái cạnh nguyên hàm $H(y)$. Chuẩn toán học là $h(y)$ để khớp biến với $H(y)$. Anh đối chiếu lại bản in giấy nếu cần.

### 9.2.3. Phương trình tuyến tính cấp một: $y' + p(x)y = q(x)$
- **Bước 0 sống còn:** Nếu đề cho $a(x)y' + b(x)y = c(x)$, bắt buộc **chia cả hai vế cho $a(x)$** (trên miền $a(x) \\neq 0$) để đưa về đúng dạng chuẩn $y' + p(x)y = q(x)$!
- **Quy ước theo giáo trình:**
  1. Chọn **một** nguyên hàm $P(x)$ sao cho $P'(x) = p(x)$ *(bỏ $+C$)*; chú ý dấu trị tuyệt đối nếu $P(x) = \\ln|x|$ (lấy trên khoảng chứa điểm đầu $x_0$).
  2. Đặt $A(x) = e^{-P(x)}$ *(tự kiểm tra dấu: $A' = -pA$)*.
  3. Tìm $B(x) = \\int \\frac{q(x)}{A(x)}\\,dx$ *(tự kiểm tra: $B' = \\frac{q}{A}$; bỏ $+C$)*.
  4. **Nghiệm tổng quát:** $y = [B(x) + C]\\cdot A(x)$.
- *Cách giải tương đương đều được công nhận:* nhân tử tích phân $\\mu(x) = e^{\\int p\\,dx}$ hoặc biến thiên hằng số Lagrange.

> *Ghi chú biên tập (đối chiếu bản in):* Ảnh giáo trình 9.2.3 có chỗ dường như in nhầm chữ $q$ trên số mũ của $A$. Kiểm chứng $A' = -pA$ xác nhận số mũ **phải dùng $P(x)$** với $P' = p$.`,
    comparisonTable: {
      title: 'Kiểm tra nhanh công thức dấu ở 9.2.3 (tránh nhầm A = e^(+P))',
      headers: ['Bước', 'Công thức đúng', 'Hệ thức tự kiểm tra ngay'],
      rows: [
        ['Chuẩn hóa', '$y\' + p(x)y = q(x)$', 'Hệ số trước $y\'$ phải bằng $+1$'],
        ['Tính $P, A$', '$P\' = p,\\quad A = e^{-P(x)}$', '$A\' = -pA$'],
        ['Tính $B$', '$B = \\int \\frac{q(x)}{A(x)}\\,dx$', '$B\' = \\frac{q}{A}$'],
        ['Kết luận', '$y = [B(x) + C]A(x)$', 'Thế ngược $y\' + py$ phải ra đúng $q(x)$'],
      ],
    },
    commonPitfalls: [
      '9.2.2: Chia cho $y$ hoặc $(y - 1)$ mà quên xét riêng nghiệm hằng $y = 0$ / $y = 1$ (bị trừ 0,25–0,5đ!).',
      '9.2.3: Quên chia hai vế cho $a(x)$ khi đề cho $x y\' + 2y = x^3$ rồi đọc nhầm $p(x) = 2$ thay vì $p(x) = \\frac{2}{x}$.',
      '9.2.3: Đặt nhầm dấu $A(x) = e^{+P(x)}$ thay vì $e^{-P(x)}$ (chỉ cần đạo hàm kiểm tra $A\' = -pA$ là phát hiện ngay!).',
      'Quên thử lại nghiệm riêng vào **cả phương trình gốc lẫn điều kiện đầu $y(x_0) = y_0$** (kiểm tra cực nhanh trên Casio bằng `d/dx`).',
    ],
    workedExamples: [
      {
        title: 'Bài mẫu 1 (đã kiểm toán) · C05 → 9.2 → 9.2.3: y′ + 2y = 4, y(0) = 1',
        scenario: 'Giải bài toán giá trị ban đầu bằng đúng công thức $A, B$ của giáo trình.',
        code: `Bước 1 (Nhận dạng & đọc p, q — 0,5đ):
  Hệ số y' đã bằng 1 => tuyến tính cấp 1 với p(x) = 2, q(x) = 4.

Bước 2 (Tính P, A, B — 0,75đ):
  Chọn P(x) = 2x  (P' = 2 = p).
  A(x) = e^(-2x)  (kiểm tra: A' = -2e^(-2x) = -pA ✓).
  B(x) = ∫ [q(x) / A(x)] dx = ∫ 4e^(2x) dx = 2e^(2x)  (kiểm tra: B' = 4e^(2x) = q/A ✓).

Bước 3 (Nghiệm tổng quát — 0,5đ):
  y = [B(x) + C] · A(x) = [2e^(2x) + C] e^(-2x) = 2 + C e^(-2x).

Bước 4 (Điều kiện đầu & Kiểm tra — 0,25đ):
  y(0) = 1 <=> 2 + C·1 = 1 <=> C = -1.
  Vậy y = 2 - e^(-2x).
  Thế ngược: y' + 2y = 2e^(-2x) + 2(2 - e^(-2x)) = 4 ✓; y(0) = 2 - 1 = 1 ✓.`,
        output: 'y = 2 - e^(-2x)',
        explanation:
          'Nếu lỡ viết $A = e^{+2x}$, kiểm tra $A\' = 2e^{2x} \\neq -2A$ sẽ báo lỗi dấu ngay lập tức.',
      },
      {
        title: 'Ví dụ 2 (PT Phân ly biến số có điều kiện ban đầu): Giải y′ = 2xy, y(0) = 3',
        scenario: 'Tách biến $y$ sang vế trái, $x$ sang vế phải, xét nghiệm kỳ dị $y = 0$ rồi thay điều kiện ban đầu tìm $C$.',
        code: `Bước 1 (Xét nghiệm riêng): y = 0 là nghiệm, nhưng không thỏa y(0) = 3.
Bước 2 (Tách biến với y ≠ 0):
  dy / y = 2x dx  =>  ∫ (1/y) dy = ∫ 2x dx
  => ln|y| = x² + C₁  =>  y = C · e^(x²)  (với C = ±e^(C₁)).
Bước 3 (Thay y(0) = 3): 3 = C · e⁰ => C = 3.
Nghiệm bài toán Cauchy: y(x) = 3·e^(x²).`,
        output: 'y(x) = 3·e^(x²).',
        explanation:
          'Luôn thử lại bằng cách lấy đạo hàm `y′ = 6x·e^(x²) = 2x·(3e^(x²)) = 2xy` và kiểm tra `y(0) = 3`!',
      },
    ],
    mindmapNodes: [
      { label: '9.2.2 Phân ly', children: ['Nhánh 1: f(y)=0', 'Nhánh 2: H(y)=G(x)+C', 'Chú ý ln|y|'] },
      { label: '9.2.3 Tuyến tính', children: ['Chia a(x) trước', 'A=e^(-P), A′=-pA', 'y=[B+C]A'] },
    ],
    exercises: [
      {
        id: 'calc-11-q1',
        difficulty: 'easy',
        title: 'Bẫy mất nghiệm hằng ở phương trình phân ly',
        prompt: 'Khi giải $y\' = x(y - 2)$ bằng phương pháp phân ly, nghiệm hằng bị mất nếu vội chia cho $(y - 2)$ là:',
        hint: 'Đặt biểu thức bị chia bằng $0$ rồi kiểm tra thỏa PT gốc.',
        solutionMarkdown:
          '**Đáp án đúng:** $y = 2$.\n\nThay $y = 2$: $VT = 0$, $VP = x(2-2) = 0$ (đúng).',
        mcqExercise: {
          options: ['$y = 2$', '$y = 0$', '$y = -2$', '$y = x + 2$'],
          correctIndex: 0,
          optionExplanations: [
            'Đúng: $y - 2 = 0 \\implies y = 2$ là nghiệm hằng hợp lệ.',
            'Sai: thay $y=0$ vào cho $0 = -2x$ (sai).',
            'Sai: thay $y=-2$ cho $0 = -4x$ (sai).',
            'Sai: không phải nghiệm hằng và không thỏa PT.',
          ],
          takeaway: 'Chia cho $f(y)$ là phải xét riêng $f(y) = 0$ ngay từ dòng đầu.',
        },
      },
      {
        id: 'calc-11-q2',
        difficulty: 'easy',
        title: 'Chuẩn hóa hệ số a(x) ở 9.2.3',
        prompt: 'Với phương trình $x y\' - 3y = x^4$ ($x > 0$), cặp $(p(x), q(x))$ đúng sau khi chuẩn hóa là:',
        hint: 'Chia cả hai vế cho $x$ trước khi đọc $p(x), q(x)$.',
        solutionMarkdown:
          '**Đáp án đúng:** $p(x) = -\\frac{3}{x},\\; q(x) = x^3$.\n\n$y\' - \\frac{3}{x}y = x^3$.',
        mcqExercise: {
          options: [
            '$p(x) = -3,\\; q(x) = x^4$',
            '$p(x) = -\\frac{3}{x},\\; q(x) = x^3$',
            '$p(x) = \\frac{3}{x},\\; q(x) = x^3$',
            '$p(x) = -\\frac{3}{x},\\; q(x) = x^4$',
          ],
          correctIndex: 1,
          optionExplanations: [
            'Sai: quên chia cho $x$ ở cả $p$ và $q$.',
            'Đúng: chia cả hai vế cho $x$ giữ nguyên dấu trừ của $-3/x$.',
            'Sai: làm mất dấu trừ trước $3y$.',
            'Sai: chia $x$ cho $p$ nhưng quên chia $x$ ở vế phải $q$.',
          ],
          takeaway: 'Luôn kiểm tra hệ số trước $y\'$ phải đúng bằng $+1$.',
        },
      },
      {
        id: 'calc-11-q3',
        difficulty: 'medium',
        title: 'Nghiệm riêng của Mẫu 1 (y′ + 2y = 4, y(0) = 1)',
        prompt: 'Nghiệm riêng thỏa mãn $y\' + 2y = 4$ và $y(0) = 1$ là:',
        hint: 'Dùng $y = [B + C]A = 2 + Ce^{-2x}$ rồi thế $y(0) = 1$.',
        solutionMarkdown:
          '**Đáp án đúng:** $y = 2 - e^{-2x}$.\n\nThế $x=0$: $2 + C = 1 \\implies C = -1$.',
        mcqExercise: {
          options: [
            '$y = 2 + e^{-2x}$',
            '$y = 2 - e^{2x}$',
            '$y = 2 - e^{-2x}$',
            '$y = 4 - 3e^{-2x}$',
          ],
          correctIndex: 2,
          optionExplanations: [
            'Sai: cho $y(0) = 3 \\neq 1$.',
            'Sai: sai dấu số mũ $A = e^{-2x}$; thế vào PT không ra $4$.',
            'Đúng: $y(0) = 1$ và $y\' + 2y = 2e^{-2x} + 4 - 2e^{-2x} = 4$.',
            'Sai: chưa chia $2$ khi tích phân $4e^{2x}$ thành $2e^{2x}$.',
          ],
          takeaway: 'Thế thử $y(0)$ và $y\'+2y$ giúp loại sai trong 10 giây.',
        },
      },
      {
        id: 'calc-11-q4',
        difficulty: 'medium',
        title: 'Tự kiểm tra dấu A(x) trong công thức giáo trình 9.2.3',
        prompt: 'Để chắc chắn không nhầm dấu số mũ của $A(x)$ trong công thức nghiệm $y = [B+C]A$, ta kiểm tra hệ thức nào?',
        hint: 'Vì $y_0 = C A(x)$ là nghiệm của $y\' + p(x)y = 0$.',
        solutionMarkdown:
          '**Đáp án đúng:** $A\' = -pA$ và $B\' = \\frac{q}{A}$.',
        mcqExercise: {
          options: [
            '$A\' = pA$ và $B\' = qA$',
            '$A\' = -qA$ và $B\' = \\frac{p}{A}$',
            '$A\' = pA$ và $B\' = \\frac{q}{A}$',
            '$A\' = -pA$ và $B\' = \\frac{q}{A}$',
          ],
          correctIndex: 3,
          optionExplanations: [
            'Sai: $A\' = pA$ ứng với $e^{+P}$, ngược dấu hoàn toàn.',
            'Sai: nhầm vai trò của $p$ và $q$ (đúng như ghi chú lỗi in ảnh 9.2.3!).',
            'Sai: dấu ở $A\'$ phải là âm để khử $+py$.',
            'Đúng: $(BA + CA)\' + p(BA + CA) = B\'A = q$.',
          ],
          takeaway: 'Thử nhanh $A\' = -pA$ miễn dịch 100% trước lỗi nhầm dấu/lỗi in.',
        },
      },
    ],
  },
  {
    id: 'calc-12-ode-exact',
    trackId: 'calculus',
    order: 12,
    chapterId: 'calc-c05',
    chapterTitle: 'C05 · Phương trình vi phân (Chương 9, tr. 202)',
    chapterLabel: 'C05 · Phương trình vi phân',
    chapterAccent: 'rose',
    difficulty: 'Trung bình',
    title: '9.2.4 & 9.4 · PT vi phân toàn phần & Ma trận nhận dạng 4 dạng PTVP',
    summary:
      'Phủ C05 mục 9.2.4 (tr. 204–210) & 9.4 phần PT (tr. 220–222): điều kiện C¹/miền đơn liên, M_y = N_x, chốt triệt tiêu x khi tìm φ(y), kết luận F(x,y)=C.',
    quickSummary:
      'Chuyển về Mdx + Ndy = 0 (đừng quên dấu trừ!) → kiểm M_y = N_x → tích phân + φ(y) → kiểm tra x triệt tiêu → kết luận F(x,y)=C.',
    estimatedMinutes: 30,
    theoryMarkdown: `## Phạm vi C05 · Mục 9.2.4 & 9.4 phần phương trình (tr. 204–210, 220–222)

> **Mạch kiến thức:** **PTVP Toàn phần (Bài 12)** là cầu nối tuyệt đẹp giữa **Đạo hàm riêng & Định lý Schwarz (Bài 07)** với **Chương 5 (PTVP)**: kiểm tra $M'_y = N'_x$ rồi tích phân ngược tìm hàm thế $F(x, y) = C$!

### Quy trình 4 bước giải PTVP Toàn phần không bao giờ lệch dấu
1. **Đưa đúng dạng chuẩn $M(x,y)\\,dx + N(x,y)\\,dy = 0$** (nếu đề viết $M\\,dx - N\\,dy = 0$ thì phải gộp dấu trừ vào trong $N$!).
2. **Kiểm tra điều kiện toàn phần:** trên miền **đơn liên** với $M, N \\in C^1$, tính $M'_y$ và $N'_x$ rồi khẳng định $M'_y = N'_x$.
3. **Tìm hàm thế $F(x, y)$:** lấy $F(x, y) = \\int M(x, y)\\,dx + \\varphi(y)$, sau đó đạo hàm theo $y$ và cho bằng $N(x, y)$ để rút ra $\\varphi'(y)$ *(mọi biến $x$ BẮT BUỘC phải triệt tiêu sạch — nếu còn sót $x$ là tính sai ở bước trước!)*.
4. **Kết luận nghiệm tổng quát:** $F(x, y) = C$ (không quên hằng số $C$!).

### 9.2.4. Phương trình vi phân toàn phần: $M(x,y)\\,dx + N(x,y)\\,dy = 0$
- **Điều kiện đủ (ghi rõ để lấy trọn điểm):** $M, N \\in C^1(D)$ trên miền mở **đơn liên** $D$ và:
  $$M'_y = N'_x \\quad \\text{trên } D$$
- **Bẫy chuyển vế:** Nếu đề cho $M\\,dx = N\\,dy$, **phải chuyển** sang $M\\,dx - N\\,dy = 0$ rồi mới đặt $N_{\\text{mới}} = -N$ để kiểm tra $M'_y = (N_{\\text{mới}})'_x$!
- **Quy trình tìm nghiệm tổng quát:**
  1. Tìm hàm thế $F(x,y)$ sao cho $F'_x = M$ và $F'_y = N$.
  2. Tích phân $M$ theo $x$: $F(x,y) = \\int M(x,y)\\,dx + \\mathbf{\\varphi(y)}$ *(quên $\\varphi(y)$ là sai nghiêm trọng!)*.
  3. Đạo hàm $F$ theo $y$ và cho bằng $N$: tìm $\\varphi'(y)$. **Chốt tự kiểm tra vàng:** mọi số hạng chứa $x$ trong biểu thức $\\varphi'(y)$ **bắt buộc triệt tiêu hết**! Nếu còn dính $x$, kiểm tra lại bước tích phân hoặc kiểm tra $M_y = N_x$.
  4. Tích phân $\\varphi'(y)$ để tìm $\\varphi(y)$ (bỏ hằng số phụ), rồi **KẾT LUẬN $F(x,y) = C$** *(dừng ở $F(x,y)$ mất 0,25đ!)*.`,
    comparisonTable: {
      title: 'Ma trận nhận dạng nhanh 4 loại PTVP cấp 1 (C05 · 9.2)',
      headers: ['Dạng', 'Dấu hiệu nhận biết', 'Công thức / Bước đầu tiên'],
      rows: [
        ['9.2.1 · Giải trực tiếp', '$y\' = f(x)$', 'Lấy nguyên hàm trực tiếp $+C$'],
        ['9.2.2 · Phân ly', '$y\' = g(x)f(y)$', 'Xét $f(y)=0$ trước, rồi $H(y)=G(x)+C$'],
        ['9.2.3 · Tuyến tính cấp 1', 'Bậc 1 theo cả $y$ và $y\'$', 'Chia $a(x)$, $A=e^{-P}, B=\\int q/A$, $y=[B+C]A$'],
        ['9.2.4 · Toàn phần', '$M\\,dx + N\\,dy = 0$', 'Check $M_y = N_x$, $F=\\int Mdx+\\varphi(y)$, chốt $F=C$'],
      ],
    },
    commonPitfalls: [
      'Quên đổi dấu khi đề viết $M\\,dx = N\\,dy$ thay vì $M\\,dx - N\\,dy = 0$.',
      'Tích phân $M$ theo $x$ nhưng chỉ cộng hằng số $C$ thay vì hàm $\\varphi(y)$.',
      'Viết xong $F(x,y)$ mà quên kết luận nghiệm tổng quát dạng ẩn **$F(x,y) = C$**.',
      'Quên kiểm tra xem $x$ có triệt tiêu sạch khi tính $\\varphi\'(y) = N - \\frac{\\partial}{\\partial y}\\int M\\,dx$ hay không.',
    ],
    workedExamples: [
      {
        title: 'Ví dụ · Giải PT toàn phần (2xy + 3)dx + (x² + 4y)dy = 0',
        scenario: 'Áp dụng đủ 4 bước barem 2,0đ.',
        code: `Bước 1 (Kiểm tra toàn phần — 0,5đ):
  M = 2xy + 3,  N = x² + 4y ∈ C¹(ℝ²) trên miền đơn liên ℝ².
  M_y = 2x,  N_x = 2x  =>  M_y = N_x (PT toàn phần!).

Bước 2 (Tích phân theo x + φ(y) — 0,5đ):
  F(x, y) = ∫(2xy + 3) dx + φ(y) = x²y + 3x + φ(y).

Bước 3 (Đạo hàm theo y & chốt triệt tiêu x — 0,75đ):
  F_y = x² + φ'(y) = N = x² + 4y.
  (x² triệt tiêu sạch ✓!) => φ'(y) = 4y => φ(y) = 2y².

Bước 4 (Kết luận dạng ẩn — 0,25đ):
  F(x, y) = x²y + 3x + 2y² => Nghiệm tổng quát: x²y + 3x + 2y² = C.`,
        output: 'x²y + 3x + 2y² = C',
        explanation:
          'Dạng này kiểm tra chéo siêu dễ: lấy $d(x^2y + 3x + 2y^2) = (2xy+3)dx + (x^2+4y)dy = 0$ khớp 100%!',
      },
      {
        title: 'Ví dụ 2: Xử lý bẫy dấu trừ trong PTVP Toàn phần (2x + y)dx - (2y - x)dy = 0',
        scenario: 'Chú ý dấu trừ giữa hai số hạng: phải viết lại $N(x, y) = -(2y - x) = x - 2y$ trước khi kiểm tra $M\'_y = N\'_x$.',
        code: `Bước 1 (Đưa về dạng cộng Mdx + Ndy = 0):
  M(x, y) = 2x + y  ;  N(x, y) = -(2y - x) = x - 2y.
Bước 2 (Kiểm tra toàn phần trên R² đơn liên):
  M'_y = 1  và  N'_x = 1  => M'_y = N'_x (Toàn phần!).
Bước 3 (Tìm hàm thế F):
  F(x, y) = ∫ (2x + y) dx + φ(y) = x² + xy + φ(y).
  Cho F'_y = N => x + φ'(y) = x - 2y => φ'(y) = -2y => φ(y) = -y².
Bước 4 (Kết luận): Nghiệm tổng quát là x² + xy - y² = C.`,
        output: 'x² + xy - y² = C.',
        explanation:
          'Nhìn thấy biến `x` ở hai vế `x + φ′(y) = x - 2y` tự triệt tiêu sạch là dấu hiệu chắc chắn 100% bạn đang giải đúng!',
      },
    ],
    mindmapNodes: [
      { label: '9.2.4 Toàn phần', children: ['Mdx+Ndy=0 (check dấu!)', 'M,N ∈ C¹ đơn liên', 'M_y = N_x'] },
      { label: 'Tìm nghiệm', children: ['F=∫Mdx + φ(y)', 'φ′(y) sạch biến x', 'Kết luận F(x,y)=C'] },
    ],
    exercises: [
      {
        id: 'calc-12-q1',
        difficulty: 'easy',
        title: 'Bẫy dấu khi chuyển vế M dx = N dy',
        prompt: 'Cho phương trình $(2x + y)\\,dx = (3y - x)\\,dy$. Muốn kiểm tra toàn phần đúng, cặp $(M, N)$ là:',
        hint: 'Chuyển toàn bộ về vế trái để có $M\\,dx + N\\,dy = 0$.',
        solutionMarkdown:
          '**Đáp án đúng:** $M = 2x + y$, $N = x - 3y$.\n\nKiểm tra: $M_y = 1 = N_x$.',
        mcqExercise: {
          options: [
            '$M = 2x + y,\\; N = x - 3y$',
            '$M = 2x + y,\\; N = 3y - x$',
            '$M = -2x - y,\\; N = 3y - x$',
            '$M = 2x + y,\\; N = 3y + x$',
          ],
          correctIndex: 0,
          optionExplanations: [
            'Đúng: chuyển $(3y-x)dy$ sang trái thành $(x-3y)dy$, cho $M_y = N_x = 1$.',
            'Sai: quên đổi dấu khi chuyển vế, làm $M_y = 1 \\neq N_x = -1$.',
            'Sai: chỉ đổi dấu $M$ nhưng không đổi dấu $N$ khi chuyển sang vế trái.',
            'Sai: sai dấu của $3y$ khi chuyển vế.',
          ],
          takeaway: 'Luôn viết lại phương trình dưới dạng $M\\,dx + N\\,dy = 0$ ở dòng đầu tiên.',
        },
      },
      {
        id: 'calc-12-q2',
        difficulty: 'easy',
        title: 'Hàm bù khi tích phân M theo x',
        prompt: 'Trong bước $F(x,y) = \\int M(x,y)\\,dx + \\text{phần bù}$, phần bù bắt buộc viết là:',
        hint: 'Coi $y$ là hằng số khi tích phân theo $x$.',
        solutionMarkdown:
          '**Đáp án đúng:** $\\varphi(y)$ (một hàm khả vi chỉ phụ thuộc $y$).',
        mcqExercise: {
          options: ['$C$ (hằng số)', '$\\varphi(y)$', '$\\varphi(x)$', '$\\varphi(x, y)$'],
          correctIndex: 1,
          optionExplanations: [
            'Sai: thiếu các số hạng chỉ chứa $y$ (như $2y^2$).',
            'Đúng: vì đạo hàm riêng của $\\varphi(y)$ theo $x$ bằng $0$.',
            'Sai: nếu có $x$ thì $F_x$ không còn bằng $M$.',
            'Sai: phần bù không được phụ thuộc $x$.',
          ],
          takeaway: 'Tích phân theo $x \\implies +\\varphi(y)$; tích phân theo $y \\implies +\\psi(x)$.',
        },
      },
      {
        id: 'calc-12-q3',
        difficulty: 'medium',
        title: 'Dạng kết luận nghiệm tổng quát PT toàn phần',
        prompt: 'Sau khi tìm được $F(x,y) = x^2 + xy + y^2$, câu kết luận chuẩn tự luận để không bị trừ 0,25đ là:',
        hint: 'Vì $dF = 0$ nên $F$ bằng một hằng số tùy ý $C$.',
        solutionMarkdown:
          '**Đáp án đúng:** $x^2 + xy + y^2 = C$ (với $C \\in \\mathbb{R}$).',
        mcqExercise: {
          options: [
            '$y = x^2 + xy + y^2$',
            '$F(x, y) = x^2 + xy + y^2 + C$',
            '$x^2 + xy + y^2 = C$',
            '$x^2 + xy + y^2 = 0$',
          ],
          correctIndex: 2,
          optionExplanations: [
            'Sai: không hề rút được $y$ theo kiểu đó.',
            'Sai: $F(x,y) = C$ chứ không phải giữ ký hiệu hàm thế $+C$.',
            'Đúng: nghiệm tổng quát dạng ẩn là $F(x,y) = C$.',
            'Sai: làm mất hằng số tùy ý $C$ của nghiệm tổng quát.',
          ],
          takeaway: 'Đừng bao giờ quên `= C` ở dòng chốt nghiệm PT toàn phần!',
        },
      },
      {
        id: 'calc-12-q4',
        difficulty: 'hard',
        title: 'Điều kiện miền đơn liên của PT toàn phần',
        prompt: 'Khẳng định nào sau đây đúng nhất cho điều kiện $M_y = N_x$ đảm bảo $M\\,dx + N\\,dy = 0$ là toàn phần?',
        hint: 'Cần tính trơn $C^1$ và miền không bị "thủng lỗ" (đơn liên).',
        solutionMarkdown:
          '**Đáp án đúng:** $M, N \\in C^1(D)$ trên một miền mở đơn liên $D$.',
        mcqExercise: {
          options: [
            'Chỉ cần $M_y = N_x$ tại điểm $(0,0)$',
            'Chỉ cần $M, N$ liên tục không cần đơn liên',
            'Mọi miền rời rạc miễn $M$ là đa thức',
            '$M, N \\in C^1(D)$ trên miền mở đơn liên $D$ với $M_y = N_x$',
          ],
          correctIndex: 3,
          optionExplanations: [
            'Sai: phải bằng nhau trên toàn miền $D$, không phải 1 điểm.',
            'Sai: trên miền có lỗ thủng (vd $\\mathbb{R}^2\\setminus\\{0\\}$), $M_y=N_x$ chưa chắc tồn tại $F$ toàn cục.',
            'Sai: cần miền mở đơn liên để định lý Green/tích phân đường áp dụng được.',
            'Đúng: đúng chuẩn định lý đủ của PT vi phân toàn phần.',
          ],
          takeaway: 'Ghi đủ câu "$M, N \\in C^1(D)$ trên miền mở đơn liên" ở bước 1 cho chắc 0,5đ.',
        },
      },
    ],
  },
  {
    id: 'calc-13-ode-apps-newton',
    trackId: 'calculus',
    order: 13,
    chapterId: 'calc-c05',
    chapterTitle: 'C05 · Phương trình vi phân (Chương 9, tr. 202)',
    chapterLabel: 'C05 · Phương trình vi phân',
    chapterAccent: 'rose',
    difficulty: 'Nâng cao',
    title: '9.3–9.4 · Ứng dụng PTVP & Nguội dần Newton (Giảng viên bổ sung)',
    summary:
      'Phủ C05 mục 9.3–9.4 (tr. 213, 217, 220–222): bài toán vật lý/thực tế và Định luật nguội dần Newton (Giảng viên bổ sung · Có trong đề mẫu 001), kèm Mẫu 2 rút gọn 320/13 & Câu 4 K26-001.',
    quickSummary:
      'Giảng viên bổ sung: T′ = −k(T − T_m), k > 0 ⇒ T(t) = T_m + (T₀ − T_m)e^(−kt). Giải bằng e^(−10k) = 8/13 để tránh sai số làm tròn!',
    estimatedMinutes: 35,
    theoryMarkdown: `## Phạm vi C05 · Mục 9.3–9.4 (tr. 213, 217, 220–222)

> **Mạch kiến thức:** **Bài 13** ứng dụng thẳng **PTVP Phân ly biến số (Bài 11)** vào mô hình thực tế trọng tâm thi — **Định luật nguội dần Newton** (xuất hiện trực tiếp ở **Câu TL4 Đề mẫu K26-001**!). Khép lại phần Giải tích, ta chuyển sang **Chương 6: Ma trận & Biến đổi hình học 2D (Bài 14–17)**.

### [Nhãn: Giảng viên bổ sung] Định luật nguội dần Newton
Khi vật có nhiệt độ ban đầu $T_0$ đặt trong môi trường có nhiệt độ $T_m$ **không đổi**, tốc độ thay đổi nhiệt độ tỉ lệ với độ chênh lệch nhiệt độ giữa vật và môi trường:
$$T'(t) = -k(T - T_m) \\qquad (k > 0)$$
**Khuyến nghị tự luận (tránh mất điểm nếu đề yêu cầu lập và giải PTVP):** viết đủ 3 dòng giải phân ly trước khi dùng công thức nghiệm!
1. Với $T \\neq T_m$: $\\frac{dT}{T - T_m} = -k\\,dt \\implies \\ln|T - T_m| = -kt + C_1$.
2. Đặt $C = \\pm e^{C_1}$, gộp nghiệm hằng $T = T_m$: $T(t) = T_m + Ce^{-kt}$.
3. Thay $T(0) = T_0 \\implies C = T_0 - T_m \\implies$:
   $$T(t) = T_m + (T_0 - T_m)e^{-kt}$$

### Mẹo vàng chống sai số làm tròn & rút gọn phân số
- Khi đề cho thêm mốc $T(t_1)$ và hỏi $T(2t_1)$, **giữ nguyên $e^{-kt_1}$ dạng phân số chính xác** rồi bình phương $(e^{-kt_1})^2$ thay vì bấm gần đúng $k$ ở bước giữa!
- Luôn **rút gọn tối giản phân số** (ví dụ $\\frac{1600}{65} = \\frac{320}{13}$) và ghi kèm **đơn vị** ($^\\circ\\text{C}$, phút, $\\text{phút}^{-1}$).

> **Nguồn kiến thức:** Định luật nguội dần Newton gắn nhãn **Giảng viên bổ sung** (và **Có trong đề mẫu 001**); hai bài mẫu gồm Mẫu 2 (**Tự biên soạn**) và Câu 4 (**Đề mẫu K26-001**). Các dạng Bernoulli, cấp 2, hệ PTVP, Euler, Runge–Kutta tách ở phần mở rộng.`,
    comparisonTable: {
      title: 'Tóm tắt 3 dạng hỏi hay gặp trong bài toán Newton',
      headers: ['Đề hỏi gì?', 'Biến cần tìm', 'Đơn vị & Chú ý'],
      rows: [
        ['Nhiệt độ sau $t$ phút', '$T(t)$', '$^\\circ\\text{C}$; dùng $(e^{-kt_1})^{t/t_1}$ nếu chẵn'],
        ['Thời gian để nguội tới $T^*$', '$t$', 'phút (hoặc giờ); giữ $\\ln$ chính xác rồi xấp xỉ'],
        ['Hằng số làm nguội $k$', '$k = \\frac{1}{t_1}\\ln\\frac{T_0 - T_m}{T(t_1) - T_m}$', '$k > 0$, đơn vị $\\text{phút}^{-1}$'],
      ],
    },
    commonPitfalls: [
      'Quên dấu trừ trong $T\' = -k(T - T_m)$ với $k > 0$, khiến nhiệt độ tăng vô hạn thay vì tiến về $T_m$.',
      'Làm tròn $k$ quá sớm (vd $k \\approx 0{,}05$) rồi mới tính $T(20)$ làm lệch đáp án so với $49{,}62\\,^\\circ\\text{C}$.',
      'Để phân số chưa rút gọn $\\frac{1600}{65}$ thay vì rút gọn $\\frac{320}{13}$ hoặc quên ghi đơn vị $^\\circ\\text{C}$.',
    ],
    workedExamples: [
      {
        title: 'Bài mẫu 2 (đã kiểm toán) · Nguội dần Newton [Giảng viên bổ sung · Tự biên soạn]',
        scenario:
          'Giải $T\' = -k(T - 25)$ với $T(0) = 90\\,^\\circ\\text{C}$, $T(10) = 65\\,^\\circ\\text{C}$ ($t$ tính bằng phút). Tìm hằng số $k$ và nhiệt độ $T(20)$.',
        code: `Bước 1 (Lập & giải phân ly 3 dòng — 0,5đ):
  Với T > 25: dT/(T - 25) = -k dt => ln(T - 25) = -kt + C₁
  => T(t) = 25 + C e^(-kt).
  Thay T(0) = 90 => C = 65 => T(t) = 25 + 65 e^(-kt).

Bước 2 (Tìm k từ T(10) = 65 — 0,75đ):
  25 + 65 e^(-10k) = 65 <=> e^(-10k) = 40/65 = 8/13.
  => -10k = ln(8/13) <=> k = ln(13/8) / 10 ≈ 0,04855 phút⁻¹.

Bước 3 (Tính chính xác T(20) — 0,5đ):
  T(20) = 25 + 65 (e^(-10k))² = 25 + 65 · (8/13)²
        = 25 + 65 · (64/169) = 25 + 320/13 = 645/13.
  (Chú ý: 1600/65 rút gọn chia 5 thành 320/13!)

Bước 4 (Kết luận & đối chiếu vật lý — 0,25đ):
  T(20) = 645/13 ≈ 49,62 °C (vẫn lớn hơn nhiệt độ phòng 25 °C ✓).`,
        output: 'k = ln(13/8)/10 ≈ 0,04855 phút⁻¹; T(20) = 25 + 320/13 = 645/13 ≈ 49,62 °C',
        explanation:
          'Bằng cách giữ nguyên $e^{-10k} = \\frac{8}{13}$ rồi bình phương, đáp số hoàn toàn chính xác tuyệt đối mà không bị lệch do làm tròn $k$.',
      },
      {
        title: 'Đề mẫu K26-001 Câu 4 · Có trong đề mẫu 001 [Giảng viên bổ sung]',
        scenario:
          'Vật đang ở $T(0) = 280\\,^\\circ\\text{C}$ trong môi trường $T_m = 24\\,^\\circ\\text{C}$; sau $2$ phút còn $T(2) = 246\\,^\\circ\\text{C}$. Tìm $k$ và thời điểm vật nguội xuống $44\\,^\\circ\\text{C}$.',
        code: `Bước 1: T(t) = 24 + 256 e^(-kt) (vì T₀ - T_m = 280 - 24 = 256).
Bước 2: T(2) = 246 => 256 e^(-2k) = 222
        => e^(-2k) = 222/256 = 111/128
        => k = (1/2) ln(128/111) ≈ 0,071250 phút⁻¹.
Bước 3: T(t) = 44 => 256 e^(-kt) = 20
        => e^(kt) = 256/20 = 64/5
        => t = ln(64/5) / k ≈ 35,78 phút (kể từ lúc ngắt điện t = 0).
Bước 4: Nếu hỏi thời gian kể từ lần đo thứ 2 (t = 2):
        t - 2 ≈ 33,78 phút (đối chiếu kỹ câu hỏi gốc từ t=0 hay t=2!).`,
        output: 'k = (1/2)ln(128/111) ≈ 0,071250 phút⁻¹; t ≈ 35,78 phút (từ t = 0) | 33,78 phút (từ t = 2)',
        explanation:
          'Đã rút gọn tối giản $\\frac{256}{222} = \\frac{128}{111}$ và $\\frac{256}{20} = \\frac{64}{5}$ theo góp ý kiểm toán của Gemini Pro. Luôn kiểm tra $T(0)=280$, $T(2)=246$ và $T(\\infty)=24\\,^\\circ\\text{C}$.',
      },
    ],
    mindmapNodes: [
      { label: 'Newton (GV bổ sung)', children: ['T′=-k(T-T_m), k>0', 'Giải 3 dòng phân ly', 'T(t)=T_m+(T₀-T_m)e^(-kt)'] },
      { label: 'Tính toán chuẩn', children: ['Giữ e^(-kt₁) phân số', 'Rút gọn 320/13', 'Ghi đơn vị °C'] },
    ],
    exercises: [
      {
        id: 'calc-13-q1',
        difficulty: 'easy',
        title: 'Nhãn nguồn và dấu mô hình nguội dần Newton',
        prompt: 'Một vật nóng hơn phòng ($T_0 > T_m$). Phương trình đúng của định luật nguội dần Newton với $k > 0$ là:',
        hint: 'Vật đang nguội nên đạo hàm $T\'(t)$ phải mang dấu âm.',
        solutionMarkdown:
          '**Đáp án đúng:** $T\' = -k(T - T_m)$.\n\nKhi $T > T_m$, vế phải âm nên nhiệt độ giảm dần về $T_m$.',
        mcqExercise: {
          options: [
            '$T\' = -k(T - T_m)$',
            '$T\' = k(T - T_m)$',
            '$T\' = -kT$',
            '$T\' = -k(T + T_m)$',
          ],
          correctIndex: 0,
          optionExplanations: [
            'Đúng: $k > 0$ và $T > T_m$ làm $T\' < 0$, nhiệt độ tiến về $T_m$.',
            'Sai: làm nhiệt độ vật tăng mãi ra vô cực.',
            'Sai: bỏ mất nhiệt độ môi trường $T_m$ (ngụ ý phòng ở $0\\,^\\circ\\text{C}$).',
            'Sai: ngược dấu $T_m$, không triệt tiêu khi $T = T_m$.',
          ],
          takeaway: 'Luôn kiểm tra trạng thái cân bằng: tại $T = T_m$ phải cho $T\' = 0$.',
        },
      },
      {
        id: 'calc-13-q2',
        difficulty: 'medium',
        title: 'Tìm k chính xác trong Mẫu 2',
        prompt: 'Với $T(t) = 25 + 65e^{-kt}$ và $T(10) = 65\\,^\\circ\\text{C}$, giá trị chính xác của $k$ là:',
        hint: 'Giải $e^{-10k} = \\frac{40}{65} = \\frac{8}{13}$.',
        solutionMarkdown:
          '**Đáp án đúng:** $\\frac{1}{10}\\ln\\frac{13}{8}$.\n\nLưu ý $-\\ln\\frac{8}{13} = \\ln\\frac{13}{8} > 0$ (hai cách viết tương đương đều được tính đủ điểm).',
        mcqExercise: {
          options: [
            '$\\frac{1}{10}\\ln\\frac{8}{13}$',
            '$\\frac{1}{10}\\ln\\frac{13}{8}$',
            '$\\frac{1}{10}\\ln\\frac{90}{65}$',
            '$\\frac{1}{10}\\ln\\frac{65}{25}$',
          ],
          correctIndex: 1,
          optionExplanations: [
            'Sai: vì $8/13 < 1$ nên giá trị này âm, mâu thuẫn với $k > 0$.',
            'Đúng: $e^{10k} = 65/40 = 13/8 \\implies k = \\frac{1}{10}\\ln(13/8) > 0$.',
            'Sai: quên trừ nhiệt độ môi trường $25$ trước khi lập tỉ số.',
            'Sai: dùng sai giá trị chênh lệch.',
          ],
          takeaway: 'Kiểm tra dấu $k > 0$: biểu thức trong $\\ln$ phải $> 1$.',
        },
      },
      {
        id: 'calc-13-q3',
        difficulty: 'medium',
        title: 'Dạng tối giản của T(20) trong Mẫu 2',
        prompt: 'Tại $t = 20$ phút (trong bài $T_m = 25, T(0) = 90, T(10) = 65$), giá trị chính xác tối giản của $T(20)$ là:',
        hint: 'Dùng $(e^{-10k})^2 = \\left(\\frac{8}{13}\\right)^2 = \\frac{64}{169}$.',
        solutionMarkdown:
          '**Đáp án đúng:** $\\frac{645}{13}\\,^\\circ\\text{C}$ ($= 25 + \\frac{320}{13} \\approx 49{,}62\\,^\\circ\\text{C}$).',
        mcqExercise: {
          options: ['$40\\,^\\circ\\text{C}$', '$50{,}50\\,^\\circ\\text{C}$', '$\\frac{645}{13}\\,^\\circ\\text{C}$', '$\\frac{320}{13}\\,^\\circ\\text{C}$'],
          correctIndex: 2,
          optionExplanations: [
            'Sai: giả định tuyến tính giảm $25^\\circ$ mỗi 10 phút ($65 - 25 = 40$), sai bản chất hàm mũ.',
            'Sai: do tính nhẩm/làm tròn sai.',
            'Đúng: $25 + 65 \\cdot 64/169 = 25 + 320/13 = 645/13 \\approx 49{,}62\\,^\\circ\\text{C}$.',
            'Sai: quên cộng lại nhiệt độ môi trường $25\\,^\\circ\\text{C}$.',
          ],
          takeaway: 'Nhớ cộng lại $T_m = 25$ và rút gọn tối giản $\\frac{1600}{65} = \\frac{320}{13}$.',
        },
      },
      {
        id: 'calc-13-q4',
        difficulty: 'hard',
        title: 'Giới hạn nhiệt độ dài hạn',
        prompt: 'Theo mô hình $T(t) = 25 + 65e^{-kt}$ ($k > 0$), khi $t \\to +\\infty$ thì $T(t)$ tiến về:',
        hint: '$e^{-kt} \\to 0$ khi $k > 0, t \\to +\\infty$.',
        solutionMarkdown:
          '**Đáp án đúng:** $25\\,^\\circ\\text{C}$ (nhiệt độ môi trường).',
        mcqExercise: {
          options: ['$0\\,^\\circ\\text{C}$', '$90\\,^\\circ\\text{C}$', '$65\\,^\\circ\\text{C}$', '$25\\,^\\circ\\text{C}$'],
          correctIndex: 3,
          optionExplanations: [
            'Sai: vật không thể lạnh dưới nhiệt độ phòng.',
            'Sai: $90\\,^\\circ\\text{C}$ là nhiệt độ lúc $t = 0$.',
            'Sai: $65$ là hiệu $T_0 - T_m$, không phải giới hạn.',
            'Đúng: $e^{-kt} \\to 0 \\implies T(t) \\to 25\\,^\\circ\\text{C}$.',
          ],
          takeaway: 'Mẹo tự kiểm: $T(t)$ luôn phải nằm giữa $T_m$ và $T_0$.',
        },
      },
    ],
  },

  // =========================================================================
  // C06 · MA TRẬN (Chương 6, tr. 104) — 9 mục (6.1–6.9, GỒM 6.9.6)
  // =========================================================================
  {
    id: 'calc-14-matrix-det-rank',
    trackId: 'calculus',
    order: 14,
    chapterId: 'calc-c06',
    chapterTitle: 'C06 · Ma trận (Chương 6, tr. 104)',
    chapterLabel: 'C06 · Ma trận',
    chapterAccent: 'teal',
    difficulty: 'Cơ bản',
    title: '6.1–6.5 & 6.9.1–6.9.3 · Phép toán, Chuyển vị, Định thức & Hạng',
    summary:
      'Phủ C06 mục 6.1–6.5 & 6.9.1–6.9.3 (tr. 104+): phép toán (không giao hoán), (AB)^T = B^T A^T, tác động BĐSC lên det và tính hạng ma trận.',
    quickSummary:
      'AB ≠ BA; (AB)^T = B^T A^T; det(kA) = k^n det(A); đổi 2 hàng đổi dấu det; cộng bội hàng KHÔNG đổi det.',
    estimatedMinutes: 35,
    theoryMarkdown: `## Phạm vi C06 · Mục 6.1–6.5 & 6.9.1–6.9.3 (Chương 6, tr. 104)

> **Mạch kiến thức:** Bước vào **Chương 6 (Đại số tuyến tính — Ma trận)**, **Định thức $\\det(A)$** và **Hạng $r(A)$** ở **Bài 14** là hai chìa khóa trực tiếp quyết định số nghiệm của **Hệ phương trình tuyến tính (Bài 15)**, sự tồn tại của **Ma trận nghịch đảo $A^{-1}$ (Bài 16)** và phép nhân ma trận không giao hoán trong **Biến đổi 2D thuần nhất (Bài 17)**!

### Quy trình chuẩn tìm Định thức & Hạng + Kiểm tra Casio fx-880BTG PLUS
1. **Nhân ma trận $A_{m\\times p} \\cdot B_{p\\times n}$:** chỉ nhân được khi số cột của $A$ bằng số hàng của $B$; nhớ **$AB \\neq BA$** và **$(AB)^T = B^T A^T$** (đảo thứ tự!).
2. **Biến đổi sơ cấp trên hàng (Gauss):** đổi chỗ 2 hàng làm **đổi dấu $\\det$**; cộng bội của hàng này vào hàng khác **không đổi $\\det$ lẫn hạng**; số hàng khác $0$ sau khi đưa về bậc thang chính là hạng $r(A)$.
3. **Kiểm tra 5 giây trên Casio fx-880BTG PLUS:** \`HOME → Matrix → TOOLS → Define\` nhập ma trận $A$, rồi \`CATALOG → Matrix → Matrix Calc → Determinant\` tính ngay $\\det(A)$!

### 6.1–6.3. Phép toán ma trận & Tính không giao hoán
- **Cộng/trừ:** cùng cỡ; nhân với số $k$: nhân $k$ vào **mọi phần tử**.
- **Nhân hai ma trận $A_{m\\times p} \\cdot B_{p\\times n} = C_{m\\times n}$:** số cột $A$ = số dòng $B$. Phần tử $c_{ij}$ là tích vô hướng hàng $i$ của $A$ với cột $j$ của $B$.
- **Không giao hoán ($AB \\neq BA$ nói chung):** nên $(A + B)^2 = A^2 + AB + BA + B^2$ (KHÔNG viết $2AB$!).
- **Chuyển vị của tích (đảo thứ tự!):**
  $$(AB)^T = B^T A^T$$

### 6.4. Định thức ma trận vuông & Tác động của Biến đổi sơ cấp (BĐSC)
- Chỉ ma trận **vuông** ($n \\times n$) mới có định thức $\\det(A)$.
- Với $2 \\times 2$: $\\det\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix} = ad - bc$.
- Với $A$ vuông cấp $n$: $\\det(kA) = \\mathbf{k^n}\\det(A)$ và $\\det(AB) = \\det(A)\\det(B)$.

### 6.5. Hạng ma trận $\\text{rank}(A)$
- Đưa $A$ về **ma trận bậc thang** bằng **BĐSC theo hàng**; $\\text{rank}(A)$ = số hàng khác không.
- Các BĐSC không làm thay đổi hạng ma trận (chú ý phân biệt với $\\det$!).`,
    comparisonTable: {
      title: 'Tác động của Biến đổi sơ cấp (BĐSC) lên Định thức vs Hạng',
      headers: ['Phép biến đổi', 'Tác động lên $\\det(A)$', 'Tác động lên $\\text{rank}(A)$'],
      rows: [
        ['Đổi chỗ 2 hàng (hoặc 2 cột)', '**Đổi dấu:** $\\det_{\\text{mới}} = -\\det_{\\text{cũ}}$', 'Không đổi'],
        ['Nhân 1 hàng (hoặc 1 cột) với $k \\neq 0$', '**Nhân $k$:** $\\det_{\\text{mới}} = k\\det_{\\text{cũ}}$', 'Không đổi'],
        ['Cộng bội $k$ hàng $i$ vào hàng $j$ ($j \\neq i$)', '**Không đổi**', 'Không đổi'],
        ['Nhân **toàn ma trận** $A_{n\\times n}$ với $k$', '$\\det(kA) = k^n \\det(A)$', 'Không đổi (nếu $k \\neq 0$)'],
      ],
    },
    commonPitfalls: [
      'Nhầm $\\det(kA) = k\\det(A)$ thay vì $k^n \\det(A)$ với $A$ cỡ $n \\times n$.',
      'Quên đổi dấu khi hoán vị 2 hàng lúc đưa về tam giác để tính $\\det$.',
      'Viết $(AB)^T = A^T B^T$ hoặc $(A+B)^2 = A^2 + 2AB + B^2$ (sai thứ tự tích!).',
      'Bấm sai \`Matrix\` trên Casio fx-880BTG PLUS do nhập nhầm cỡ $m \\times n$ *(lưu ý xác minh giới hạn cỡ ma trận tối đa trên đúng bản PLUS)*.',
    ],
    workedExamples: [
      {
        title: 'Ví dụ chuẩn T06 · Tính det và hạng của ma trận [[1, 2], [2, 4]]',
        scenario: 'Xét $A = \\begin{pmatrix} 1 & 2 \\\\ 2 & 4 \\end{pmatrix}$. Tính $\\det(A)$, $\\text{rank}(A)$ và kết luận khả nghịch.',
        code: `Bước 1 (Định thức — 0,5đ):
  det(A) = 1·4 - 2·2 = 0.

Bước 2 (Khử Gauss tìm hạng — 0,75đ):
  h₂ ← h₂ - 2h₁:
    [ 1  2 ]
    [ 0  0 ]
  Số hàng khác 0 là 1 => rank(A) = 1.

Bước 3 (Kết luận khả nghịch — 0,25đ):
  Vì det(A) = 0 (tương đương rank(A) = 1 < 2), ma trận A KHÔNG khả nghịch.`,
        output: 'det(A) = 0, rank(A) = 1, không có A⁻¹',
        explanation:
          'Luôn ghi ký hiệu phép BĐSC hàng rõ ràng ($h_2 \\leftarrow h_2 - 2h_1$) để người chấm thấy tư duy và giữ trọn điểm.',
      },
      {
        title: 'Ví dụ 2: Tìm hạng của ma trận 3×3 bằng biến đổi sơ cấp bậc thang',
        scenario: 'Tìm hạng $r(A)$ của ma trận $A = \\begin{pmatrix} 1 & 2 & 3 \\\\ 2 & 4 & 6 \\\\ 1 & 3 & 5 \\end{pmatrix}$.',
        code: `Bước 1: Khử cột 1 dưới a₁₁ = 1:
  h₂ ← h₂ - 2h₁  => (0, 0, 0)
  h₃ ← h₃ - h₁   => (0, 1, 2)
Bước 2: Đổi chỗ h₂ và h₃ để đưa hàng toàn 0 xuống đáy:
  [ 1  2  3 ]
  [ 0  1  2 ]
  [ 0  0  0 ]
Bước 3: Đếm số hàng khác 0 => r(A) = 2 (và det(A) = 0).`,
        output: 'r(A) = 2 (hạng 2, không khả nghịch).',
        explanation:
          'Nhớ: phép biến đổi sơ cấp giữ nguyên hạng $r(A)$, nhưng khi tính $\\det(A)$ thì mỗi lần đổi chỗ 2 hàng phải nhân dấu trừ $(-1)$!',
      },
    ],
    mindmapNodes: [
      { label: 'Phép toán (6.1-6.3)', children: ['AB ≠ BA', '(AB)^T = B^T A^T'] },
      { label: 'det & rank (6.4-6.5)', children: ['Đổi hàng: -det', 'det(kA)=k^n det(A)', 'rank = số hàng ≠ 0'] },
    ],
    exercises: [
      {
        id: 'calc-14-q1',
        difficulty: 'easy',
        title: 'Bẫy det(kA) với ma trận cỡ n × n',
        prompt: 'Cho $A$ là ma trận vuông cấp $3$ có $\\det(A) = 2$. Giá trị $\\det(-2A)$ là:',
        hint: 'Dùng $\\det(kA) = k^n \\det(A)$ với $k = -2, n = 3$.',
        solutionMarkdown:
          '**Đáp án đúng:** $-16$.\n\n$(-2)^3 \\cdot 2 = (-8) \\cdot 2 = -16$.',
        mcqExercise: {
          options: ['$-16$', '$-4$', '$16$', '$-12$'],
          correctIndex: 0,
          optionExplanations: [
            'Đúng: $(-2)^3 \\det(A) = -8 \\cdot 2 = -16$.',
            'Sai: quên nâng lũy thừa cấp ma trận $n = 3$.',
            'Sai: dấu của $(-2)^3$ là âm, không phải dương.',
            'Sai: lấy $-2 \\times 3$ thay vì $(-2)^3$.',
          ],
          takeaway: 'Cứ kéo hằng số ra khỏi định thức cấp $n$ là phải mũ $n$.',
        },
      },
      {
        id: 'calc-14-q2',
        difficulty: 'easy',
        title: 'Chuyển vị của tích hai ma trận',
        prompt: 'Với hai ma trận $A, B$ nhân được với nhau, $(AB)^T$ luôn bằng:',
        hint: 'Quy tắc "đi tất trước, xỏ giày sau — tháo ra ngược lại".',
        solutionMarkdown:
          '**Đáp án đúng:** $B^T A^T$.',
        mcqExercise: {
          options: ['$A^T B^T$', '$B^T A^T$', '$(BA)^T$', '$A^T + B^T$'],
          correctIndex: 1,
          optionExplanations: [
            'Sai: không đổi thứ tự, thậm chí có thể không nhân được nếu $A,B$ không vuông.',
            'Đúng: $(AB)^T = B^T A^T$.',
            'Sai: đảo thứ tự bên trong dấu chuyển vị là sai vì $AB \\neq BA$.',
            'Sai: chuyển vị không biến tích thành tổng.',
          ],
          takeaway: 'Cả chuyển vị lẫn nghịch đảo của tích đều ĐẢO THỨ TỰ: $B^T A^T$, $B^{-1}A^{-1}$.',
        },
      },
      {
        id: 'calc-14-q3',
        difficulty: 'medium',
        title: 'Hạng và định thức ma trận hàng tỉ lệ (T06)',
        prompt: 'Với ma trận $A = \\begin{pmatrix} 1 & 2 \\\\ 2 & 4 \\end{pmatrix}$, khẳng định đúng là:',
        hint: 'Hàng 2 gấp đôi hàng 1.',
        solutionMarkdown:
          '**Đáp án đúng:** $\\det(A) = 0$ và $\\text{rank}(A) = 1$, không tồn tại $A^{-1}$.',
        mcqExercise: {
          options: [
            '$\\det(A) = 8$, $\\text{rank}(A) = 2$',
            '$\\det(A) = 0$, $\\text{rank}(A) = 2$',
            '$\\det(A) = 0$, $\\text{rank}(A) = 1$',
            '$\\det(A) = -4$, $\\text{rank}(A) = 1$',
          ],
          correctIndex: 2,
          optionExplanations: [
            'Sai: tính nhầm $1\\cdot 4 + 2\\cdot 2$.',
            'Sai: với $A$ cỡ $2\\times 2$, $\\det(A)=0$ kéo theo $\\text{rank}(A) < 2$.',
            'Đúng: khử $h_2 \\leftarrow h_2 - 2h_1$ còn đúng 1 hàng khác $0$.',
            'Sai: $1\\cdot 4 - 2\\cdot 2 = 0$, không phải $-4$.',
          ],
          takeaway: 'Hai hàng tỉ lệ $\\implies \\det(A) = 0$ ngay lập tức.',
        },
      },
      {
        id: 'calc-14-q4',
        difficulty: 'medium',
        title: 'Tác động đổi chỗ 2 hàng và cộng bội hàng lên det',
        prompt: 'Ta thực hiện liên tiếp: (1) đổi chỗ hàng 1 và hàng 2; (2) thay hàng 3 bằng $h_3 + 5h_1$. Định thức mới $\\det_{\\text{mới}}$ quan hệ với $\\det_{\\text{cũ}}$ như thế nào?',
        hint: 'Bước (1) đổi dấu; bước (2) giữ nguyên.',
        solutionMarkdown:
          '**Đáp án đúng:** $\\det_{\\text{mới}} = -\\det_{\\text{cũ}}$.',
        mcqExercise: {
          options: [
            '$\\det_{\\text{mới}} = \\det_{\\text{cũ}}$',
            '$\\det_{\\text{mới}} = -5\\det_{\\text{cũ}}$',
            '$\\det_{\\text{mới}} = 5\\det_{\\text{cũ}}$',
            '$\\det_{\\text{mới}} = -\\det_{\\text{cũ}}$',
          ],
          correctIndex: 3,
          optionExplanations: [
            'Sai: quên dấu trừ từ phép đổi chỗ 2 hàng ở bước (1).',
            'Sai: cộng bội $5$ của hàng khác KHÔNG nhân định thức với $5$.',
            'Sai: vừa nhầm phép cộng bội vừa thiếu dấu đổi hàng.',
            'Đúng: đổi hàng nhân $-1$, cộng bội hàng giữ nguyên.',
          ],
          takeaway: 'Cộng bội hàng khác KHÔNG làm đổi $\\det$; đổi chỗ 2 hàng làm đổi dấu $\\det$.',
        },
      },
    ],
  },
  {
    id: 'calc-15-linear-systems',
    trackId: 'calculus',
    order: 15,
    chapterId: 'calc-c06',
    chapterTitle: 'C06 · Ma trận (Chương 6, tr. 104)',
    chapterLabel: 'C06 · Ma trận',
    chapterAccent: 'teal',
    difficulty: 'Trung bình',
    title: '6.6.1–6.6.7 & 6.9.4 · Hệ PT tuyến tính: Cramer, Gauss & Thuần nhất',
    summary:
      'Phủ C06 mục 6.6.1–6.6.7 & 6.9.4 (tr. 104+): dạng ma trận, điều kiện hệ Cramer, định lý Rouché–Capelli, khử Gauss chỉ theo hàng và hệ thuần nhất AX = 0.',
    quickSummary:
      'Cramer CHỈ dùng khi A vuông & det(A) ≠ 0 (det=0 chưa chắc vô nghiệm!); trên [A|B] CHỈ dùng BĐSC theo hàng.',
    estimatedMinutes: 35,
    theoryMarkdown: `## Phạm vi C06 · Mục 6.6.1–6.6.7 & 6.9.4 (Chương 6, tr. 104)

> **Mạch kiến thức:** Dùng ngay **Định thức $\\det(A)$** và **Hạng bậc thang $r(A), r(\\overline{A})$** từ **Bài 14**, **Bài 15** giải trọn vẹn mọi hệ phương trình tuyến tính bằng **Cramer** (khi $\\det A \\neq 0$) và **Gauss + Rouché–Capelli** (mọi trường hợp kể cả vô nghiệm hoặc có tham số $m$)!

### 6.6.1–6.6.4. Dạng ma trận & Hệ Cramer
Hệ tuyến tính $n$ ẩn viết gọn $AX = B$, ma trận mở rộng $\\overline{A} = (A \\mid B)$.
- **Điều kiện dùng Cramer:** $A$ phải **vuông ($n \\times n$)** VÀ **$\\det(A) \\neq 0$** (tức $A$ khả nghịch). Khi đó hệ có nghiệm duy nhất $x_j = \\frac{\\det(A_j)}{\\det(A)}$.
- **Bẫy chết người:** Nếu $\\det(A) = 0$ thì **KHÔNG được kết luận vô nghiệm!** Phải chuyển sang khử Gauss & so sánh hạng để biết vô nghiệm hay vô số nghiệm.

### 6.6.5–6.6.6. Khử Gauss & Định lý Rouché–Capelli ($n$ ẩn)
> **Quy tắc sống còn:** Trên ma trận mở rộng $\\overline{A} = (A \\mid B)$, **CHỈ dùng BĐSC theo hàng**! Tuyệt đối KHÔNG dùng BĐSC theo cột (sẽ đảo lộn biến và làm hỏng nghiệm).

| So sánh hạng | Số nghiệm của $AX = B$ |
| --- | --- |
| $\\text{rank}(A) < \\text{rank}(\\overline{A})$ | **Vô nghiệm** (có dòng $[0\\ \\cdots\\ 0 \\mid b]$ với $b \\neq 0$) |
| $\\text{rank}(A) = \\text{rank}(\\overline{A}) = n$ | **Nghiệm duy nhất** |
| $\\text{rank}(A) = \\text{rank}(\\overline{A}) = r < n$ | **Vô số nghiệm**, phụ thuộc **$n - r$ ẩn tự do** |

### 6.6.7. Hệ thuần nhất $AX = 0$ ($n$ ẩn)
- **Luôn có nghiệm** (ít nhất có nghiệm tầm thường $X = 0$).
- Có **nghiệm không tầm thường** $\\iff \\text{rank}(A) < n$ *(với $A$ vuông $\\iff \\det(A) = 0$)*.`,
    comparisonTable: {
      title: 'Chọn đúng phương pháp giải hệ tuyến tính',
      headers: ['Tình huống', 'Phương pháp khuyên dùng', 'Đối chiếu Casio fx-880BTG PLUS'],
      rows: [
        ['$A$ vuông ($2\\times 2, 3\\times 3$), $\\det A \\neq 0$', 'Cramer hoặc Gauss', 'App \`Equation\` $\\to$ \`Simul Equation\`'],
        ['Có tham số $m$, hệ không vuông, $\\det A = 0$', 'Bắt buộc Gauss + Rouché–Capelli', 'Thay 1 giá trị $m$ cụ thể để check thử'],
        ['Hệ thuần nhất $AX = 0$ tìm điều kiện có nghiệm $\\neq 0$', '$\\det A = 0$ (vuông) / $\\text{rank}(A) < n$', 'Thử 1 bộ nghiệm với ẩn tự do $= 1$'],
      ],
    },
    commonPitfalls: [
      'Kết luận ngay hệ vô nghiệm khi $\\det(A) = 0$ (quên trường hợp $\\text{rank}(A) = \\text{rank}(\\overline{A}) < n$ cho vô số nghiệm!).',
      'Thực hiện biến đổi sơ cấp theo **cột** trên ma trận mở rộng $(A \\mid B)$.',
      'Đếm sai số ẩn tự do khi hệ có vô số nghiệm (phải là $n - r$, không phải $r$).',
    ],
    workedExamples: [
      {
        title: 'Ví dụ · Biện luận hệ có tham số m bằng Gauss & Rouché–Capelli',
        scenario: 'Giải và biện luận hệ: $\\begin{cases} x + y = 2 \\\\ 2x + my = 4 \\end{cases}$ theo tham số $m$.',
        code: `Bước 1 (Lập ma trận mở rộng — 0,5đ):
  [ 1  1 | 2 ]   --h₂ ← h₂ - 2h₁-->   [ 1    1  | 2 ]
  [ 2  m | 4 ]                         [ 0  m-2  | 0 ]

Bước 2 (Phân trường hợp Rouché–Capelli — 1,0đ):
  • TH1: m ≠ 2 => rank(A) = rank(Ā) = 2 = n (nghiệm duy nhất).
    Từ (m-2)y = 0 => y = 0, x = 2.
  • TH2: m = 2 => rank(A) = rank(Ā) = 1 < 2 (vô số nghiệm, 2 - 1 = 1 ẩn tự do).
    Đặt y = t ∈ ℝ => x = 2 - t.

Bước 3 (Kết luận rõ — 0,5đ):
  m ≠ 2: (2; 0).  m = 2: (2 - t; t), t ∈ ℝ.
  (Lưu ý: dù det(A) = 0 khi m = 2 nhưng hệ KHÔNG vô nghiệm!)`,
        output: 'm≠2: (2;0); m=2: (2-t; t), t∈ℝ',
        explanation:
          'Đây là ví dụ kinh điển phá tan ngộ nhận "$\\det(A)=0 \\implies$ vô nghiệm"!',
      },
      {
        title: 'Ví dụ 2: Biện luận hệ có tham số m bằng Định lý Rouché–Capelli',
        scenario: 'Tìm $m$ để hệ $\\begin{cases} x + y = 2 \\\\ 2x + 2y = m \\end{cases}$ có nghiệm (và chỉ ra số nghiệm).',
        code: `Ma trận mở rộng Ā = [ 1  1 | 2 ]
                    [ 2  2 | m ]
Biến đổi h₂ ← h₂ - 2h₁:
                    [ 1  1 |   2   ]
                    [ 0  0 | m - 4 ]
- Nếu m ≠ 4: r(A) = 1 < r(Ā) = 2 => Hệ VÔ NGHIỆM.
- Nếu m = 4: r(A) = r(Ā) = 1 < n = 2 => Hệ có VÔ SỐ NGHIỆM (1 ẩn tự do: y = t, x = 2 - t).`,
        output: 'm ≠ 4: vô nghiệm; m = 4: vô số nghiệm (x = 2 - t, y = t).',
        explanation:
          'Khi $\\det(A) = 0$, tuyệt đối không dùng quy tắc Cramer để kết luận vội vô nghiệm — phải đưa về bậc thang so sánh $r(A)$ với $r(\\overline{A})$!',
      },
    ],
    mindmapNodes: [
      { label: 'Cramer (6.6.3)', children: ['A vuông', 'det(A) ≠ 0', 'det=0 -> dùng Gauss!'] },
      { label: 'Rouché–Capelli', children: ['r(A)<r(Ā): VN', 'r(A)=r(Ā)=n: Duy nhất', 'r<n: n-r ẩn tự do'] },
      { label: 'Thuần nhất AX=0', children: ['Luôn có X=0', 'Khác 0 <=> r(A)<n'] },
    ],
    exercises: [
      {
        id: 'calc-15-q1',
        difficulty: 'easy',
        title: 'Bẫy det(A) = 0 suy ra vô nghiệm',
        prompt: 'Hệ tuyến tính $AX = B$ với $A$ vuông cấp $3$ có $\\det(A) = 0$. Kết luận đúng nhất là:',
        hint: 'Xét hai trường hợp $\\text{rank}(A) < \\text{rank}(\\overline{A})$ và $\\text{rank}(A) = \\text{rank}(\\overline{A}) < 3$.',
        solutionMarkdown:
          '**Đáp án đúng:** Hệ có thể **vô nghiệm hoặc vô số nghiệm**; cần dùng khử Gauss / so sánh hạng.',
        mcqExercise: {
          options: [
            'Hệ chắc chắn vô nghiệm',
            'Hệ vô nghiệm hoặc vô số nghiệm (cần xét thêm $\\text{rank}(\\overline{A})$)',
            'Hệ có nghiệm duy nhất $X = 0$',
            'Hệ luôn có vô số nghiệm',
          ],
          correctIndex: 1,
          optionExplanations: [
            'Sai: chỉ vô nghiệm nếu $\\text{rank}(A) < \\text{rank}(\\overline{A})$.',
            'Đúng: $\\det(A)=0$ chỉ loại bỏ nghiệm duy nhất, không phân biệt được VN vs VSN.',
            'Sai: chỉ khi $\\det(A) \\neq 0$ và $B=0$ mới duy nhất $X=0$.',
            'Sai: hệ vẫn có thể vô nghiệm nếu $B$ không nằm trong không gian cột của $A$.',
          ],
          takeaway: '$\\det(A)=0 \\implies$ chuyển sang Gauss ngay, đừng vội ghi "vô nghiệm".',
        },
      },
      {
        id: 'calc-15-q2',
        difficulty: 'easy',
        title: 'Số ẩn tự do theo định lý Rouché–Capelli',
        prompt: 'Một hệ $4$ ẩn có $\\text{rank}(A) = \\text{rank}(\\overline{A}) = 2$. Nghiệm tổng quát của hệ phụ thuộc bao nhiêu ẩn tự do?',
        hint: 'Số ẩn tự do = số ẩn $n$ trừ hạng $r$.',
        solutionMarkdown:
          '**Đáp án đúng:** $2$ ẩn tự do ($n - r = 4 - 2 = 2$).',
        mcqExercise: {
          options: ['$0$', '$1$', '$2$', '$4$'],
          correctIndex: 2,
          optionExplanations: [
            'Sai: $0$ ẩn tự do chỉ khi $r = n = 4$.',
            'Sai: $4 - 2 = 2$, không phải $1$.',
            'Đúng: số ẩn tự do $= n - r = 4 - 2 = 2$.',
            'Sai: chỉ khi hạng $r = 0$ (ma trận $0$) mới có $4$ ẩn tự do.',
          ],
          takeaway: 'Số ẩn tự do luôn $= n - r$ (với $n$ là số ẩn).',
        },
      },
      {
        id: 'calc-15-q3',
        difficulty: 'medium',
        title: 'Điều kiện hệ thuần nhất có nghiệm không tầm thường',
        prompt: 'Hệ thuần nhất $AX = 0$ (với $A$ vuông cấp $n$) có nghiệm **khác $0$** khi và chỉ khi:',
        hint: 'Cần tồn tại ít nhất 1 ẩn tự do, tức $\\text{rank}(A) < n$.',
        solutionMarkdown:
          '**Đáp án đúng:** $\\det(A) = 0$.\n\nNếu $\\det(A) \\neq 0$, hệ chỉ có duy nhất nghiệm tầm thường $X = 0$.',
        mcqExercise: {
          options: ['$\\det(A) \\neq 0$', '$\\text{rank}(A) = n$', '$\\det(A) = 1$', '$\\det(A) = 0$'],
          correctIndex: 3,
          optionExplanations: [
            'Sai: khi đó chỉ có duy nhất nghiệm tầm thường $X = 0$.',
            'Sai: tương đương $\\det(A) \\neq 0$.',
            'Sai: trường hợp đặc biệt của $\\det(A) \\neq 0$.',
            'Đúng: $\\det(A) = 0 \\iff \\text{rank}(A) < n \\iff$ có nghiệm $\\neq 0$.',
          ],
          takeaway: 'Bài tham số $m$ hỏi "nghiệm không tầm thường" $\\implies$ giải $\\det(A) = 0$.',
        },
      },
      {
        id: 'calc-15-q4',
        difficulty: 'medium',
        title: 'Quy tắc biến đổi sơ cấp trên ma trận mở rộng',
        prompt: 'Khi giải hệ $AX = B$ bằng phương pháp khử Gauss trên ma trận mở rộng $(A \\mid B)$, phép biến đổi nào **không được phép** làm trực tiếp?',
        hint: 'Biến đổi trên cột làm xáo trộn vị trí giữa các ẩn và cột hệ số tự do $B$.',
        solutionMarkdown:
          '**Đáp án đúng:** Cộng bội của một cột này vào cột khác trên $(A \\mid B)$.',
        mcqExercise: {
          options: [
            'Cộng bội một cột vào cột khác trên $(A \\mid B)$',
            'Đổi chỗ hai hàng trên $(A \\mid B)$',
            'Nhân một hàng với số $k \\neq 0$ trên $(A \\mid B)$',
            'Cộng bội một hàng vào hàng khác trên $(A \\mid B)$',
          ],
          correctIndex: 0,
          optionExplanations: [
            'Đúng (đây là phép bị cấm): BĐSC cột làm thay đổi nghiệm và thậm chí pha lẫn cột tự do $B$.',
            'Sai: đổi chỗ 2 phương trình là phép hợp lệ.',
            'Sai: nhân 2 vế 1 phương trình với $k \\neq 0$ là hợp lệ.',
            'Sai: cộng bội 1 phương trình vào phương trình khác là lõi của Gauss.',
          ],
          takeaway: 'Trên $(A \\mid B)$ và $(A \\mid I)$: **chỉ BĐSC theo hàng**!',
        },
      },
    ],
  },
  {
    id: 'calc-16-matrix-inverse-apps',
    trackId: 'calculus',
    order: 16,
    chapterId: 'calc-c06',
    chapterTitle: 'C06 · Ma trận (Chương 6, tr. 104)',
    chapterLabel: 'C06 · Ma trận',
    chapterAccent: 'teal',
    difficulty: 'Nâng cao',
    title: '6.7–6.8 & 6.9.5–6.9.6 · Ma trận nghịch đảo & Bài tập ứng dụng',
    summary:
      'Phủ C06 mục 6.7–6.8, 6.9.5 & mục 6.9.6 (Bài tập ứng dụng của ma trận do người học yêu cầu): Gauss–Jordan, adj(A), (AB)⁻¹=B⁻¹A⁻¹ và bài toán tổng chi phí.',
    quickSummary:
      'AX=B ⇒ X=A⁻¹B khác hẳn XA=B ⇒ X=BA⁻¹; (AB)⁻¹ = B⁻¹A⁻¹; luyện bài toán chi phí từ ma trận số lượng × vector đơn giá (6.9.6).',
    estimatedMinutes: 35,
    theoryMarkdown: `## Phạm vi C06 · Mục 6.7–6.8 & 6.9.5–6.9.6 (Chương 6, tr. 104)

> **Mạch kiến thức:** Khi $\\det(A) \\neq 0$ (**Bài 14**), hệ $AX = B$ (**Bài 15**) giải gọn trong 1 dòng bằng **Ma trận nghịch đảo $X = A^{-1}B$** — và phép nhân ma trận có thứ tự ($AX = B$ khác $XA = B$) chính là bước đệm cuối dẫn thẳng sang **Biến đổi hình học 2D tọa độ thuần nhất ở Bài 17**!

### 6.7. Ma trận nghịch đảo $A^{-1}$
- $A$ vuông cấp $n$ khả nghịch $\\iff \\det(A) \\neq 0 \\iff \\text{rank}(A) = n$.
- **Hai cách tìm (đều được công nhận nếu đề không chỉ định riêng):**
  1. **Ma trận phụ hợp:** $A^{-1} = \\frac{1}{\\det A}\\text{adj}(A)$ (với $2\\times 2$: $\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}^{-1} = \\frac{1}{ad-bc}\\begin{pmatrix} d & -b \\\\ -c & a \\end{pmatrix}$).
  2. **Gauss–Jordan (chỉ BĐSC theo hàng!):** $[A \\mid I] \\xrightarrow{\\text{BĐSC hàng}} [I \\mid A^{-1}]$.
- **Quy tắc thứ tự sống còn (vì $AB \\neq BA$):**
  - $(AB)^{-1} = \\mathbf{B^{-1} A^{-1}}$ ($A, B$ vuông cùng cấp, khả nghịch).
  - Phương trình **$AX = B \\implies X = A^{-1} B$** (nhân $A^{-1}$ bên **trái**).
  - Phương trình **$XA = B \\implies X = B A^{-1}$** (nhân $A^{-1}$ bên **phải**).

### 6.8 & 6.9.6. Bài tập ứng dụng của ma trận *(mục 6.9.6 xếp trong chương chính)*
- **Mô hình chi phí / doanh thu:**
  Nếu $Q_{m\\times n}$ là ma trận số lượng ($m$ cửa hàng/kỳ, $n$ mặt hàng) và $P_{n\\times 1}$ là vector cột đơn giá ($n$ mặt hàng):
  $$C_{m\\times 1} = Q_{m\\times n} \\cdot P_{n\\times 1}$$
  Cho trực tiếp tổng chi phí $C_i$ của từng cửa hàng/kỳ trên 1 phép nhân ma trận duy nhất!
- *Mở rộng (tách khỏi tiến độ chính khóa):* Không gian vector, độc lập tuyến tính, cơ sở, trị riêng/vector riêng, chéo hóa, LU/QR/SVD, NumPy & mạng nơ-ron.`,
    comparisonTable: {
      title: 'Phân biệt nhanh phương trình ma trận & Kiểm tra chéo A·A⁻¹ = I',
      headers: ['Phương trình', 'Cách giải đúng', 'Bẫy cần tránh'],
      rows: [
        ['$AX = B$', '$X = A^{-1} B$', 'Viết nhầm $X = BA^{-1}$'],
        ['$XA = B$', '$X = B A^{-1}$', 'Viết nhầm $X = A^{-1}B$'],
        ['$AXB = C$', '$X = A^{-1} C B^{-1}$', 'Đảo nhầm vị trí $A^{-1}$ và $B^{-1}$'],
        ['$(AB)^{-1}$', '$B^{-1} A^{-1}$', 'Viết nhầm $A^{-1} B^{-1}$'],
      ],
    },
    commonPitfalls: [
      'Nhầm $X = A^{-1}B$ với $X = BA^{-1}$ (mất ngay trọn điểm phần nhân ma trận!).',
      'Quên chuyển vị ma trận phần bù đại số $C$ thành $\\text{adj}(A) = C^T$ khi tính $A^{-1}$.',
      'Trong bài toán ứng dụng 6.9.6: xếp nhầm cỡ ma trận khiến số cột $Q$ không bằng số dòng $P$ hoặc quên ghi đơn vị tiền tệ.',
    ],
    workedExamples: [
      {
        title: 'Ví dụ 6.9.6 · Ứng dụng ma trận tính tổng chi phí cho 2 cửa hàng',
        scenario:
          'Cửa hàng 1 nhập 10 áo & 5 quần; Cửa hàng 2 nhập 8 áo & 12 quần. Đơn giá: áo 150 nghìn đ, quần 250 nghìn đ. Lập ma trận số lượng $Q$, vector đơn giá $P$ và tính tổng chi phí mỗi cửa hàng.',
        code: `Bước 1 (Lập ma trận đúng kích cỡ — 0,5đ):
  Q (2×2) = [ 10   5 ]   (hàng: cửa hàng; cột: áo, quần)
            [  8  12 ]
  P (2×1) = [ 150 ]      (đơn vị: nghìn đồng)
            [ 250 ]

Bước 2 (Nhân C = Q · P — 1,0đ):
  C₁ = 10·150 + 5·250 = 1500 + 1250 = 2750 (nghìn đ).
  C₂ =  8·150 + 12·250 = 1200 + 3000 = 4200 (nghìn đ).

Bước 3 (Kết luận kèm đơn vị — 0,5đ):
  C = [ 2750 ]  => Cửa hàng 1: 2.750.000 đ; Cửa hàng 2: 4.200.000 đ.
      [ 4200 ]`,
        output: 'Cửa hàng 1: 2.750.000 đ; Cửa hàng 2: 4.200.000 đ',
        explanation:
          'Kiểm tra kích cỡ: $(2\\times 2)\\cdot(2\\times 1) = (2\\times 1)$ khớp chính xác ý nghĩa 2 cửa hàng. Có thể bấm lại ngay trong app \`Matrix\` của Casio fx-880BTG PLUS.',
      },
      {
        title: 'Ví dụ 2: Giải phương trình ma trận AX = B và kiểm tra A · A⁻¹ = I',
        scenario: 'Cho $A = \\begin{pmatrix} 2 & 1 \\\\ 5 & 3 \\end{pmatrix}$ và $B = \\begin{pmatrix} 1 \\\\ 2 \\end{pmatrix}$. Tìm $A^{-1}$ và giải $AX = B$.',
        code: `Bước 1: det(A) = 2·3 - 1·5 = 1 ≠ 0 => A khả nghịch.
Bước 2 (Công thức 2×2 — đổi chéo chính, đổi dấu chéo phụ):
  A⁻¹ = (1/1) · [  3  -1 ] = [  3  -1 ]
                [ -5   2 ]   [ -5   2 ]
Bước 3 (Nhân trái vào B):
  X = A⁻¹ · B = [  3  -1 ] [ 1 ] = [  1 ]
                [ -5   2 ] [ 2 ]   [ -1 ]
Kiểm tra: A · X = [2·1 + 1·(-1); 5·1 + 3·(-1)] = [1; 2] = B (chính xác!).`,
        output: 'X = (1, -1)ᵀ.',
        explanation:
          'Luôn nhân thử $A \\cdot X$ xem có ra lại $B$ không — mất 5 giây nhưng đảm bảo không bao giờ nhầm thứ tự nhân trái/phải!',
      },
    ],
    mindmapNodes: [
      { label: 'Nghịch đảo (6.7)', children: ['det A ≠ 0', 'adj(A)/det A = C^T/det A', 'Gauss-Jordan [A|I]'] },
      { label: 'Thứ tự nhân', children: ['(AB)⁻¹ = B⁻¹A⁻¹', 'AX=B => A⁻¹B', 'XA=B => BA⁻¹'] },
      { label: 'Ứng dụng (6.9.6)', children: ['C = Q · P', 'Check cỡ & đơn vị'] },
    ],
    exercises: [
      {
        id: 'calc-16-q1',
        difficulty: 'easy',
        title: 'Giải phương trình ma trận XA = B',
        prompt: 'Cho $A$ vuông khả nghịch và $XA = B$ (cùng cấp). Nghiệm $X$ đúng là:',
        hint: 'Phải nhân $A^{-1}$ vào **bên phải** cả hai vế.',
        solutionMarkdown:
          '**Đáp án đúng:** $X = B A^{-1}$.\n\nKiểm tra: $XA = (BA^{-1})A = BI = B$.',
        mcqExercise: {
          options: ['$X = A^{-1}B$', '$X = B A^{-1}$', '$X = \\frac{B}{A}$', '$X = A B^{-1}$'],
          correctIndex: 1,
          optionExplanations: [
            'Sai: đó là nghiệm của $AX = B$; nhân $A$ vào bên phải cho $A^{-1}BA \\neq B$.',
            'Đúng: nhân $A^{-1}$ vào bên phải được $X = BA^{-1}$.',
            'Sai: không có phép "chia ma trận" $B/A$ vì phép nhân không giao hoán.',
            'Sai: $B$ chưa chắc khả nghịch và vị trí sai.',
          ],
          takeaway: '$A$ đứng trái $X \\implies$ nhân $A^{-1}$ trái; $A$ đứng phải $X \\implies$ nhân $A^{-1}$ phải.',
        },
      },
      {
        id: 'calc-16-q2',
        difficulty: 'easy',
        title: 'Nghịch đảo của tích hai ma trận khả nghịch',
        prompt: 'Với hai ma trận vuông khả nghịch cùng cấp $A, B$, khẳng định đúng là:',
        hint: 'Nhân thử $(AB)(B^{-1}A^{-1})$ để thấy rút gọn thành $I$.',
        solutionMarkdown:
          '**Đáp án đúng:** $(AB)^{-1} = B^{-1}A^{-1}$.',
        mcqExercise: {
          options: [
            '$(AB)^{-1} = A^{-1}B^{-1}$',
            '$(AB)^{-1} = (BA)^{-1}$',
            '$(AB)^{-1} = B^{-1}A^{-1}$',
            '$(AB)^{-1} = A^{-1} + B^{-1}$',
          ],
          correctIndex: 2,
          optionExplanations: [
            'Sai: $(AB)(A^{-1}B^{-1})$ không khử được ở giữa.',
            'Sai: chỉ đúng nếu $AB = BA$.',
            'Đúng: $(AB)(B^{-1}A^{-1}) = A(BB^{-1})A^{-1} = AA^{-1} = I$.',
            'Sai: nghịch đảo không biến tích thành tổng.',
          ],
          takeaway: 'Thứ tự bị đảo khi lấy nghịch đảo của tích: $(AB)^{-1} = B^{-1}A^{-1}$.',
        },
      },
      {
        id: 'calc-16-q3',
        difficulty: 'medium',
        title: 'Nghịch đảo ma trận 2×2',
        prompt: 'Ma trận nghịch đảo của $A = \\begin{pmatrix} 2 & 1 \\\\ 5 & 3 \\end{pmatrix}$ là:',
        hint: 'Tính $\\det(A) = 2\\cdot 3 - 1\\cdot 5 = 1$, đổi chỗ đường chéo chính và đổi dấu đường chéo phụ.',
        solutionMarkdown:
          '**Đáp án đúng:** $\\begin{pmatrix} 3 & -1 \\\\ -5 & 2 \\end{pmatrix}$.\n\nKiểm tra: $A \\cdot A^{-1} = I$.',
        mcqExercise: {
          options: [
            '$\\begin{pmatrix} 3 & 1 \\\\ 5 & 2 \\end{pmatrix}$',
            '$\\begin{pmatrix} -3 & 1 \\\\ 5 & -2 \\end{pmatrix}$',
            '$\\begin{pmatrix} 2 & -1 \\\\ -5 & 3 \\end{pmatrix}$',
            '$\\begin{pmatrix} 3 & -1 \\\\ -5 & 2 \\end{pmatrix}$',
          ],
          correctIndex: 3,
          optionExplanations: [
            'Sai: quên đổi dấu đường chéo phụ $(-b, -c)$.',
            'Sai: đổi nhầm dấu cả đường chéo chính.',
            'Sai: quên hoán vị $a$ và $d$.',
            'Đúng: $\\frac{1}{1}\\begin{pmatrix} 3 & -1 \\\\ -5 & 2 \\end{pmatrix}$.',
          ],
          takeaway: 'Thử nhanh phần tử $(1,1)$ của tích $A\\cdot A^{-1}$: $2\\cdot 3 + 1\\cdot(-5) = 1$.',
        },
      },
      {
        id: 'calc-16-q4',
        difficulty: 'medium',
        title: 'Kích cỡ ma trận ứng dụng 6.9.6',
        prompt: 'Một xưởng sản xuất có $3$ ca làm việc, mỗi ca làm $4$ loại sản phẩm ($Q$ cỡ $3 \\times 4$). Vector đơn giá $4$ loại sản phẩm là $P$ cỡ $4 \\times 1$. Ma trận tổng doanh thu theo từng ca $R = QP$ có cỡ:',
        hint: 'Quy tắc nhân $(m \\times p) \\cdot (p \\times n) = (m \\times n)$.',
        solutionMarkdown:
          '**Đáp án đúng:** $3 \\times 1$ (ứng với $3$ ca làm việc).',
        mcqExercise: {
          options: ['$3 \\times 1$', '$4 \\times 4$', '$1 \\times 3$', '$4 \\times 1$'],
          correctIndex: 0,
          optionExplanations: [
            'Đúng: $(3 \\times 4)(4 \\times 1) = 3 \\times 1$.',
            'Sai: đó là cỡ của $P\\cdot$ ma trận $1\\times 4$, không khớp.',
            'Sai: ngược chiều hàng và cột.',
            'Sai: $4$ là số loại sản phẩm, không phải số ca.',
          ],
          takeaway: 'Khớp số cột $Q$ = số dòng $P$, kết quả giữ số hàng $Q$ và số cột $P$.',
        },
      },
    ],
  },
  {
    id: 'calc-17-homogeneous-2d-transforms',
    trackId: 'calculus',
    order: 17,
    chapterId: 'calc-c06',
    chapterTitle: 'C06 · Ma trận (Chương 6, tr. 104)',
    chapterLabel: 'C06 · Ma trận',
    chapterAccent: 'teal',
    difficulty: 'Nâng cao',
    title: '6.8 & 6.9.6 · Biến đổi hình học 2D tọa độ thuần nhất (Giảng viên bổ sung)',
    summary:
      'Phủ C06 mục 6.8 (slide 1.4.1–1.4.2 & phép kết hợp · Giảng viên bổ sung · Có trong đề mẫu 001): tịnh tiến T, quay R_α, thứ tự R_α T ≠ T R_α và luyện tự luận Câu 2 K26-001.',
    quickSummary:
      'Vector cột M=(x,y,1)^T, nhân TRÁI: tịnh tiến rồi quay = R_α(TM); quay rồi tịnh tiến = T(R_αM). Bất biến x²+y² chỉ giữ qua bước quay quanh O!',
    estimatedMinutes: 35,
    theoryMarkdown: `## Phạm vi C06 · Mục 6.8 (Biến đổi hình học 2D) — Giảng viên bổ sung · Có trong đề mẫu 001

> **Mạch kiến thức:** **Bài 17** là điểm hội tụ của cả **Lượng giác (C01: $\\cos \\alpha, \\sin \\alpha$)** và **Phép nhân ma trận không giao hoán (Bài 14 & 16)**: ghép tịnh tiến $T(t_x, t_y)$ và phép quay $R_\\alpha$ trong tọa độ thuần nhất $3 \\times 3$ — câu chắc chắn ra ở **Câu TL2 Đề mẫu K26-001**!

> **Nguồn kiến thức:** Ba bài nhỏ thuộc mục ứng dụng **6.8** (tính vào tiến độ chính khóa C06, liên kết **6.9.6**). Gồm hai slide Chương 2 của bài giảng (**1.4.1** tịnh tiến, **1.4.2** quay quanh gốc $O$) và phần kết hợp theo **Câu 2 tự luận Đề mẫu K26 mã 001**. *Lưu ý: số slide không thay thế số mục giáo trình.*

### Quy ước chuẩn (Vector cột, nhân bên TRÁI)
Trong hệ $Oxy$ với $Oy$ hướng lên, biểu diễn điểm $M(x; y)$ bằng vector cột tọa độ thuần nhất:
$$M = \\begin{pmatrix} x \\\\ y \\\\ 1 \\end{pmatrix}, \\qquad M' = AM$$
Số $1$ ở cuối cột giúp đưa phép tịnh tiến (vốn là phép cộng) về **phép nhân ma trận** $3\\times 3$.

### 1 · Tịnh tiến theo vector $\\vec{v} = (t_x; t_y)$ *(slide 1.4.1)*
$$T = \\begin{pmatrix} 1 & 0 & t_x \\\\ 0 & 1 & t_y \\\\ 0 & 0 & 1 \\end{pmatrix}, \\qquad TM = \\begin{pmatrix} x + t_x \\\\ y + t_y \\\\ 1 \\end{pmatrix}$$
*Ví dụ trên lớp:* $M(1; 2)$ tịnh tiến theo $(3; 2)$ cho $M'(4; 4)$. Tự kiểm nhanh: lấy điểm mới trừ điểm cũ $(4-1; 4-2) = (3; 2)$.

### 2 · Quay quanh gốc $O$ theo góc $\\alpha$ *(slide 1.4.2)*
Đặt $c = \\cos\\alpha$, $s = \\sin\\alpha$. Quy ước: góc dương **ngược chiều kim đồng hồ**; quay **thuận chiều** một góc dương thì thay $\\alpha$ bằng $-\\alpha$.
$$R_\\alpha = \\begin{pmatrix} c & -s & 0 \\\\ s & c & 0 \\\\ 0 & 0 & 1 \\end{pmatrix}, \\qquad R_\\alpha M = \\begin{pmatrix} cx - sy \\\\ sx + cy \\\\ 1 \\end{pmatrix}$$
*Ví dụ trên lớp:* $M(2; 3)$ quay $+90^\\circ$ có $c = 0, s = 1 \\implies M'(-3; 2)$. Kiểm tra bất biến quay: $2^2 + 3^2 = (-3)^2 + 2^2 = 13$.

### 3 · Phép biến đổi kết hợp ($R_\\alpha T \\neq TR_\\alpha$)
**Quy tắc vàng:** ma trận nằm **sát vector điểm $M$ nhất tác động trước**!
- **Tịnh tiến rồi quay:** $N = R_\\alpha(TM) = (R_\\alpha T)M$:
  $$R_\\alpha T = \\begin{pmatrix} c & -s & ct_x - st_y \\\\ s & c & st_x + ct_y \\\\ 0 & 0 & 1 \\end{pmatrix}$$
- **Quay rồi tịnh tiến:** $N = T(R_\\alpha M) = (TR_\\alpha)M$:
  $$TR_\\alpha = \\begin{pmatrix} c & -s & t_x \\\\ s & c & t_y \\\\ 0 & 0 & 1 \\end{pmatrix}$$
- **Lưu ý bất biến (kiểm toán Gemini Pro):** đại lượng $x^2 + y^2$ chỉ bảo toàn qua **bước quay quanh gốc $O$** (áp lên điểm trung gian sau tịnh tiến $M' = TM$), **KHÔNG** bảo toàn từ điểm gốc $M$ vì phép tịnh tiến làm đổi khoảng cách tới $O$.
- **Quay quanh tâm $I(x_0; y_0) \\neq O$ (bổ sung tránh nhầm):** phải ghép $T(I) R_\\alpha T(-I)$.`,
    comparisonTable: {
      title: 'So sánh thứ tự ghép phép biến đổi 2D thuần nhất (M(1;2), v=(3;2), α=90°)',
      headers: ['Thứ tự thao tác', 'Ma trận kết hợp', 'Điểm trung gian', 'Điểm cuối $N$'],
      rows: [
        ['**Tịnh tiến trước → Quay sau**', '$R_{90^\\circ} T$', '$(4;\\; 4)$', '$(-4;\\; 4)$'],
        ['**Quay trước → Tịnh tiến sau**', '$T R_{90^\\circ}$', '$(-2;\\; 1)$', '$(1;\\; 3)$'],
      ],
    },
    commonPitfalls: [
      'Nhân ngược thứ tự: đề nói "tịnh tiến rồi quay" nhưng lại viết $TR_\\alpha$ thay vì $R_\\alpha T$ (ma trận sát $M$ phải chạy trước!).',
      'Quên đổi Casio sang chế độ **DEG** khi nhập góc theo độ (như $106^\\circ$ ở Câu 2 K26-001) sau khi vừa làm trắc nghiệm góc radian.',
      'Quay **thuận chiều** kim đồng hồ góc $90^\\circ$ nhưng nhập $+90^\\circ$ thay vì $-90^\\circ$.',
      'Nhầm bất biến: lấy $x_M^2 + y_M^2$ của điểm ban đầu $M(2;4)$ (= 20) để so với $N$ thay vì lấy điểm trung gian $M\'(4;9)$ (= 97).',
    ],
    workedExamples: [
      {
        title: 'Đề mẫu K26-001 Câu 2 · Tịnh tiến rồi quay 106° [Có trong đề mẫu 001 · DEG]',
        scenario:
          'Điểm $M(2; 4)$ được tịnh tiến theo $\\vec{v} = (2; 5)$, sau đó quay ngược chiều kim đồng hồ một góc $106^\\circ$ quanh gốc $O$. Lập ma trận kết hợp $A$ và tìm tọa độ điểm $N$.',
        code: `Bước 1 (Nhận dạng & lập T, R — 0,5đ):
  Dùng vector cột M = (2, 4, 1)ᵀ. Đặt c = cos 106°, s = sin 106° (chế độ DEG!).
  T = [[1, 0, 2], [0, 1, 5], [0, 0, 1]]
  R = [[c, -s, 0], [s, c, 0], [0, 0, 1]]

Bước 2 (Chọn đúng thứ tự & nhân ma trận kết hợp — 0,75đ):
  Tịnh tiến trước → quay sau ⇒ A = R · T:
  A = [[c, -s, 2c - 5s],
       [s,  c, 2s + 5c],
       [0,  0,       1]]

Bước 3 (Nhân A với M — 0,5đ):
  A · M = (4c - 9s, 4s + 9c, 1)ᵀ.
  (Kiểm tra trung gian: M' = T·M = (4; 9), |OM'|² = 4² + 9² = 97!)

Bước 4 (Bấm Casio DEG & kiểm chứng bất biến quay — 0,25đ):
  c = cos 106° ≈ -0,275637;  s = sin 106° ≈ 0,961262.
  x_N ≈ -9,7539;  y_N ≈ 1,3643.
  Kiểm tra: (-9,7539)² + (1,3643)² ≈ 97,00 ✓`,
        output: 'A = R₁₀₆°T; trung gian M′(4; 9); N ≈ (−9,7539; 1,3643) (x² + y² = 97)',
        explanation:
          'Dùng nút **Thử trong Math Lab 2D** để kéo thử góc, đổi thứ tự $R_\\alpha T \\leftrightarrow TR_\\alpha$ và quan sát trực tiếp cột cuối của hai ma trận thay đổi thế nào!',
      },
      {
        title: 'Bài tự luyện 6.8 · Tịnh tiến rồi quay thuận chiều 90°',
        scenario:
          'Tịnh tiến điểm $M(-2; 5)$ theo $\\vec{v} = (2; -1)$, sau đó quay **thuận chiều** kim đồng hồ $90^\\circ$ quanh gốc $O$.',
        code: `Quay thuận chiều 90° ⇒ α = -90°, c = cos(-90°) = 0, s = sin(-90°) = -1.
T = [[1, 0, 2], [0, 1, -1], [0, 0, 1]]
R_{-90°} = [[0, 1, 0], [-1, 0, 0], [0, 0, 1]]
A = R_{-90°} · T = [[0, 1, -1], [-1, 0, -2], [0, 0, 1]].
Điểm trung gian: M' = T·M = (0; 4).
Điểm cuối: A·M = (0(-2)+1(5)-1, -1(-2)+0(5)-2, 1)ᵀ = (4, 0, 1)ᵀ ⇒ N(4; 0).
Kiểm tra quay: |OM'|² = 0² + 4² = 16 = 4² + 0² = |ON|² ✓`,
        output: 'N(4; 0) · Ma trận R₋₉₀°T có 3 hàng (0, 1, −1), (−1, 0, −2), (0, 0, 1)',
        explanation:
          'Khi quay thuận chiều $90^\\circ$ ($\\alpha = -90^\\circ$), nhớ dấu $s = -1$ làm phần tử $(1,2)$ thành $-s = +1$ và $(2,1)$ thành $s = -1$.',
      },
    ],
    mindmapNodes: [
      { label: 'Tọa độ thuần nhất', children: ['M = (x, y, 1)ᵀ', 'T(tₓ, tᵧ) cột 3', 'R_α quay ngược KĐH'] },
      { label: 'Thứ tự kết hợp', children: ['T rồi R => R_α · T', 'R rồi T => T · R_α', 'Không giao hoán!'] },
      { label: 'Tự kiểm K26-001', children: ['Casio chế độ DEG', 'M′=(4;9), N≈(-9,7539;1,3643)', '|OM′|²=|ON|²=97'] },
    ],
    exercises: [
      {
        id: 'calc-17-q1',
        difficulty: 'easy',
        title: 'Thứ tự nhân ma trận khi tịnh tiến rồi quay',
        prompt: 'Với quy ước vector cột $M = (x, y, 1)^T$, phép biến đổi **tịnh tiến theo $T$ rồi mới quay theo $R_\\alpha$** được biểu diễn bằng ma trận tích:',
        hint: 'Ma trận sát vector điểm $M$ nhất tác động trước.',
        solutionMarkdown:
          '**Đáp án đúng:** $R_\\alpha T$.\n\nVì $N = R_\\alpha(TM) = (R_\\alpha T)M$: $T$ tác động lên $M$ trước, sau đó $R_\\alpha$ quay điểm trung gian.',
        mcqExercise: {
          options: ['$R_\\alpha T$', '$T R_\\alpha$', '$R_\\alpha + T$', '$(T R_\\alpha)^T$'],
          correctIndex: 0,
          optionExplanations: [
            'Đúng: $T$ sát $M$ nên tịnh tiến trước rồi $R_\\alpha$ quay sau.',
            'Sai: $TR_\\alpha$ là quay trước rồi mới tịnh tiến (kết quả khác hẳn!).',
            'Sai: ghép hai phép biến đổi liên tiếp là nhân ma trận, không phải cộng.',
            'Sai: chuyển vị làm sai cấu trúc tọa độ thuần nhất.',
          ],
          takeaway: 'Đọc từ **phải sang trái** khi nhân vector cột: ma trận gần $M$ chạy trước.',
        },
      },
      {
        id: 'calc-17-q2',
        difficulty: 'medium',
        title: 'Kiểm chứng T15: Tịnh tiến rồi quay +90°',
        prompt: 'Điểm $M(1; 2)$ tịnh tiến theo $\\vec{v} = (3; 2)$ rồi quay **ngược chiều kim đồng hồ** $90^\\circ$ quanh gốc $O$. Tọa độ điểm cuối $N$ là:',
        hint: 'Điểm trung gian là $(4; 4)$; quay $+90^\\circ$ biến $(x; y) \\mapsto (-y; x)$.',
        solutionMarkdown:
          '**Đáp án đúng:** $(-4;\\; 4)$.\n\nTrung gian $M\' = (1+3; 2+2) = (4; 4)$. Quay $+90^\\circ$ cho $(-y; x) = (-4; 4)$.',
        mcqExercise: {
          options: ['$(1;\\; 3)$', '$(-4;\\; 4)$', '$(4;\\; -4)$', '$(-2;\\; 1)$'],
          correctIndex: 1,
          optionExplanations: [
            'Sai: $(1; 3)$ là kết quả khi **quay trước rồi mới tịnh tiến** ($TR_{90^\\circ}M$).',
            'Đúng: $M\'(4;4) \\xrightarrow{R_{90^\\circ}} (-4; 4)$.',
            'Sai: $(4; -4)$ là quay **thuận chiều** $-90^\\circ$.',
            'Sai: $(-2; 1)$ chỉ là điểm trung gian sau khi quay $M$ chưa tịnh tiến.',
          ],
          takeaway: 'Tách rõ 2 thứ tự: $R_{90^\\circ}T \\to (-4;4)$ khác $TR_{90^\\circ} \\to (1;3)$.',
        },
      },
      {
        id: 'calc-17-q3',
        difficulty: 'medium',
        title: 'Bất biến khoảng cách trong bài K26-001 Câu 2',
        prompt: 'Trong bài $M(2; 4) \\xrightarrow{T(2;5)} M\'(4; 9) \\xrightarrow{R_{106^\\circ}} N$, đẳng thức kiểm tra nào **luôn đúng** (trước khi làm tròn)?',
        hint: 'Phép quay quanh $O$ bảo toàn khoảng cách đến $O$, còn phép tịnh tiến thì không.',
        solutionMarkdown:
          '**Đáp án đúng:** $x_N^2 + y_N^2 = 97$ (bằng $x_{M\'}^2 + y_{M\'}^2 = 4^2 + 9^2$).',
        mcqExercise: {
          options: [
            '$x_N^2 + y_N^2 = 20$',
            '$x_N^2 + y_N^2 = 29$',
            '$x_N^2 + y_N^2 = 97$',
            '$x_N + y_N = 13$',
          ],
          correctIndex: 2,
          optionExplanations: [
            'Sai: $20 = 2^2 + 4^2$ là khoảng cách bình phương của điểm gốc $M$ trước khi tịnh tiến.',
            'Sai: $29 = 2^2 + 5^2$ là độ dài bình phương của vector tịnh tiến.',
            'Đúng: phép quay $R_{106^\\circ}$ giữ nguyên bình phương khoảng cách từ $O$ tới $M\'(4;9)$ là $4^2 + 9^2 = 97$.',
            'Sai: phép quay không bảo toàn tổng tọa độ $x + y$.',
          ],
          takeaway: 'Kiểm tra $x_N^2 + y_N^2 = |OM\'|^2$ (từ **điểm trung gian ngay trước phép quay**).',
        },
      },
      {
        id: 'calc-17-q4',
        difficulty: 'hard',
        title: 'Quay thuận chiều 90° (bài tự luyện 6.8)',
        prompt: 'Điểm $M(-2; 5)$ tịnh tiến theo $\\vec{v} = (2; -1)$ rồi quay **thuận chiều kim đồng hồ** $90^\\circ$ quanh $O$. Tọa độ điểm cuối là:',
        hint: 'Trung gian $(0; 4)$, góc $\\alpha = -90^\\circ \\implies (x; y) \\mapsto (y; -x)$.',
        solutionMarkdown:
          '**Đáp án đúng:** $(4;\\; 0)$.\n\n$M\' = (-2+2; 5-1) = (0; 4)$. Với $\\alpha = -90^\\circ$: $c = 0, s = -1 \\implies (cx - sy; sx + cy) = (4; 0)$.',
        mcqExercise: {
          options: ['$(-4;\\; 0)$', '$(0;\\; -4)$', '$(7;\\; 1)$', '$(4;\\; 0)$'],
          correctIndex: 3,
          optionExplanations: [
            'Sai: $(-4; 0)$ là quay **ngược chiều** $+90^\\circ$ thay vì thuận chiều.',
            'Sai: nhầm dấu biến đổi góc âm.',
            'Sai: quay trước rồi mới tịnh tiến: $(5; 2) + (2; -1) = (7; 1)$.',
            'Đúng: trung gian $(0;4)$, quay thuận chiều $90^\\circ$ cho $(4; 0)$.',
          ],
          takeaway: 'Mẹo: quay thuận chiều $90^\\circ$ đưa trục $+Oy$ (điểm $(0;4)$) về trục $+Ox$ (điểm $(4;0)$).',
        },
      },
    ],
  },
];

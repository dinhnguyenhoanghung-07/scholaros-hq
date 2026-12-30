import type { DiscreteLessonExpansion } from './discreteR49PartA';

export const DISCRETE_R49_PART_B: Record<string, DiscreteLessonExpansion> = {
  'disc-07-lexicographic-gen-self': {
    theoryExtraMarkdown: `### 3. Sinh xâu nhị phân độ dài $n$ (nền tảng cho vét cạn bitmask)
Cho xâu nhị phân $b[0 \\dots n-1]$:
1. Đi từ **cuối về đầu** (phải sang trái), tìm bit \`0\` **đầu tiên** gặp phải tại vị trí $i$.
2. Nếu không còn bit \`0\` nào (toàn \`1\`) $\\Rightarrow$ đã là cấu hình cuối cùng (\`11...1\`).
3. Đổi $b[i] = 1$ và đặt toàn bộ các bit phía sau $b[i+1 \\dots n-1] = 0$! *(Chính là phép cộng $+1$ trong hệ nhị phân.)*

### 4. Vì sao sinh hoán vị phải **đảo ngược đoạn đuôi**?
Khi ta chọn $a[i] < a[i+1]$ **lớn nhất**, toàn bộ đoạn đuôi $a[i+1 \\dots n-1]$ đang ở thứ tự **GIẢM DẦN** (tối đa cục bộ). Sau khi đổi $a[i]$ với $a[j]$ nhỏ nhất mà lớn hơn $a[i]$ (tìm $j$ từ phải sang trái), đoạn đuôi vẫn giảm dần $\\Rightarrow$ chỉ cần **đảo ngược $O(n)$** (không cần sort $O(n \\log n)$!) là thu được thứ tự **nhỏ nhất** để ra hoán vị ngay kế tiếp.

### 5. Mẫu code C++17 nối thẳng sang CS101
\`\`\`cpp
vector<int> p = {1, 2, 3};
do {
    // xử lý cấu hình p hiện tại
} while (next_permutation(p.begin(), p.end())); // xuất đủ 3! = 6 hoán vị
\`\`\``,
    mindmapNodes: [
      { label: 'Xâu nhị phân', children: ['2^n cấu hình (00..0 → 11..1)', 'Tìm bit 0 phải nhất', 'Bật 1 rồi reset đuôi 0'] },
      { label: 'Hoán vị kế tiếp', children: ['Tìm i lớn nhất: a[i] < a[i+1]', 'Tìm j phải nhất: a[j] > a[i]', 'Swap(i,j) rồi đảo đuôi'] },
      { label: 'Tổ hợp kế tiếp', children: ['Trần vị trí i là n − k + i', 'Tìm i phải nhất chưa chạm trần', 'Tăng a[i]++, điền +1 tiếp'] },
      { label: 'Nối sang C++17', children: ['std::next_permutation', 'Phải sort tăng trước khi lặp', 'O(n) mỗi bước sinh'] },
    ],
    extraWorkedExamples: [
      {
        title: 'Ví dụ 3: Liệt kê trọn 6 hoán vị của {1, 2, 3} & xâu nhị phân kế tiếp',
        scenario: 'Ghi đủ thứ tự từ điển của hoán vị {1,2,3} và tìm xâu nhị phân 4 bit ngay sau `1011`.',
        code: `1) Toàn bộ 3! = 6 hoán vị của {1, 2, 3}:
   [1,2,3] -> [1,3,2] -> [2,1,3] -> [2,3,1] -> [3,1,2] -> [3,2,1] (hết!)

2) Xâu nhị phân kế tiếp sau 1011:
   - Quét từ phải sang trái: b[3]=1, b[2]=1, b[1]=0 (dừng tại i = 1).
   - Bật b[1] = 1, đặt b[2..3] = 0 => 1100.`,
        output: '6 hoán vị tăng dần từ điển | Sau 1011 là 1100.',
        explanation:
          'Dùng quy tắc này cho các câu hỏi "cấu hình thứ k" hoặc "cấu hình ngay sau" trong trắc nghiệm mà không sợ sót!',
      },
    ],
    extraExercises: [
      {
        id: 'disc-07-q5',
        difficulty: 'easy',
        title: 'Xâu nhị phân kế tiếp',
        prompt: 'Xâu nhị phân $4$ bit kế tiếp ngay sau **`1011`** theo thứ tự từ điển là:',
        hint: 'Tìm bit `0` phải nhất, bật lên `1` rồi đặt toàn bộ phần sau thành `0`.',
        solutionMarkdown: '**Đáp án đúng:** `1100`.',
        mcqExercise: {
          options: ['`1101`', '`1110`', '`1100`', '`1010`'],
          correctIndex: 2,
          optionExplanations: [
            'Sai: quên reset bit cuối về `0`.',
            'Sai: nhảy qua `1100` và `1101`.',
            'Đúng: `1011 + 1 = 1100` trong nhị phân.',
            'Sai: `1010 < 1011`.',
          ],
          takeaway: 'Sinh xâu nhị phân kế tiếp chính là cộng thêm `1` trong hệ cơ số 2.',
        },
      },
      {
        id: 'disc-07-q6',
        difficulty: 'easy',
        title: 'Số lượng xâu nhị phân độ dài n',
        prompt: 'Có tổng cộng bao nhiêu xâu nhị phân có độ dài $n$?',
        hint: 'Mỗi vị trí có $2$ lựa chọn `0` hoặc `1`.',
        solutionMarkdown: '**Đáp án đúng:** $2^n$.',
        mcqExercise: {
          options: ['$2^n$', '$n!$', '$2n$', '$n^2$'],
          correctIndex: 0,
          optionExplanations: [
            'Đúng: quy tắc nhân $n$ lần số $2$.',
            'Sai: $n!$ là số hoán vị.',
            'Sai: nhầm nhân thay vì lũy thừa.',
            'Sai: nhầm cơ số với số mũ.',
          ],
          takeaway: 'Cứ mỗi vị trí `0/1` nhân đôi số cấu hình → $2^n$.',
        },
      },
      {
        id: 'disc-07-q7',
        difficulty: 'medium',
        title: 'Tổ hợp kế tiếp của C(6, 3)',
        prompt: 'Với $n = 6, k = 3$, tổ hợp kế tiếp ngay sau **`[1, 4, 6]`** là:',
        hint: 'Trần từng vị trí là `[4, 5, 6]`; vị trí 3 chạm trần `6`, vị trí 2 là `4 < 5`.',
        solutionMarkdown: '**Đáp án đúng:** `[1, 5, 6]`.',
        mcqExercise: {
          options: ['`[2, 3, 4]`', '`[1, 5, 6]`', '`[1, 4, 5]`', '`[1, 6, 5]`'],
          correctIndex: 1,
          optionExplanations: [
            'Sai: nhánh bắt đầu bằng `1` chưa hết.',
            'Đúng: tăng vị trí 2 từ `4 → 5`, đặt vị trí 3 là `5 + 1 = 6`.',
            'Sai: nhỏ hơn cấu hình cũ.',
            'Sai: không tăng dần.',
          ],
          takeaway: 'Luôn kiểm tra công thức trần `n - k + i` từ phải sang trái.',
        },
      },
      {
        id: 'disc-07-q8',
        difficulty: 'medium',
        title: 'Độ phức tạp đảo đuôi sinh hoán vị',
        prompt: 'Vì sao bước 3 của thuật toán sinh hoán vị kế tiếp chỉ cần **đảo ngược** đoạn đuôi $a[i+1..n-1]$ thay vì sắp xếp?',
        hint: 'Đoạn đuôi ngay sau điểm xoay $i$ luôn có thứ tự cố định.',
        solutionMarkdown: '**Đáp án đúng:** Vì đoạn đuôi luôn đang giảm dần nên đảo ngược $O(n)$ cho ra ngay thứ tự tăng dần nhỏ nhất.',
        mcqExercise: {
          options: [
            'Vì thuật toán sort không chạy được trên mảng số nguyên',
            'Vì bước 3 không ảnh hưởng thứ tự từ điển',
            'Vì `next_permutation` luôn gọi `sort` ở cuối',
            'Vì đoạn đuôi luôn đang giảm dần nên đảo ngược thu ngay dãy tăng',
          ],
          correctIndex: 3,
          optionExplanations: [
            'Sai: sort chạy bình thường nhưng tốn $O(n\\log n)$.',
            'Sai: bỏ bước 3 sẽ sinh sai thứ tự.',
            'Sai: C++ chuẩn chỉ dùng `std::reverse` trong $O(n)$.',
            'Đúng: tận dụng bất biến đoạn đuôi luôn giảm nghiêm ngặt.',
          ],
          takeaway: 'Đoạn đuôi giảm dần ⇒ `reverse` là tối ưu nhất ($O(n)$).',
        },
      },
    ],
  },

  'disc-08-dirichlet-pigeonhole': {
    theoryExtraMarkdown: `### 4. Năm dạng bài Dirichlet kinh điển trong đề thi K26
1. **Lấy tất / bi / bút cùng màu (không giới hạn):** có $k$ màu, muốn chắc chắn được **$m$ cái cùng màu** $\\implies$ lấy **$k(m - 1) + 1$** cái!
2. **Lấy vật có SỐ LƯỢNG HỮU HẠN mỗi màu:** không áp công thức đều, mà **cộng hết màu xấu nhất có thể lấy trượt** rồi $+1$! *(VD: 5 đỏ, 3 xanh, 2 vàng; muốn chắc chắn có **1 vàng** $\\implies 5 + 3 + 1 = 9$).*
3. **Chia hết / Đồng dư modulo $m$:** xét $m$ chuồng là $m$ số dư $\\{0, 1, \\dots, m-1\\}$. Chọn **$m + 1$ số nguyên bất kỳ** chắc chắn có **2 số cùng số dư**, tức **hiệu của chúng chia hết cho $m$**!
4. **Ngày sinh / Tháng sinh / Điểm số:** $k = 12$ tháng (hoặc $366$ ngày kể cả 29/2). $n$ người $\\implies$ ít nhất **$\\lceil n / k \\rceil$** người trùng.
5. **Cặp số có tổng cố định $S$:** ghép cặp bổ sung $(x, S-x)$ thành các chuồng — chọn vượt quá số chuồng $+1$ chắc chắn dính cả 2 số cùng 1 cặp!

### 5. Khung trình bày 4 bước tự luận K26 (ăn trọn 100% điểm)
1. **Chỉ rõ "Thỏ" ($n$)** là gì (ví dụ: $25$ sinh viên / $8$ số nguyên).
2. **Chỉ rõ "Chuồng" ($k$)** là gì (ví dụ: $12$ tháng sinh / $7$ lớp số dư mod $7$).
3. **Gọi tên Nguyên lý Dirichlet (tổng quát)** và tính **$\\lceil n / k \\rceil$**.
4. **Kết luận khớp đúng câu hỏi** (cẩn thận phân biệt *"ít nhất bao nhiêu người trùng"* vs *"phải chọn tối thiểu bao nhiêu để chắc chắn"*).`,
    mindmapNodes: [
      { label: 'Công thức gốc', children: ['Cơ bản: n > k ⇒ có chuồng ≥ 2', 'Tổng quát: có chuồng ≥ ⌈n/k⌉', 'Đạt m/màu: k(m−1) + 1'] },
      { label: 'Bẫy màu hữu hạn', children: ['Cộng kịch bản XUI NHẤT trước', 'Rồi cộng thêm đúng +1', 'Không rập khuôn k(m−1)+1'] },
      { label: 'Đồng dư & Hình học', children: ['mod m có m chuồng số dư', 'Hiệu 2 số cùng dư chia hết m', 'Ghép cặp (x, S−x) thành chuồng'] },
      { label: 'Trình bày tự luận', children: ['Nêu rõ Thỏ (n) là gì', 'Nêu rõ Chuồng (k) là gì', 'Tính ⌈n/k⌉ & kết luận rõ'] },
    ],
    extraWorkedExamples: [
      {
        title: 'Ví dụ 3: So sánh Dirichlet màu đều vs màu hữu hạn & Đồng dư mod 7',
        scenario: '(a) Hộp có 5 bi đỏ, 3 bi xanh, 2 bi vàng. Phải bốc tối thiểu bao nhiêu viên không nhìn để chắc chắn có ít nhất 1 bi vàng? (b) Chứng minh trong 8 số nguyên bất kỳ luôn có 2 số hiệu chia hết cho 7.',
        code: `(a) Kịch bản xui nhất (chưa lấy được bi vàng nào):
    Bốc hết 5 đỏ + 3 xanh = 8 viên vẫn không có bi vàng!
    Chỉ cần thêm 1 viên nữa => 8 + 1 = 9 viên CHẮC CHẮN có bi vàng.

(b) Nguyên lý Dirichlet với đồng dư mod 7:
    - Thỏ: n = 8 số nguyên đã chọn.
    - Chuồng: k = 7 số dư khi chia cho 7 là {0, 1, 2, 3, 4, 5, 6}.
    - Vì 8 > 7 nên tồn tại 2 số a, b có cùng số dư mod 7 => (a - b) ⋮ 7.`,
        output: '(a) 9 viên  |  (b) ĐPCM (8 thỏ, 7 chuồng).',
        explanation:
          'Dạng (a) là bẫy số 1: rất nhiều bạn nhầm lấy `3×(1−1)+1 = 1` hoặc `3+1 = 4` mà quên bi đỏ và bi xanh chưa lấy hết!',
      },
    ],
    extraExercises: [
      {
        id: 'disc-08-q5',
        difficulty: 'easy',
        title: 'Dirichlet tổng quát với tháng sinh',
        prompt: 'Một lớp có **$25$ sinh viên**. Chắc chắn tồn tại ít nhất bao nhiêu sinh viên sinh cùng một tháng?',
        hint: 'Có $k = 12$ tháng (chuồng), tính $\\lceil 25 / 12 \\rceil$.',
        solutionMarkdown: '**Đáp án đúng:** $\\lceil 25 / 12 \\rceil = 3$ sinh viên.',
        mcqExercise: {
          options: ['$2$', '$3$', '$4$', '$13$'],
          correctIndex: 1,
          optionExplanations: [
            'Sai: nếu mỗi tháng 2 người chỉ được $24$, dư 1 người nữa là $3$.',
            'Đúng: $\\lceil 25 / 12 \\rceil = \\lceil 2.08 \\rceil = 3$.',
            'Sai: $4$ chỉ bắt buộc từ $37$ sinh viên.',
            'Sai: $13$ là số tối thiểu để có 2 người cùng tháng.',
          ],
          takeaway: 'Thấy chữ *"ít nhất bao nhiêu cùng 1 nhóm"* → dùng trần $\\lceil n/k \\rceil$!',
        },
      },
      {
        id: 'disc-08-q6',
        difficulty: 'medium',
        title: 'Số lần bốc đảm bảo 4 bi cùng màu',
        prompt: 'Trong túi có rất nhiều bi gồm **$3$ màu** (đỏ, xanh, vàng). Cần bốc ít nhất bao nhiêu viên để chắc chắn có **$4$ viên cùng màu**?',
        hint: 'Trường hợp xui nhất: mỗi màu bốc được $3$ viên mà chưa đủ $4$.',
        solutionMarkdown: '**Đáp án đúng:** $3 \\cdot (4 - 1) + 1 = 10$ viên.',
        mcqExercise: {
          options: ['$10$', '$9$', '$12$', '$13$'],
          correctIndex: 0,
          optionExplanations: [
            'Đúng: $9$ viên có thể chia $3-3-3$; viên thứ $10$ bắt buộc tạo bộ $4$.',
            'Sai: chia đều $3$ đỏ, $3$ xanh, $3$ vàng chưa có màu nào đạt $4$.',
            'Sai: thừa $2$ viên.',
            'Sai: $13 = 3\\cdot 4 + 1$ là công thức cho $5$ viên cùng màu.',
          ],
          takeaway: 'Công thức đảm bảo $m$ cùng màu (khi đủ $k$ màu dồi dào): $k(m-1) + 1$.',
        },
      },
      {
        id: 'disc-08-q7',
        difficulty: 'medium',
        title: 'Dirichlet với số dư chia cho 7',
        prompt: 'Phải chọn ít nhất bao nhiêu số nguyên bất kỳ để **chắc chắn có 2 số có hiệu chia hết cho $7$**?',
        hint: 'Hai số có hiệu chia hết cho $7 \\iff$ cùng số dư khi chia cho $7$.',
        solutionMarkdown: '**Đáp án đúng:** $8$ số nguyên ($7$ số dư $+ 1$).',
        mcqExercise: {
          options: ['$6$', '$7$', '$8$', '$15$'],
          correctIndex: 2,
          optionExplanations: [
            'Sai: có thể chọn `{0,1,2,3,4,5}`.',
            'Sai: vẫn chọn được đủ 7 số dư khác nhau `{0,1,2,3,4,5,6}`.',
            'Đúng: $7 + 1 = 8$ số chắc chắn trùng số dư mod $7$.',
            'Sai: $15$ đảm bảo tới $3$ số cùng số dư.',
          ],
          takeaway: 'Muốn có 2 số hiệu chia hết cho $m$ → lấy $m + 1$ số!',
        },
      },
      {
        id: 'disc-08-q8',
        difficulty: 'hard',
        title: 'Bẫy màu hữu hạn (tìm màu chỉ định)',
        prompt: 'Hộp có **$5$ bi đỏ, $3$ bi xanh, $2$ bi vàng**. Cần lấy ít nhất bao nhiêu viên không nhìn để **chắc chắn có $1$ bi vàng**?',
        hint: 'Kịch bản xui nhất là bốc sạch hết đỏ và xanh trước!',
        solutionMarkdown: '**Đáp án đúng:** $5 + 3 + 1 = 9$ viên.',
        mcqExercise: {
          options: ['$3$', '$4$', '$6$', '$9$'],
          correctIndex: 3,
          optionExplanations: [
            'Sai: có thể ra toàn bi xanh.',
            'Sai: có thể ra toàn bi đỏ.',
            'Sai: vẫn có thể ra $5$ đỏ $+ 1$ xanh.',
            'Đúng: lấy hết $5 + 3 = 8$ viên khác màu, viên thứ $9$ bắt buộc là vàng.',
          ],
          takeaway: 'Với bài tìm đúng 1 màu chỉ định, lấy hết các màu khác rồi `+1`!',
        },
      },
    ],
  },

  'disc-11-prob-total-bayes': {
    theoryExtraMarkdown: `### 4. Bẫy số 1 phòng thi: Phân biệt **Xung khắc** vs **Độc lập**
- **Xung khắc (Mutually Exclusive):** $A \\cap B = \\emptyset \\implies P(A \\cap B) = 0$ và $P(A \\cup B) = P(A) + P(B)$. *(Hai biến cố KHÔNG thể xảy ra cùng lúc!)*
- **Độc lập (Independent):** $A$ xảy ra không làm đổi xác suất của $B \\implies P(A|B) = P(A)$ và **$P(A \\cap B) = P(A) \\cdot P(B)$**.
- **Quy tắc vàng:** Nếu $P(A) > 0$ và $P(B) > 0$, thì **Xung khắc $\\implies$ KHÔNG ĐỘC LẬP** (vì $P(A\\cap B) = 0 \\neq P(A)P(B)$!).

### 5. Sơ đồ cây cho Xác suất Toàn phần & Định lý Bayes
\`\`\`text
                 ┌─ P(B | A₁)  ──▶ nhánh A₁∩B = P(A₁)·P(B|A₁)
    ┌─ P(A₁) ── A₁
● ──┤            └─ P(B̄ | A₁)
    │            ┌─ P(B | A₂)  ──▶ nhánh A₂∩B = P(A₂)·P(B|A₂)
    └─ P(A₂) ── A₂
                 └─ P(B̄ | A₂)
\`\`\`
- **Toàn phần:** $P(B) = \\text{tổng tất cả nhánh dẫn tới } B = \\sum P(A_i)P(B|A_i)$.
- **Bayes:** $P(A_k | B) = \\dfrac{\\text{nhánh } A_k \\cap B}{\\text{tổng mọi nhánh dẫn tới } B}$.

### 6. Lược đồ Bernoulli / Phân phối Nhị thức (Rất hay hỏi trong Câu 3!)
Thực hiện $n$ phép thử **độc lập**, mỗi lần xác suất thành công là $p$, thất bại là $q = 1 - p$. Xác suất thành công đúng $k$ lần:
$$P(X = k) = C(n, k)\\, p^k\\, (1 - p)^{n - k}$$`,
    mindmapNodes: [
      { label: 'Cộng & Điều kiện', children: ['Tổng quát: P(A∪B)=P(A)+P(B)−P(A∩B)', 'Xung khắc: P(A∩B)=0', 'P(A|B) = P(A∩B) / P(B)'] },
      { label: 'Độc lập vs Xung khắc', children: ['Độc lập: P(A∩B) = P(A)P(B)', 'Hai biến cố >0 xung khắc ⇒ KHÔNG độc lập', 'Độc lập ⇒ P(A|B) = P(A)'] },
      { label: 'Toàn phần & Bayes', children: ['Vẽ cây chia nhánh đầy đủ', 'Toàn phần: cộng các nhánh B', 'Bayes: nhánh cần / tổng nhánh B'] },
      { label: 'Bernoulli B(n, p)', children: ['n phép thử độc lập', 'C(n,k) · p^k · (1−p)^(n−k)', 'Chú ý "ít nhất 1" = 1 − P(0)'] },
    ],
    extraWorkedExamples: [
      {
        title: 'Ví dụ 3: Bẫy dương tính giả (Bayes) — vì sao P(Bệnh | +) vẫn nhỏ!',
        scenario: 'Một căn bệnh hiếm gặp có $P(D) = 0{,}01$ (1%). Test có độ nhạy $P(+|D) = 0{,}9$ và tỷ lệ dương tính giả $P(+|\\bar{D}) = 0{,}09$. Tính $P(D|+)$.',
        code: `1) Xác suất toàn phần để nhận kết quả Dương tính (+):
   P(+) = P(D)·P(+|D) + P(D̄)·P(+|D̄)
        = 0.01 × 0.9 + 0.99 × 0.09
        = 0.009 + 0.0891 = 0.0981.

2) Áp dụng định lý Bayes:
   P(D | +) = 0.009 / 0.0981 ≈ 0.0917  (chỉ ~9,17%!).`,
        output: 'P(+) = 0,0981  |  P(D | +) ≈ 9,17%.',
        explanation:
          'Đây là trực giác cực quan trọng của Bayes: vì người KHÔNG mắc bệnh chiếm tới 99%, lượng dương tính giả (`0,0891`) lấn át dương tính thật (`0,009`)!',
      },
    ],
    extraExercises: [
      {
        id: 'disc-11-q5',
        difficulty: 'easy',
        title: 'Xác suất hợp hai biến cố độc lập',
        prompt: 'Cho hai biến cố **độc lập** $A, B$ có $P(A) = 0{,}4$ và $P(B) = 0{,}5$. Tính $P(A \\cup B)$.',
        hint: 'Độc lập nên $P(A \\cap B) = P(A)\\cdot P(B) = 0{,}2$.',
        solutionMarkdown: '**Đáp án đúng:** $0{,}4 + 0{,}5 - 0{,}2 = 0{,}7$.',
        mcqExercise: {
          options: ['$0{,}9$', '$0{,}2$', '$0{,}7$', '$0{,}6$'],
          correctIndex: 2,
          optionExplanations: [
            'Sai: quên trừ phần giao $P(A \\cap B)$.',
            'Sai: $0{,}2$ là xác suất giao $P(A \\cap B)$.',
            'Đúng: $0{,}4 + 0{,}5 - 0{,}2 = 0{,}7$.',
            'Sai: tính sai giao.',
          ],
          takeaway: 'Luôn kiểm tra độc lập vs xung khắc trước khi tính $P(A \\cup B)$!',
        },
      },
      {
        id: 'disc-11-q6',
        difficulty: 'medium',
        title: 'Phân biệt Xung khắc và Độc lập',
        prompt: 'Biết $P(A) = 0{,}3 > 0$, $P(B) = 0{,}4 > 0$ và $A, B$ **xung khắc**. Khẳng định nào đúng?',
        hint: 'Xung khắc nghĩa là $P(A \\cap B) = 0$, so sánh với $P(A)P(B) = 0{,}12$.',
        solutionMarkdown: '**Đáp án đúng:** $A$ và $B$ KHÔNG độc lập, và $P(A \\cup B) = 0{,}7$.',
        mcqExercise: {
          options: [
            '$A, B$ không độc lập và $P(A \\cup B) = 0{,}7$',
            '$A, B$ vừa xung khắc vừa độc lập',
            '$P(A \\cap B) = 0{,}12$',
            '$P(A \\cup B) = 0{,}58$',
          ],
          correctIndex: 0,
          optionExplanations: [
            'Đúng: $0 \\neq 0{,}12$ nên không độc lập; $P(A\\cup B)=0{,}3+0{,}4=0{,}7$.',
            'Sai: hai biến cố dương xung khắc không thể độc lập.',
            'Sai: xung khắc nên $P(A \\cap B) = 0$.',
            'Sai: $0{,}58$ là nếu chúng độc lập.',
          ],
          takeaway: 'Xung khắc $\\neq$ Độc lập (thường trái ngược nhau khi $P > 0$)!',
        },
      },
      {
        id: 'disc-11-q7',
        difficulty: 'medium',
        title: 'Phân phối Nhị thức Bernoulli',
        prompt: 'Tung $3$ lần đồng xu cân đối ($p = 1/2$). Xác suất thu được **đúng $2$ mặt ngửa** là:',
        hint: 'Dùng $C(3, 2) \\cdot (1/2)^3$.',
        solutionMarkdown: '**Đáp án đúng:** $\\frac{3}{8}$.',
        mcqExercise: {
          options: ['$\\frac{1}{8}$', '$\\frac{3}{8}$', '$\\frac{1}{2}$', '$\\frac{2}{3}$'],
          correctIndex: 1,
          optionExplanations: [
            'Sai: thiếu hệ số $C(3, 2) = 3$.',
            'Đúng: $3/8$ (`NNS, NSN, SNN`).',
            'Sai: $1/2$ là có ít nhất 2 mặt ngửa (`4/8`).',
            'Sai: không dựa vào không gian mẫu $2^3 = 8$.',
          ],
          takeaway: 'Đừng quên nhân tổ hợp $C(n, k)$ trong công thức Bernoulli!',
        },
      },
      {
        id: 'disc-11-q8',
        difficulty: 'hard',
        title: 'Áp dụng Bayes thực chiến',
        prompt: 'Với $P(D)=0{,}01$, $P(+|D)=0{,}9$, $P(+|\\bar{D})=0{,}09$, xác suất hậu nghiệm $P(D|+)$ xấp xỉ:',
        hint: 'Tính $P(+) = 0{,}009 + 0{,}0891 = 0{,}0981$ rồi chia $0{,}009 / 0{,}0981$.',
        solutionMarkdown: '**Đáp án đúng:** Khoảng $9{,}2\\%$ ($0{,}0917$).',
        mcqExercise: {
          options: ['Khoảng $90\\%$', 'Khoảng $50\\%$', 'Khoảng $1\\%$', 'Khoảng $9{,}2\\%$'],
          correctIndex: 3,
          optionExplanations: [
            'Sai: nhầm lẫn kinh điển $P(D|+)$ với độ nhạy $P(+|D)$.',
            'Sai: chưa tính tỷ lệ nền $P(D) = 1\\%$.',
            'Sai: đó là xác suất tiên nghiệm trước khi xét nghiệm.',
            'Đúng: $0{,}009 / 0{,}0981 \\approx 9{,}17\\%$.',
          ],
          takeaway: 'Cảnh giác bẫy đánh tráo $P(D|+) \\neq P(+|D)$!',
        },
      },
    ],
  },

  'disc-12-random-var-expectation': {
    theoryExtraMarkdown: `### 4. Tính chất tuyến tính siêu hữu ích của Kỳ vọng & Phương sai
Với mọi hằng số $a, b \\in \\mathbb{R}$:
- **Kỳ vọng:** **$E(aX + b) = a\\,E(X) + b$** *(cộng $b$ làm dịch chuyển trung bình lên $b$)*.
- **Phương sai:** **$V(aX + b) = a^2\\,V(X)$** *(CHÚ Ý: hằng số $b$ biến mất — cộng thêm hằng số không làm tăng độ phân tán; nhân $a$ thì phương sai nhân **$a^2$**, còn độ lệch chuẩn nhân **$|a|$**!)*.
- **Hằng số $c$:** $E(c) = c$, **$V(c) = 0$**.

### 5. Hàm phân phối tích lũy (CDF) & Công thức nhanh Nhị thức
- **CDF:** $F(x) = P(X \\le x)$ luôn không giảm, chạy từ $0$ đến $1$, dùng để tính nhanh $P(a < X \\le b) = F(b) - F(a)$.
- **Nhị thức $X \\sim B(n, p)$:** không cần lập bảng phân phối dài — thuộc ngay:
  - **$E(X) = n\\,p$**
  - **$V(X) = n\\,p\\,(1 - p)$**
  - **$\\sigma(X) = \\sqrt{n\\,p\\,(1 - p)}$**

### 6. Bẫy kiểm tra bảng phân phối trước khi bấm Casio
1. **Tổng xác suất $\\sum p_i$ bắt buộc bằng đúng $1$** (nhiều đề giấu 1 ô là $m$ để bạn tìm $m$ trước!).
2. Mọi $p_i \\ge 0$ (nếu giải ra xác suất âm thì loại).
3. Nhớ công thức tính nhanh phương sai: **$V(X) = E(X^2) - [E(X)]^2 \\ge 0$** (nếu ra số âm là chắc chắn bấm sai!).`,
    mindmapNodes: [
      { label: 'Bảng phân phối PMF', children: ['Điều kiện: pᵢ ≥ 0, ∑pᵢ = 1', 'Tìm tham số ẩn trước', 'CDF: F(x) = P(X ≤ x)'] },
      { label: 'Kỳ vọng · Phương sai', children: ['E(X) = ∑ xᵢ·pᵢ', 'V(X) = E(X²) − [E(X)]²', 'σ(X) = √V(X) ≥ 0'] },
      { label: 'Biến đổi tuyến tính', children: ['E(aX+b) = a·E(X) + b', 'V(aX+b) = a²·V(X)', 'Hằng số c: V(c) = 0'] },
      { label: 'Nhị thức B(n, p)', children: ['E(X) = np', 'V(X) = np(1−p)', 'Ứng dụng lời/lỗ kỳ vọng'] },
    ],
    extraWorkedExamples: [
      {
        title: 'Ví dụ 3: Tính E(X), V(X), σ(X) và biến đổi tuyến tính Y = 3X − 2',
        scenario: 'Biến ngẫu nhiên $X$ có bảng phân phối: $X \\in \\{0, 1, 2\\}$ với $P = \\{0{,}2;\\; 0{,}5;\\; 0{,}3\\}$.',
        code: `Kiểm tra tổng xác suất: 0.2 + 0.5 + 0.3 = 1.0 (hợp lệ!).
1) E(X)  = 0(0.2) + 1(0.5) + 2(0.3) = 1.1.
2) E(X²) = 0²(0.2) + 1²(0.5) + 2²(0.3) = 0.5 + 1.2 = 1.7.
3) V(X)  = E(X²) - [E(X)]² = 1.7 - 1.1² = 1.7 - 1.21 = 0.49.
4) σ(X)  = √0.49 = 0.7.

Với Y = 3X - 2:
   E(Y) = 3·E(X) - 2 = 3(1.1) - 2 = 1.3.
   V(Y) = 3²·V(X)    = 9(0.49)    = 4.41   (hằng số -2 biến mất!).`,
        output: 'E(X)=1,1 | V(X)=0,49 | σ(X)=0,7 | E(Y)=1,3 | V(Y)=4,41.',
        explanation:
          'Luôn kiểm tra `V(X) >= 0` sau khi trừ `[E(X)]^2` — và tuyệt đối nhớ `V(aX+b)` bình phương `a` thành `a^2`!',
      },
    ],
    extraExercises: [
      {
        id: 'disc-12-q5',
        difficulty: 'medium',
        title: 'Kỳ vọng của biến đổi tuyến tính',
        prompt: 'Cho $E(X) = 1{,}1$ và $V(X) = 0{,}49$. Giá trị của $E(3X - 2)$ bằng:',
        hint: 'Dùng tính chất $E(aX + b) = a E(X) + b$.',
        solutionMarkdown: '**Đáp án đúng:** $3(1{,}1) - 2 = 1{,}3$.',
        mcqExercise: {
          options: ['$3{,}3$', '$1{,}3$', '$2{,}3$', '$4{,}41$'],
          correctIndex: 1,
          optionExplanations: [
            'Sai: quên trừ $2$.',
            'Đúng: $3 \\times 1{,}1 - 2 = 1{,}3$.',
            'Sai: tính nhầm phép nhân.',
            'Sai: $4{,}41$ là giá trị của phương sai $V(3X - 2)$.',
          ],
          takeaway: '$E$ giữ nguyên cả phép nhân $a$ lẫn phép cộng $b$.',
        },
      },
      {
        id: 'disc-12-q6',
        difficulty: 'hard',
        title: 'Phương sai của biến đổi tuyến tính',
        prompt: 'Cũng với $V(X) = 0{,}49$, giá trị của **$V(3X - 2)$** bằng:',
        hint: 'Nhớ $V(aX + b) = a^2 V(X)$ — hằng số $-2$ biến mất!',
        solutionMarkdown: '**Đáp án đúng:** $9 \\times 0{,}49 = 4{,}41$.',
        mcqExercise: {
          options: ['$1{,}47$', '$-0{,}53$', '$4{,}41$', '$2{,}41$'],
          correctIndex: 2,
          optionExplanations: [
            'Sai: quên bình phương hệ số $3$ thành $9$.',
            'Sai: phương sai KHÔNG BAO GIỜ âm!',
            'Đúng: $V(3X - 2) = 3^2 \\cdot V(X) = 9 \\cdot 0{,}49 = 4{,}41$.',
            'Sai: cộng/trừ nhầm hằng số $-2$ vào phương sai.',
          ],
          takeaway: 'Cộng/trừ hằng số $b$ không làm đổi độ phân tán $V$.',
        },
      },
      {
        id: 'disc-12-q7',
        difficulty: 'easy',
        title: 'Kỳ vọng & Phương sai Nhị thức',
        prompt: 'Cho biến ngẫu nhiên $X \\sim B(10,\\; 0{,}4)$. Cặp giá trị $(E(X),\\; V(X))$ là:',
        hint: '$E(X) = np$, $V(X) = np(1 - p)$.',
        solutionMarkdown: '**Đáp án đúng:** $(4;\\; 2{,}4)$.',
        mcqExercise: {
          options: ['$(4;\\; 2{,}4)$', '$(4;\\; 4)$', '$(6;\\; 2{,}4)$', '$(2{,}4;\\; 4)$'],
          correctIndex: 0,
          optionExplanations: [
            'Đúng: $10\\times 0{,}4 = 4$ và $4\\times 0{,}6 = 2{,}4$.',
            'Sai: quên nhân $(1-p) = 0{,}6$.',
            'Sai: nhầm $p = 0{,}6$.',
            'Sai: đảo vị trí $E$ và $V$.',
          ],
          takeaway: 'Với $B(n, p)$: luôn có $V(X) < E(X)$ (khi $p > 0$).',
        },
      },
      {
        id: 'disc-12-q8',
        difficulty: 'easy',
        title: 'Phương sai của biến hằng số',
        prompt: 'Nếu biến ngẫu nhiên $X$ luôn nhận giá trị không đổi $X = 5$ với xác suất $1$, thì $V(X)$ bằng:',
        hint: 'Phương sai đo mức độ dao động quanh trung bình.',
        solutionMarkdown: '**Đáp án đúng:** $0$.',
        mcqExercise: {
          options: ['$5$', '$25$', '$1$', '$0$'],
          correctIndex: 3,
          optionExplanations: [
            'Sai: $5$ là kỳ vọng $E(X)$.',
            'Sai: $25 = E(X^2)$.',
            'Sai: không có sự phân tán nào.',
            'Đúng: hằng số không bao giờ lệch khỏi chính nó nên $V(5) = 0$.',
          ],
          takeaway: '$V(c) = 0$ với mọi hằng số $c$.',
        },
      },
    ],
  },

  'disc-09-graph-basics-representations': {
    theoryExtraMarkdown: `### 4. Các họ đồ thị đặc biệt hay gặp trong đề & C++
- **Đồ thị đầy đủ $K_n$:** mọi cặp đỉnh phân biệt đều nối nhau; bậc mỗi đỉnh $= n - 1$; số cạnh **$|E| = \\dfrac{n(n-1)}{2}$**.
- **Đồ thị vòng $C_n$ ($n \\ge 3$):** $n$ đỉnh, $n$ cạnh, mọi đỉnh đều bậc $2$.
- **Đồ thị hai phía đầy đủ $K_{m,n}$:** chia 2 nhóm không có cạnh nội bộ; mọi cặp giữa 2 nhóm đều nối nhau; số cạnh **$|E| = m \\cdot n$**.
- **Cây (Tree):** đồ thị vô hướng liên thông không chu trình $\\iff$ $|E| = |V| - 1$!

### 5. Bổ đề Bắt tay & Hệ quả bắt buộc nhớ
$$\\sum_{v \\in V} \\deg(v) = 2|E|$$
- Vì tổng bậc luôn chẵn, **số đỉnh bậc lẻ trong MỌI đồ thị vô hướng luôn là SỐ CHẴN** ($0, 2, 4, \\dots$).
- Với đồ thị **có hướng**: **$\\sum \\deg^+(v) = \\sum \\deg^-(v) = |E|$**.

### 6. Chọn cấu trúc lưu đồ thị trong lập trình (C++ CS101)
| Tiêu chí | Ma trận kề $A[n][n]$ | Danh sách kề \`vector<vector<int>>\` |
| :--- | :--- | :--- |
| Bộ nhớ | $O(V^2)$ (tốn với đồ thị thưa!) | **$O(V + E)$** (chuẩn thi ICPC/CS101) |
| Kiểm tra $(u,v)$ có cạnh | **$O(1)$** | $O(\\deg(u))$ |
| Duyệt mọi hàng xóm của $u$ | $O(V)$ | **$O(\\deg(u))$** |`,
    mindmapNodes: [
      { label: 'Phân loại đồ thị', children: ['Vô hướng vs Có hướng', 'Đầy đủ Kₙ: n(n−1)/2 cạnh', 'Hai phía Kₘ,ₙ: m·n cạnh'] },
      { label: 'Bậc & Bổ đề Bắt tay', children: ['∑ deg(v) = 2|E|', 'Số đỉnh bậc lẻ luôn CHẴN', 'Có hướng: ∑in = ∑out = |E|'] },
      { label: 'Biểu diễn lưu trữ', children: ['Ma trận kề: O(V²), tra O(1)', 'Danh sách kề: O(V+E), duyệt nhanh', 'Đồ thị vô hướng đối xứng'] },
      { label: 'Liên thông & Cây', children: ['Cây: liên thông, |E| = |V|−1', 'Đỉnh khớp: bỏ ra tách TP', 'Cầu: bỏ cạnh tách TP'] },
    ],
    extraWorkedExamples: [
      {
        title: 'Ví dụ 3: Dùng Bổ đề bắt tay kiểm tra dãy bậc có tồn tại đồ thị không',
        scenario: 'Kiểm tra hai dãy bậc: (a) `{3, 3, 2, 2, 2}` và (b) `{4, 3, 2, 2, 2}`. Nếu tồn tại, tính số cạnh.',
        code: `(a) Tổng bậc = 3 + 3 + 2 + 2 + 2 = 12 (CHẴN, có 2 đỉnh bậc lẻ).
    => Số cạnh |E| = 12 / 2 = 6 cạnh (hợp lệ!).

(b) Tổng bậc = 4 + 3 + 2 + 2 + 2 = 13 (LẺ, chỉ có 1 đỉnh bậc lẻ!).
    => KHÔNG THỂ tồn tại đồ thị vô hướng nào có dãy bậc này!`,
        output: '(a) Có thể, |E| = 6  |  (b) Không tồn tại.',
        explanation:
          'Luôn kiểm tra chẵn/lẻ của tổng bậc đầu tiên — mẹo cực nhanh khi làm bài tự luận vẽ đồ thị!',
      },
    ],
    extraExercises: [
      {
        id: 'disc-09-q5',
        difficulty: 'easy',
        title: 'Tính số cạnh từ Bổ đề bắt tay',
        prompt: 'Một đồ thị vô hướng có dãy bậc các đỉnh là `3, 3, 2, 2, 2`. Đồ thị này có bao nhiêu cạnh?',
        hint: 'Tổng tất cả các bậc chia cho $2$.',
        solutionMarkdown: '**Đáp án đúng:** $(3+3+2+2+2)/2 = 6$ cạnh.',
        mcqExercise: {
          options: ['$5$', '$6$', '$12$', '$7$'],
          correctIndex: 1,
          optionExplanations: [
            'Sai: $5$ là số đỉnh $|V|$.',
            'Đúng: $12 / 2 = 6$ cạnh.',
            'Sai: quên chia $2$ (mỗi cạnh tính 2 đầu).',
            'Sai: cộng sai tổng bậc.',
          ],
          takeaway: '$|E| = \\frac{1}{2} \\sum \\deg(v)$.',
        },
      },
      {
        id: 'disc-09-q6',
        difficulty: 'easy',
        title: 'Số cạnh đồ thị đầy đủ K₅',
        prompt: 'Đồ thị đầy đủ **$K_5$** ($5$ đỉnh, đôi một nối nhau) có bao nhiêu cạnh?',
        hint: 'Dùng $C(5, 2) = 5 \\cdot 4 / 2$.',
        solutionMarkdown: '**Đáp án đúng:** $10$ cạnh.',
        mcqExercise: {
          options: ['$10$', '$20$', '$5$', '$15$'],
          correctIndex: 0,
          optionExplanations: [
            'Đúng: $C(5, 2) = 10$.',
            'Sai: quên chia $2$ ($20$ là có hướng đầy đủ).',
            'Sai: $5$ là số cạnh vòng $C_5$.',
            'Sai: $15$ là của $K_6$.',
          ],
          takeaway: 'Số cạnh $K_n = \\frac{n(n-1)}{2}$.',
        },
      },
      {
        id: 'disc-09-q7',
        difficulty: 'medium',
        title: 'Số cạnh đồ thị hai phía đầy đủ',
        prompt: 'Đồ thị hai phía đầy đủ **$K_{3,4}$** có bao nhiêu cạnh?',
        hint: 'Mỗi đỉnh trong 3 đỉnh bên trái nối với đủ 4 đỉnh bên phải.',
        solutionMarkdown: '**Đáp án đúng:** $3 \\cdot 4 = 12$ cạnh.',
        mcqExercise: {
          options: ['$7$', '$6$', '$12$', '$21$'],
          correctIndex: 2,
          optionExplanations: [
            'Sai: $7 = 3 + 4$ là số đỉnh.',
            'Sai: chia đôi thừa.',
            'Đúng: $3 \\times 4 = 12$ cạnh.',
            'Sai: $21$ là đồ thị đầy đủ $K_7$ (có cả cạnh nội bộ).',
          ],
          takeaway: 'Số cạnh $K_{m,n} = m \\cdot n$.',
        },
      },
      {
        id: 'disc-09-q8',
        difficulty: 'medium',
        title: 'Lựa chọn bộ nhớ lưu đồ thị thưa',
        prompt: 'Khi lập trình đồ thị có $V = 10^5$ đỉnh và $E = 2 \\cdot 10^5$ cạnh, cấu trúc nào tiết kiệm bộ nhớ nhất?',
        hint: 'Ma trận kề $10^5 \\times 10^5$ tốn ~10 GB RAM (chắc chắn MLE!).',
        solutionMarkdown: '**Đáp án đúng:** Danh sách kề ($O(V + E)$).',
        mcqExercise: {
          options: [
            'Ma trận kề ($O(V^2)$)',
            'Ma trận liên thuộc ($O(V \\cdot E)$)',
            'Mảng 2 chiều lưu trọng số toàn bộ cặp đỉnh',
            'Danh sách kề ($O(V + E)$)',
          ],
          correctIndex: 3,
          optionExplanations: [
            'Sai: $10^{10}$ ô nhớ gây tràn RAM (MLE).',
            'Sai: $2 \\cdot 10^{10}$ ô nhớ còn nặng hơn.',
            'Sai: cũng là $O(V^2)$.',
            'Đúng: chỉ tốn vài MB, duyệt cạnh siêu nhanh.',
          ],
          takeaway: 'Đồ thị thưa lớn → luôn dùng Danh sách kề!',
        },
      },
    ],
  },

  'disc-10-dfs-bfs-euler-hamilton-dijkstra': {
    theoryExtraMarkdown: `### 4. Cây khung nhỏ nhất (MST — Mở rộng thực chiến C++ & LTDT)
Với đồ thị vô hướng liên thông có trọng số ($V$ đỉnh), **cây khung nhỏ nhất** nối thông mọi đỉnh với tổng trọng số nhỏ nhất và luôn có **đúng $V - 1$ cạnh**:
- **Kruskal:** sắp xếp mọi cạnh tăng dần trọng số $\\to$ lần lượt chọn cạnh **không tạo chu trình** (kiểm tra bằng DSU / Union-Find) cho tới khi đủ $V - 1$ cạnh.
- **Prim:** bắt đầu từ 1 đỉnh, mỗi bước chọn cạnh **nhẹ nhất nối từ tập đã thăm ra tập chưa thăm**.

### 5. Tô màu đồ thị & Số sắc tố $\\chi(G)$ (Tham khảo mở rộng)
Số màu tối thiểu tô các đỉnh sao cho hai đỉnh kề nhau không cùng màu:
- Đồ thị **hai phía** (không chứa chu trình lẻ): **$\\chi(G) = 2$**!
- Chu trình **chẵn** $C_{2k}$: $\\chi = 2$. Chu trình **lẻ** $C_{2k+1}$: **$\\chi = 3$**.
- Đồ thị đầy đủ $K_n$: **$\\chi(K_n) = n$**.

### 6. Bẫy kiểm tra kết quả khi đi thi K26
- **BFS/DFS:** ghi đủ $|V|$ đỉnh, không lặp đỉnh nào, luôn theo quy ước chọn đỉnh kề **chỉ số nhỏ hơn** nếu đề không nói khác.
- **Đường đi Euler:** đếm đủ **$|E| + 1$ đỉnh** (= đủ $|E|$ cạnh!) và xác nhận điểm đầu/điểm cuối đúng là **2 đỉnh bậc lẻ**.`,
    mindmapNodes: [
      { label: 'Duyệt DFS & BFS', children: ['DFS: đi sâu, Stack/đệ quy', 'BFS: loang tầng, Queue', 'Đánh dấu ngay khi push BFS'] },
      { label: 'Euler & Nửa Euler', children: ['0 đỉnh lẻ ⇒ Chu trình Euler', '2 đỉnh lẻ ⇒ Đường đi Euler', 'Đếm đủ |E| cạnh không lặp'] },
      { label: 'Hamilton & Dijkstra', children: ['Hamilton: qua mọi ĐỈNH 1 lần', 'Đồ thị nơ: Euler có, CT Ham không', 'Dijkstra chỉ dùng khi w ≥ 0'] },
      { label: 'MST & Tô màu', children: ['MST có đúng V − 1 cạnh', 'Kruskal + DSU / Prim', 'Chu trình lẻ: 3 màu; hai phía: 2'] },
    ],
    extraWorkedExamples: [
      {
        title: 'Ví dụ 3: Bảng truy vết nhanh Dijkstra từ đỉnh A (chi phí không âm)',
        scenario: 'Xét đồ thị có cạnh: $AB=1, AC=4, BC=2, BD=5, CD=1$. Lập bảng cập nhật `dist[]` từ $A$.',
        code: `Khởi tạo: dist[A]=0, dist[B]=∞, dist[C]=∞, dist[D]=∞.
- Bước 1: Chốt A (0) -> cập nhật B=1 (từ A), C=4 (từ A).
- Bước 2: Chốt B (1) -> từ B qua C: 1+2=3 < 4 => cập nhật C=3 (từ B)!
                       từ B qua D: 1+5=6     => cập nhật D=6 (từ B).
- Bước 3: Chốt C (3) -> từ C qua D: 3+1=4 < 6 => cập nhật D=4 (từ C)!
- Bước 4: Chốt D (4) -> hoàn tất.

Kết quả: đường ngắn nhất A → D là A → B → C → D, tổng chi phí = 4.`,
        output: 'dist = {A:0, B:1, C:3, D:4} | A→B→C→D (chi phí 4).',
        explanation:
          'Dùng bảng `dist[]` từng bước giúp thấy rõ khi nào cạnh rẻ hơn qua đỉnh trung gian (như `A→B→C→D = 4 < A→B→D = 6`)!',
      },
    ],
    extraExercises: [
      {
        id: 'disc-10-q5',
        difficulty: 'easy',
        title: 'Số cạnh cây khung nhỏ nhất (MST)',
        prompt: 'Một đồ thị vô hướng liên thông có $6$ đỉnh và $11$ cạnh. Cây khung nhỏ nhất (MST) của nó có đúng bao nhiêu cạnh?',
        hint: 'Mọi cây khung trên $V$ đỉnh đều có cùng một số cạnh.',
        solutionMarkdown: '**Đáp án đúng:** $V - 1 = 6 - 1 = 5$ cạnh.',
        mcqExercise: {
          options: ['$5$', '$6$', '$10$', '$11$'],
          correctIndex: 0,
          optionExplanations: [
            'Đúng: $6 - 1 = 5$ cạnh (thêm cạnh thứ 6 sẽ tạo chu trình).',
            'Sai: $6$ cạnh sẽ chứa chu trình, không còn là cây.',
            'Sai: $10$ quá lớn.',
            'Sai: giữ nguyên cả đồ thị gốc.',
          ],
          takeaway: 'Cây khung trên $V$ đỉnh luôn có đúng $V - 1$ cạnh!',
        },
      },
      {
        id: 'disc-10-q6',
        difficulty: 'easy',
        title: 'Điểm đầu–cuối đường đi Euler',
        prompt: 'Đồ thị liên thông có đúng $2$ đỉnh bậc lẻ là **$2$ và $4$**. Mọi đường đi Euler đều phải thỏa điều gì?',
        hint: 'Các đỉnh bậc chẵn luôn "vào 1 lần ra 1 lần".',
        solutionMarkdown: '**Đáp án đúng:** Bắt đầu tại đỉnh $2$ và kết thúc tại đỉnh $4$ (hoặc ngược lại).',
        mcqExercise: {
          options: [
            'Có thể bắt đầu ở bất kỳ đỉnh bậc chẵn nào',
            'Bắt buộc bắt đầu ở một đỉnh bậc lẻ ($2$ hoặc $4$) và kết thúc ở đỉnh lẻ còn lại',
            'Phải khép thành chu trình về lại đỉnh $2$',
            'Không tồn tại đường đi Euler',
          ],
          correctIndex: 1,
          optionExplanations: [
            'Sai: nếu xuất phát từ đỉnh chẵn sẽ bị kẹt tại đỉnh bậc lẻ.',
            'Đúng: đặc trưng cốt lõi của đồ thị nửa Euler.',
            'Sai: có 2 đỉnh bậc lẻ nên không có chu trình Euler.',
            'Sai: đúng 2 đỉnh bậc lẻ là điều kiện đủ có đường đi Euler.',
          ],
          takeaway: 'Nửa Euler: đi từ **đỉnh lẻ này** tới **đỉnh lẻ kia**!',
        },
      },
      {
        id: 'disc-10-q7',
        difficulty: 'medium',
        title: 'Số sắc tố của chu trình lẻ C₅',
        prompt: 'Cần tối thiểu bao nhiêu màu để tô các đỉnh của chu trình **$C_5$** sao cho hai đỉnh kề khác màu?',
        hint: 'Chu trình lẻ không phải đồ thị hai phía.',
        solutionMarkdown: '**Đáp án đúng:** $3$ màu.',
        mcqExercise: {
          options: ['$2$', '$5$', '$3$', '$4$'],
          correctIndex: 2,
          optionExplanations: [
            'Sai: thử tô xen kẽ 1-2-1-2 sẽ đụng màu ở đỉnh thứ 5!',
            'Sai: $5$ chỉ cần cho $K_5$, còn $C_5$ dư quá nhiều.',
            'Đúng: $\\chi(C_{2k+1}) = 3$.',
            'Sai: $3$ màu đã đủ.',
          ],
          takeaway: 'Chu trình chẵn: 2 màu · Chu trình lẻ: 3 màu.',
        },
      },
      {
        id: 'disc-10-q8',
        difficulty: 'hard',
        title: 'Truy vết khoảng cách Dijkstra',
        prompt: 'Với đồ thị cạnh $AB=1, AC=4, BC=2, BD=5, CD=1$, khoảng cách ngắn nhất từ $A$ đến $D$ bằng:',
        hint: 'Đừng chọn ngay `A → B → D = 6` — thử rẽ qua `C`!',
        solutionMarkdown: '**Đáp án đúng:** $4$ (qua đường $A \\to B \\to C \\to D = 1 + 2 + 1$).',
        mcqExercise: {
          options: ['$6$', '$5$', '$7$', '$4$'],
          correctIndex: 3,
          optionExplanations: [
            'Sai: $A\\to B\\to D = 6$ chưa tối ưu.',
            'Sai: $A\\to C\\to D = 5$ chưa tối ưu.',
            'Sai: cộng sai.',
            'Đúng: $A\\to B\\to C\\to D = 1 + 2 + 1 = 4$.',
          ],
          takeaway: 'Luôn relax đủ qua các đỉnh đã chốt trong Dijkstra!',
        },
      },
    ],
  },
};

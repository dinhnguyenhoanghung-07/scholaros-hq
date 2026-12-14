import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  BarChart3,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  Flag,
  Layers,
  Loader2,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Shuffle,
  Sparkles,
  Target,
  Timer,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  DOMAIN_MAP,
  DOMAINS,
  DomainId,
  Flashcard,
  FlashcardDeck,
  MistakeItem,
  Quiz,
  QuizAttempt,
  QuizQuestion,
  QuizQuestionType,
  SubjectItem,
  TutorContextInfo,
} from '../types';
import { CURRICULUM_LESSONS, CurriculumTrackId } from '../data/curriculumData';
import { createId, formatSecondsTimer, formatShortDateVi, readFileAsBase64 } from '../utils/helpers';
import { getTodayDateStr } from '../utils/sm2';
import { triggerCelebration } from '../utils/celebration';
import {
  clearQuizRuntimeDraft,
  loadQuizRuntimeDraft,
  saveQuizRuntimeDraft,
} from '../utils/sessionPersistence';
import { analyzeMistakeAI, generateQuizFromDeckAI, runAIInbox } from '../services/aiClient';
import { MarkdownRenderer, InlineMathText } from './MarkdownRenderer';

type AnswerValue = number | number[] | string;
type MockExamSubjectId = 'CS101' | 'MATH101' | 'MATH201' | 'WEB202' | 'ENG101' | 'ALL5';

interface MockExamSubjectDef {
  id: MockExamSubjectId;
  shortLabel: string;
  label: string;
  subtitle: string;
  domain: DomainId;
  icon: string;
}

const MOCK_EXAM_SUBJECTS: MockExamSubjectDef[] = [
  {
    id: 'CS101',
    shortLabel: 'CS101 C++',
    label: 'CS101 · Lập trình C++ V2 (Nền tảng → Hash & DP)',
    subtitle: 'Kiểu dữ liệu, vòng lặp, hàm, mảng 1D/2D, chuỗi, STL, unordered_map & Quay lui / Quy hoạch động.',
    domain: 'it',
    icon: '💻',
  },
  {
    id: 'MATH101',
    shortLabel: 'MATH101',
    label: 'MATH101 · Giải tích 1',
    subtitle: 'Giới hạn dạng vô định, L’Hôpital, đạo hàm, Taylor, tích phân đổi biến/từng phần & suy rộng.',
    domain: 'exam',
    icon: '∫',
  },
  {
    id: 'MATH201',
    shortLabel: 'MATH201',
    label: 'MATH201 · Toán rời rạc',
    subtitle: 'Logic mệnh đề, De Morgan, quan hệ, tổ hợp đếm, Dirichlet, đồ thị Euler/Hamilton, cây & BFS/DFS.',
    domain: 'exam',
    icon: '🕸️',
  },
  {
    id: 'WEB202',
    shortLabel: 'WEB202',
    label: 'WEB202 · Phát triển Web hiện đại',
    subtitle: 'Event Loop, Closure, React Hooks, TypeScript, HTTP/REST, CORS, bảo mật Web & PostgreSQL.',
    domain: 'it',
    icon: '🌐',
  },
  {
    id: 'ENG101',
    shortLabel: 'ENG101',
    label: 'ENG101 · Tiếng Anh TOEIC V2 (0 → 800+)',
    subtitle: 'Reduced forms, Skip & Recover Part 3–4, Part 5–6 Ngữ pháp/Collocations & Part 7 Đọc hiểu 75p chuẩn 800+.',
    domain: 'language',
    icon: '🌿',
  },
  {
    id: 'ALL5',
    shortLabel: 'Tổng hợp 5 môn',
    label: 'Tổng hợp 5 môn cuối kỳ',
    subtitle: 'Phân bổ đều câu hỏi từ cả 5 môn CS101, MATH101, MATH201, WEB202 và ENG101.',
    domain: 'exam',
    icon: '🎯',
  },
];

interface BankQuestion extends QuizQuestion {
  subject: Exclude<MockExamSubjectId, 'ALL5'>;
}

function mkBankQ(
  id: string,
  subject: Exclude<MockExamSubjectId, 'ALL5'>,
  question: string,
  options: [string, string, string, string],
  correctIndex: number,
  explanation: string,
  code?: { language: string; snippet: string }
): BankQuestion {
  return {
    id,
    subject,
    type: code ? 'code_output' : 'single',
    question,
    options,
    correctIndex,
    explanation,
    ...(code ? { codeLanguage: code.language, codeSnippet: code.snippet } : {}),
  };
}

const STANDARD_MOCK_BANK: BankQuestion[] = [
  // ==================== CS101: C++ (Bài 1 → Mảng 2D & Chuỗi/STL — 30 câu) ====================
  mkBankQ(
    'mock-cs-01',
    'CS101',
    'Trong C++ (Bài 1), vì sao nên dùng `\'\\n\'` thay vì `endl` khi cần in hàng trăm nghìn dòng kết quả?',
    [
      '`endl` chỉ dùng được với kiểu `int`, không dùng được với `string`',
      '`endl` vừa xuống dòng vừa ép xả bộ đệm (flush buffer) mỗi lần in, gây chậm đáng kể',
      '`\'\\n\'` tự động tối ưu bộ nhớ heap của mảng',
      '`endl` không hoạt động khi bật `ios::sync_with_stdio(false)`',
    ],
    1,
    '`endl` gọi `flush()` sau mỗi lần xuống dòng khiến chi phí I/O tăng vọt; `\'\\n\'` chỉ ghi ký tự xuống dòng nên nhanh hơn nhiều.'
  ),
  mkBankQ(
    'mock-cs-02',
    'CS101',
    'Kết quả in ra của đoạn code C++ sau (về chia nguyên và ép kiểu) là gì?',
    ['2.5 2.5', '2 2.5', '2 2', '2.5 2'],
    1,
    '`5 / 2` là phép chia giữa 2 số nguyên `int` nên cắt phần thập phân còn `2`; `(double)5 / 2` ép tử số sang `double` nên ra `2.5`.',
    { language: 'cpp', snippet: 'int a = 5, b = 2;\ncout << (a / b) << " " << ((double)a / b);' }
  ),
  mkBankQ(
    'mock-cs-03',
    'CS101',
    'Với hai biến `int a = 100000, b = 100000;`, cách tính tích `a * b` nào TRÁNH bị tràn số (integer overflow)?',
    [
      'long long p = a * b;',
      'long long p = 1LL * a * b;',
      'int p = (long long)a * b;',
      'double p = a * b;',
    ],
    1,
    'Nếu viết `long long p = a * b;`, phép nhân `a * b` vẫn thực hiện bằng kiểu `int` trước rồi mới gán sang `long long` nên bị tràn. Nhân `1LL * a * b` nâng kiểu ngay từ đầu.'
  ),
  mkBankQ(
    'mock-cs-04',
    'CS101',
    'Trong C++, đoạn lệnh sau in ra gì (phân biệt tiền tố `++x` và hậu tố `x++`)?',
    ['5 6', '6 6', '5 7', '6 7'],
    2,
    '`x++` trả về giá trị cũ (`5`) rồi mới tăng `x` lên `6`; tiếp theo `++x` tăng `x` lên `7` rồi mới in `7`.',
    { language: 'cpp', snippet: 'int x = 5;\ncout << x++ << " ";\ncout << ++x;' }
  ),
  mkBankQ(
    'mock-cs-05',
    'CS101',
    'Phép chia lấy dư `(-7) % 3` trong chuẩn C++11/C++17 cho kết quả bằng bao nhiêu?',
    ['2', '-1', '1', '-2'],
    1,
    'Trong C++ hiện đại, dấu của kết quả `a % b` lấy theo số bị chia `a`: `(-7) = (-2)*3 + (-1)` nên `(-7) % 3 == -1`.'
  ),
  mkBankQ(
    'mock-cs-06',
    'CS101',
    'Nhờ cơ chế đánh giá ngắn mạch (short-circuit evaluation), biểu thức `if (n != 0 && 100 / n > 5)` có ưu điểm gì khi `n == 0`?',
    [
      'Vẫn tính `100 / n` trước nên gây lỗi chia cho 0',
      'Dừng ngay sau khi `n != 0` sai (false), không thực thi `100 / n` nên tránh lỗi Runtime Error',
      'Tự động gán `n = 1` để tiếp tục phép chia',
      'Trả về `true` mặc định',
    ],
    1,
    'Toán tử `&&` dừng đánh giá ngay khi vế trái sai (`false`), giúp bảo vệ phép chia `100 / n` hoặc kiểm tra chỉ số mảng hợp lệ trước khi truy cập.'
  ),
  mkBankQ(
    'mock-cs-07',
    'CS101',
    'Đoạn code `switch-case` thiếu từ khóa `break` dưới đây sẽ in ra chuỗi nào?',
    ['B', 'BC', 'BCD', 'ABCD'],
    2,
    'Khi `k = 2`, chương trình nhảy vào `case 2`, in `B`, rồi trôi thẳng (fall-through) qua `case 3` và `default` do thiếu `break`, tạo ra `BCD`.',
    { language: 'cpp', snippet: 'int k = 2;\nswitch (k) {\n  case 1: cout << "A";\n  case 2: cout << "B";\n  case 3: cout << "C";\n  default: cout << "D";\n}' }
  ),
  mkBankQ(
    'mock-cs-08',
    'CS101',
    'Điều kiện chuẩn xác để kiểm tra năm `y` là năm nhuận theo dương lịch trong C++ là gì?',
    [
      'y % 4 == 0',
      '(y % 4 == 0 && y % 100 != 0) || (y % 400 == 0)',
      '(y % 4 == 0 || y % 100 != 0) && (y % 400 == 0)',
      'y % 4 == 0 && y % 400 == 0',
    ],
    1,
    'Năm nhuận là năm chia hết cho 400, hoặc chia hết cho 4 nhưng không chia hết cho 100.'
  ),
  mkBankQ(
    'mock-cs-09',
    'CS101',
    'Trong C++, vì sao viết `if (a == 0.3)` với `double a = 0.1 + 0.2;` thường trả về `false`?',
    [
      'Vì toán tử `==` không hỗ trợ kiểu `double`',
      'Vì số thực dấu phẩy động IEEE 754 có sai số làm tròn nhị phân nhỏ, cần so sánh `fabs(a - 0.3) < 1e-9`',
      'Vì `0.1 + 0.2` tự động ép thành kiểu `int` bằng `0`',
      'Vì C++ yêu cầu dùng `===` cho số thực',
    ],
    1,
    'Các số như `0.1`, `0.2` không biểu diễn chính xác hữu hạn trong hệ nhị phân, nên luôn so sánh bằng ngưỡng epsilon `fabs(a - b) < 1e-9`.'
  ),
  mkBankQ(
    'mock-cs-10',
    'CS101',
    'Sự khác biệt cốt lõi giữa vòng lặp `while` và `do-while` là gì?',
    [
      '`do-while` không thể dùng `break`',
      '`do-while` luôn thực thi thân vòng lặp ít nhất 1 lần rồi mới kiểm tra điều kiện',
      '`while` nhanh hơn `do-while` 2 lần',
      '`do-while` chỉ dùng để duyệt mảng',
    ],
    1,
    '`while` kiểm tra điều kiện trước khi vào thân; `do-while` chạy thân vòng lặp trước rồi mới kiểm tra điều kiện ở cuối.'
  ),
  mkBankQ(
    'mock-cs-11',
    'CS101',
    'Đoạn vòng lặp sau in ra kết quả nào?',
    ['1 2 3 4 5', '1 2 4', '1 2 3 4', '1 2 4 5'],
    1,
    'Khi `i == 3`, `continue` bỏ qua lệnh `cout`; khi `i == 5`, `break` thoát hẳn vòng lặp. Do đó chỉ in `1 2 4`.',
    { language: 'cpp', snippet: 'for (int i = 1; i <= 6; ++i) {\n  if (i == 3) continue;\n  if (i == 5) break;\n  cout << i << " ";\n}' }
  ),
  mkBankQ(
    'mock-cs-12',
    'CS101',
    'Khi kiểm tra số nguyên tố `n` ($n \\ge 2$) bằng vòng lặp `for (long long i = 2; i * i <= n; ++i)`, độ phức tạp thời gian là bao nhiêu?',
    ['$O(1)$', '$O(\\log n)$', '$O(\\sqrt{n})$', '$O(n)$'],
    2,
    'Nếu `n` có ước thực sự lớn hơn $\\sqrt{n}$ thì chắc chắn có ước tương ứng nhỏ hơn hoặc bằng $\\sqrt{n}$, nên chỉ cần duyệt tới $\\sqrt{n}$ -> $O(\\sqrt{n})$.'
  ),
  mkBankQ(
    'mock-cs-13',
    'CS101',
    'Thuật toán Euclid tìm ước chung lớn nhất `gcd(a, b)` có độ phức tạp thời gian theo $m = \\min(a, b)$ là bao nhiêu?',
    ['$O(m)$', '$O(\\sqrt{m})$', '$O(\\log m)$', '$O(m \\log m)$'],
    2,
    'Mỗi 2 bước phép chia dư `a % b` làm giảm đối số đi ít nhất một nửa, nên thuật toán Euclid chạy trong $O(\\log(\\min(a, b)))$.'
  ),
  mkBankQ(
    'mock-cs-14',
    'CS101',
    'Đoạn code C++ về hàm truyền tham trị và tham chiếu (`&`) dưới đây in ra kết quả nào?',
    ['5 10', '6 10', '5 20', '6 20'],
    2,
    '`a` truyền tham trị nên thay đổi bên trong hàm không ảnh hưởng `x` (vẫn là `5`); `b` truyền tham chiếu `&` nên `y` bị nhân đôi thành `20`.',
    { language: 'cpp', snippet: 'void update(int a, int &b) {\n  a += 1;\n  b *= 2;\n}\nint main() {\n  int x = 5, y = 10;\n  update(x, y);\n  cout << x << " " << y;\n}' }
  ),
  mkBankQ(
    'mock-cs-15',
    'CS101',
    'Điều gì xảy ra nếu viết một hàm đệ quy trong C++ nhưng QUÊN điều kiện dừng (base case)?',
    [
      'Trình biên dịch tự chèn `return 0;`',
      'Hàm gọi chính nó vô hạn gây tràn ngăn xếp (Stack Overflow / Runtime Error)',
      'Hàm chạy đúng 1000 lần rồi tự dừng',
      'Chương trình tự chuyển sang vòng lặp `while`',
    ],
    1,
    'Mỗi lời gọi đệ quy cấp phát một stack frame mới trên Call Stack; thiếu base case sẽ làm cạn vùng nhớ Stack gây Stack Overflow.'
  ),
  mkBankQ(
    'mock-cs-16',
    'CS101',
    'Hàm đệ quy `f(4)` dưới đây trả về giá trị bao nhiêu?',
    ['6', '10', '15', '24'],
    1,
    '`f(4) = 4 + f(3) = 4 + 3 + 2 + 1 + 0 = 10`.',
    { language: 'cpp', snippet: 'int f(int n) {\n  if (n <= 0) return 0;\n  return n + f(n - 1);\n}' }
  ),
  mkBankQ(
    'mock-cs-17',
    'CS101',
    'Với mảng 1 chiều `int a[10];` khai báo trong hàm `main()` (biến cục bộ) KHÔNG khởi tạo, giá trị ban đầu của các phần tử là gì?',
    [
      'Luôn bằng `0`',
      'Luôn bằng `-1`',
      'Giá trị rác (indeterminate / garbage values) còn sót trong vùng nhớ Stack',
      'Trình biên dịch báo lỗi không cho chạy',
    ],
    2,
    'Mảng cục bộ không khởi tạo chứa giá trị rác; muốn khởi tạo toàn 0 hãy viết `int a[10] = {};` hoặc khai báo toàn cục / dùng `vector<int> a(10, 0)`.'
  ),
  mkBankQ(
    'mock-cs-18',
    'CS101',
    'Truy cập `a[n]` trên mảng 1 chiều khai báo `int a[n];` (với chỉ số hợp lệ `0 .. n-1`) gây ra vấn đề gì trong C++?',
    [
      'Tự động mở rộng mảng thêm 1 phần tử',
      'Hành vi không xác định (Undefined Behavior — đọc/ghi đè bộ nhớ ngoài biên)',
      'Luôn trả về `0` an toàn',
      'Tự quay vòng về `a[0]`',
    ],
    1,
    'C++ không tự kiểm tra biên cho mảng tĩnh; truy cập `a[n]` vượt biên gây Undefined Behavior (có thể sai kết quả ngầm hoặc Segmentation Fault).'
  ),
  mkBankQ(
    'mock-cs-19',
    'CS101',
    'Cho mảng cộng dồn (Prefix Sum) 1-indexed với `pre[0] = 0` và `pre[i] = pre[i-1] + a[i]`. Công thức tính tổng đoạn `[L, R]` trong $O(1)$ là gì?',
    ['`pre[R] - pre[L]`', '`pre[R] - pre[L - 1]`', '`pre[R - 1] - pre[L]`', '`pre[R + 1] - pre[L]`'],
    1,
    'Tổng từ `a[L]` đến `a[R]` bằng tổng từ `1..R` trừ tổng từ `1..(L-1)`, tức `pre[R] - pre[L - 1]`.'
  ),
  mkBankQ(
    'mock-cs-20',
    'CS101',
    'Trong bài toán tìm phần tử xuất hiện nhiều nhất bằng mảng tần suất `cnt[x]++`, điều kiện tiên quyết để dùng trực tiếp mảng `cnt[]` là gì?',
    [
      'Mảng đầu vào phải được sắp xếp trước',
      'Các giá trị `x` là số nguyên không âm và không quá lớn (ví dụ $0 \\le x \\le 10^6$)',
      'Số lượng phần tử `n` phải là số chẵn',
      'Các phần tử phải đôi một phân biệt',
    ],
    1,
    'Chỉ số mảng phải không âm và nằm trong giới hạn bộ nhớ cho phép; nếu giá trị âm hoặc tới $10^9$ thì cần dùng `std::map` hoặc nén số.'
  ),
  mkBankQ(
    'mock-cs-21',
    'CS101',
    'Trong Mảng 2 chiều (Bài 8), bộ nhớ của `int a[3][4];` trong C++ được lưu trữ liên tiếp theo thứ tự nào?',
    [
      'Theo từng cột (Column-major order)',
      'Theo từng hàng (Row-major order): hết hàng 0 rồi đến hàng 1, hàng 2',
      'Lưu rải rác mỗi hàng một nơi trên Heap',
      'Lưu theo đường chéo chính trước',
    ],
    1,
    'C/C++ lưu mảng 2D theo Row-major order, vì vậy duyệt vòng ngoài theo hàng `i` và vòng trong theo cột `j` tận dụng CPU cache tốt nhất.'
  ),
  mkBankQ(
    'mock-cs-22',
    'CS101',
    'Cho ma trận vuông `a[n][n]` (chỉ số `0..n-1`). Điều kiện chỉ số `(i, j)` của phần tử nằm trên ĐƯỜNG CHÉO PHỤ là gì?',
    ['`i == j`', '`i + j == n`', '`i + j == n - 1`', '`i - j == n - 1`'],
    2,
    'Với chỉ số 0-based, đường chéo chính thỏa `i == j`, còn đường chéo phụ đi từ `(0, n-1)` đến `(n-1, 0)` nên thỏa `i + j == n - 1`.'
  ),
  mkBankQ(
    'mock-cs-23',
    'CS101',
    'Khi tính tổng các phần tử thuộc đường chéo chính VÀ đường chéo phụ của ma trận vuông kích thước `n × n` (không tính trùng ô nào), cần chú ý gì khi `n` là số lẻ?',
    [
      'Không có ô nào trùng nhau cả',
      'Ô tâm `a[n/2][n/2]` bị cộng 2 lần nên phải trừ đi `a[n/2][n/2]` một lần',
      'Phải nhân đôi giá trị ô `a[0][0]`',
      'Bỏ qua toàn bộ hàng giữa `i == n/2`',
    ],
    1,
    'Khi `n` lẻ, hai đường chéo cắt nhau đúng tại phần tử trung tâm `(n/2, n/2)`, nên tổng hợp không trùng cần trừ lại `a[n/2][n/2]`.'
  ),
  mkBankQ(
    'mock-cs-24',
    'CS101',
    'Khi truyền mảng 2 chiều tĩnh `int a[50][100]` làm tham số vào một hàm trong C++, khai báo tham số nào HỢP LỆ?',
    [
      '`void print(int a[][], int m, int n)`',
      '`void print(int a[][100], int m, int n)`',
      '`void print(int a[50][], int m, int n)`',
      '`void print(int *a, int m, int n)` rồi gọi `a[i][j]`',
    ],
    1,
    'Trình biên dịch cần biết số cột `COLS` (`100`) để tính địa chỉ phần tử `a[i][j]` theo công thức `base + (i * COLS + j) * sizeof(int)`.'
  ),
  mkBankQ(
    'mock-cs-25',
    'CS101',
    'Trong bài toán duyệt 4 ô kề cạnh (lên, xuống, trái, phải) trên ma trận bằng mảng hướng `dx[4] = {-1, 1, 0, 0}` và `dy[4] = {0, 0, -1, 1}`, điều kiện kiểm tra ô mới `(ni, nj)` hợp lệ trên ma trận `m × n` là gì?',
    [
      '`ni > 0 && ni < m && nj > 0 && nj < n`',
      '`ni >= 0 && ni < m && nj >= 0 && nj < n`',
      '`ni >= 0 && ni <= m && nj >= 0 && nj <= n`',
      '`ni >= 1 && ni <= m && nj >= 1 && nj <= n`',
    ],
    1,
    'Ma trận 0-based `m` hàng × `n` cột có chỉ số hàng `0..m-1` và cột `0..n-1`, nên điều kiện chuẩn là `ni >= 0 && ni < m && nj >= 0 && nj < n`.'
  ),
  mkBankQ(
    'mock-cs-26',
    'CS101',
    'Cho đoạn code tính tổng một ma trận 2D bên dưới, kết quả in ra là bao nhiêu?',
    ['6', '10', '15', '12'],
    1,
    'Vòng lặp cộng các phần tử tam giác trên (gồm đường chéo chính `i <= j`): `a[0][0]=1`, `a[0][1]=2`, `a[1][1]=7` -> `1 + 2 + 7 = 10`.',
    { language: 'cpp', snippet: 'int a[2][2] = {{1, 2}, {3, 7}};\nint s = 0;\nfor (int i = 0; i < 2; ++i)\n  for (int j = i; j < 2; ++j) s += a[i][j];\ncout << s;' }
  ),
  mkBankQ(
    'mock-cs-27',
    'CS101',
    'Khi vừa dùng `cin >> n;` xong lại gọi ngay `getline(cin, name);` để đọc họ tên có dấu cách, vì sao `name` hay bị rỗng và cách sửa là gì?',
    [
      'Do `getline` không đọc được tiếng Việt; phải dùng `scanf`',
      'Do ký tự xuống dòng `\'\\n\'` còn sót trong bộ đệm nhập; cần gọi `cin.ignore()` (hoặc `cin >> ws`) trước `getline`',
      'Do `n` chưa được ép sang `string`',
      'Do thiếu `#include <cmath>`',
    ],
    1,
    '`cin >> n` dừng lại ngay trước ký tự `\'\\n\'`, khiến `getline` đọc ngay `\'\\n\'` đó thành chuỗi rỗng. Gọi `cin.ignore()` sẽ bỏ qua ký tự xuống dòng thừa.'
  ),
  mkBankQ(
    'mock-cs-28',
    'CS101',
    'Trong thư viện STL C++, độ phức tạp thời gian của thao tác `std::sort(v.begin(), v.end())` trên `vector` gồm $N$ phần tử là bao nhiêu?',
    ['$O(N)$', '$O(N \\log N)$', '$O(N^2)$', '$O(\\log N)$'],
    1,
    '`std::sort` sử dụng Introsort (kết hợp Quicksort, Heapsort, Insertion Sort), đảm bảo độ phức tạp $O(N \\log N)$ kể cả trường hợp xấu nhất.'
  ),
  mkBankQ(
    'mock-cs-29',
    'CS101',
    'Container nào trong STL C++ tự động loại bỏ phần tử trùng lặp VÀ duy trì các phần tử theo thứ tự tăng dần với chi phí chèn/tìm $O(\\log N)$?',
    ['`std::vector`', '`std::queue`', '`std::set`', '`std::stack`'],
    2,
    '`std::set` được cài đặt bằng cây tìm kiếm nhị phân tự cân bằng (Red-Black Tree), giữ các khóa duy nhất và có thứ tự.'
  ),
  mkBankQ(
    'mock-cs-30',
    'CS101',
    'Con trỏ `int *p = &x;` và `*p = 42;` trong C++ thực hiện điều gì?',
    [
      'Thay đổi địa chỉ bộ nhớ của `x` thành `42`',
      'Gán giá trị `42` vào trực tiếp vùng nhớ của biến `x` thông qua phép giải tham chiếu `*p`',
      'Tạo một bản sao độc lập của `x` bằng `42`',
      'Gây lỗi biên dịch vì không thể gán số cho `*p`',
    ],
    1,
    '`p` lưu địa chỉ của `x`; toán tử giải tham chiếu `*p` truy cập trực tiếp giá trị tại địa chỉ đó nên biến `x` nhận giá trị `42`.'
  ),
  // ==================== CS101 V2 Bổ sung (+20 câu Chặng 3–9b & Bẫy thực chiến) ====================
  mkBankQ(
    'mock-cs-31',
    'CS101',
    'Vì sao `unordered_map<long long, int>` mặc định đôi khi bị **TLE O(N²)** khi nộp lên hệ thống chấm dù độ phức tạp trung bình là $O(1)$?',
    [
      'Vì quên gọi `sort` trước khi chèn',
      'Do test gài các khóa trùng bucket (hash collision) khiến thao tác tìm kiếm thoái hóa thành $O(N)$; cần gắn `CustomHash (splitmix64)` + `reserve()`',
      'Vì `unordered_map` chỉ chứa được tối đa $10^4$ phần tử',
      'Do tràn ngăn xếp đệ quy Call Stack',
    ],
    1,
    'Hàm băm số nguyên mặc định của `g++` dễ bị tấn công anti-hash làm dồn nhiều khóa vào 1 bucket.'
  ),
  mkBankQ(
    'mock-cs-32',
    'CS101',
    'Đoạn code `unordered_map` trên lưới 2D nào dưới đây **KHÔNG biên dịch được** trong C++17 chuẩn (chưa tự viết hàm băm)?',
    [
      '`unordered_map<string, int> mp;`',
      '`unordered_map<pair<int, int>, int> mp;`',
      '`unordered_map<uint64_t, int> mp;`',
      '`map<pair<int, int>, int> mp;`',
    ],
    1,
    'C++ chuẩn chưa cài sẵn `std::hash<pair<int, int>>`. Phải dùng `std::map<pair<int,int>, int>` hoặc nén cặp số sang `uint64_t`.'
  ),
  mkBankQ(
    'mock-cs-33',
    'CS101',
    'Với bài toán **Balo 0/1** dùng mảng 1 chiều `dp[cap]` (mỗi món chỉ chọn tối đa 1 lần), vòng lặp `cap` PHẢI chạy theo thứ tự nào?',
    [
      'Duyệt xuôi từ `w[i]` lên `W`',
      'Duyệt ngược từ `W` giảm về `w[i]` để tránh lấy lặp cùng 1 món nhiều lần',
      'Chỉ duyệt các số `cap` chẵn',
      'Chạy từ `0` đến `n`',
    ],
    1,
    'Duyệt xuôi sẽ biến Balo 0/1 thành Balo vô hạn (Unbounded Knapsack). Balo 0/1 bắt buộc duyệt ngược `--cap`.'
  ),
  mkBankQ(
    'mock-cs-34',
    'CS101',
    'Khi dùng Đệ quy có nhớ (`memo[][]`) cho bài toán đếm số đường đi trên lưới có vật cản, giá trị khởi tạo ban đầu an toàn cho bảng `memo` là gì?',
    [
      '`0` (vì số đường đi tối thiểu là 0)',
      '`-1` (giá trị lính canh ngoài miền kết quả để phân biệt trạng thái chưa tính với trạng thái có 0 đường đi)',
      '`INT_MAX`',
      'Không cần khởi tạo vì vector tự động đúng',
    ],
    1,
    'Nếu khởi tạo `0`, các nhánh thực sự bị tường chắn có 0 cách đi sẽ không được cache và gây TLE $O(2^N)$.'
  ),
  mkBankQ(
    'mock-cs-35',
    'CS101',
    'Trong quay lui (`backtracking`) sinh hoán vị/xâu ngoặc với `cur.push_back(c)`, nếu quên `cur.pop_back()` sau lời gọi đệ quy thì lỗi gì xảy ra?',
    [
      'Chỉ biên dịch chậm hơn',
      'Dữ liệu nhánh trước rò sang nhánh anh em làm sai kết quả và tràn kích thước xâu `cur`',
      'Chạy thành công ở mọi test $N$ chẵn',
      'Tự động loại bỏ phần tử trùng',
    ],
    1,
    'Mọi biến dùng chung trong backtracking phải được hoàn tác đối xứng ngay sau lời gọi đệ quy.'
  ),
  mkBankQ(
    'mock-cs-36',
    'CS101',
    'Comparator `bool cmp(const Node& a, const Node& b) { return a.val <= b.val; }` trong `std::sort` có thể gây ra lỗi gì khi $N$ lớn?',
    [
      'Chạy nhanh hơn `<`',
      'Crash **Runtime Error (RE)** vì vi phạm luật Strict Weak Ordering (`cmp(x, x)` phải luôn là `false`, cấm `<=` / `>=`)',
      'Chỉ sort sai 1 phần tử cuối',
      'Không có lỗi gì, giống hệt `<`',
    ],
    1,
    'STL bắt buộc quan hệ so sánh nghiêm ngặt (`<` hoặc `>`). Khi 2 khóa bằng nhau, comparator PHẢI trả về `false`.'
  ),
  mkBankQ(
    'mock-cs-37',
    'CS101',
    'Trong Binary Search trên đoạn `[l, r]`, đoạn mã nào dưới đây có nguy cơ **lặp vô hạn TLE**?',
    [
      '`int mid = l + (r - l) / 2; if (ok(mid)) { ans = mid; r = mid - 1; } else l = mid + 1;`',
      '`int mid = (l + r) / 2; if (ok(mid)) l = mid; else r = mid - 1;` (khi `l + 1 == r` và `ok(mid)` đúng!)',
      'Chạy vòng lặp `for (int step = 0; step < 80; ++step)` trên `double`',
      'Dùng `std::lower_bound(a.begin(), a.end(), x)`',
    ],
    1,
    'Khi `r == l + 1`, `(l + r) / 2 == l`, nếu gán `l = mid` thì `l` đứng yên mãi mãi gây TLE.'
  ),
  mkBankQ(
    'mock-cs-38',
    'CS101',
    'Khi tìm kiếm nhị phân trên số thực (`double` — Binary Search on Answer), cách nào an toàn nhất để không bao giờ bị lặp vô hạn `while (r - l > 1e-9)` do sai số IEEE 754?',
    [
      'Dùng điều kiện `while (l != r)`',
      'Dùng số lần chia đôi cố định `for (int it = 0; it < 80; ++it)` (đạt độ chính xác $2^{-80} < 10^{-24}$)',
      'Làm tròn `mid` sang `int`',
      'So sánh `fabs(l - r) == 0`',
    ],
    1,
    'Sau 80–100 vòng lặp chia đôi, khoảng `[l, r]` co lại nhỏ hơn sai số máy của `double` mà vẫn đảm bảo luôn kết thúc đúng $O(1)$ bước.'
  ),
  mkBankQ(
    'mock-cs-39',
    'CS101',
    'Với `int a = 200000, b = 300000;`, biểu thức nào tính đúng tích $6\\cdot 10^{10}$ không bị tràn số?',
    [
      '`long long c = a * b;`',
      '`long long c = 1LL * a * b;`',
      '`long long c = (long long)(a * b);`',
      '`int c = 1LL * a * b;`',
    ],
    1,
    'Phải đặt `1LL *` ở bên trái để toán tử nhân thực hiện trên kiểu `long long` ngay từ đầu.'
  ),
  mkBankQ(
    'mock-cs-40',
    'CS101',
    'Đoạn `map<int, int> mp;` đang lưu $10^5$ khóa. Nếu viết `if (mp[x] == 1)` để kiểm tra các khóa `x` chưa hề có trong `mp`, hậu quả gì xảy ra?',
    [
      'Không đổi kích thước `mp`',
      'Tự động chèn thêm `{x, 0}` vào `mp` cho mọi truy vấn chưa từng xuất hiện, tốn RAM & thời gian; nên dùng `mp.count(x)` hoặc `mp.find(x)`',
      'Báo lỗi `out_of_range`',
      'Trả về `true` nếu `x` chưa tồn tại',
    ],
    1,
    'Chỉ khi muốn khởi tạo/cộng dồn mới dùng `mp[x]`; khi chỉ kiểm tra/tìm kiếm hãy dùng `find()` hoặc `count()`.'
  ),
  mkBankQ(
    'mock-cs-41',
    'CS101',
    'Vì sao kỹ thuật **Two Pointers (Cửa sổ trượt)** KHÔNG thể dùng trực tiếp để tìm đoạn con dài nhất có tổng $\\le K$ nếu mảng có **số âm**?',
    [
      'Vì số âm tốn gấp đôi bộ nhớ `int`',
      'Vì có số âm làm mất tính đơn điệu (khi kéo `right` sang phải tổng có thể giảm thay vì chỉ tăng), dễ bỏ sót nghiệm; cần đổi sang **Prefix Sum + Hash/Binary Search/Monotonic Deque**',
      'Vì vòng `while` không đọc được số âm',
      'Vì Two Pointers chỉ chạy trên chuỗi ký tự',
    ],
    1,
    'Two Pointers cần tính chất đơn điệu: mở rộng phải chỉ làm giá trị đi theo một chiều, thu hẹp trái làm đi theo chiều ngược lại.'
  ),
  mkBankQ(
    'mock-cs-42',
    'CS101',
    'Nếu đề cho đồ thị/mảng có $N = 2\\cdot 10^6$ phần tử, khai báo `int a[2000000];` **bên trong hàm `main()`** thường gây lỗi gì ngay khi chạy?',
    [
      'Compilation Error (CE)',
      'Runtime Error (Stack Overflow) vì tràn bộ nhớ Stack (~1–8MB); cần đưa ra ngoài `main()` (Global) hoặc dùng `std::vector` (Heap)',
      'Wrong Answer toàn bộ test chẵn',
      'Time Limit Exceeded',
    ],
    1,
    'Bộ nhớ cục bộ trong hàm nằm trên Stack rất nhỏ; mảng $> 10^5$ luôn phải đặt ở Global hoặc trong `vector`.'
  ),
  mkBankQ(
    'mock-cs-43',
    'CS101',
    'Giá trị của biểu thức `((5 & 3) | (1 << 2))` trong C++ là bao nhiêu?',
    ['`3`', '`5`', '`7`', '`1`'],
    1,
    '`5 = 101_2`, `3 = 011_2` -> `5 & 3 = 001_2 = 1`; `1 << 2 = 100_2 = 4`; `1 | 4 = 101_2 = 5`.',
    { language: 'cpp', snippet: 'int mask = (5 & 3) | (1 << 2);\ncout << mask;' }
  ),
  mkBankQ(
    'mock-cs-44',
    'CS101',
    'Khi hàm đệ quy giải bài toán lớn $N = 10^5$ có khả năng tràn Stack, giải pháp chuẩn của Chặng 9b là gì?',
    [
      'Viết lại bằng vòng lặp **Bottom-up DP** để loại bỏ hoàn toàn lời gọi hàm lồng nhau',
      'Đổi hết sang `float`',
      'Thêm từ khóa `inline` cho hàm đệ quy',
      'Dùng `endl` trong đệ quy',
    ],
    0,
    'Bottom-up DP dùng vòng `for` lặp tuyến tính không tiêu tốn Call Stack và có thể tối ưu bộ nhớ cuộn (1D).'
  ),
  mkBankQ(
    'mock-cs-45',
    'CS101',
    'Khi tính hiệu hai biểu thức đồng dư `(a - b) % MOD` với `MOD = 1000000007` và `0 <= a, b < MOD`, công thức nào tránh số âm chuẩn xác nhất?',
    [
      '`(a - b) % MOD`',
      '`((a - b) % MOD + MOD) % MOD`',
      '`abs(a - b) % MOD`',
      '`(b - a) % MOD`',
    ],
    1,
    'Khi `a < b`, `(a - b) % MOD` ra số âm trên C++; cộng `MOD` rồi `% MOD` lần nữa đảm bảo kết quả luôn thuộc `[0, MOD - 1]`.'
  ),
  mkBankQ(
    'mock-cs-46',
    'CS101',
    'Vì sao **Stress-testing** (viết 1 code trâu Quay lui đối chiếu 1000 test nhỏ $N \\le 7$ với code DP/Tham lam) lại cực kỳ hiệu quả khi bị WA?',
    [
      'Giúp code chạy nhanh gấp 100 lần trên hệ thống chấm',
      'Tự động phát hiện chính xác test case biên nhỏ nhất làm thuật toán tối ưu sai mà không cần đoán mò',
      'Tự động sửa lỗi cú pháp C++',
      'Thay thế hoàn toàn bước đọc đề',
    ],
    1,
    'So sánh `solveBrute` (chắc chắn đúng với N nhỏ) và `solveFast` giúp lòi ra ngay góc biên off-by-one hoặc giả định tham lam sai.'
  ),
  mkBankQ(
    'mock-cs-47',
    'CS101',
    'Cho `priority_queue<int, vector<int>, greater<int>> pq;` (Min-Heap). Nếu gọi `pq.push(5); pq.push(2); pq.push(9); cout << pq.top();`, giá trị in ra là gì?',
    ['`9`', '`2`', '`5`', 'Lỗi biên dịch'],
    1,
    '`greater<int>` biến `priority_queue` mặc định (Max-Heap) thành **Min-Heap**, nên `.top()` luôn là phần tử nhỏ nhất (`2`).',
    { language: 'cpp', snippet: 'priority_queue<int, vector<int>, greater<int>> pq;\npq.push(5); pq.push(2); pq.push(9);\ncout << pq.top();' }
  ),
  mkBankQ(
    'mock-cs-48',
    'CS101',
    'Khi chấm trên file test tạo từ Windows (`\\r\\n`), câu lệnh `getline(cin, s)` đọc một dòng cuối bị dư `\'\\r\'` làm `s == "YES"` trả về `false`. Xử lý chuẩn ngay sau khi đọc là gì?',
    [
      '`reverse(s.begin(), s.end());`',
      '`if (!s.empty() && s.back() == \'\\r\') s.pop_back();`',
      '`s += \'\\n\';`',
      'Bỏ qua không dùng `std::string`',
    ],
    1,
    'Xóa `\'\\r\'` ở cuối chuỗi giúp code an toàn hoàn toàn trước sự khác biệt giữa kết thúc dòng CRLF (Windows) và LF (Linux).'
  ),
  mkBankQ(
    'mock-cs-49',
    'CS101',
    'Với `vector<int> v = {10, 20, 30, 40};`, câu lệnh nào nối chuỗi hoặc mở rộng dung lượng trước để đạt hiệu năng $O(1)$ amortized khi chèn $N$ lần?',
    [
      '`v.insert(v.begin(), x);` lặp $N$ lần',
      '`v.reserve(n);` rồi `v.push_back(x);`',
      '`s = x + s;` trên string lặp $N$ lần',
      'Truyền `vector<int> v` không có `&` vào hàm đệ quy',
    ],
    1,
    '`v.insert(v.begin(), x)` tốn $O(N)$ mỗi lần nên thành $O(N^2)$; còn `reserve` + `push_back` tốn $O(1)$ amortized.'
  ),
  mkBankQ(
    'mock-cs-50',
    'CS101',
    'Trong giai đoạn giải bài Medium (`CS101`), nguyên tắc chống "ảo giác năng lực" của **C++ Algo Coach** là gì trước khi xem code mẫu?',
    [
      'Nhờ AI viết ngay full code để học thuộc lòng',
      'Tự chạy bảng vết **Dry-run Trace Table** trên 1 test nhỏ hoặc tự nêu giả thuyết lỗi `WA/TLE/RE` rồi mới xin gợi ý từng nấc',
      'Chỉ đọc lý thuyết mà không cần nộp bài lên trình chấm `g++ -O2`',
      'Làm liên tục 10 bài Medium mỗi tối không nghỉ',
    ],
    1,
    'Tự chạy tay Trace Table và tự chẩn đoán lỗi giúp rèn tư duy thuật toán thật; tối đa 1 bài Medium mới/ngày theo nhịp Focus 25↔5.'
  ),

  // ==================== MATH101: Giải tích 1 (30 câu) ====================
  mkBankQ(
    'mock-m1-01',
    'MATH101',
    'Tính giới hạn $L = \\lim_{x \\to 0} \\frac{\\sin(5x)}{2x}$.',
    ['$0$', '$1$', '$\\frac{5}{2}$', '$\\frac{2}{5}$'],
    2,
    'Khi $x \\to 0$, $\\sin(5x) \\sim 5x$, suy ra $L = \\lim_{x \\to 0} \\frac{5x}{2x} = \\frac{5}{2}$.'
  ),
  mkBankQ(
    'mock-m1-02',
    'MATH101',
    'Tính giới hạn $L = \\lim_{x \\to 0} \\frac{1 - \\cos(4x)}{x \\sin(2x)}$.',
    ['$2$', '$4$', '$8$', '$1$'],
    1,
    'Áp dụng vô cùng bé tương đương: $1 - \\cos(4x) \\sim \\frac{(4x)^2}{2} = 8x^2$ và $x\\sin(2x) \\sim 2x^2$, nên $L = \\frac{8}{2} = 4$.'
  ),
  mkBankQ(
    'mock-m1-03',
    'MATH101',
    'Giới hạn $L = \\lim_{x \\to \\infty} \\left(1 + \\frac{3}{x}\\right)^{2x}$ bằng bao nhiêu?',
    ['$e^3$', '$e^5$', '$e^6$', '$1$'],
    2,
    'Dạng vô định $1^\\infty$: $L = e^{\\lim_{x \\to \\infty} \\frac{3}{x} \\cdot 2x} = e^6$.'
  ),
  mkBankQ(
    'mock-m1-04',
    'MATH101',
    'Tính giới hạn $L = \\lim_{x \\to +\\infty} \\left(\\sqrt{x^2 + 4x} - x\\right)$.',
    ['$0$', '$2$', '$4$', '$+\\infty$'],
    1,
    'Nhân lượng liên hợp: $\\frac{4x}{\\sqrt{x^2 + 4x} + x} = \\frac{4}{\\sqrt{1 + 4/x} + 1} \\to \\frac{4}{2} = 2$.'
  ),
  mkBankQ(
    'mock-m1-05',
    'MATH101',
    'Khi $u \\to 0$, vô cùng bé tương đương nào sau đây là SAI?',
    ['$\\tan u \\sim u$', '$e^u - 1 \\sim u$', '$\\ln(1 + u) \\sim u$', '$1 - \\cos u \\sim u^2$'],
    3,
    'Công thức đúng là $1 - \\cos u \\sim \\frac{u^2}{2}$ (thiếu mẫu số $2$ là bẫy kinh điển trong bài thi Giải tích 1!).'
  ),
  mkBankQ(
    'mock-m1-06',
    'MATH101',
    'Quy tắc L’Hôpital $\\lim_{x \\to a} \\frac{f(x)}{g(x)} = \\lim_{x \\to a} \\frac{f\'(x)}{g\'(x)}$ được áp dụng trực tiếp cho dạng vô định nào?',
    ['Chỉ dạng $\\frac{0}{0}$ và $\\frac{\\infty}{\\infty}$', 'Mọi phân thức bất kỳ kể cả không vô định', 'Chỉ dạng $1^\\infty$', 'Chỉ dạng $\\infty - \\infty$'],
    0,
    'L’Hôpital chỉ áp dụng trực tiếp khi giới hạn có dạng vô định $\\frac{0}{0}$ hoặc $\\frac{\\infty}{\\infty}$ (các dạng khác phải biến đổi về hai dạng này trước).'
  ),
  mkBankQ(
    'mock-m1-07',
    'MATH101',
    'Tính giới hạn $L = \\lim_{x \\to 0^+} x \\ln x$.',
    ['$-\\infty$', '$0$', '$1$', '$-1$'],
    1,
    'Viết lại $x \\ln x = \\frac{\\ln x}{1/x}$ (dạng $\\frac{-\\infty}{+\\infty}$), dùng L’Hôpital: $\\lim_{x \\to 0^+} \\frac{1/x}{-1/x^2} = \\lim_{x \\to 0^+} (-x) = 0$.'
  ),
  mkBankQ(
    'mock-m1-08',
    'MATH101',
    'Điều kiện cần và đủ để hàm số $f(x)$ liên tục tại điểm $x_0$ là gì?',
    [
      '$f(x)$ khả vi tại $x_0$',
      '$\\lim_{x \\to x_0} f(x)$ tồn tại hữu hạn',
      '$\\lim_{x \\to x_0} f(x) = f(x_0)$',
      '$f\'(x_0) = 0$',
    ],
    2,
    'Hàm số liên tục tại $x_0$ khi và chỉ khi $f(x_0)$ xác định, tồn tại giới hạn hữu hạn khi $x \\to x_0$ và giới hạn đó đúng bằng $f(x_0)$.'
  ),
  mkBankQ(
    'mock-m1-09',
    'MATH101',
    'Khẳng định nào đúng về mối quan hệ giữa tính liên tục và tính khả vi của hàm $f(x)$ tại $x_0$?',
    [
      'Liên tục tại $x_0$ thì chắc chắn khả vi tại $x_0$',
      'Khả vi tại $x_0$ thì chắc chắn liên tục tại $x_0$, nhưng chiều ngược lại không luôn đúng (VD: $f(x)=|x|$ tại $0$)',
      'Hai tính chất hoàn toàn độc lập nhau',
      'Hàm không liên tục vẫn có thể khả vi tại $x_0$',
    ],
    1,
    'Khả vi suy ra liên tục. Ngược lại $f(x)=|x|$ liên tục tại $x=0$ nhưng không có đạo hàm tại $x=0$.'
  ),
  mkBankQ(
    'mock-m1-10',
    'MATH101',
    'Đạo hàm của hàm hợp $y = \\ln(x^2 + 1)$ là gì?',
    ['$\\frac{1}{x^2 + 1}$', '$\\frac{2x}{x^2 + 1}$', '$\\frac{2x}{(x^2 + 1)^2}$', '$2x \\ln(x^2 + 1)$'],
    1,
    'Theo quy tắc đạo hàm hàm hợp: $(\\ln u)\' = \\frac{u\'}{u} = \\frac{2x}{x^2 + 1}$.'
  ),
  mkBankQ(
    'mock-m1-11',
    'MATH101',
    'Đạo hàm của hàm số $y = \\arctan(x)$ bằng bao nhiêu?',
    ['$\\frac{1}{\\sqrt{1 - x^2}}$', '$\\frac{1}{1 + x^2}$', '$-\\frac{1}{1 + x^2}$', '$\\frac{1}{1 - x^2}$'],
    1,
    'Công thức đạo hàm lượng giác ngược cơ bản: $(\\arctan x)\' = \\frac{1}{1 + x^2}$.'
  ),
  mkBankQ(
    'mock-m1-12',
    'MATH101',
    'Vi phân cấp 1 của hàm $y = e^{3x}$ là gì?',
    ['$dy = e^{3x}\\,dx$', '$dy = 3e^{3x}\\,dx$', '$dy = \\frac{1}{3}e^{3x}\\,dx$', '$dy = 3e^{2x}\\,dx$'],
    1,
    'Ta có $dy = y\'\\,dx = 3e^{3x}\\,dx$.'
  ),
  mkBankQ(
    'mock-m1-13',
    'MATH101',
    'Theo Định lý giá trị trung bình Lagrange, nếu $f$ liên tục trên $[a, b]$ và khả vi trên $(a, b)$, thì tồn tại $c \\in (a, b)$ sao cho:',
    [
      '$f\'(c) = 0$',
      '$f\'(c) = \\frac{f(b) - f(a)}{b - a}$',
      '$f(c) = \\frac{f(a) + f(b)}{2}$',
      '$f\'\'(c) = 0$',
    ],
    1,
    'Định lý Lagrange khẳng định tồn tại tiếp tuyến tại $c$ song song với cát tuyến nối $(a, f(a))$ và $(b, f(b))$: $f\'(c) = \\frac{f(b)-f(a)}{b-a}$.'
  ),
  mkBankQ(
    'mock-m1-14',
    'MATH101',
    'Khai triển Maclaurin đến bậc $x^3$ của hàm $e^x$ là gì?',
    [
      '$1 + x + x^2 + x^3 + o(x^3)$',
      '$1 + x + \\frac{x^2}{2!} + \\frac{x^3}{3!} + o(x^3)$',
      '$x - \\frac{x^3}{3!} + o(x^3)$',
      '$1 - \\frac{x^2}{2!} + o(x^3)$',
    ],
    1,
    'Khai triển Maclaurin chuẩn: $e^x = \\sum_{k=0}^n \\frac{x^k}{k!} + o(x^n) = 1 + x + \\frac{x^2}{2} + \\frac{x^3}{6} + o(x^3)$.'
  ),
  mkBankQ(
    'mock-m1-15',
    'MATH101',
    'Nếu $f\'(x_0) = 0$ và $f\'\'(x_0) > 0$, thì điểm $x_0$ là điểm gì của hàm số $f$?',
    ['Điểm cực đại địa phương', 'Điểm cực tiểu địa phương', 'Điểm uốn', 'Điểm gián đoạn'],
    1,
    'Tại điểm dừng $f\'(x_0) = 0$, nếu $f\'\'(x_0) > 0$ (đồ thị lõm hướng lên) thì $x_0$ là điểm cực tiểu địa phương.'
  ),
  mkBankQ(
    'mock-m1-16',
    'MATH101',
    'Khi tính tích phân từng phần $\\int u\\,dv = uv - \\int v\\,du$, thứ tự ưu tiên chọn $u$ theo quy tắc kinh điển là gì?',
    [
      'Nhất Mũ – Nhì Lượng – Tam Đa – Tứ Lô',
      'Nhất Lô ($\\ln$) – Nhì Đa thức – Tam Lượng giác – Tứ Mũ',
      'Nhất Đa – Nhì Lô – Tam Mũ – Tứ Lượng',
      'Chọn hàm nào dài hơn làm $u$',
    ],
    1,
    'Thứ tự chuẩn là Nhất Lô ($\\ln$) – Nhì Đa ($x^n$) – Tam Lượng ($\\sin, \\cos$) – Tứ Mũ ($e^x$) để khi lấy vi phân $du$ biểu thức đơn giản đi.'
  ),
  mkBankQ(
    'mock-m1-17',
    'MATH101',
    'Giá trị của tích phân xác định $I = \\int_0^1 x e^x\\,dx$ bằng bao nhiêu?',
    ['$e$', '$e - 1$', '$1$', '$2$'],
    2,
    'Đặt $u=x, dv=e^x dx \\implies I = [xe^x]_0^1 - \\int_0^1 e^x dx = e - (e - 1) = 1$.'
  ),
  mkBankQ(
    'mock-m1-18',
    'MATH101',
    'Nguyên hàm của hàm số $f(x) = \\frac{1}{1 + x^2}$ là gì?',
    ['$\\ln(1 + x^2) + C$', '$\\arctan(x) + C$', '$\\arcsin(x) + C$', '$\\frac{-2x}{(1 + x^2)^2} + C$'],
    1,
    'Vì $(\\arctan x)\' = \\frac{1}{1 + x^2}$ nên $\\int \\frac{dx}{1 + x^2} = \\arctan(x) + C$.'
  ),
  mkBankQ(
    'mock-m1-19',
    'MATH101',
    'Tính tích phân $I = \\int_1^e \\frac{\\ln x}{x}\\,dx$.',
    ['$1$', '$\\frac{1}{2}$', '$e$', '$0$'],
    1,
    'Đổi biến $u = \\ln x \\implies du = \\frac{dx}{x}$; cận $x=1 \\to u=0, x=e \\to u=1$. Vậy $I = \\int_0^1 u\\,du = \\frac{1}{2}$.'
  ),
  mkBankQ(
    'mock-m1-20',
    'MATH101',
    'Tích phân suy rộng loại 1: $\\int_1^{+\\infty} \\frac{dx}{x^p}$ hội tụ khi và chỉ khi nào?',
    ['$p \\ge 1$', '$p > 1$', '$p < 1$', '$p > 0$'],
    1,
    'Với $p = 1$, nguyên hàm là $\\ln x \\to +\\infty$ (phân kỳ); chỉ hội tụ khi $p > 1$ với giá trị bằng $\\frac{1}{p - 1}$.'
  ),
  mkBankQ(
    'mock-m1-21',
    'MATH101',
    'Tích phân suy rộng loại 2: $\\int_0^1 \\frac{dx}{x^p}$ hội tụ khi và chỉ khi nào?',
    ['$p > 1$', '$p < 1$', '$p \\le 1$', '$p = 1$'],
    1,
    'Ngược với cận $+\\infty$: quanh điểm kỳ dị $x = 0$, $\\int_0^1 \\frac{dx}{x^p}$ hội tụ khi $p < 1$ và phân kỳ khi $p \\ge 1$.'
  ),
  mkBankQ(
    'mock-m1-22',
    'MATH101',
    'Giá trị của tích phân suy rộng $\\int_0^{+\\infty} e^{-2x}\\,dx$ bằng bao nhiêu?',
    ['$2$', '$1$', '$\\frac{1}{2}$', 'Phân kỳ'],
    2,
    '$\\lim_{b \\to +\\infty} \\left[-\\frac{1}{2}e^{-2x}\\right]_0^b = 0 - \\left(-\\frac{1}{2}\\right) = \\frac{1}{2}$.'
  ),
  mkBankQ(
    'mock-m1-23',
    'MATH101',
    'Theo Định lý cơ bản của Giải tích (Newton–Leibniz), đạo hàm theo $x$ của hàm $F(x) = \\int_0^x \\cos(t^2)\\,dt$ là gì?',
    ['$\\sin(x^2)$', '$\\cos(x^2)$', '$2x\\cos(x^2)$', '$-2x\\sin(x^2)$'],
    1,
    'Nếu $f$ liên tục thì $\\frac{d}{dx}\\int_a^x f(t)\\,dt = f(x)$, suy ra $F\'(x) = \\cos(x^2)$.'
  ),
  mkBankQ(
    'mock-m1-24',
    'MATH101',
    'Chuỗi điều hòa $\\sum_{n=1}^{\\infty} \\frac{1}{n}$ có tính chất hội tụ nào?',
    ['Hội tụ về $\\ln 2$', 'Hội tụ về $e$', 'Phân kỳ ra $+\\infty$', 'Dao động không có giới hạn'],
    2,
    'Dù số hạng tổng quát $\\frac{1}{n} \\to 0$, chuỗi điều hòa là chuỗi $p$-series với $p = 1 \\le 1$ nên phân kỳ.'
  ),
  mkBankQ(
    'mock-m1-25',
    'MATH101',
    'Chuỗi hình học $\\sum_{n=0}^{\\infty} q^n$ hội tụ khi $|q| < 1$ và có tổng bằng bao nhiêu?',
    ['$\\frac{1}{1 + q}$', '$\\frac{1}{1 - q}$', '$\\frac{q}{1 - q}$', '$\\frac{1}{q - 1}$'],
    1,
    'Với $|q| < 1$, tổng chuỗi hình học lùi vô hạn bằng $\\frac{u_0}{1 - q} = \\frac{1}{1 - q}$.'
  ),
  mkBankQ(
    'mock-m1-26',
    'MATH101',
    'Theo tiêu chuẩn tỉ số D’Alembert cho chuỗi số dương $\\sum u_n$, đặt $D = \\lim_{n \\to \\infty} \\frac{u_{n+1}}{u_n}$. Chuỗi hội tụ chắc chắn khi nào?',
    ['$D > 1$', '$D = 1$', '$D < 1$', '$D \\le 1$'],
    2,
    'D’Alembert: $D < 1$ chuỗi hội tụ, $D > 1$ chuỗi phân kỳ, còn $D = 1$ chưa thể kết luận.'
  ),
  mkBankQ(
    'mock-m1-27',
    'MATH101',
    'Điều kiện CẦN để chuỗi số $\\sum_{n=1}^{\\infty} u_n$ hội tụ là gì?',
    [
      '$\\lim_{n \\to \\infty} u_n = 1$',
      '$\\lim_{n \\to \\infty} u_n = 0$',
      '$u_n > 0$ với mọi $n$',
      '$\\frac{u_{n+1}}{u_n} = 1$',
    ],
    1,
    'Nếu chuỗi hội tụ thì bắt buộc $\\lim_{n \\to \\infty} u_n = 0$ (nếu giới hạn khác 0 thì chuỗi chắc chắn phân kỳ).'
  ),
  mkBankQ(
    'mock-m1-28',
    'MATH101',
    'Tích phân $I = \\int_{-2}^{2} (x^3 \\cos x + 5\\sin x)\\,dx$ bằng bao nhiêu?',
    ['$10$', '$0$', '$4$', '$2\\cos 2$'],
    1,
    'Cả $x^3 \\cos x$ và $5\\sin x$ đều là hàm lẻ trên đoạn đối xứng $[-2, 2]$, nên tích phân bằng $0$.'
  ),
  mkBankQ(
    'mock-m1-29',
    'MATH101',
    'Nghiệm tổng quát của phương trình vi phân tách biến $y\' = 2y$ là gì?',
    ['$y = 2x + C$', '$y = C e^{2x}$', '$y = e^{2x} + C$', '$y = C x^2$'],
    1,
    'Ta có $\\frac{dy}{y} = 2\\,dx \\implies \\ln|y| = 2x + C_1 \\implies y = C e^{2x}$.'
  ),
  mkBankQ(
    'mock-m1-30',
    'MATH101',
    'Tính $\\lim_{x \\to 0} \\frac{\\ln(1 + 3x)}{e^{2x} - 1}$.',
    ['$\\frac{2}{3}$', '$\\frac{3}{2}$', '$6$', '$1$'],
    1,
    'Khi $x \\to 0$: $\\ln(1 + 3x) \\sim 3x$ và $e^{2x} - 1 \\sim 2x$, nên giới hạn bằng $\\frac{3}{2}$.'
  ),

  // ==================== MATH201: Toán rời rạc (30 câu) ====================
  mkBankQ(
    'mock-m2-01',
    'MATH201',
    'Trong logic mệnh đề, mệnh đề kéo theo $p \\to q$ chỉ nhận giá trị SAI (False) trong trường hợp nào?',
    ['$p$ sai, $q$ đúng', '$p$ đúng, $q$ sai', '$p$ sai, $q$ sai', '$p$ đúng, $q$ đúng'],
    1,
    '$p \\to q$ chỉ sai duy nhất khi giả thiết $p$ đúng mà kết luận $q$ sai.'
  ),
  mkBankQ(
    'mock-m2-02',
    'MATH201',
    'Mệnh đề $p \\to q$ tương đương logic với biểu thức nào sau đây?',
    ['$p \\land \\neg q$', '$\\neg p \\lor q$', '$\\neg p \\land q$', '$q \\to p$'],
    1,
    'Luật biến đổi kéo theo cơ bản: $p \\to q \\equiv \\neg p \\lor q$ (và cũng tương đương phản đảo $\\neg q \\to \\neg p$).'
  ),
  mkBankQ(
    'mock-m2-03',
    'MATH201',
    'Theo luật De Morgan, phủ định $\\neg(p \\land q)$ tương đương logic với biểu thức nào?',
    ['$\\neg p \\land \\neg q$', '$\\neg p \\lor \\neg q$', '$p \\lor \\neg q$', '$\\neg(p \\lor q)$'],
    1,
    'Luật De Morgan: phủ định của phép hội là tuyển của hai phủ định: $\\neg(p \\land q) \\equiv \\neg p \\lor \\neg q$.'
  ),
  mkBankQ(
    'mock-m2-04',
    'MATH201',
    'Phủ định của mệnh đề lượng từ $\\forall x \\in S,\\; P(x)$ là gì?',
    [
      '$\\forall x \\in S,\\; \\neg P(x)$',
      '$\\exists x \\in S,\\; \\neg P(x)$',
      '$\\exists x \\in S,\\; P(x)$',
      '$\\neg \\exists x \\in S,\\; P(x)$',
    ],
    1,
    'Phủ định của "với mọi $x$ đều thỏa $P(x)$" là "tồn tại ít nhất một $x$ không thỏa $P(x)$": $\\exists x \\in S, \\neg P(x)$.'
  ),
  mkBankQ(
    'mock-m2-05',
    'MATH201',
    'Cho tập hợp $A$ có $n$ phần tử. Tập lũy thừa $\\mathcal{P}(A)$ (tập tất cả các tập con của $A$) có bao nhiêu phần tử?',
    ['$n^2$', '$n!$', '$2^n$', '$2n$'],
    2,
    'Mỗi phần tử trong $n$ phần tử có 2 lựa chọn (chọn hoặc không chọn vào tập con), nên $|\\mathcal{P}(A)| = 2^n$.'
  ),
  mkBankQ(
    'mock-m2-06',
    'MATH201',
    'Theo Nguyên lý Bao hàm – Loại trừ cho 2 tập hữu hạn $A$ và $B$, $|A \\cup B|$ bằng bao nhiêu?',
    ['$|A| + |B|$', '$|A| + |B| - |A \\cap B|$', '$|A| + |B| + |A \\cap B|$', '$|A| \\cdot |B|$'],
    1,
    'Các phần tử thuộc giao $A \\cap B$ được đếm 2 lần trong $|A| + |B|$, nên phải trừ đi $|A \\cap B|$.'
  ),
  mkBankQ(
    'mock-m2-07',
    'MATH201',
    'Một quan hệ hai ngôi $R$ trên tập $A$ được gọi là QUAN HỆ TƯƠNG ĐƯƠNG khi và chỉ khi nó có đủ 3 tính chất nào?',
    [
      'Phản xạ, Phản đối xứng, Bắc cầu',
      'Phản xạ, Đối xứng, Bắc cầu',
      'Đối xứng, Phản đối xứng, Bắc cầu',
      'Toàn ánh, Đơn ánh, Song ánh',
    ],
    1,
    'Quan hệ tương đương cần: Phản xạ, Đối xứng, Bắc cầu. (Còn Phản xạ + Phản đối xứng + Bắc cầu là Quan hệ thứ tự bộ phận).'
  ),
  mkBankQ(
    'mock-m2-08',
    'MATH201',
    'Quan hệ chia hết $a \\mid b$ trên tập số nguyên dương $\\mathbb{Z}^+$ là loại quan hệ nào?',
    [
      'Quan hệ tương đương',
      'Quan hệ thứ tự bộ phận (poset)',
      'Quan hệ đối xứng nhưng không bắc cầu',
      'Không có tính phản xạ',
    ],
    1,
    'Trên $\\mathbb{Z}^+$, quan hệ chia hết có tính phản xạ ($a \\mid a$), phản đối xứng ($a \\mid b$ và $b \\mid a \\implies a = b$) và bắc cầu -> Thứ tự bộ phận.'
  ),
  mkBankQ(
    'mock-m2-09',
    'MATH201',
    'Ánh xạ $f: A \\to B$ giữa hai tập hữu hạn có $|A| = |B|$ là song ánh (bijection) khi nào?',
    [
      'Chỉ cần $f$ đơn ánh (hoặc chỉ cần $f$ toàn ánh)',
      'Không bao giờ có thể xác định chỉ từ đơn ánh',
      'Khi $|A| > |B|$',
      'Khi $f$ là hàm hằng',
    ],
    0,
    'Giữa hai tập hữu hạn cùng lực lượng, đơn ánh $\\iff$ toàn ánh $\\iff$ song ánh.'
  ),
  mkBankQ(
    'mock-m2-10',
    'MATH201',
    'Có bao nhiêu cách chọn 3 sinh viên từ một nhóm 10 sinh viên để lập một ban đại diện (không phân biệt chức vụ)?',
    ['$720$', '$120$', '$30$', '$1000$'],
    1,
    'Không xét thứ tự nên dùng tổ hợp: $C(10, 3) = \\frac{10 \\times 9 \\times 8}{3 \\times 2 \\times 1} = 120$.'
  ),
  mkBankQ(
    'mock-m2-11',
    'MATH201',
    'Theo Nguyên lý Chuồng bồ câu (Dirichlet), cần ít nhất bao nhiêu sinh viên trong lớp để chắc chắn có ít nhất 2 bạn sinh cùng tháng (12 tháng)?',
    ['$12$', '$13$', '$24$', '$25$'],
    1,
    'Với $12$ chuồng (tháng), cần tối thiểu $12 + 1 = 13$ sinh viên để chắc chắn có ít nhất 1 tháng chứa $\\ge 2$ người.'
  ),
  mkBankQ(
    'mock-m2-12',
    'MATH201',
    'Số nghiệm nguyên không âm của phương trình $x_1 + x_2 + x_3 = 7$ (bài toán chia kẹo Euler / Stars and Bars) là bao nhiêu?',
    ['$C(9, 2) = 36$', '$C(7, 3) = 35$', '$C(10, 3) = 120$', '$7^3 = 343$'],
    0,
    'Số nghiệm nguyên không âm của $x_1 + \\dots + x_k = n$ là $C(n + k - 1, k - 1) = C(7 + 3 - 1, 2) = C(9, 2) = 36$.'
  ),
  mkBankQ(
    'mock-m2-13',
    'MATH201',
    'Trong khai triển nhị thức Newton $(x + y)^6$, hệ số của số hạng $x^4 y^2$ là bao nhiêu?',
    ['$6$', '$15$', '$20$', '$30$'],
    1,
    'Hệ số của $x^4 y^2$ là $C(6, 2) = \\frac{6 \\times 5}{2} = 15$.'
  ),
  mkBankQ(
    'mock-m2-14',
    'MATH201',
    'Cho hệ thức truy hồi $a_n = 2a_{n-1}$ với $a_0 = 3$. Công thức số hạng tổng quát $a_n$ là gì?',
    ['$a_n = 3 + 2n$', '$a_n = 3 \\cdot 2^n$', '$a_n = 2 \\cdot 3^n$', '$a_n = 6^n$'],
    1,
    'Đây là cấp số nhân với công bội $2$ và $a_0 = 3$, nên $a_n = 3 \\cdot 2^n$.'
  ),
  mkBankQ(
    'mock-m2-15',
    'MATH201',
    'Theo Định lý Bắt tay (Handshaking Lemma) trong đồ thị vô hướng $G = (V, E)$, tổng bậc của tất cả các đỉnh $\\sum_{v \\in V} \\deg(v)$ luôn bằng:',
    ['$|E|$', '$2|E|$', '$|V| - 1$', '$|V|(|V|-1)$'],
    1,
    'Mỗi cạnh nối 2 đầu mút nên đóng góp $2$ vào tổng bậc của đồ thị -> $\\sum \\deg(v) = 2|E|$ (luôn là số chẵn).'
  ),
  mkBankQ(
    'mock-m2-16',
    'MATH201',
    'Hệ quả trực tiếp từ Định lý Bắt tay là: trong mọi đồ thị vô hướng, số lượng đỉnh có bậc LẺ luôn là:',
    ['Một số lẻ', 'Một số chẵn', 'Bằng đúng $2$', 'Bằng $0$'],
    1,
    'Vì tổng bậc toàn đồ thị bằng $2|E|$ (số chẵn), nên số các đỉnh bậc lẻ bắt buộc phải là số chẵn.'
  ),
  mkBankQ(
    'mock-m2-17',
    'MATH201',
    'Đồ thị đầy đủ $K_n$ (mọi cặp đỉnh phân biệt đều có cạnh nối) có bao nhiêu cạnh?',
    ['$n(n - 1)$', '$\\frac{n(n - 1)}{2}$', '$n - 1$', '$2^n$'],
    1,
    'Mỗi cạnh tương ứng một cặp 2 đỉnh trong $n$ đỉnh -> $C(n, 2) = \\frac{n(n - 1)}{2}$ cạnh.'
  ),
  mkBankQ(
    'mock-m2-18',
    'MATH201',
    'Một cây (Tree) gồm $n$ đỉnh ($n \\ge 1$) luôn có đúng bao nhiêu cạnh?',
    ['$n$', '$n - 1$', '$n + 1$', '$2n - 1$'],
    1,
    'Cây là đồ thị vô hướng liên thông không chu trình; mọi cây $n$ đỉnh luôn có đúng $n - 1$ cạnh.'
  ),
  mkBankQ(
    'mock-m2-19',
    'MATH201',
    'Một đồ thị vô hướng liên thông có CHU TRÌNH EULER (đi qua mỗi cạnh đúng 1 lần và quay về đỉnh xuất phát) khi và chỉ khi:',
    [
      'Mọi đỉnh đều có bậc chẵn',
      'Có đúng 2 đỉnh bậc lẻ',
      'Đồ thị không có chu trình',
      'Mọi đỉnh đều có bậc $\\ge n/2$',
    ],
    0,
    'Định lý Euler: đồ thị vô hướng liên thông có chu trình Euler $\\iff$ mọi đỉnh có bậc chẵn (có đường đi Euler không khép kín $\\iff$ có đúng 2 đỉnh bậc lẻ).'
  ),
  mkBankQ(
    'mock-m2-20',
    'MATH201',
    'Khác biệt cơ bản giữa chu trình Euler và chu trình Hamilton là gì?',
    [
      'Euler đi qua mỗi ĐỈNH đúng 1 lần; Hamilton đi qua mỗi CẠNH đúng 1 lần',
      'Euler đi qua mỗi CẠNH đúng 1 lần; Hamilton đi qua mỗi ĐỈNH đúng 1 lần',
      'Euler chỉ có ở cây; Hamilton chỉ có ở đồ thị có hướng',
      'Hai khái niệm là giống hệt nhau',
    ],
    1,
    'Euler quan tâm tới CẠNH (Edge — nhớ chữ E!), còn Hamilton đi qua mỗi ĐỈNH đúng 1 lần.'
  ),
  mkBankQ(
    'mock-m2-21',
    'MATH201',
    'Thuật toán duyệt đồ thị theo chiều rộng (BFS) sử dụng cấu trúc dữ liệu nào và tìm được gì trên đồ thị KHÔNG trọng số?',
    [
      'Stack (Ngăn xếp) — tìm cây khung nhỏ nhất',
      'Queue (Hàng đợi) — tìm đường đi ngắn nhất theo số cạnh từ đỉnh nguồn',
      'Priority Queue — tìm chu trình Hamilton',
      'Linked List — sắp xếp topo',
    ],
    1,
    'BFS mở rộng theo từng lớp khoảng cách nhờ hàng đợi (Queue), đảm bảo lần đầu chạm đỉnh đích là đường đi ít cạnh nhất.'
  ),
  mkBankQ(
    'mock-m2-22',
    'MATH201',
    'Thuật toán Dijkstra tìm đường đi ngắn nhất từ một nguồn KHÔNG đảm bảo đúng khi đồ thị có đặc điểm nào?',
    ['Đồ thị có chu trình dương', 'Đồ thị có cạnh trọng số âm', 'Đồ thị vô hướng', 'Đồ thị không đầy đủ'],
    1,
    'Dijkstra tham lam chốt khoảng cách nhỏ nhất từng đỉnh nên chỉ đúng khi mọi trọng số cạnh đều không âm ($w \\ge 0$). Nếu có cạnh âm phải dùng Bellman-Ford.'
  ),
  mkBankQ(
    'mock-m2-23',
    'MATH201',
    'Thuật toán Kruskal tìm Cây khung nhỏ nhất (MST) hoạt động dựa trên chiến lược nào?',
    [
      'Chọn các cạnh có trọng số lớn nhất trước',
      'Sắp xếp các cạnh tăng dần theo trọng số và lần lượt thêm cạnh nếu nó không tạo chu trình (kiểm tra bằng DSU)',
      'Duyệt BFS từ đỉnh bất kỳ',
      'Xóa ngẫu nhiên các đỉnh bậc lẻ',
    ],
    1,
    'Kruskal sắp xếp cạnh tăng dần và dùng Union-Find (DSU) để thêm $n - 1$ cạnh nhỏ nhất không tạo chu trình.'
  ),
  mkBankQ(
    'mock-m2-24',
    'MATH201',
    'Một đồ thị vô hướng là đồ thị hai phía (Bipartite Graph) khi và chỉ khi nó thỏa điều kiện nào?',
    [
      'Không chứa bất kỳ chu trình nào',
      'Không chứa chu trình độ dài LẺ',
      'Mọi đỉnh có bậc bằng 2',
      'Số đỉnh là số chẵn',
    ],
    1,
    'Đồ thị tô được bằng 2 màu (hai phía) $\\iff$ không tồn tại chu trình có số cạnh lẻ.'
  ),
  mkBankQ(
    'mock-m2-25',
    'MATH201',
    'Theo công thức Euler cho đồ thị phẳng liên thông có $v$ đỉnh, $e$ cạnh và $f$ miền (tính cả miền ngoài), đẳng thức nào luôn đúng?',
    ['$v + e - f = 2$', '$v - e + f = 2$', '$v + e + f = 2$', '$e - v + f = 2$'],
    1,
    'Công thức Euler cho đồ thị phẳng liên thông: $v - e + f = 2$.'
  ),
  mkBankQ(
    'mock-m2-26',
    'MATH201',
    'Sắp xếp Topo (Topological Sort) chỉ tồn tại trên loại đồ thị nào?',
    [
      'Đồ thị vô hướng liên thông',
      'Đồ thị có hướng không chu trình (DAG)',
      'Đồ thị đầy đủ $K_n$',
      'Đồ thị có chu trình Euler',
    ],
    1,
    'Nếu có chu trình có hướng thì không thể sắp thứ tự tuyến tính mọi cạnh $(u, v)$ sao cho $u$ đứng trước $v$; do đó chỉ tồn tại trên DAG.'
  ),
  mkBankQ(
    'mock-m2-27',
    'MATH201',
    'Với đồ thị biểu diễn bằng Danh sách kề (Adjacency List), độ phức tạp thời gian của thuật toán DFS / BFS duyệt toàn bộ đồ thị là:',
    ['$O(V^2)$', '$O(V + E)$', '$O(V \\cdot E)$', '$O(E \\log V)$'],
    1,
    'Mỗi đỉnh được thăm tối đa 1 lần và mỗi cạnh được xét tối đa 2 lần (vô hướng) -> $O(V + E)$.'
  ),
  mkBankQ(
    'mock-m2-28',
    'MATH201',
    'Trong đại số Boolean, giá trị của biểu thức $A \\lor (A \\land B)$ rút gọn thành gì (Luật hấp thụ)?',
    ['$B$', '$A$', '$A \\land B$', '$1$'],
    1,
    'Theo luật hấp thụ (Absorption Law): $A \\lor (A \\land B) = A$ và $A \\land (A \\lor B) = A$.'
  ),
  mkBankQ(
    'mock-m2-29',
    'MATH201',
    'Số hoán vị của $n$ phần tử trong đó có $k$ phần tử giống hệt nhau (hoán vị lặp) được tính bằng:',
    ['$n!$', '$\\frac{n!}{k!}$', '$n! \\cdot k!$', '$C(n, k)$'],
    1,
    'Chia cho $k!$ để loại bỏ các cách tráo đổi giữa $k$ phần tử giống hệt nhau.'
  ),
  mkBankQ(
    'mock-m2-30',
    'MATH201',
    'Tính $17 \\bmod 5$ và nghịch đảo modulo $3^{-1} \\pmod 7$ lần lượt là:',
    ['$2$ và $5$', '$2$ và $4$', '$3$ và $5$', '$1$ và $2$'],
    0,
    '$17 = 3 \\times 5 + 2 \\implies 17 \\bmod 5 = 2$. Và $3 \\times 5 = 15 \\equiv 1 \\pmod 7 \\implies 3^{-1} \\equiv 5 \\pmod 7$.'
  ),

  // ==================== WEB202: Phát triển Web hiện đại (30 câu) ====================
  mkBankQ(
    'mock-web-01',
    'WEB202',
    'Thứ tự in ra màn hình console của đoạn mã JavaScript Event Loop sau là gì?',
    ['A B C D', 'A D C B', 'A C D B', 'D A C B'],
    1,
    'Call Stack chạy đồng bộ `A` và `D` trước; sau đó Event Loop xả toàn bộ Microtask Queue (`C`) rồi mới lấy Macrotask `setTimeout` (`B`).',
    { language: 'javascript', snippet: 'console.log("A");\nsetTimeout(() => console.log("B"), 0);\nPromise.resolve().then(() => console.log("C"));\nconsole.log("D");' }
  ),
  mkBankQ(
    'mock-web-02',
    'WEB202',
    'Hàng đợi nào luôn được JavaScript Event Loop xả cạn TRƯỚC khi chuyển sang Macrotask tiếp theo hoặc render frame mới?',
    ['Macrotask Queue', 'Microtask Queue (`Promise.then`, `queueMicrotask`)', 'Animation Frame Queue', 'Network Buffer Queue'],
    1,
    'Microtask Queue có mức ưu tiên cao hơn Macrotask Queue và chạy hết ngay khi Call Stack trống.'
  ),
  mkBankQ(
    'mock-web-03',
    'WEB202',
    'Closure trong JavaScript là gì?',
    [
      'Cơ chế tự động đóng kết nối HTTP sau khi fetch xong',
      'Khả năng hàm con ghi nhớ và truy cập biến trong phạm vi từ vựng (lexical scope) của hàm bao ngoài kể cả khi hàm ngoài đã kết thúc',
      'Một kiểu dữ liệu tương tự `Map`',
      'Cách viết hàm mũi tên không có `return`',
    ],
    1,
    'Closure giữ tham chiếu tới Lexical Environment của hàm cha, là nền tảng của `debounce`, `memoize`, encapsulation và React Hooks.'
  ),
  mkBankQ(
    'mock-web-04',
    'WEB202',
    'Sự khác biệt chính giữa `Promise.all()` và `Promise.allSettled()` là gì?',
    [
      '`Promise.all` chạy tuần tự từng cái, còn `allSettled` chạy song song',
      '`Promise.all` reject ngay lập tức khi có 1 promise bị lỗi, còn `allSettled` đợi tất cả hoàn tất và trả về trạng thái `fulfilled`/`rejected` của từng cái',
      '`Promise.allSettled` chỉ nhận tối đa 2 promise',
      'Hai hàm hoạt động hoàn toàn giống nhau',
    ],
    1,
    '`Promise.all` fail-fast; `Promise.allSettled` luôn resolve sau khi mọi promise kết thúc dù thành công hay thất bại.'
  ),
  mkBankQ(
    'mock-web-05',
    'WEB202',
    'Trong React, vì sao KHÔNG nên dùng chỉ số mảng (`index`) làm `key` cho danh sách có thể thêm, xóa hoặc sắp xếp lại phần tử?',
    [
      'Vì `key` không được phép là kiểu số',
      'Vì khi thứ tự thay đổi, `index` giữ nguyên khiến React nhận nhầm component cũ và gắn sai state nội bộ (vd: ô input)',
      'Vì trình duyệt sẽ chặn render danh sách có `key` là số',
      'Vì `index` làm `useEffect` chạy vô hạn',
    ],
    1,
    'React dựa vào `key` ổn định (như `item.id`) để khớp phần tử cũ–mới trong Reconciliation; dùng `index` gây lệch state khi chèn/xóa đầu danh sách.'
  ),
  mkBankQ(
    'mock-web-06',
    'WEB202',
    'Trong React, hàm cleanup được `return` bên trong `useEffect` chạy vào thời điểm nào?',
    [
      'Chỉ chạy đúng 1 lần khi component mount',
      'Chạy trước mỗi lần effect chạy lại (khi dependency đổi) VÀ khi component unmount',
      'Chỉ chạy khi có lỗi runtime',
      'Chạy song song cùng lúc với `render`',
    ],
    1,
    'Cleanup function giúp hủy timer, event listener hoặc AbortController trước khi effect chạy lượt mới hoặc khi component bị gỡ khỏi DOM.'
  ),
  mkBankQ(
    'mock-web-07',
    'WEB202',
    'Vì sao khi cập nhật state phụ thuộc vào giá trị state trước đó nhiều lần liên tiếp trong React, nên viết `setCount(prev => prev + 1)` thay vì `setCount(count + 1)`?',
    [
      'Viết callback chạy nhanh hơn trên GPU',
      'React gộp (batch) các lần `setState`; dạng hàm updater luôn nhận giá trị `prev` mới nhất trong hàng đợi thay vì giá trị stale của lần render hiện tại',
      '`setCount(count + 1)` đã bị xóa ở React 18',
      'Dạng callback không gây re-render',
    ],
    1,
    'Functional updater `prev => prev + 1` tránh bug stale state khi nhiều cập nhật được batch trong cùng 1 sự kiện.'
  ),
  mkBankQ(
    'mock-web-08',
    'WEB202',
    'Điểm khác biệt cốt lõi giữa `useMemo` và `useCallback` trong React là gì?',
    [
      '`useMemo` ghi nhớ GIÁ TRỊ trả về của một hàm tính toán; `useCallback` ghi nhớ chính THAM CHIẾU HÀM đó giữa các lần render',
      '`useCallback` dùng cho CSS, `useMemo` dùng cho API',
      '`useMemo` chạy bất đồng bộ, `useCallback` chạy đồng bộ',
      'Không có sự khác biệt nào',
    ],
    0,
    '`useCallback(fn, deps)` về bản chất tương đương `useMemo(() => fn, deps)`.'
  ),
  mkBankQ(
    'mock-web-09',
    'WEB202',
    'Trong TypeScript, sự khác nhau quan trọng nhất giữa kiểu `unknown` và kiểu `any` là gì?',
    [
      '`unknown` không thể gán chuỗi vào được',
      '`unknown` an toàn kiểu (type-safe): bắt buộc thu hẹp kiểu (type narrowing) trước khi gọi thuộc tính/phương thức, còn `any` tắt kiểm tra kiểu',
      '`any` chỉ dùng trong hàm `async`',
      '`unknown` làm chậm tốc độ runtime của JavaScript',
    ],
    1,
    '`unknown` ép lập trình viên kiểm tra kiểu (`typeof`, `instanceof`, type guard) trước khi dùng, tránh lỗi runtime âm thầm như `any`.'
  ),
  mkBankQ(
    'mock-web-10',
    'WEB202',
    'Trong giao thức HTTP, sự khác biệt chuẩn giữa phương thức `PUT` và `PATCH` là gì?',
    [
      '`PUT` dùng để tạo mới, `PATCH` dùng để xóa',
      '`PUT` thay thế toàn bộ tài nguyên (và có tính idempotent), còn `PATCH` cập nhật một phần trường thay đổi',
      '`PATCH` không có request body',
      '`PUT` chỉ dùng cho file ảnh',
    ],
    1,
    '`PUT` gửi biểu diễn đầy đủ thay thế tài nguyên và gọi lặp nhiều lần cho kết quả như 1 lần (idempotent); `PATCH` gửi phần thay đổi cục bộ.'
  ),
  mkBankQ(
    'mock-web-11',
    'WEB202',
    'Mã trạng thái HTTP `401 Unauthorized` và `403 Forbidden` khác nhau như thế nào?',
    [
      '401 là lỗi máy chủ, 403 là không tìm thấy trang',
      '401 nghĩa là chưa xác thực danh tính (chưa đăng nhập / token hết hạn); 403 nghĩa là đã xác thực nhưng không đủ quyền truy cập',
      '401 dành cho GET, 403 dành cho POST',
      'Hai mã này hoàn toàn đồng nghĩa',
    ],
    1,
    '401 = Authentication thiếu/sai; 403 = Authorization bị từ chối dù hệ thống biết bạn là ai.'
  ),
  mkBankQ(
    'mock-web-12',
    'WEB202',
    'Cơ chế CORS (Cross-Origin Resource Sharing) được thực thi bởi ai?',
    [
      'Chỉ bởi cơ sở dữ liệu PostgreSQL',
      'Bởi trình duyệt Web (Browser) dựa trên các HTTP response header như `Access-Control-Allow-Origin` do server trả về',
      'Bởi bộ định tuyến Wi-Fi',
      'Chỉ áp dụng cho ứng dụng `curl` trên terminal',
    ],
    1,
    'CORS là chính sách bảo vệ của trình duyệt nhằm kiểm soát việc một origin đọc phản hồi từ origin khác.'
  ),
  mkBankQ(
    'mock-web-13',
    'WEB202',
    'Để phòng chống tấn công XSS (Cross-Site Scripting) khi hiển thị dữ liệu do người dùng nhập vào trong React, thực hành nào là đúng?',
    [
      'Luôn dùng `dangerouslySetInnerHTML` để hiển thị cho đẹp',
      'Render dữ liệu qua JSX binding `{userText}` (React tự escape HTML) và tránh chèn raw HTML chưa sanitize',
      'Lưu dữ liệu người dùng vào `localStorage`',
      'Tắt HTTPS trên server',
    ],
    1,
    'JSX tự động escape ký tự đặc biệt `<`, `>`, `&`, ngăn trình duyệt thực thi thẻ `<script>` độc hại.'
  ),
  mkBankQ(
    'mock-web-14',
    'WEB202',
    'Cờ `HttpOnly` trên Cookie có tác dụng bảo mật gì?',
    [
      'Chỉ cho phép gửi Cookie qua HTTP không mã hóa',
      'Ngăn mã JavaScript phía client (`document.cookie`) đọc được Cookie, giảm rủi ro bị đánh cắp phiên khi xảy ra XSS',
      'Tự động mã hóa cơ sở dữ liệu',
      'Cho phép mọi domain khác đọc Cookie',
    ],
    1,
    'Cookie gắn `HttpOnly` vẫn được trình duyệt tự đính kèm vào HTTP request nhưng ẩn hoàn toàn trước JavaScript trên trang.'
  ),
  mkBankQ(
    'mock-web-15',
    'WEB202',
    'Cách phòng chống lỗi bảo mật SQL Injection triệt để và chuẩn nhất ở Backend là gì?',
    [
      'Nối chuỗi trực tiếp rồi xóa dấu cách',
      'Dùng truy vấn tham số hóa (Parameterized Queries / Prepared Statements)',
      'Ẩn tên bảng bằng CSS',
      'Chỉ dùng phương thức HTTP POST',
    ],
    1,
    'Parameterized Queries tách biệt hoàn toàn cấu trúc câu lệnh SQL với dữ liệu đầu vào, khiến chuỗi độc hại không thể biến thành lệnh SQL.'
  ),
  mkBankQ(
    'mock-web-16',
    'WEB202',
    'Trong PostgreSQL, khi tạo Composite B-Tree Index cho câu lệnh `WHERE domain = \'it\' AND created_at > \'2026-01-01\'`, thứ tự cột tối ưu nhất là:',
    ['`(created_at, domain)`', '`(domain, created_at)`', 'Thứ tự nào cũng như nhau', 'Phải tạo 2 index riêng cho từng cột luôn tốt hơn'],
    1,
    'Nguyên tắc Equality-before-Range: đặt cột lọc bằng `=` (`domain`) trước, cột lọc theo khoảng `>` (`created_at`) sau để cây B-Tree thu hẹp vùng quét tốt nhất.'
  ),
  mkBankQ(
    'mock-web-17',
    'WEB202',
    'Trong CSS, độ ưu tiên (Specificity) của bộ chọn nào sau đây là CAO NHẤT?',
    ['`div p` (element selector)', '`.card .title` (class selector)', '`#header .nav` (ID + class selector)', '`*` (universal selector)'],
    2,
    'Thứ tự Specificity chuẩn: Inline style > ID (`#header`) > Class/Pseudo-class (`.nav`) > Element (`div`).'
  ),
  mkBankQ(
    'mock-web-18',
    'WEB202',
    'Trong CSS Flexbox, thuộc tính `justify-content` và `align-items` căn chỉnh phần tử theo hai trục nào?',
    [
      '`justify-content` luôn căn ngang, `align-items` luôn căn dọc bất kể `flex-direction`',
      '`justify-content` căn theo trục chính (Main Axis), `align-items` căn theo trục phụ (Cross Axis)',
      'Cả hai đều căn theo trục chính',
      'Chỉ có tác dụng trong CSS Grid',
    ],
    1,
    'Khi `flex-direction: column`, trục chính là trục dọc nên `justify-content` sẽ căn theo chiều dọc còn `align-items` căn theo chiều ngang.'
  ),
  mkBankQ(
    'mock-web-19',
    'WEB202',
    'Chỉ số Core Web Vitals nào đo mức độ xô lệch bố cục bất ngờ của trang web khi tài nguyên/ảnh tải chậm?',
    ['LCP (Largest Contentful Paint)', 'CLS (Cumulative Layout Shift)', 'TTFB (Time to First Byte)', 'FCP (First Contentful Paint)'],
    1,
    'CLS đo tổng mức dịch chuyển bố cục ngoài ý muốn; luôn khai báo `width`/`height` hoặc `aspect-ratio` cho ảnh để giữ CLS thấp.'
  ),
  mkBankQ(
    'mock-web-20',
    'WEB202',
    'Sự khác biệt chính giữa `localStorage` và `sessionStorage` trong trình duyệt là gì?',
    [
      '`sessionStorage` lưu vĩnh viễn ngay cả khi tắt máy',
      '`localStorage` giữ dữ liệu bền vững giữa các lần đóng mở trình duyệt; `sessionStorage` chỉ tồn tại trong phạm vi 1 tab/phiên hiện tại',
      '`localStorage` tự gửi kèm mọi HTTP request như Cookie',
      '`sessionStorage` có dung lượng không giới hạn',
    ],
    1,
    '`sessionStorage` bị xóa khi đóng tab; cả hai đều lưu dạng key-value string ở phía client và KHÔNG tự đính kèm vào HTTP request.'
  ),
  mkBankQ(
    'mock-web-21',
    'WEB202',
    'Sự khác biệt giữa kỹ thuật `debounce` và `throttle` khi xử lý sự kiện UI (như gõ ô tìm kiếm vs cuộn trang) là gì?',
    [
      '`debounce` đợi người dùng ngừng thao tác một khoảng thời gian mới gọi hàm; `throttle` giới hạn hàm chỉ chạy tối đa 1 lần mỗi khoảng thời gian cố định',
      '`throttle` chỉ chạy 1 lần duy nhất suốt đời trang web',
      '`debounce` dùng cho CSS, `throttle` dùng cho SQL',
      'Hai kỹ thuật giống hệt nhau',
    ],
    0,
    'Dùng `debounce` cho search input (tránh gọi API mỗi phím gõ) và `throttle` cho scroll/resize để giữ nhịp mượt mà.'
  ),
  mkBankQ(
    'mock-web-22',
    'WEB202',
    'Vì sao thẻ HTML ngữ nghĩa (Semantic HTML như `<main>`, `<nav>`, `<article>`, `<button>`) quan trọng hơn việc dùng toàn bộ thẻ `<div>`?',
    [
      'Thẻ ngữ nghĩa tự động thêm màu nền đẹp',
      'Cải thiện khả năng truy cập (Accessibility cho screen reader), hỗ trợ phím bàn phím chuẩn và tăng chất lượng SEO',
      'Trình duyệt không render được quá 50 thẻ `<div>`',
      'Thẻ ngữ nghĩa thay thế hoàn toàn JavaScript',
    ],
    1,
    'Semantic HTML giúp trình đọc màn hình, công cụ tìm kiếm và điều hướng bàn phím hiểu đúng vai trò từng vùng giao diện.'
  ),
  mkBankQ(
    'mock-web-23',
    'WEB202',
    'Đoạn code JavaScript sau in ra kết quả nào?',
    ['`3 3 3`', '`0 1 2`', '`1 2 3`', '`undefined undefined undefined`'],
    1,
    'Từ khóa `let` tạo phạm vi khối (block scope) riêng cho mỗi vòng lặp `for`, nên mỗi callback nhớ đúng giá trị `i` của lượt đó (`0`, `1`, `2`). Nếu dùng `var` mới in ra `3 3 3`.',
    { language: 'javascript', snippet: 'for (let i = 0; i < 3; i++) {\n  setTimeout(() => console.log(i), 0);\n}' }
  ),
  mkBankQ(
    'mock-web-24',
    'WEB202',
    'Trong JavaScript, phép so sánh `===` khác `==` ở điểm nào?',
    [
      '`===` so sánh cả giá trị LẪN kiểu dữ liệu (không ép kiểu ngầm), còn `==` có thể ép kiểu ngầm',
      '`==` nhanh hơn `===` nhiều lần',
      '`===` chỉ so sánh được hai Object',
      'Không có khác biệt giữa hai toán tử',
    ],
    0,
    'Luôn ưu tiên `===` để tránh các kết quả ép kiểu bất ngờ như `0 == ""` hoặc `"0" == false` cho ra `true`.'
  ),
  mkBankQ(
    'mock-web-25',
    'WEB202',
    'Trong kiến trúc REST API, nguyên tắc Stateless (phi trạng thái) có nghĩa là gì?',
    [
      'Server không được lưu dữ liệu vào Database',
      'Mỗi request từ client phải chứa đầy đủ thông tin cần thiết (như token xác thực) để server xử lý độc lập mà không dựa vào bộ nhớ phiên trước đó',
      'Ứng dụng React không được dùng `useState`',
      'API chỉ trả về file tĩnh HTML',
    ],
    1,
    'Stateless giúp backend dễ dàng mở rộng ngang (horizontal scaling) vì bất kỳ server node nào cũng xử lý được request.'
  ),
  mkBankQ(
    'mock-web-26',
    'WEB202',
    'Trong Tailwind CSS / Responsive Design (mobile-first), lớp `grid-cols-1 md:grid-cols-3` có ý nghĩa gì?',
    [
      'Hiển thị 3 cột trên điện thoại và 1 cột trên máy tính',
      'Mặc định 1 cột trên màn hình nhỏ, và chuyển sang 3 cột từ breakpoint `md` (768px) trở lên',
      'Luôn ẩn phần tử trên màn hình lớn',
      'Chia màn hình thành 4 cột đều nhau',
    ],
    1,
    'Tailwind theo nguyên lý mobile-first: class không prefix áp dụng cho mọi kích thước, còn `md:` kích hoạt từ `min-width: 768px` trở lên.'
  ),
  mkBankQ(
    'mock-web-27',
    'WEB202',
    'Trong React, khái niệm "Lifting State Up" dùng để giải quyết tình huống nào?',
    [
      'Đưa state lên component cha gần nhất chung của hai component anh em cần chia sẻ và đồng bộ cùng một dữ liệu',
      'Chuyển toàn bộ state vào `window` global',
      'Xóa hết `useState` trong ứng dụng',
      'Tăng số lần render của component con',
    ],
    0,
    'Đặt single source of truth ở component cha chung rồi truyền dữ liệu + callback xuống qua props giúp các component con luôn đồng bộ.'
  ),
  mkBankQ(
    'mock-web-28',
    'WEB202',
    'Trong Vite / React SPA, kỹ thuật `React.lazy()` kết hợp `<Suspense>` mang lại lợi ích chính nào?',
    [
      'Tự động sửa lỗi cú pháp TypeScript',
      'Tách mã (Code Splitting) để chỉ tải bundle JavaScript của trang/view khi người dùng thực sự mở tới, giúp tải trang ban đầu nhanh hơn',
      'Thay thế hoàn toàn HTTP request',
      'Biên dịch React thành mã C++',
    ],
    1,
    'Lazy loading giảm kích thước gói JS khởi tạo (initial bundle), cải thiện thời gian tải đầu tiên.'
  ),
  mkBankQ(
    'mock-web-29',
    'WEB202',
    'Trong trình duyệt, thuộc tính `box-sizing: border-box;` thay đổi cách tính kích thước phần tử CSS như thế nào?',
    [
      '`width` và `height` khai báo đã BAO GỒM cả `padding` và `border`, giúp bố cục không bị phình vượt khung',
      'Loại bỏ hoàn toàn `border` khỏi phần tử',
      'Gộp `margin` vào trong `width`',
      'Chỉ áp dụng cho thẻ `<img>`',
    ],
    0,
    'Với `border-box`, một khối `width: 200px; padding: 20px; border: 2px solid;` vẫn có tổng chiều rộng đúng `200px`.'
  ),
  mkBankQ(
    'mock-web-30',
    'WEB202',
    'Khi dùng `fetch(url)` trong JavaScript, nếu server trả về HTTP `404 Not Found` hoặc `500 Internal Server Error`, `fetch` sẽ hành xử thế nào?',
    [
      'Tự động reject Promise và nhảy ngay vào `catch`',
      'Vẫn resolve Promise với `response.ok === false`, nên cần kiểm tra `if (!res.ok) throw new Error(...)`',
      'Tự động thử lại 5 lần trước khi báo lỗi',
      'Trả về `null` thay vì Response object',
    ],
    1,
    '`fetch()` chỉ reject khi gặp lỗi mạng (mất mạng, CORS bị chặn); mọi phản hồi HTTP 4xx/5xx đều resolve với `res.ok === false`.'
  ),

  // ==================== ENG101: Tiếng Anh TOEIC 0 -> 800+ (30 câu) ====================
  mkBankQ(
    'mock-eng-01',
    'ENG101',
    '[TOEIC Part 5 · Thì động từ] By the time the regional director arrives next Tuesday, the logistics team ______ all warehouse inventory audits.',
    ['completes', 'completed', 'will have completed', 'has been completing'],
    2,
    'Cấu trúc dấu hiệu tương lai hoàn thành chuẩn TOEIC: `By the time + S + V(hiện tại đơn), S + will have + V3/ed` (diễn tả hành động hoàn tất trước một mốc trong tương lai).'
  ),
  mkBankQ(
    'mock-eng-02',
    'ENG101',
    '[TOEIC Part 5 · Hòa hợp S-V] The number of corporate clients requesting customized software training ______ steadily since the beginning of the fiscal year.',
    ['have increased', 'has increased', 'are increasing', 'were increased'],
    1,
    'Cụm `The number of + N số nhiều` luôn đi với động từ SỐ ÍT, kết hợp dấu hiệu `since + mốc thời gian` -> dùng hiện tại hoàn thành số ít `has increased`.'
  ),
  mkBankQ(
    'mock-eng-03',
    'ENG101',
    '[TOEIC Part 5 · Thì quá khứ] Ms. Lin ______ as the chief financial analyst in Singapore for six years before she transferred to the Tokyo headquarters.',
    ['works', 'has worked', 'had worked', 'will work'],
    2,
    'Hai hành động trong quá khứ: làm việc 6 năm ở Singapore xảy ra và kéo dài TRƯỚC khi chuyển sang Tokyo (`before she transferred`) -> dùng quá khứ hoàn thành `had worked`.'
  ),
  mkBankQ(
    'mock-eng-04',
    'ENG101',
    '[TOEIC Part 5 · Thì & Mệnh đề thời gian] Please notify the front desk as soon as the keynote speaker ______ at the convention center.',
    ['will arrive', 'arrives', 'arrived', 'is going to arrive'],
    1,
    'Trong mệnh đề trạng ngữ chỉ thời gian (`as soon as`, `when`, `until`, `once`), KHÔNG dùng `will` mà chia thì hiện tại đơn (`arrives`) để chỉ tương lai.'
  ),
  mkBankQ(
    'mock-eng-05',
    'ENG101',
    '[TOEIC Part 5 · Từ loại 5 giây] Customers who submit their warranty registration online will receive a ______ confirmation email within ten minutes.',
    ['prompt', 'promptly', 'promptness', 'prompted'],
    0,
    'Cấu trúc `a + [Adj] + Noun phrase (confirmation email)`: cần một TÍNH TỪ bổ nghĩa cho cụm danh từ `confirmation email` -> chọn `prompt` (nhanh chóng, kịp thời).'
  ),
  mkBankQ(
    'mock-eng-06',
    'ENG101',
    '[TOEIC Part 5 · Từ loại 5 giây] The newly upgraded conveyor system operates much more ______ than the previous model, cutting energy usage by 18 percent.',
    ['efficient', 'efficiency', 'efficiently', 'efficiencies'],
    2,
    'Động từ thường `operates` cần một TRẠNG TỪ bổ nghĩa (`more + Adv + than`) -> chọn `efficiently`.'
  ),
  mkBankQ(
    'mock-eng-07',
    'ENG101',
    '[TOEIC Part 5 · Từ loại 5 giây] Strict ______ with international safety regulations is mandatory for all pharmaceutical suppliers.',
    ['comply', 'compliant', 'compliance', 'compliantly'],
    2,
    'Sau tính từ `Strict` và trước giới từ `with` cần một DANH TỪ làm chủ ngữ chính -> `compliance with` (sự tuân thủ theo).'
  ),
  mkBankQ(
    'mock-eng-08',
    'ENG101',
    '[TOEIC Part 5 · Từ loại 5 giây] Because of the unexpected surge in autumn orders, the factory had to hire ______ assembly workers on short-term contracts.',
    ['addition', 'additional', 'additionally', 'add'],
    1,
    'Trước cụm danh từ `assembly workers` cần một TÍNH TỪ bổ nghĩa -> `additional` (bổ sung, thêm).'
  ),
  mkBankQ(
    'mock-eng-09',
    'ENG101',
    '[TOEIC Part 5 · Mệnh đề quan hệ] The quarterly revenue report, ______ was compiled by the accounting department, highlights strong growth in the European market.',
    ['that', 'which', 'what', 'whom'],
    1,
    'Mệnh đề quan hệ không xác định (sau dấu phẩy) chỉ vật KHÔNG được dùng `that` -> bắt buộc chọn `which`.'
  ),
  mkBankQ(
    'mock-eng-10',
    'ENG101',
    '[TOEIC Part 5 · Rút gọn mệnh đề] All reimbursement requests ______ after the 25th of the month will be processed during the next payroll cycle.',
    ['submitting', 'submitted', 'submit', 'are submitted'],
    1,
    'Câu đã có động từ chính `will be processed`, nên chỗ trống là rút gọn mệnh đề quan hệ mang nghĩa BỊ ĐỘNG (`which are submitted`) -> dùng phân từ hai `submitted`.'
  ),
  mkBankQ(
    'mock-eng-11',
    'ENG101',
    '[TOEIC Part 5 · Câu bị động] Next Monday morning, the lobby elevators ______ for routine inspection and cable replacement.',
    ['will close', 'will be closed', 'have closed', 'are closing'],
    1,
    'Chủ ngữ chỉ vật `the lobby elevators` (thang máy sảnh) chịu tác động đóng cửa để kiểm tra -> chia bị động tương lai đơn `will be closed`.'
  ),
  mkBankQ(
    'mock-eng-12',
    'ENG101',
    '[TOEIC Part 5 · Đại từ quan hệ sở hữu] Applicants ______ portfolios demonstrate experience in mobile interface design will be prioritized for interviews.',
    ['who', 'whom', 'whose', 'which'],
    2,
    'Phía sau chỗ trống là danh từ `portfolios` (hồ sơ năng lực thuộc về các ứng viên) -> dùng đại từ quan hệ sở hữu `whose` (`whose + N`).'
  ),
  mkBankQ(
    'mock-eng-13',
    'ENG101',
    '[TOEIC Part 5 · Liên từ vs Giới từ] ______ the heavy snowfall delayed regional freight trucks, every priority parcel arrived before the client deadline.',
    ['Despite', 'Although', 'Because of', 'During'],
    1,
    'Phía sau là một mệnh đề hoàn chỉnh (`the heavy snowfall delayed regional freight trucks`) mang nghĩa tương phản -> chọn liên từ `Although` (còn `Despite`/`Because of`/`During` đi với cụm danh từ).'
  ),
  mkBankQ(
    'mock-eng-14',
    'ENG101',
    '[TOEIC Part 5 · Giới từ] ______ the renovation of the main auditorium, this Friday\'s town hall meeting has been relocated to Conference Room C.',
    ['Due to', 'Because', 'Even though', 'Since'],
    0,
    'Phía sau là cụm danh từ `the renovation of the main auditorium` (không có động từ chia thì) chỉ nguyên nhân -> dùng giới từ `Due to`.'
  ),
  mkBankQ(
    'mock-eng-15',
    'ENG101',
    '[TOEIC Part 5 · Liên từ tương phản] ______ the marketing team focused on digital campaigns, the sales division concentrated on direct enterprise outreach.',
    ['However', 'Whereas', 'Nevertheless', 'Despite'],
    1,
    'Cần một liên từ phụ thuộc nối 2 mệnh đề tương phản trong CÙNG một câu -> chọn `Whereas` (= trong khi đó). `However` và `Nevertheless` là trạng từ liên kết, không nối trực tiếp 2 mệnh đề chỉ bằng dấu phẩy.'
  ),
  mkBankQ(
    'mock-eng-16',
    'ENG101',
    '[TOEIC Part 5 · Giới từ điều kiện] Guests may cancel their hotel reservations without penalty ______ they provide notice at least 48 hours in advance.',
    ['provided that', 'in spite of', 'regardless of', 'prior to'],
    0,
    '`provided that` (= miễn là, với điều kiện là) là liên từ điều kiện nối mệnh đề `they provide notice...`; ba đáp án còn lại đều là giới từ đi với cụm danh từ.'
  ),
  mkBankQ(
    'mock-eng-17',
    'ENG101',
    '[TOEIC Part 6 · Email nội bộ] "Dear Staff, Our IT team will migrate all shared folders to the new cloud server this Saturday from 10:00 P.M. to 2:00 A.M. ______, employees will not be able to access archived project files during that four-hour window."',
    ['Consequently', 'In contrast', 'Otherwise', 'For instance'],
    0,
    'Câu sau nêu HỆ QUẢ trực tiếp của việc di chuyển máy chủ (không thể truy cập file lưu trữ trong 4 giờ đó) -> chọn trạng từ liên kết chỉ kết quả `Consequently`.'
  ),
  mkBankQ(
    'mock-eng-18',
    'ENG101',
    '[TOEIC Part 6 · Thông báo khách hàng] "Thank you for renewing your annual Horizon Business Journal subscription. Your updated billing statement is ______ to this email for your accounting records."',
    ['enclosed', 'attached', 'installed', 'assigned'],
    1,
    'Trong email điện tử TOEIC, collocation chuẩn là `attached to this email` (đính kèm vào email); còn `enclosed` dùng cho phong bì thư giấy (`enclosed in this envelope`).'
  ),
  mkBankQ(
    'mock-eng-19',
    'ENG101',
    '[TOEIC Part 6 · Điền câu mạch văn] "To reduce plastic waste across our offices, we are replacing single-use cups in all break rooms with reusable ceramic mugs. ______ Employees who bring their own tumblers will also receive a 15% discount at the lobby café."',
    [
      'The cafeteria menu will be printed in color starting next month.',
      'Each staff member will receive two complimentary mugs at the reception desk on Monday.',
      'Our previous supplier closed its overseas warehouse last winter.',
      'Please submit your vacation request forms to Human Resources.',
    ],
    1,
    'Câu điền cần nối tiếp mạch thông tin về việc phát cốc sứ tái sử dụng (`reusable ceramic mugs`) -> phương án B giải thích cách nhân viên nhận cốc miễn phí, liên kết mượt với câu sau (`also receive a 15% discount`).'
  ),
  mkBankQ(
    'mock-eng-20',
    'ENG101',
    '[TOEIC Part 6 · Thư phản hồi đơn hàng] "We apologize for the delay in shipping Order #4829. To compensate for the inconvenience, we have ______ the express delivery fee from your final invoice."',
    ['waived', 'charged', 'extended', 'drafted'],
    0,
    '`waive a fee` (miễn phí/bỏ khoản phí) là collocation kinh điển trong TOEIC khi công ty xin lỗi và bồi thường cho khách hàng.'
  ),
  mkBankQ(
    'mock-eng-21',
    'ENG101',
    '[TOEIC · Collocation Nhân sự] Candidates who have completed at least three years of project coordination are ______ for the senior operations supervisor position.',
    ['eligible', 'capable', 'available', 'accessible'],
    0,
    'Collocation chuẩn TOEIC HR: `be eligible for + N` (đủ điều kiện/tiêu chuẩn cho vị trí hoặc quyền lợi gì). Lưu ý `capable` đi với `of`.'
  ),
  mkBankQ(
    'mock-eng-22',
    'ENG101',
    '[TOEIC · Collocation Hợp đồng] Both parties must sign the revised service agreement before the current contract ______ on December 31.',
    ['expires', 'resigns', 'retires', 'cancels'],
    0,
    'Hợp đồng/thẻ/giấy phép hết hạn dùng nội động từ `expire` (`the contract expires on...`). `resign`/`retire` chỉ dùng cho người.'
  ),
  mkBankQ(
    'mock-eng-23',
    'ENG101',
    '[TOEIC · Collocation Tài chính] After reviewing the third-quarter expenditures, the board decided to ______ additional funds to the research and development division.',
    ['allocate', 'appoint', 'assemble', 'accumulate'],
    0,
    '`allocate funds/budget/resources to + bộ phận/dự án` (phân bổ ngân sách/nguồn lực) là cụm từ tần suất cực cao ở mức 650–800+ TOEIC.'
  ),
  mkBankQ(
    'mock-eng-24',
    'ENG101',
    '[TOEIC · Collocation Logistics] Please inspect the exterior packaging upon delivery and report any missing ______ to our customer care team within 24 hours.',
    ['merchandise', 'merchandises', 'merchant', 'merchandising'],
    0,
    '`merchandise` (hàng hóa) là danh từ KHÔNG đếm được trong TOEIC (không thêm `-s`), dùng thay thế tự nhiên cho `goods/items`.'
  ),
  mkBankQ(
    'mock-eng-25',
    'ENG101',
    '[TOEIC Part 7 · Paraphrasing] Notice: "Parking permits for Building B must be renewed in person at the security office no later than Friday at 4:00 P.M. Online renewals are temporarily unavailable due to system maintenance." What is indicated about Building B parking permits?',
    [
      'They can be renewed through the company website until Friday.',
      'Drivers must visit the security office to extend them before the deadline.',
      'Building B parking lots are closed permanently for construction.',
      'Security staff will mail new permits directly to employees.',
    ],
    1,
    'Kỹ thuật Paraphrase Part 7: `in person at the security office` = `visit the security office`; `renewed ... no later than Friday` = `extend them before the deadline`.'
  ),
  mkBankQ(
    'mock-eng-26',
    'ENG101',
    '[TOEIC Part 7 · Câu hỏi NOT] Memo: "The Annual Design Expo will feature keynote talks by industry leaders, hands-on software workshops, and a portfolio review lounge. Complimentary refreshments will be served, though attendees must arrange their own hotel accommodations." What is NOT provided at the expo?',
    [
      'Interactive software workshops',
      'Free snacks and beverages',
      'Overnight lodging for participants',
      'Feedback sessions on design portfolios',
    ],
    2,
    'Câu hỏi `NOT`: bài nêu rõ `attendees must arrange their own hotel accommodations` (= tự lo chỗ ở qua đêm -> `Overnight lodging` KHÔNG được ban tổ chức cung cấp). Ba phương án còn lại đều được paraphrase chính xác.'
  ),
  mkBankQ(
    'mock-eng-27',
    'ENG101',
    '[TOEIC Part 7 · Suy luận đa thông tin] Email 1 (May 2): "Standard shipping ($12) takes 5 business days; orders over $150 qualify for free standard shipping." Receipt (May 3): "Order subtotal: $165. Customer selected Express Next-Day Delivery ($28)." How much did the customer pay in total?',
    ['$150', '$165', '$177', '$193'],
    3,
    'Bẫy nối thông tin Part 7 (Double Passage): đơn $165 chỉ được miễn phí cho **Standard shipping**, nhưng khách chọn **Express Next-Day Delivery ($28)** nên tổng thanh toán là `$165 + $28 = $193`.'
  ),
  mkBankQ(
    'mock-eng-28',
    'ENG101',
    '[TOEIC 800+ · Đảo ngữ điều kiện] ______ any technical issues occur during the live product demonstration, our engineering team is standing by in the control room.',
    ['Should', 'Were', 'Had', 'Unless'],
    0,
    'Đảo ngữ câu điều kiện loại 1 (trang trọng trong thông báo/hướng dẫn TOEIC): `Should + S + V(nguyên mẫu), mệnh đề chính` (= `If any technical issues should occur...`).'
  ),
  mkBankQ(
    'mock-eng-29',
    'ENG101',
    '[TOEIC 800+ · Thức giả định Subjunctive] The quality assurance committee recommended that every shipment ______ a secondary temperature check prior to boarding.',
    ['undergoes', 'undergo', 'underwent', 'to undergo'],
    1,
    'Thức giả định chuẩn 800+ TOEIC: `recommend / insist / request / suggest + that + S + V(nguyên mẫu không "to")` (dù chủ ngữ số ít `every shipment` vẫn dùng `undergo`).'
  ),
  mkBankQ(
    'mock-eng-30',
    'ENG101',
    '[TOEIC 800+ · Đảo ngữ phủ định] Not only ______ the production cost per unit, but the new composite material also doubled the battery lifespan.',
    ['the supplier lowered', 'did the supplier lower', 'lowered the supplier', 'has the supplier lowering'],
    1,
    'Đảo ngữ với `Not only` đứng đầu câu: `Not only + trợ động từ (did) + S (the supplier) + V nguyên mẫu (lower), but S also + V`.'
  ),
  // ==================== ENG101 V2 Bổ sung (+20 câu Reduced Forms, Skip & Recover, Collocation, 800+) ====================
  mkBankQ(
    'mock-eng-31',
    'ENG101',
    '[Part 5 · Thức giả định 800+] The compliance officer recommended that every branch ______ a mock cybersecurity audit before July.',
    ['conducts', 'conduct', 'conducted', 'to conduct'],
    1,
    'Sau `recommend / insist / suggest / demand + that + S`, động từ luôn ở dạng nguyên mẫu không `to` (`conduct`).'
  ),
  mkBankQ(
    'mock-eng-32',
    'ENG101',
    '[Part 5 · Cụm danh từ & Giới từ] ______ the unexpected shortage of shipping containers, the factory maintained a 97% on-time dispatch rate.',
    ['Although', 'Despite', 'Because', 'Whereas'],
    1,
    'Sau chỗ trống chỉ là cụm danh từ ("the unexpected shortage..."), không có mệnh đề chia thì nên chọn giới từ `Despite`.'
  ),
  mkBankQ(
    'mock-eng-33',
    'ENG101',
    '[Part 5 · Từ dễ nhầm] All registered summit participants will receive a ______ digital handbook valued at $49.',
    ['complementary', 'complimentary', 'comparable', 'competitive'],
    1,
    '`complimentary` (chữ `i`) nghĩa là **miễn phí tặng kèm**; còn `complementary` (chữ `e`) nghĩa là bổ sung tương hỗ.'
  ),
  mkBankQ(
    'mock-eng-34',
    'ENG101',
    '[Part 5 · Đại từ quan hệ sau giới từ] The vendor ______ we awarded the annual catering contract has served downtown firms for over fifteen years.',
    ['to that', 'to whom', 'which', 'who'],
    1,
    '`award [contract] TO [vendor]`: khi đưa giới từ `to` lên trước đại từ quan hệ không dùng `that`; chỉ có `to whom` hợp lệ ngữ pháp trong 4 phương án.'
  ),
  mkBankQ(
    'mock-eng-35',
    'ENG101',
    '[Part 5 · Tính từ đuôi -ly] Regular ______ maintenance inspections prevent costly downtime on the main packaging line.',
    ['month', 'monthly', 'months', 'monthlong'],
    1,
    '`monthly` là tính từ đuôi `-ly` mang nghĩa "hàng tháng", đứng trước cụm danh từ `maintenance inspections`.'
  ),
  mkBankQ(
    'mock-eng-36',
    'ENG101',
    '[Part 5 · Đảo ngữ điều kiện loại 3] ______ the procurement team verified the Customs code on Friday, the cargo would have cleared customs yesterday.',
    ['If', 'Had', 'Should', 'Were'],
    1,
    'Đảo ngữ điều kiện loại 3 bỏ `If`: `Had + S (the procurement team) + V3 (verified)..., S + would have V3`.'
  ),
  mkBankQ(
    'mock-eng-37',
    'ENG101',
    '[Track A · Reduced Forms Nghe] Trong hội thoại Part 3 nói nhanh: *"We coulda saved twenty minutes if we\'d taken the express shuttle."* Cụm *"coulda"* là viết/đọc nuốt của cụm nào?',
    ['could not', 'could have', 'could be', 'could you'],
    1,
    'Trong phát âm tự nhiên tiếng Anh-Mỹ: `could have` $\\rightarrow$ `coulda` (`/ˈkʊd.ə/`), `should have` $\\rightarrow$ `shoulda`, `would have` $\\rightarrow$ `woulda`.'
  ),
  mkBankQ(
    'mock-eng-38',
    'ENG101',
    '[Part 3–4 · Skip & Recover] Khi đang làm Part 3 mà bạn vô tình nghe sót đáp án câu đầu của một đoạn 3 câu, chiến thuật đúng nhất là gì?',
    [
      'Dừng 20 giây suy nghĩ lại câu vừa lỡ',
      'Bỏ qua ngay câu lỡ (chọn tạm 1 ô), tập trung nghe bắt ngay 2 câu sau và giữ 8s đọc trước cho cụm kế tiếp',
      'Nghe hết cả đề rồi quay lại khoanh Part 3',
      'Để trống cả cụm 3 câu đó',
    ],
    1,
    'Kỷ luật **Skip & Recover** bảo toàn tối đa số câu dễ phía sau và tránh sập dây chuyền tâm lý.'
  ),
  mkBankQ(
    'mock-eng-39',
    'ENG101',
    '[Part 5 · Collocation Công sở] Every subcontractor must adhere ______ the workplace safety standards outlined in Appendix C.',
    ['with', 'to', 'by', 'for'],
    1,
    'Nhớ cặp giới từ: `adhere TO = comply WITH = abide BY`.'
  ),
  mkBankQ(
    'mock-eng-40',
    'ENG101',
    '[Part 5 · Liên từ điều kiện] Guests may access the executive lounge ______ they present a valid boarding pass and loyalty card.',
    ['unless', 'provided that', 'otherwise', 'nevertheless'],
    1,
    '`provided that = as long as` ("miễn là / với điều kiện là").'
  ),
  mkBankQ(
    'mock-eng-41',
    'ENG101',
    '[Part 5 · Mệnh đề danh ngữ sau giới từ] The board is still debating ______ to expand into two Southeast Asian markets this autumn.',
    ['if', 'whether', 'that', 'what'],
    1,
    'Trước `to V` (`whether to expand`) và sau giới từ luôn dùng **`whether`**, không dùng `if` hay `that`.'
  ),
  mkBankQ(
    'mock-eng-42',
    'ENG101',
    '[Part 5 · Nhấn mạnh so sánh] The newly calibrated laser sensors operate ______ more accurately than the older optical models.',
    ['very', 'far', 'so', 'such'],
    1,
    'Chỉ dùng `much / far / even / significantly / slightly` trước so sánh hơn (`more accurately`), cấm dùng `very`.'
  ),
  mkBankQ(
    'mock-eng-43',
    'ENG101',
    '[Part 5 · Phân biệt Since + Quá khứ] Since the downtown subway extension opened in January, foot traffic at our flagship store ______ steadily.',
    ['grows', 'grew', 'has grown', 'had grown'],
    2,
    '`Since + Mệnh đề Quá khứ đơn` luôn đi với **Hiện tại hoàn thành (`has grown`)** ở mệnh đề chính.'
  ),
  mkBankQ(
    'mock-eng-44',
    'ENG101',
    '[Part 5 · Đuôi danh từ đặc biệt] Written ______ from your department head is required before transferring unused budget to Q4.',
    ['approve', 'approval', 'approved', 'approving'],
    1,
    'Sau tính từ `Written` cần Danh từ làm chủ ngữ -> `approval` (sự chấp thuận).'
  ),
  mkBankQ(
    'mock-eng-45',
    'ENG101',
    '[Part 5 · Giới từ 800+] ______ receipt of the signed lease, our property manager will hand over the electronic keycards.',
    ['Upon', 'During', 'While', 'Whereas'],
    0,
    '`Upon + Danh từ (receipt / arrival / submission)` = Ngay khi nhận được / Ngay khi hoàn tất.'
  ),
  mkBankQ(
    'mock-eng-46',
    'ENG101',
    '[Part 6 · Chọn từ vựng tài chính] Strong export demand allowed GreenGrid Corp. to double its operating profit ______ in the third quarter.',
    ['margin', 'border', 'edge', 'curb'],
    0,
    '`profit margin` (biên lợi nhuận) là cụm thuật ngữ kinh tế xuất hiện rất thường xuyên ở Part 6–7.'
  ),
  mkBankQ(
    'mock-eng-47',
    'ENG101',
    '[Quản lý 75p Reading] Để không bị thiếu giờ cho 3 đoạn kép/ba cuối Part 7, bạn nên hoàn thành xong toàn bộ 46 câu Part 5 & Part 6 trong khoảng bao nhiêu phút?',
    ['35 phút', 'Tối đa 18 phút (Part 5: 10p · Part 6: 8p)', '45 phút', '55 phút'],
    1,
    'Phân bổ chuẩn 800+: Part 5 (10p) + Part 6 (8p) + Part 7 đơn (25p) + Part 7 kép/ba (30p) + kiểm tra (2p) = 75 phút.'
  ),
  mkBankQ(
    'mock-eng-48',
    'ENG101',
    '[Part 5 · Cụm phân từ rút gọn] ______ by independent engineers last month, the prototype passed every thermal stress test.',
    ['Inspecting', 'Inspected', 'To inspect', 'Having inspect'],
    1,
    'Chủ ngữ `the prototype` là vật chịu tác động "được kiểm định bởi kỹ sư" $\\Rightarrow$ rút gọn bị động **`Inspected`**.'
  ),
  mkBankQ(
    'mock-eng-49',
    'ENG101',
    '[Part 5 · Từ nối nguyên nhân] ______ strict aviation regulations, spare lithium batteries may only travel inside carry-on baggage.',
    ['Due to', 'Because', 'Despite', 'In case of'],
    0,
    '`Due to + Cụm Danh từ` ("Do các quy định hàng không nghiêm ngặt...").'
  ),
  mkBankQ(
    'mock-eng-50',
    'ENG101',
    '[Anti-Burnout SM-2] Khi ôn bộ thẻ TOEIC hằng ngày, ngưỡng trần khoa học (Daily Cap) giúp đạt 800+ bền vững mà không bị kiệt sức (>100 thẻ/ngày) là gì?',
    [
      'Nạp 80 thẻ từ mới mỗi tối và bỏ qua Error Log',
      'Tối đa **12–15 thẻ mới/ngày**, tổng thẻ ôn $\\le 80$–$90$/ngày, ưu tiên hàng đầu cho **Error Log & Paraphrase Part 7**',
      'Chỉ ôn Flashcard 1 tháng 1 lần',
      'Xóa toàn bộ thẻ sai khỏi bộ nhớ',
    ],
    1,
    'Chốt theo đồng thuận V2: kiểm soát đầu vào `12–15` thẻ mới/ngày và ưu tiên vá đúng các câu sai thật từ Error Log.'
  ),
];

export interface MistakeLessonTarget {
  subjectCode: string;
  subjectId?: string;
  lessonId: string;
  lessonOrder: number;
  lessonTitle: string;
}

function matchCppOrderFromText(text: string): number | null {
  if (!text) return null;
  // 0a. Backtracking / Memoization / Bottom-up DP / Stress-test -> Bài 12
  if (
    /(quay lui|backtrack|hoán vị|dãy ngoặc|memoization|đệ quy có nhớ|memo\s*=|quy hoạch động|\bdp\[|balo|knapsack|coin change|đổi xu|stress[\s-]*test|\blis\b)/i.test(
      text
    )
  ) {
    return 12;
  }
  // 0b. Hash Table / unordered_map / CustomHash -> Bài 11
  if (
    /(unordered_map|unordered_set|hash collision|custom\s*hash|splitmix64|\breserve\(|load_factor|bảng băm)/i.test(
      text
    )
  ) {
    return 11;
  }
  // 1. Mảng 2 chiều / ma trận / đường chéo / dx, dy -> Bài 8
  if (
    /(mảng 2 chiều|mảng hai chiều|2d array|ma trận|đường chéo|row-major|a\[i\]\[j\]|\bdx\b|\bdy\b|4 ô kề|tam giác trên|hàng cột)/i.test(
      text
    )
  ) {
    return 8;
  }
  // 2. Mảng 1 chiều / Prefix Sum / tần suất -> Bài 7
  if (
    /(mảng 1 chiều|mảng một chiều|1d array|prefix sum|\bpre\[|mảng tần suất|cnt\[|vượt biên|a\[n\]|giá trị rác|chỉ số mảng|\barray\b)/i.test(
      text
    )
  ) {
    return 7;
  }
  // 3. Chuỗi ký tự -> Bài 9
  if (/(chuỗi|std::string|\bstring\b|char\[|getline|cin\.ignore|ký tự|ascii|palindrome)/i.test(text)) {
    return 9;
  }
  // 4. Con trỏ & STL -> Bài 10 (check before & in Bài 6 so `int *p = &x` routes here)
  if (
    /(con trỏ|pointer|\*p\b|nullptr|std::sort|std::set|std::map|std::vector|unordered_map|priority_queue|\bstl\b|\bvector\b|\bset\b|\bmap\b|iterator)/i.test(
      text
    )
  ) {
    return 10;
  }
  // 5. Tràn số / IEEE 754 / 1LL -> Bài 2 (check before if/else so `if (0.1 + 0.2 == 0.3)` routes here)
  if (/(tràn số|overflow|\b1ll\b|long long|ieee 754|0\.1 \+ 0\.2|fabs|eps|epsilon)/i.test(text)) {
    return 2;
  }
  // 6. Hàm / Tham chiếu & / Đệ quy -> Bài 6
  if (
    /(đệ quy|recursion|base case|stack overflow|tham chiếu|tham trị|pass by reference|pass by value|phạm vi biến|biến cục bộ|biến toàn cục|\bhàm\b|function|&\s*[a-z_])/i.test(
      text
    )
  ) {
    return 6;
  }
  // 7. Rẽ nhánh switch-case / fall-through -> Bài 4 (check before `break` in Bài 5)
  if (/(switch|fall-through|rẽ nhánh|if\s*\/\s*else|if-else|năm nhuận|toán tử ba ngôi|\?:|\belse\b|case\s+\d)/i.test(text)) {
    return 4;
  }
  // 8. Vòng lặp for / while / do-while -> Bài 5
  if (
    /(vòng lặp|\bfor\s*\(|\bwhile\s*\(|do[\s-]while|\bbreak\b|\bcontinue\b|số nguyên tố|euclid|\bgcd\b|lặp vô hạn|o\(sqrt)/i.test(
      text
    )
  ) {
    return 5;
  }
  // 9. Toán tử & Biểu thức -> Bài 3 (check before generic `int` in Bài 2)
  if (
    /(chia nguyên|ép kiểu|\bcast\b|\+\+x|x\+\+|short-circuit|chia lấy dư|toán tử|biểu thức|ưu tiên toán tử|&&|\|\|)/i.test(
      text
    )
  ) {
    return 3;
  }
  // 10. Biến, Hằng số & Kiểu dữ liệu / int -> Bài 2
  if (/(kiểu dữ liệu|số thực|\bdouble\b|\bfloat\b|\bconst\b|hằng số|\bint\b|unsigned|sizeof|\bbool\b)/i.test(text)) {
    return 2;
  }
  // 11. Nhập xuất & Fast I/O -> Bài 1
  if (
    /(fast i\/o|sync_with_stdio|cin\.tie|\bcin\b|\bcout\b|#include|iostream|using namespace|endl|nhập\/xuất|cấu trúc chương trình)/i.test(
      text
    )
  ) {
    return 1;
  }
  return null;
}

function matchCalculusOrderFromText(text: string): number | null {
  if (!text) return null;
  if (/(ma trận|định thức|\bdet\b|gauss|hệ phương trình tuyến tính|hạng ma trận|khả nghịch)/i.test(text)) {
    return 3;
  }
  if (/(tích phân|nguyên hàm|suy rộng|chuỗi số|đổi biến|từng phần|hội tụ|phân kỳ)/i.test(text)) {
    return 2;
  }
  if (/(giới hạn|\blim\b|liên tục|đạo hàm|l['’]h[oô]pital|taylor|maclaurin|vi phân|vô cùng bé)/i.test(text)) {
    return 1;
  }
  return null;
}

function matchDiscreteOrderFromText(text: string): number | null {
  if (!text) return null;
  if (/(đồ thị|euler|hamilton|cây khung|kruskal|prim|\bbfs\b|\bdfs\b|bậc đỉnh|lưỡng phân|song phương|dijkstra)/i.test(text)) {
    return 4;
  }
  if (/(tổ hợp|hoán vị|chỉnh hợp|nguyên lý đếm|dirichlet|bồ câu|nhị thức|quy tắc cộng|quy tắc nhân|bao hàm)/i.test(text)) {
    return 3;
  }
  if (/(tập hợp|ánh xạ|song ánh|đơn ánh|toàn ánh|quan hệ|phản xạ|đối xứng|bắc cầu|tương đương|thứ tự)/i.test(text)) {
    return 2;
  }
  if (/(logic|mệnh đề|de morgan|chân trị|kéo theo|phủ định|vị từ|tương đương logic|hằng đúng)/i.test(text)) {
    return 1;
  }
  return null;
}

function matchMistakeToLesson(
  item: MistakeItem,
  subjects?: SubjectItem[]
): MistakeLessonTarget | null {
  const sourceTitle = (item.sourceTitle || '').trim();
  const promptText = (item.prompt || '').trim();
  const fullText = [sourceTitle, promptText, item.correctAnswer, item.explanation]
    .filter(Boolean)
    .join(' ');

  const detectSubjectCode = (): string => {
    const codeText = `${sourceTitle} ${promptText}`;
    if (/\bcs101\b/i.test(codeText)) return 'CS101';
    if (/\bmath101\b/i.test(codeText)) return 'MATH101';
    if (/\bmath201\b/i.test(codeText)) return 'MATH201';
    if (/\bweb202\b/i.test(codeText)) return 'WEB202';
    if (/\beng101\b/i.test(codeText)) return 'ENG101';
    if (/\bself01\b/i.test(codeText)) return 'SELF01';

    if (
      /\b(event loop|microtask|macrotask|closure|react|useeffect|usestate|typescript|http|rest api|cors|postgresql|b-tree|btree|jwt|xss|csrf|javascript|promise|dom)\b/i.test(
        fullText
      )
    ) {
      return 'WEB202';
    }
    if (
      item.domain === 'language' ||
      /\b(toeic|part 5|part 6|part 7|ielts|collocation|paraphrase|subjunctive|inversion|conjunction|english)\b/i.test(
        fullText
      )
    ) {
      return 'ENG101';
    }
    if (
      /(toán rời rạc|logic mệnh đề|de morgan|mệnh đề|chân trị|tập hợp|ánh xạ|song ánh|đơn ánh|toàn ánh|quan hệ tương đương|tổ hợp|hoán vị|chỉnh hợp|dirichlet|bồ câu|đồ thị|euler|hamilton|cây khung|kruskal|prim|\bbfs\b|\bdfs\b|bậc đỉnh)/i.test(
        fullText
      )
    ) {
      return 'MATH201';
    }
    if (
      /(giải tích|giới hạn|\blim\b|l['’]h[oô]pital|đạo hàm|taylor|maclaurin|vi phân|tích phân|nguyên hàm|suy rộng|chuỗi số|định thức|\bdet\b|gauss|hệ phương trình tuyến tính|hạng ma trận)/i.test(
        fullText
      )
    ) {
      return 'MATH101';
    }
    if (
      /(c\+\+|\bcpp\b|\bcin\b|\bcout\b|sync_with_stdio|\bint\b|long long|1ll|overflow|tràn số|ieee 754|double|fabs|\bfor\s*\(|\bwhile\s*\(|do[\s-]while|switch|fall-through|đệ quy|tham chiếu|tham trị|mảng 1 chiều|mảng 2 chiều|prefix sum|tần suất|đường chéo|dx\[|dy\[|std::string|getline|cin\.ignore|con trỏ|pointer|std::sort|std::set|std::map|std::vector|unordered_map|\bstl\b|short-circuit|chia nguyên|ép kiểu)/i.test(
        fullText
      )
    ) {
      return 'CS101';
    }

    if (item.domain === 'it') return 'CS101';
    if (item.domain === 'exam') return 'MATH101';
    if (item.domain === 'reading') return 'SELF01';
    return 'CS101';
  };

  const subjectCode = detectSubjectCode();
  const matchedSubject = subjects?.find(
    (s) => s.code.trim().toUpperCase() === subjectCode
  );

  const explicitLessonMatch = `${sourceTitle} ${promptText}`.match(/bài\s*(\d+)/i);
  const explicitOrder = explicitLessonMatch ? Number(explicitLessonMatch[1]) : null;

  const matchToeicOrderFromText = (text: string): number | null => {
    if (!text) return null;
    if (/(đảo ngữ|inversion|subjunctive|giả định|should .* occur|not only|mixed conditional)/i.test(text)) return 10;
    if (/(chia 120 phút|phân bổ thời gian|chiến thuật 120|bẫy nâng cao)/i.test(text)) return 11;
    if (/(tổng ôn|mô phỏng phòng thi|800\+ mock|final sprint)/i.test(text)) return 12;
    if (/(collocation|eligible|expire|allocate|waive|merchandise|nhân sự|hợp đồng|logistics|tài chính|marketing)/i.test(text)) return 9;
    if (/(double passage|triple passage|đoạn kép|đoạn ba|câu hỏi not|not\/true|suy luận đa thông tin|nối thông tin)/i.test(text)) return 8;
    if (/(part 3|part 4|hội thoại|bài nói ngắn|biểu đồ|đổi ý|hàm ý)/i.test(text)) return 7;
    if (/(part 7|paraphras|skimming|scanning|đoạn đơn)/i.test(text)) return 6;
    if (/(part 6|liên từ|giới từ|although|despite|whereas|due to|consequently|provided that|email|thông báo|memo|enclosed|attached)/i.test(text)) return 5;
    if (/(mệnh đề quan hệ|rút gọn mệnh đề|bị động|passive|which|whose|submitted)/i.test(text)) return 4;
    if (/(part 1|part 2|ngữ âm|nối âm|hỏi–đáp|tranh)/i.test(text)) return 3;
    if (/(từ loại|danh–động–tính–trạng|word form|5 giây|prompt|efficiently|compliance|additional)/i.test(text)) return 2;
    if (/(12 thì|thì động từ|hòa hợp s-v|the number of|by the time|as soon as|quá khứ hoàn thành)/i.test(text)) return 1;
    return null;
  };

  const matchWebOrderFromText = (text: string): number | null => {
    if (!text) return null;
    if (/(sql|postgres|b-tree|index|database|production|triển khai|docker|ci\/cd)/i.test(text)) return 8;
    if (/(rest|api|http|cors|jwt|cookie|xss|csrf|bảo mật|auth)/i.test(text)) return 7;
    if (/(react|hook|useeffect|usestate|component|reconciliation|state)/i.test(text)) return 6;
    if (/(typescript|generic|union|interface|type guard|an toàn kiểu)/i.test(text)) return 5;
    if (/(dom|reflow|repaint|event delegation|hiệu năng|debounce|throttle)/i.test(text)) return 4;
    if (/(javascript|es6|async|await|promise|event loop|closure|microtask)/i.test(text)) return 3;
    if (/(css|flexbox|grid|responsive|media query|layout)/i.test(text)) return 2;
    if (/(html5|semantic|ngữ nghĩa|accessibility|aria|seo)/i.test(text)) return 1;
    return null;
  };

  const matchSelfOrderFromText = (text: string): number | null => {
    if (!text) return null;
    if (/(đọc sách phân tích|thói quen 1%|atomic habits|hệ thống thói quen)/i.test(text)) return 5;
    if (/(deep work|90 phút|tập trung sâu|attention residue)/i.test(text)) return 4;
    if (/(cornell|zettelkasten|ghi chép)/i.test(text)) return 3;
    if (/(sm-2|spaced repetition|lặp lại ngắt quãng|forgetting curve)/i.test(text)) return 2;
    if (/(feynman|active recall|chủ động truy xuất)/i.test(text)) return 1;
    return null;
  };

  const resolveCurriculumTrack = (
    track: CurriculumTrackId,
    orderMatcher: (text: string) => number | null
  ): MistakeLessonTarget | null => {
    const trackLessons = CURRICULUM_LESSONS.filter((l) => l.trackId === track).sort(
      (a, b) => a.order - b.order
    );
    if (trackLessons.length === 0) return null;

    let targetOrder: number | null =
      explicitOrder && trackLessons.some((l) => l.order === explicitOrder)
        ? explicitOrder
        : null;
    if (!targetOrder) {
      targetOrder = orderMatcher(promptText) || orderMatcher(fullText);
    }

    const lesson =
      (targetOrder ? trackLessons.find((l) => l.order === targetOrder) : null) ||
      trackLessons[0];

    return {
      subjectCode,
      subjectId: matchedSubject?.id,
      lessonId: lesson.id,
      lessonOrder: lesson.order,
      lessonTitle: lesson.title,
    };
  };

  if (subjectCode === 'CS101') {
    return resolveCurriculumTrack('cpp', matchCppOrderFromText);
  }
  if (subjectCode === 'ENG101') {
    return resolveCurriculumTrack('toeic', matchToeicOrderFromText);
  }
  if (subjectCode === 'WEB202') {
    return resolveCurriculumTrack('web', matchWebOrderFromText);
  }
  if (subjectCode === 'SELF01') {
    return resolveCurriculumTrack('self', matchSelfOrderFromText);
  }
  if (subjectCode === 'MATH101') {
    const mathTarget = resolveCurriculumTrack('calculus', matchCalculusOrderFromText);
    if (mathTarget) return mathTarget;
  }
  if (subjectCode === 'MATH201') {
    const mathTarget = resolveCurriculumTrack('discrete', matchDiscreteOrderFromText);
    if (mathTarget) return mathTarget;
  }

  // Fallback for user-imported / custom-lesson subjects (including MATH101/MATH201 user imports)
  const customLessons = matchedSubject?.customLessons || [];
  if (matchedSubject && customLessons.length > 0) {
    let chosenIdx = 0;
    if (explicitOrder && explicitOrder >= 1 && explicitOrder <= customLessons.length) {
      chosenIdx = explicitOrder - 1;
    } else if (subjectCode === 'WEB202' && /(sql|postgres|index|b-tree|btree|database|cơ sở dữ liệu)/i.test(fullText)) {
      const dbIdx = customLessons.findIndex((l) =>
        /(sql|postgres|index|b-tree|database)/i.test(`${l.title} ${l.summary}`)
      );
      if (dbIdx >= 0) chosenIdx = dbIdx;
    } else {
      const normalizedFull = fullText.toLowerCase();
      const byTitle = customLessons.findIndex((l) => {
        const words = `${l.title} ${l.summary}`
          .toLowerCase()
          .split(/[\s,.:;()\-/]+/)
          .filter((w) => w.length >= 4);
        return words.some((w) => normalizedFull.includes(w));
      });
      if (byTitle >= 0) chosenIdx = byTitle;
    }
    const chosen = customLessons[chosenIdx] || customLessons[0];
    return {
      subjectCode,
      subjectId: matchedSubject.id,
      lessonId: chosen.id,
      lessonOrder: chosenIdx + 1,
      lessonTitle: chosen.title,
    };
  }

  return null;
}

interface QuizViewProps {
  quizzes: Quiz[];
  decks: FlashcardDeck[];
  cards: Flashcard[];
  mistakes: MistakeItem[];
  subjects?: SubjectItem[];
  userName: string;
  companionName: string;
  autoStartQuizId: string | null;
  initialSubTab?: 'library' | 'mistakes' | 'mock_exam' | null;
  onClearAutoStart: () => void;
  onClearInitialSubTab?: () => void;
  onCreateQuiz: (quiz: Quiz) => void;
  onDeleteQuiz: (quizId: string) => void;
  onRecordAttempt: (quizId: string, attempt: QuizAttempt) => void;
  onAddMistakes: (items: MistakeItem[]) => void;
  onToggleResolveMistake: (mistakeId: string) => void;
  onResolveMistakes?: (mistakeIds: string[]) => void;
  onSaveMistakeAnalysis: (mistakeId: string, analysis: string) => void;
  onDeleteMistake: (mistakeId: string) => void;
  onSyncMistakesToFlashcards?: (items: MistakeItem[]) => { createdCount: number; skippedCount: number };
  onSaveMistakesAndCreateFlashcards?: (items: MistakeItem[]) => { mistakesSaved: number; cardsCreated: number };
  onOpenMistakeFlashcards?: () => void;
  onJumpToLesson?: (target: MistakeLessonTarget) => void;
  onLogSession: (minutes: number, domain: DomainId, note: string, type: 'quiz') => void;
  onActiveContextChange?: (ctx: TutorContextInfo | null) => void;
}

const QUESTION_TYPE_LABELS: Record<QuizQuestionType, string> = {
  single: '1 đáp án đúng',
  multiple: 'Nhiều đáp án đúng',
  fill_blank: 'Điền khuyết',
  code_output: 'Đọc code đoán Output',
};

function getQuestionType(q: QuizQuestion): QuizQuestionType {
  return q.type || 'single';
}

function normalizeBlankText(val: string): string {
  return val.trim().toLowerCase().replace(/\s+/g, ' ');
}

function isQuestionTextInput(q: QuizQuestion): boolean {
  const t = getQuestionType(q);
  if (t === 'fill_blank') return true;
  if (t === 'code_output' && q.options.length === 0 && (q.acceptedAnswers?.length || 0) > 0) {
    return true;
  }
  return false;
}

function isQuestionAnswered(q: QuizQuestion, ans: AnswerValue | undefined): boolean {
  if (ans === undefined) return false;
  const t = getQuestionType(q);
  if (t === 'multiple') {
    return Array.isArray(ans) && ans.length > 0;
  }
  if (isQuestionTextInput(q)) {
    return typeof ans === 'string' && ans.trim().length > 0;
  }
  return typeof ans === 'number';
}

function getExpectedIndices(q: QuizQuestion): number[] {
  if (q.correctIndices && q.correctIndices.length > 0) {
    return Array.from(new Set(q.correctIndices)).sort((a, b) => a - b);
  }
  return [q.correctIndex];
}

function isQuestionCorrect(q: QuizQuestion, ans: AnswerValue | undefined): boolean {
  if (ans === undefined) return false;
  const t = getQuestionType(q);
  if (t === 'multiple') {
    if (!Array.isArray(ans) || ans.length === 0) return false;
    const picked = Array.from(new Set(ans)).sort((a, b) => a - b);
    const expected = getExpectedIndices(q);
    return (
      picked.length === expected.length &&
      picked.every((val, i) => val === expected[i])
    );
  }
  if (isQuestionTextInput(q)) {
    if (typeof ans !== 'string' || !ans.trim()) return false;
    const norm = normalizeBlankText(ans);
    const accepted = (q.acceptedAnswers || []).map(normalizeBlankText).filter(Boolean);
    return accepted.includes(norm);
  }
  return typeof ans === 'number' && ans === q.correctIndex;
}

function formatUserAnswer(q: QuizQuestion, ans: AnswerValue | undefined): string {
  if (!isQuestionAnswered(q, ans)) return '(Chưa trả lời)';
  const t = getQuestionType(q);
  if (t === 'multiple' && Array.isArray(ans)) {
    return ans
      .slice()
      .sort((a, b) => a - b)
      .map((i) => q.options[i] || `#${i + 1}`)
      .join(' | ');
  }
  if (isQuestionTextInput(q)) {
    return String(ans || '').trim();
  }
  if (typeof ans === 'number') {
    return q.options[ans] || '(Không rõ)';
  }
  return '(Chưa trả lời)';
}

function formatCorrectAnswer(q: QuizQuestion): string {
  const t = getQuestionType(q);
  if (t === 'multiple') {
    return getExpectedIndices(q)
      .map((i) => q.options[i] || `#${i + 1}`)
      .join(' | ');
  }
  if (isQuestionTextInput(q)) {
    return (q.acceptedAnswers || [])[0] || '';
  }
  return q.options[q.correctIndex] || '';
}

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const QuizView: React.FC<QuizViewProps> = ({
  quizzes,
  decks,
  cards,
  mistakes,
  subjects,
  userName,
  companionName,
  autoStartQuizId,
  initialSubTab,
  onClearAutoStart,
  onClearInitialSubTab,
  onCreateQuiz,
  onDeleteQuiz,
  onRecordAttempt,
  onAddMistakes,
  onToggleResolveMistake,
  onResolveMistakes,
  onSaveMistakeAnalysis,
  onDeleteMistake,
  onSyncMistakesToFlashcards,
  onSaveMistakesAndCreateFlashcards,
  onOpenMistakeFlashcards,
  onJumpToLesson,
  onLogSession,
  onActiveContextChange,
}) => {
  const todayStr = getTodayDateStr();
  const displayUser = userName.trim() || 'Anh';
  const displayCompanion = companionName.trim() || 'Em';

  const [view, setView] = useState<'library' | 'run' | 'review' | 'create'>('library');
  const [subTab, setSubTab] = useState<'quizzes' | 'mock_exam' | 'mistakes'>('quizzes');
  const [activeQuizSnapshot, setActiveQuizSnapshot] = useState<Quiz | null>(null);
  const [isRetestQuiz, setIsRetestQuiz] = useState(false);
  const [retestMistakeMap, setRetestMistakeMap] = useState<Record<string, string>>({});
  const [resolvedInRetestCount, setResolvedInRetestCount] = useState(0);

  // Mock Exam (Thi thử 45–60 phút) setup & runtime state
  const [mockSubject, setMockSubject] = useState<MockExamSubjectId>('CS101');
  const [mockDurationMinutes, setMockDurationMinutes] = useState<45 | 60>(45);
  const [mockQuestionCount, setMockQuestionCount] = useState<15 | 20 | 30>(20);
  const [isMockExam, setIsMockExam] = useState(false);
  const [flaggedQuestions, setFlaggedQuestions] = useState<Record<number, boolean>>({});
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [autoSubmittedByTimeout, setAutoSubmittedByTimeout] = useState(false);
  const [restoredDraftNotice, setRestoredDraftNotice] = useState(false);
  const [mockSyncedResult, setMockSyncedResult] = useState<{
    mistakesSaved: number;
    cardsCreated: number;
  } | null>(null);
  const submittedRef = useRef(false);

  // Shuffle toggle before starting quizzes
  const [shuffleQuestions, setShuffleQuestions] = useState(false);

  // Mistake Bank filter & AI loading state
  const [mistakeStatusFilter, setMistakeStatusFilter] = useState<'open' | 'resolved' | 'all'>('open');
  const [mistakeDomainFilter, setMistakeDomainFilter] = useState<DomainId | 'all'>('all');
  const [analyzingMistakeId, setAnalyzingMistakeId] = useState<string | null>(null);
  const [mistakeError, setMistakeError] = useState<string | null>(null);

  // Runner state
  const [currentQIdx, setCurrentQIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<number, AnswerValue>>({});
  const [checkedQuestions, setCheckedQuestions] = useState<Record<number, boolean>>({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [reviewFilterWrongOnly, setReviewFilterWrongOnly] = useState(false);

  // Generation modals
  const [deckGenOpen, setDeckGenOpen] = useState(false);
  const [selectedDeckForGen, setSelectedDeckForGen] = useState(decks[0]?.id || '');
  const [deckGenCount, setDeckGenCount] = useState(5);
  const [deckGenUseAI, setDeckGenUseAI] = useState(true);
  const [genLoading, setGenLoading] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);

  // Text/PDF AI Quiz modal
  const [docGenOpen, setDocGenOpen] = useState(false);
  const [docText, setDocText] = useState('');
  const [docDomain, setDocDomain] = useState<DomainId>('it');
  const [docFile, setDocFile] = useState<{ base64: string; mimeType: string; name: string } | null>(null);
  const docFileRef = useRef<HTMLInputElement | null>(null);

  // Manual Quiz Builder state
  const [manualTitle, setManualTitle] = useState('');
  const [manualDomain, setManualDomain] = useState<DomainId>('it');
  const [manualMinutes, setManualMinutes] = useState(5);
  const [manualQuestions, setManualQuestions] = useState<QuizQuestion[]>([
    {
      id: createId('q'),
      type: 'single',
      question: '',
      options: ['', '', '', ''],
      correctIndex: 0,
      correctIndices: [0],
      acceptedAnswers: [''],
      codeLanguage: 'cpp',
      codeSnippet: '',
      explanation: '',
    },
  ]);

  const activeQuiz = activeQuizSnapshot;

  const unresolvedMistakes = useMemo(
    () => mistakes.filter((m) => !m.resolved),
    [mistakes]
  );

  const unresolvedMistakesCount = unresolvedMistakes.length;

  const filteredMistakes = useMemo(() => {
    return mistakes.filter((m) => {
      if (mistakeStatusFilter === 'open' && m.resolved) return false;
      if (mistakeStatusFilter === 'resolved' && !m.resolved) return false;
      if (mistakeDomainFilter !== 'all' && m.domain !== mistakeDomainFilter) return false;
      return true;
    });
  }, [mistakes, mistakeStatusFilter, mistakeDomainFilter]);

  const recentAttemptsHistory = useMemo(() => {
    const items: Array<QuizAttempt & { quizTitle: string; domain: DomainId; pct: number }> = [];
    quizzes.forEach((quiz) => {
      quiz.attempts.forEach((att) => {
        items.push({
          ...att,
          quizTitle: quiz.title,
          domain: quiz.domain,
          pct: Math.round((att.score / Math.max(1, att.total)) * 100),
        });
      });
    });
    return items
      .sort((a, b) => a.completedAt.localeCompare(b.completedAt))
      .slice(-10);
  }, [quizzes]);

  const linkedMistakeIds = useMemo(
    () => new Set(cards.map((c) => c.sourceMistakeId).filter(Boolean) as string[]),
    [cards]
  );

  const unlinkedMistakes = useMemo(
    () => mistakes.filter((m) => !linkedMistakeIds.has(m.id)),
    [mistakes, linkedMistakeIds]
  );

  const startQuiz = (
    quiz: Quiz,
    options?: {
      forceShuffle?: boolean;
      isRetest?: boolean;
      isMock?: boolean;
      mistakeMap?: Record<string, string>;
    }
  ) => {
    const shouldShuffle = options?.forceShuffle ?? shuffleQuestions;
    const preparedQuestions = shouldShuffle ? shuffleArray(quiz.questions) : quiz.questions;
    submittedRef.current = false;
    setActiveQuizSnapshot({ ...quiz, questions: preparedQuestions });
    setIsRetestQuiz(Boolean(options?.isRetest));
    setIsMockExam(Boolean(options?.isMock));
    setRetestMistakeMap(options?.mistakeMap || {});
    setResolvedInRetestCount(0);
    setFlaggedQuestions({});
    setConfirmSubmitOpen(false);
    setAutoSubmittedByTimeout(false);
    setRestoredDraftNotice(false);
    setMockSyncedResult(null);
    setCurrentQIdx(0);
    setAnswers({});
    setCheckedQuestions({});
    setSecondsLeft(Math.max(1, quiz.timeLimitMinutes) * 60);
    setElapsedSeconds(0);
    setIsPaused(false);
    setReviewFilterWrongOnly(false);
    setView('run');
  };

  const handleStartMockExam = () => {
    const subjectDef =
      MOCK_EXAM_SUBJECTS.find((s) => s.id === mockSubject) || MOCK_EXAM_SUBJECTS[0];

    let selectedQuestions: QuizQuestion[] = [];
    if (mockSubject === 'ALL5') {
      const subjectKeys: Array<Exclude<MockExamSubjectId, 'ALL5'>> = [
        'CS101',
        'MATH101',
        'MATH201',
        'WEB202',
        'ENG101',
      ];
      const perSubject = Math.floor(mockQuestionCount / subjectKeys.length);
      const picked: QuizQuestion[] = [];
      for (const sKey of subjectKeys) {
        const pool = shuffleArray(STANDARD_MOCK_BANK.filter((q) => q.subject === sKey));
        picked.push(...pool.slice(0, perSubject));
      }
      selectedQuestions = shuffleArray(picked).slice(0, mockQuestionCount);
    } else {
      // Strictly isolate questions belonging ONLY to the chosen subject.
      // Never merge domain-level quizzes (e.g. WEB202 JS/Web shares domain 'it' with CS101 C++).
      const bankPool = STANDARD_MOCK_BANK.filter((q) => q.subject === mockSubject);
      selectedQuestions = shuffleArray(bankPool)
        .slice(0, Math.min(mockQuestionCount, bankPool.length))
        .map(({ subject: _subject, ...q }) => q);
    }

    const mockQuiz: Quiz = {
      id: createId('mock'),
      title: `Thi thử ${subjectDef.shortLabel} (${mockDurationMinutes} phút · ${selectedQuestions.length} câu)`,
      domain: subjectDef.domain,
      timeLimitMinutes: mockDurationMinutes,
      questions: selectedQuestions.map((q, idx) => ({
        ...q,
        id: `${q.id}-${idx}`,
      })),
      attempts: [],
      createdAt: todayStr,
    };

    startQuiz(mockQuiz, { forceShuffle: false, isMock: true });
  };

  const handleQuickCurriculumQuiz = (trackId: 'cpp' | 'toeic') => {
    const isCpp = trackId === 'cpp';
    const trackLessons = CURRICULUM_LESSONS.filter((l) => l.trackId === trackId);
    const pool = trackLessons.flatMap((l) =>
      l.exercises
        .filter((ex) => Boolean(ex.mcqExercise))
        .map((ex) => ({ lesson: l, ex, mcq: ex.mcqExercise! }))
    );
    if (pool.length === 0) return;

    const picked = shuffleArray(pool).slice(0, 10);
    const questions: QuizQuestion[] = picked.map(({ lesson, ex, mcq }, idx) => ({
      id: `${ex.id}-${idx}`,
      type: 'single',
      question: `[${lesson.title.split(':')[0]}] ${mcq.passage ? `${mcq.passage}\n\n` : ''}${ex.prompt}`,
      options: [...mcq.options],
      correctIndex: mcq.correctIndex,
      explanation: `${mcq.optionExplanations[mcq.correctIndex]}${mcq.takeaway ? ` · Mẹo: ${mcq.takeaway}` : ''}`,
    }));

    const created: Quiz = {
      id: createId('currq'),
      title: isCpp
        ? `Quiz nhanh C++ V2 từ Giáo trình (${questions.length} câu)`
        : `Quiz nhanh TOEIC 0→800+ từ Giáo trình (${questions.length} câu)`,
      domain: isCpp ? 'it' : 'language',
      timeLimitMinutes: isCpp ? 12 : 10,
      questions,
      attempts: [],
      createdAt: todayStr,
    };
    onCreateQuiz(created);
    startQuiz(created, { forceShuffle: false });
  };

  const handleStartMistakeRetest = () => {
    const targetPool =
      mistakeDomainFilter === 'all'
        ? unresolvedMistakes
        : unresolvedMistakes.filter((m) => m.domain === mistakeDomainFilter);
    const pool = (targetPool.length > 0 ? targetPool : unresolvedMistakes).slice(0, 10);
    if (pool.length === 0) return;

    const distractorCandidates = Array.from(
      new Set([
        ...cards.map((c) => c.back.trim()),
        ...quizzes.flatMap((q) => q.questions.flatMap((qq) => qq.options.map((o) => o.trim()))),
        ...mistakes.map((m) => m.correctAnswer.trim()),
      ])
    ).filter((s) => s.length >= 2 && s.length <= 220);

    const mistakeMap: Record<string, string> = {};
    const questions: QuizQuestion[] = pool.map((m) => {
      const qId = createId('qmis');
      mistakeMap[qId] = m.id;
      const correctTrimmed = m.correctAnswer.trim();

      const similarDistractors = shuffleArray(
        distractorCandidates.filter(
          (cand) =>
            cand.toLowerCase() !== correctTrimmed.toLowerCase() &&
            (!m.userWrongAnswer || cand.toLowerCase() !== m.userWrongAnswer.trim().toLowerCase())
        )
      ).slice(0, m.userWrongAnswer && m.userWrongAnswer.trim() !== correctTrimmed ? 2 : 3);

      const combinedWrong = [
        ...(m.userWrongAnswer && m.userWrongAnswer.trim() && m.userWrongAnswer.trim() !== correctTrimmed
          ? [m.userWrongAnswer.trim()]
          : []),
        ...similarDistractors,
      ];

      if (combinedWrong.length >= 3 && correctTrimmed.length <= 240) {
        const opts = shuffleArray([correctTrimmed, ...combinedWrong.slice(0, 3)]);
        return {
          id: qId,
          type: 'single',
          question: m.prompt,
          options: opts,
          correctIndex: opts.indexOf(correctTrimmed),
          explanation: m.explanation || `Đáp án đúng: ${correctTrimmed}`,
        };
      }

      return {
        id: qId,
        type: 'fill_blank',
        question: `${m.prompt}\n(Nhập lại kiến thức / đáp án chuẩn để đánh dấu đã vá lỗi này)`,
        options: [],
        correctIndex: 0,
        acceptedAnswers: [correctTrimmed],
        explanation: m.explanation || `Đáp án chuẩn: ${correctTrimmed}`,
      };
    });

    const retestQuiz: Quiz = {
      id: createId('quiz-retest'),
      title: `Vá lỗ hổng Sổ lỗi sai (${pool.length} câu)`,
      domain: mistakeDomainFilter === 'all' ? pool[0].domain : mistakeDomainFilter,
      timeLimitMinutes: Math.max(4, pool.length * 2),
      questions,
      attempts: [],
      createdAt: todayStr,
    };

    startQuiz(retestQuiz, { forceShuffle: false, isRetest: true, mistakeMap });
  };

  useEffect(() => {
    const draft = loadQuizRuntimeDraft();
    if (!draft || !draft.quizSnapshot?.questions?.length) return;
    submittedRef.current = false;
    setActiveQuizSnapshot(draft.quizSnapshot);
    setIsRetestQuiz(draft.isRetestQuiz);
    setIsMockExam(draft.isMockExam);
    setRetestMistakeMap(draft.retestMistakeMap);
    setResolvedInRetestCount(0);
    setFlaggedQuestions(draft.flaggedQuestions || {});
    setConfirmSubmitOpen(false);
    setAutoSubmittedByTimeout(false);
    setMockSyncedResult(null);
    setCurrentQIdx(
      Math.max(0, Math.min(draft.quizSnapshot.questions.length - 1, draft.currentQIdx || 0))
    );
    setAnswers(draft.answers || {});
    setCheckedQuestions(draft.checkedQuestions || {});
    setSecondsLeft(Math.max(0, draft.secondsLeft));
    setElapsedSeconds(Math.max(0, draft.elapsedSeconds));
    setIsPaused(draft.isPaused);
    setReviewFilterWrongOnly(false);
    setRestoredDraftNotice(true);
    setView('run');
  }, []);

  useEffect(() => {
    if (view !== 'run' || !activeQuizSnapshot || submittedRef.current) return;
    saveQuizRuntimeDraft({
      quizSnapshot: activeQuizSnapshot,
      isRetestQuiz,
      isMockExam,
      retestMistakeMap,
      currentQIdx,
      answers,
      checkedQuestions,
      flaggedQuestions,
      secondsLeft,
      elapsedSeconds,
      isPaused,
      savedAtMs: Date.now(),
    });
  }, [
    view,
    activeQuizSnapshot,
    isRetestQuiz,
    isMockExam,
    retestMistakeMap,
    currentQIdx,
    answers,
    checkedQuestions,
    flaggedQuestions,
    secondsLeft,
    elapsedSeconds,
    isPaused,
  ]);

  useEffect(() => {
    if (autoStartQuizId) {
      const target = quizzes.find((q) => q.id === autoStartQuizId);
      if (target) {
        startQuiz(target);
      }
      onClearAutoStart();
    }
  }, [autoStartQuizId, quizzes, onClearAutoStart]);

  useEffect(() => {
    if (initialSubTab === 'mistakes') {
      setView('library');
      setSubTab('mistakes');
      onClearInitialSubTab?.();
    } else if (initialSubTab === 'mock_exam') {
      setView('library');
      setSubTab('mock_exam');
      onClearInitialSubTab?.();
    } else if (initialSubTab === 'library') {
      setView('library');
      setSubTab('quizzes');
      onClearInitialSubTab?.();
    }
  }, [initialSubTab, onClearInitialSubTab]);

  useEffect(() => {
    if (!onActiveContextChange) return;
    if ((view === 'run' || view === 'review') && activeQuiz) {
      const q = activeQuiz.questions[currentQIdx];
      onActiveContextChange({
        id: `quiz-${activeQuiz.id}-${currentQIdx}`,
        kind: 'quiz',
        label: `Quiz · ${activeQuiz.title} (Câu ${currentQIdx + 1})`,
        title: activeQuiz.title,
        content: q
          ? `Bài Quiz: ${activeQuiz.title}\nCâu ${currentQIdx + 1}/${activeQuiz.questions.length}: ${q.question}${
              q.codeSnippet ? `\n\n\`\`\`${q.codeLanguage || 'cpp'}\n${q.codeSnippet}\n\`\`\`` : ''
            }${
              q.options.length > 0
                ? `\nCác lựa chọn:\n${q.options
                    .map((opt, idx) => `${String.fromCharCode(65 + idx)}. ${opt}`)
                    .join('\n')}`
                : ''
            }`
          : `Bài Quiz: ${activeQuiz.title}`,
        domain: activeQuiz.domain,
      });
      return;
    }
    if (subTab === 'mistakes' && filteredMistakes.length > 0) {
      const top = filteredMistakes[0];
      onActiveContextChange({
        id: `mistakes-${top.id}`,
        kind: 'quiz',
        label: `Sổ lỗi sai (${filteredMistakes.length} mục)`,
        title: top.sourceTitle,
        content: `Đang ôn Sổ lỗi sai (${filteredMistakes.length} câu).\nVí dụ lỗi cần vá:\nCâu hỏi: ${top.prompt}\nĐáp án đúng: ${top.correctAnswer}${
          top.explanation ? `\nGiải thích: ${top.explanation}` : ''
        }`,
        domain: top.domain,
      });
      return;
    }
    onActiveContextChange(null);
  }, [view, activeQuiz, currentQIdx, subTab, filteredMistakes, onActiveContextChange]);

  const buildMissedItemsFromActiveQuiz = (quiz: Quiz): MistakeItem[] => {
    const missed: MistakeItem[] = [];
    quiz.questions.forEach((q, idx) => {
      const ans = answers[idx];
      if (!isQuestionCorrect(q, ans)) {
        missed.push({
          id: createId('mis'),
          source: 'quiz',
          sourceId: quiz.id,
          sourceTitle: quiz.title,
          domain: quiz.domain,
          prompt: q.question,
          userWrongAnswer: formatUserAnswer(q, ans),
          correctAnswer: formatCorrectAnswer(q),
          explanation: q.explanation,
          lapseCount: 1,
          createdAt: todayStr,
          resolved: false,
        });
      }
    });
    return missed;
  };

  const submitQuiz = (triggeredByTimeout = false) => {
    if (!activeQuiz || submittedRef.current) return;
    submittedRef.current = true;
    setIsPaused(false);
    setConfirmSubmitOpen(false);
    if (triggeredByTimeout) {
      setAutoSubmittedByTimeout(true);
    }

    const score = activeQuiz.questions.reduce(
      (acc, q, idx) => acc + (isQuestionCorrect(q, answers[idx]) ? 1 : 0),
      0
    );

    if (!isRetestQuiz && !isMockExam) {
      const attempt: QuizAttempt = {
        id: createId('att'),
        completedAt: todayStr,
        score,
        total: activeQuiz.questions.length,
        durationSeconds: Math.max(5, elapsedSeconds),
      };
      onRecordAttempt(activeQuiz.id, attempt);
    }

    // Resolve mistakes if this was a Mistake Bank retest, or capture new missed items (for regular quizzes)
    const resolvedIds: string[] = [];
    const missed: MistakeItem[] = [];

    activeQuiz.questions.forEach((q, idx) => {
      const ans = answers[idx];
      const right = isQuestionCorrect(q, ans);
      const originalMistakeId = retestMistakeMap[q.id];

      if (right && originalMistakeId) {
        resolvedIds.push(originalMistakeId);
      } else if (!right) {
        missed.push({
          id: createId('mis'),
          source: 'quiz',
          sourceId: activeQuiz.id,
          sourceTitle: activeQuiz.title,
          domain: activeQuiz.domain,
          prompt: q.question,
          userWrongAnswer: formatUserAnswer(q, ans),
          correctAnswer: formatCorrectAnswer(q),
          explanation: q.explanation,
          lapseCount: 1,
          createdAt: todayStr,
          resolved: false,
        });
      }
    });

    if (resolvedIds.length > 0 && onResolveMistakes) {
      onResolveMistakes(resolvedIds);
      setResolvedInRetestCount(resolvedIds.length);
    }
    if (!isRetestQuiz && !isMockExam && missed.length > 0) {
      onAddMistakes(missed);
    }

    const score10Label = ((score / Math.max(1, activeQuiz.questions.length)) * 10).toFixed(1);
    onLogSession(
      Math.max(2, Math.round(elapsedSeconds / 60)),
      activeQuiz.domain,
      isMockExam
        ? `${activeQuiz.title} — ${score10Label}/10 (${score}/${activeQuiz.questions.length})`
        : `${isRetestQuiz ? 'Ôn Sổ lỗi sai' : 'Quiz'}: ${activeQuiz.title} (${score}/${activeQuiz.questions.length})`,
      'quiz'
    );
    triggerCelebration({
      title: isMockExam ? 'Hoàn thành Đề thi thử' : 'Hoàn thành bài Quiz',
      subtitle: `${activeQuiz.title} · Đạt ${score}/${activeQuiz.questions.length} câu (${score10Label}/10)`,
      xpNote: '+ánh nắng & +nước mát cho Cây Sồi Cổ Thụ 🌱',
    });
    if (isMockExam && missed.length > 0) {
      setReviewFilterWrongOnly(true);
    }
    setRestoredDraftNotice(false);
    clearQuizRuntimeDraft();
    setView('review');
  };

  // Live countdown timer during quiz run (freezes when paused)
  useEffect(() => {
    if (view !== 'run' || !activeQuiz || isPaused) return;
    const interval = window.setInterval(() => {
      setElapsedSeconds((e) => e + 1);
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [view, activeQuiz, isPaused]);

  // Auto-submit when timer hits zero (00:00)
  useEffect(() => {
    if (view === 'run' && activeQuiz && !isPaused && secondsLeft === 0 && elapsedSeconds > 0) {
      submitQuiz(true);
    }
  }, [secondsLeft, view, activeQuiz, elapsedSeconds, isPaused]);

  const handleAnalyzeMistake = async (item: MistakeItem) => {
    if (analyzingMistakeId) return;
    setMistakeError(null);
    setAnalyzingMistakeId(item.id);
    try {
      const res = await analyzeMistakeAI({
        prompt: item.prompt,
        userWrongAnswer: item.userWrongAnswer,
        correctAnswer: item.correctAnswer,
        explanation: item.explanation,
        domain: DOMAIN_MAP[item.domain].label,
        userName: displayUser,
        companionName: displayCompanion,
      });
      onSaveMistakeAnalysis(item.id, res.analysis);
    } catch (err) {
      setMistakeError(
        err instanceof Error
          ? err.message
          : `${displayCompanion} chưa phân tích được lỗi này lúc này, ${displayUser.toLowerCase()} thử lại sau ít giây nhé.`
      );
    } finally {
      setAnalyzingMistakeId(null);
    }
  };

  const handleGenerateFromDeck = async () => {
    setGenError(null);
    const deck = decks.find((d) => d.id === selectedDeckForGen);
    if (!deck) {
      setGenError(`${displayUser} chọn một bộ thẻ hợp lệ giúp ${displayCompanion.toLowerCase()} nhé.`);
      return;
    }
    const deckCards = cards.filter((c) => c.deckId === deck.id);
    if (deckCards.length < 2) {
      setGenError('Bộ thẻ cần ít nhất 2 thẻ để tạo đề trắc nghiệm.');
      return;
    }

    if (deckGenUseAI) {
      setGenLoading(true);
      try {
        const aiQuiz = await generateQuizFromDeckAI({
          deckTitle: deck.title,
          cards: deckCards.map((c) => ({ front: c.front, back: c.back, example: c.example })),
          count: Math.min(deckGenCount, Math.max(3, deckCards.length)),
          userName: displayUser,
          companionName: displayCompanion,
        });
        const created: Quiz = {
          id: createId('quiz'),
          title: aiQuiz.title || `Quiz AI: ${deck.title}`,
          domain: deck.domain,
          timeLimitMinutes: Math.max(4, aiQuiz.questions.length),
          questions: aiQuiz.questions.map((q) => ({
            id: createId('q'),
            type: 'single',
            question: q.question,
            options: q.options.slice(0, 4),
            correctIndex: Math.min(3, Math.max(0, q.correctIndex)),
            explanation: q.explanation,
          })),
          attempts: [],
          createdAt: todayStr,
        };
        onCreateQuiz(created);
        setDeckGenOpen(false);
        startQuiz(created);
      } catch (err) {
        setGenError(err instanceof Error ? err.message : 'Không thể tạo Quiz bằng AI lúc này.');
      } finally {
        setGenLoading(false);
      }
      return;
    }

    const shuffled = [...deckCards].sort(() => Math.random() - 0.5).slice(0, Math.min(deckGenCount, deckCards.length));
    const allBacks = cards.map((c) => c.back);
    const questions: QuizQuestion[] = shuffled.map((card) => {
      const distractors = allBacks
        .filter((b) => b !== card.back)
        .sort(() => Math.random() - 0.5)
        .slice(0, 3);
      while (distractors.length < 3) {
        distractors.push('Không có phương án nào khớp với khái niệm này');
      }
      const opts = [card.back, ...distractors].sort(() => Math.random() - 0.5);
      const correctIndex = opts.indexOf(card.back);
      return {
        id: createId('q'),
        type: 'single',
        question: `Nội dung nào diễn đạt chính xác nhất về: “${card.front}”?`,
        options: opts,
        correctIndex,
        explanation: card.example ? `${card.back} — Ví dụ: ${card.example.replace(/\{\{|\}\}/g, '')}` : card.back,
      };
    });

    const created: Quiz = {
      id: createId('quiz'),
      title: `Ôn nhanh: ${deck.title}`,
      domain: deck.domain,
      timeLimitMinutes: Math.max(3, questions.length),
      questions,
      attempts: [],
      createdAt: todayStr,
    };
    onCreateQuiz(created);
    setDeckGenOpen(false);
    startQuiz(created);
  };

  const handleGenerateFromDoc = async () => {
    setGenError(null);
    if (!docText.trim() && !docFile) {
      setGenError(`${displayUser} dán nội dung tài liệu hoặc đính kèm tệp PDF / ảnh giúp ${displayCompanion.toLowerCase()} nhé.`);
      return;
    }
    setGenLoading(true);
    try {
      const res = await runAIInbox({
        mode: 'quiz',
        text: docText.trim() || undefined,
        fileBase64: docFile?.base64,
        fileMimeType: docFile?.mimeType,
        fileName: docFile?.name,
        domain: DOMAIN_MAP[docDomain].label,
        userName: displayUser,
        companionName: displayCompanion,
      });
      if (res.mode === 'quiz' && res.data.questions.length > 0) {
        const created: Quiz = {
          id: createId('quiz'),
          title: res.data.title || 'Đề trắc nghiệm từ tài liệu',
          domain: docDomain,
          timeLimitMinutes: Math.max(4, res.data.questions.length),
          questions: res.data.questions.map((q) => ({
            id: createId('q'),
            type: 'single',
            question: q.question,
            options: q.options.slice(0, 4),
            correctIndex: Math.min(3, Math.max(0, q.correctIndex)),
            explanation: q.explanation,
          })),
          attempts: [],
          createdAt: todayStr,
        };
        onCreateQuiz(created);
        setDocGenOpen(false);
        setDocText('');
        setDocFile(null);
        startQuiz(created);
      }
    } catch (err) {
      setGenError(err instanceof Error ? err.message : 'Không thể tạo Quiz từ tài liệu.');
    } finally {
      setGenLoading(false);
    }
  };

  const isManualQuestionValid = (q: QuizQuestion) => {
    if (!q.question.trim()) return false;
    const t = getQuestionType(q);
    if (t === 'fill_blank') {
      return (q.acceptedAnswers || []).some((a) => a.trim().length > 0);
    }
    if (t === 'code_output') {
      return Boolean(q.codeSnippet?.trim()) && q.options.every((o) => o.trim());
    }
    if (t === 'multiple') {
      return q.options.every((o) => o.trim()) && (q.correctIndices?.length || 0) > 0;
    }
    return q.options.every((o) => o.trim());
  };

  const handleSaveManualQuiz = (e: React.FormEvent) => {
    e.preventDefault();
    const validQuestions = manualQuestions
      .filter(isManualQuestionValid)
      .map((q) => {
        const t = getQuestionType(q);
        if (t === 'fill_blank') {
          return {
            ...q,
            options: [],
            acceptedAnswers: (q.acceptedAnswers || []).map((a) => a.trim()).filter(Boolean),
          };
        }
        return q;
      });
    if (!manualTitle.trim() || validQuestions.length === 0) return;
    const created: Quiz = {
      id: createId('quiz'),
      title: manualTitle.trim(),
      domain: manualDomain,
      timeLimitMinutes: Math.max(1, manualMinutes),
      questions: validQuestions,
      attempts: [],
      createdAt: todayStr,
    };
    onCreateQuiz(created);
    setManualTitle('');
    setManualQuestions([
      {
        id: createId('q'),
        type: 'single',
        question: '',
        options: ['', '', '', ''],
        correctIndex: 0,
        correctIndices: [0],
        acceptedAnswers: [''],
        codeLanguage: 'cpp',
        codeSnippet: '',
        explanation: '',
      },
    ]);
    setView('library');
    setSubTab('quizzes');
  };

  // ---------------- QUIZ & MOCK EXAM RUNNER VIEW ----------------
  if (view === 'run' && activeQuiz) {
    const q = activeQuiz.questions[currentQIdx];
    const totalCount = activeQuiz.questions.length;
    const answeredCount = activeQuiz.questions.reduce(
      (acc, item, idx) => acc + (isQuestionAnswered(item, answers[idx]) ? 1 : 0),
      0
    );
    const unansweredCount = totalCount - answeredCount;
    const flaggedCount = Object.values(flaggedQuestions).filter(Boolean).length;
    const progressPct = Math.round(((currentQIdx + 1) / Math.max(1, totalCount)) * 100);
    const isUnderFiveMinutes = isMockExam && secondsLeft > 0 && secondsLeft < 300;
    const isUnderOneMinute = secondsLeft > 0 && secondsLeft <= 60;

    const handleRequestSubmitExam = () => {
      if (isMockExam && (unansweredCount > 0 || flaggedCount > 0) && !confirmSubmitOpen) {
        setConfirmSubmitOpen(true);
        return;
      }
      submitQuiz(false);
    };

    return (
      <div
        className={`${
          isMockExam ? 'max-w-6xl' : 'max-w-3xl'
        } mx-auto px-4 sm:px-8 py-6 sm:py-8 space-y-6`}
      >
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#E6E2DA] dark:border-[#2D2B28]">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B655E] dark:text-[#9B958C]">
              {isMockExam && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-700 font-medium">
                  <Timer className="w-3 h-3" />
                  Phòng thi chuẩn · Ẩn đáp án
                </span>
              )}
              <span>
                {DOMAIN_MAP[activeQuiz.domain].icon} {DOMAIN_MAP[activeQuiz.domain].label} · Câu {currentQIdx + 1}/{totalCount}
              </span>
            </div>
            <h1 className="mt-1 text-lg font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9]">
              {activeQuiz.title}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border font-mono text-sm tabular-nums transition-colors ${
                isUnderOneMinute
                  ? 'border-red-400 bg-red-50 text-red-800 dark:border-red-600 dark:bg-red-950/60 dark:text-red-200 font-semibold'
                  : isUnderFiveMinutes
                    ? 'border-amber-500 bg-amber-100 text-amber-950 dark:border-amber-500 dark:bg-amber-950/70 dark:text-amber-200 font-semibold'
                    : 'border-[#E6E2DA] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9]'
              }`}
            >
              <Clock className="w-4 h-4 shrink-0" />
              <span>{formatSecondsTimer(secondsLeft)}</span>
              {isUnderFiveMinutes && (
                <span className="text-[11px] font-sans font-semibold ml-1">
                  · Còn dưới 5 phút!
                </span>
              )}
            </span>

            {!isMockExam && (
              <button
                type="button"
                onClick={() => setIsPaused((p) => !p)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#24221F] cursor-pointer"
              >
                {isPaused ? (
                  <>
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Tiếp tục</span>
                  </>
                ) : (
                  <>
                    <Pause className="w-3.5 h-3.5" />
                    <span>Tạm dừng</span>
                  </>
                )}
              </button>
            )}

            {isMockExam && (
              <button
                type="button"
                onClick={handleRequestSubmitExam}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium hover:opacity-90 cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Nộp bài thi</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setIsPaused(false);
                setConfirmSubmitOpen(false);
                setRestoredDraftNotice(false);
                clearQuizRuntimeDraft();
                setView('library');
              }}
              className="text-xs text-[#6B655E] dark:text-[#9B958C] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
            >
              Thoát
            </button>
          </div>
        </div>

        {/* Restored Draft Banner */}
        {restoredDraftNotice && (
          <div className="px-4 py-2.5 rounded-xl border border-emerald-300 dark:border-emerald-800/70 bg-emerald-50/75 dark:bg-emerald-950/35 text-xs text-emerald-950 dark:text-emerald-100 flex items-center justify-between gap-2">
            <span>Đã khôi phục phiên làm bài đang dở kèm đáp án và thời gian còn lại sau khi tải lại trang.</span>
            <button
              type="button"
              onClick={() => setRestoredDraftNotice(false)}
              className="underline shrink-0 cursor-pointer"
            >
              Đã hiểu
            </button>
          </div>
        )}

        {/* Amber Warning Banner when < 5 minutes in Mock Exam */}
        {isUnderFiveMinutes && (
          <div className="px-4 py-3 rounded-xl border border-amber-400 bg-amber-50 dark:border-amber-600 dark:bg-amber-950/60 text-amber-950 dark:text-amber-100 flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <span>
                <strong>Sắp hết giờ làm bài ({formatSecondsTimer(secondsLeft)})!</strong> Hệ thống sẽ tự động nộp bài thi khi đồng hồ về <code>00:00</code>. {displayUser} rà lại các câu đánh dấu 🚩 hoặc chưa làm nhé!
              </span>
            </div>
          </div>
        )}

        {/* Inline Confirmation Banner before submitting Mock Exam with unanswered/flagged items */}
        {isMockExam && confirmSubmitOpen && (
          <div className="p-4 rounded-xl border border-amber-400 bg-amber-50 dark:border-amber-600 dark:bg-amber-950/50 text-amber-950 dark:text-amber-100 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="space-y-0.5">
              <p className="font-semibold">
                Xác nhận nộp bài thi ngay?
              </p>
              <p className="text-amber-900/90 dark:text-amber-200/90">
                Hiện còn <strong>{unansweredCount}</strong> câu chưa làm và <strong>{flaggedCount}</strong> câu đánh dấu xem lại 🚩.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmSubmitOpen(false)}
                className="px-3 py-1.5 rounded-lg border border-amber-500/60 bg-white dark:bg-[#1C1B19] text-amber-950 dark:text-amber-100 font-medium cursor-pointer"
              >
                Quay lại làm tiếp
              </button>
              <button
                type="button"
                onClick={() => submitQuiz(false)}
                className="px-3.5 py-1.5 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] font-medium cursor-pointer"
              >
                Chắc chắn nộp bài thi
              </button>
            </div>
          </div>
        )}

        {/* Progress Bar */}
        <div className="h-1.5 w-full rounded-full bg-[#EAE6DE] dark:bg-[#2A2825] overflow-hidden">
          <div
            className="h-full bg-[#1C1917] dark:bg-[#F2EFE9] transition-all duration-200"
            style={{ width: `${isMockExam ? Math.round((answeredCount / Math.max(1, totalCount)) * 100) : progressPct}%` }}
          />
        </div>

        {/* Main Content Grid (2-column when Mock Exam so 1..N Navigator is always visible) */}
        <div className={isMockExam ? 'grid grid-cols-1 lg:grid-cols-12 gap-6 items-start' : ''}>
          <div className={isMockExam ? 'lg:col-span-8 space-y-5' : 'space-y-6'}>
            {/* Paused Overlay vs Active Question Card */}
            {isPaused && !isMockExam ? (
              <div className="p-10 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-center space-y-4">
                <Pause className="w-8 h-8 mx-auto text-amber-600 dark:text-amber-400" />
                <h2 className="text-xl font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                  Đang tạm dừng đồng hồ ⏸
                </h2>
                <p className="text-xs text-[#6B655E] dark:text-[#9B958C] max-w-md mx-auto leading-relaxed">
                  {displayUser} nghỉ ngơi một nhịp hoặc uống ngụm nước nhé ☕ Nội dung câu hỏi được tạm ẩn để giữ công bằng khi bấm giờ.
                </p>
                <button
                  type="button"
                  onClick={() => setIsPaused(false)}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Tiếp tục làm bài ▶</span>
                </button>
              </div>
            ) : (
              q && (() => {
                const qType = getQuestionType(q);
                const currentAns = answers[currentQIdx];
                const isChecked = !isMockExam && Boolean(checkedQuestions[currentQIdx]);
                const hasPicked = isQuestionAnswered(q, currentAns);
                const isRight = isQuestionCorrect(q, currentAns);
                const expectedIndices = getExpectedIndices(q);
                const isFlagged = Boolean(flaggedQuestions[currentQIdx]);

                return (
                  <div className="p-6 sm:p-8 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] space-y-6">
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="inline-block text-[11px] font-mono font-semibold px-2 py-0.5 rounded bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312]">
                            Câu {currentQIdx + 1}/{totalCount}
                          </span>
                          <span className="inline-block text-[11px] font-medium px-2 py-0.5 rounded bg-[#F5F3EE] dark:bg-[#24221F] text-[#57534E] dark:text-[#D6D1C8] border border-[#E6E2DA] dark:border-[#34322E]">
                            {QUESTION_TYPE_LABELS[qType]}
                          </span>
                        </div>

                        {isMockExam && (
                          <button
                            type="button"
                            onClick={() =>
                              setFlaggedQuestions((prev) => ({
                                ...prev,
                                [currentQIdx]: !prev[currentQIdx],
                              }))
                            }
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                              isFlagged
                                ? 'border-amber-500 bg-amber-100 text-amber-950 dark:border-amber-400 dark:bg-amber-950/70 dark:text-amber-200'
                                : 'border-[#D8D3C8] dark:border-[#34322E] text-[#57534E] dark:text-[#D6D1C8] hover:bg-[#F5F3EE] dark:hover:bg-[#262422]'
                            }`}
                          >
                            <Flag className="w-3.5 h-3.5" />
                            <span>{isFlagged ? 'Đã đánh dấu xem lại 🚩' : 'Đánh dấu xem lại 🚩'}</span>
                          </button>
                        )}
                      </div>

                      <h2 className="text-lg sm:text-xl font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9] leading-relaxed whitespace-pre-wrap">
                        <InlineMathText text={q.question} />
                      </h2>
                    </div>

                    {q.codeSnippet && (
                      <pre className="p-4 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#1C1917] text-[#FAF9F6] font-mono text-xs overflow-x-auto leading-relaxed">
                        <code>{q.codeSnippet}</code>
                      </pre>
                    )}

                    {isQuestionTextInput(q) ? (
                      <div className="space-y-2">
                        <input
                          type="text"
                          disabled={isChecked}
                          value={typeof currentAns === 'string' ? currentAns : ''}
                          onChange={(e) =>
                            setAnswers((prev) => ({ ...prev, [currentQIdx]: e.target.value }))
                          }
                          placeholder="Nhập câu trả lời của anh tại đây..."
                          className="w-full px-4 py-3 text-sm rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] focus:outline-none focus:border-[#1C1917] dark:focus:border-[#F2EFE9]"
                        />
                        {isChecked && (
                          <p className="text-xs text-[#15803D] dark:text-[#86EFAC]">
                            Đáp án chuẩn: <strong className="font-mono">{formatCorrectAnswer(q)}</strong>
                          </p>
                        )}
                      </div>
                    ) : qType === 'multiple' ? (
                      <div className="space-y-2.5">
                        <p className="text-xs text-[#6B655E] dark:text-[#9B958C]">
                          Chọn tất cả các phương án đúng:
                        </p>
                        {q.options.map((opt, idx) => {
                          const pickedList = Array.isArray(currentAns) ? currentAns : [];
                          const selected = pickedList.includes(idx);
                          const isCorrectOpt = expectedIndices.includes(idx);

                          let optStyle =
                            'border-[#E6E2DA] dark:border-[#2D2B28] hover:border-[#A8A29E] dark:hover:border-[#57534E] text-[#1C1917] dark:text-[#F2EFE9]';
                          if (isChecked) {
                            if (isCorrectOpt) {
                              optStyle =
                                'border-[#15803D]/60 bg-[#F0FDF4] dark:bg-[#12261A] text-[#15803D] dark:text-[#86EFAC]';
                            } else if (selected && !isCorrectOpt) {
                              optStyle =
                                'border-[#B91C1C]/60 bg-[#FEF2F2] dark:bg-[#2A1515] text-[#B91C1C] dark:text-[#FCA5A5]';
                            } else {
                              optStyle = 'border-[#E6E2DA] dark:border-[#2D2B28] opacity-65 text-[#6B655E] dark:text-[#9B958C]';
                            }
                          } else if (selected) {
                            optStyle =
                              'border-[#1C1917] bg-[#F5F3EE] dark:border-[#F2EFE9] dark:bg-[#2A2825] text-[#1C1917] dark:text-[#F2EFE9] font-medium';
                          }

                          return (
                            <button
                              key={idx}
                              type="button"
                              disabled={isChecked}
                              onClick={() => {
                                const next = selected
                                  ? pickedList.filter((i) => i !== idx)
                                  : [...pickedList, idx];
                                setAnswers((prev) => ({ ...prev, [currentQIdx]: next }));
                              }}
                              className={`w-full text-left px-4 py-3.5 rounded-xl border transition-colors flex items-start justify-between gap-3 ${
                                isChecked ? 'cursor-default' : 'cursor-pointer'
                              } ${optStyle}`}
                            >
                              <span className="flex items-start gap-3">
                                <span
                                  className={`w-4 h-4 mt-0.5 rounded border flex items-center justify-center shrink-0 ${
                                    selected
                                      ? 'bg-[#1C1917] border-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:border-[#F2EFE9] dark:text-[#141312]'
                                      : 'border-[#A8A29E] dark:border-[#57534E]'
                                  }`}
                                >
                                  {selected && <Check className="w-3 h-3" />}
                                </span>
                                <InlineMathText text={opt} className="text-sm leading-relaxed" />
                              </span>
                              {isChecked && isCorrectOpt && (
                                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#15803D] dark:text-[#4ADE80]" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {q.options.map((opt, idx) => {
                          const selected = currentAns === idx;
                          const letter = ['A', 'B', 'C', 'D'][idx] || String(idx + 1);
                          const isCorrectOpt = idx === q.correctIndex;

                          let optStyle =
                            'border-[#E6E2DA] dark:border-[#2D2B28] hover:border-[#A8A29E] dark:hover:border-[#57534E] text-[#1C1917] dark:text-[#F2EFE9]';
                          if (isChecked) {
                            if (isCorrectOpt) {
                              optStyle =
                                'border-[#15803D]/60 bg-[#F0FDF4] dark:bg-[#12261A] text-[#15803D] dark:text-[#86EFAC]';
                            } else if (selected && !isCorrectOpt) {
                              optStyle =
                                'border-[#B91C1C]/60 bg-[#FEF2F2] dark:bg-[#2A1515] text-[#B91C1C] dark:text-[#FCA5A5]';
                            } else {
                              optStyle = 'border-[#E6E2DA] dark:border-[#2D2B28] opacity-65 text-[#6B655E] dark:text-[#9B958C]';
                            }
                          } else if (selected) {
                            optStyle =
                              'border-[#1C1917] bg-[#1C1917] text-[#FAF9F6] dark:border-[#F2EFE9] dark:bg-[#F2EFE9] dark:text-[#141312]';
                          }

                          return (
                            <button
                              key={idx}
                              type="button"
                              disabled={isChecked}
                              onClick={() => setAnswers((prev) => ({ ...prev, [currentQIdx]: idx }))}
                              className={`w-full text-left px-4 py-3.5 rounded-xl border transition-colors flex items-start justify-between gap-3 ${
                                isChecked ? 'cursor-default' : 'cursor-pointer'
                              } ${optStyle}`}
                            >
                              <span className="flex items-start gap-3">
                                <span className="font-mono text-xs font-semibold mt-0.5 shrink-0">{letter}.</span>
                                <InlineMathText text={opt} className="text-sm leading-relaxed" />
                              </span>
                              {isChecked && isCorrectOpt && (
                                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#15803D] dark:text-[#4ADE80]" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {/* Instant check button & warm feedback banner (HIDDEN in Mock Exam mode until Nộp bài thi) */}
                    {!isMockExam && (
                      <div className="pt-2 flex flex-wrap items-center justify-between gap-2">
                        {!isChecked ? (
                          <button
                            type="button"
                            disabled={!hasPicked}
                            onClick={() =>
                              setCheckedQuestions((prev) => ({ ...prev, [currentQIdx]: true }))
                            }
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#262422] disabled:opacity-40 cursor-pointer"
                          >
                            <Sparkles className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                            <span>Kiểm tra nhanh câu này</span>
                          </button>
                        ) : (
                          <div
                            className={`w-full p-4 rounded-xl border space-y-1.5 text-xs ${
                              isRight
                                ? 'border-[#15803D]/40 bg-[#F0FDF4] dark:bg-[#12261A]'
                                : 'border-[#B45309]/40 bg-[#FFFBEB] dark:bg-[#261E10]'
                            }`}
                          >
                            <p
                              className={`font-semibold ${
                                isRight
                                  ? 'text-[#15803D] dark:text-[#4ADE80]'
                                  : 'text-[#B45309] dark:text-[#FBBF24]'
                              }`}
                            >
                              {isRight
                                ? `Chuẩn rồi ${displayUser.toLowerCase()} ơi ✨`
                                : `Không sao đâu, ${displayCompanion.toLowerCase()} sẽ lưu câu này vào Sổ lỗi sai khi nộp bài để lát mình vá nhé 💛`}
                            </p>
                            {q.explanation && (
                              <div className="text-[#44403C] dark:text-[#D6D1C8] leading-relaxed">
                                <MarkdownRenderer content={q.explanation} compact />
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })()
            )}

            {/* Navigation Footer */}
            <div className="flex items-center justify-between gap-4">
              <button
                type="button"
                disabled={currentQIdx === 0 || isPaused}
                onClick={() => setCurrentQIdx((i) => Math.max(0, i - 1))}
                className="px-4 py-2 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] disabled:opacity-40 cursor-pointer"
              >
                Câu trước
              </button>

              <span className="text-xs text-[#57534E] dark:text-[#A8A29E] tabular-nums">
                Đã làm {answeredCount}/{totalCount} câu
                {isMockExam && flaggedCount > 0 ? ` · Xem lại ${flaggedCount} 🚩` : ''}
              </span>

              {currentQIdx + 1 < totalCount ? (
                <button
                  type="button"
                  disabled={isPaused}
                  onClick={() => setCurrentQIdx((i) => i + 1)}
                  className="px-5 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium disabled:opacity-40 cursor-pointer"
                >
                  Câu tiếp theo
                </button>
              ) : (
                <button
                  type="button"
                  disabled={isPaused}
                  onClick={handleRequestSubmitExam}
                  className="px-5 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium disabled:opacity-40 cursor-pointer"
                >
                  {isMockExam ? 'Nộp bài thi' : 'Nộp bài & Chấm điểm'}
                </button>
              )}
            </div>
          </div>

          {/* Exam Room Question Navigator (1..N) — Only in Mock Exam mode */}
          {isMockExam && (
            <aside className="lg:col-span-4 p-5 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] space-y-4 lg:sticky lg:top-6">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                  Bảng điều hướng câu hỏi (1..{totalCount})
                </h2>
                <span className="text-xs font-mono tabular-nums text-[#57534E] dark:text-[#A8A29E]">
                  {answeredCount}/{totalCount}
                </span>
              </div>

              <div className="grid grid-cols-5 sm:grid-cols-6 lg:grid-cols-5 gap-2">
                {activeQuiz.questions.map((item, idx) => {
                  const answered = isQuestionAnswered(item, answers[idx]);
                  const flagged = Boolean(flaggedQuestions[idx]);
                  const isCurrent = idx === currentQIdx;

                  let tileClass =
                    'border-[#D8D3C8] dark:border-[#34322E] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#E7E5E4] hover:border-[#78716C]';
                  if (flagged) {
                    tileClass =
                      'border-amber-500 bg-amber-100 text-amber-950 dark:border-amber-400 dark:bg-amber-950/75 dark:text-amber-100 font-semibold';
                  } else if (answered) {
                    tileClass =
                      'border-emerald-600 bg-emerald-600 text-white dark:border-emerald-500 dark:bg-emerald-500 dark:text-[#0B1912] font-semibold';
                  }

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setCurrentQIdx(idx)}
                      title={`Câu ${idx + 1}: ${
                        flagged ? 'Đánh dấu xem lại' : answered ? 'Đã làm' : 'Chưa làm'
                      }`}
                      className={`relative h-9 rounded-lg border text-xs font-mono tabular-nums flex items-center justify-center transition-all cursor-pointer ${tileClass} ${
                        isCurrent
                          ? 'ring-2 ring-offset-1 ring-[#1C1917] dark:ring-[#F2EFE9] dark:ring-offset-[#1C1B19]'
                          : ''
                      }`}
                    >
                      <span>{idx + 1}</span>
                      {flagged && (
                        <span
                          className="absolute -top-1 -right-1 text-[10px] leading-none"
                          aria-hidden="true"
                        >
                          🚩
                        </span>
                      )}
                      {flagged && answered && (
                        <span
                          className="absolute bottom-0.5 right-1 w-1.5 h-1.5 rounded-full bg-emerald-600 dark:bg-emerald-400"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Legend */}
              <div className="pt-3 border-t border-[#EFECE6] dark:border-[#262422] grid grid-cols-3 gap-2 text-[11px] text-[#44403C] dark:text-[#D6D1C8]">
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded bg-emerald-600 dark:bg-emerald-500 shrink-0" />
                  <span className="tabular-nums">Đã làm ({answeredCount})</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded border border-[#D8D3C8] dark:border-[#57534E] bg-[#FAF9F6] dark:bg-[#141312] shrink-0" />
                  <span className="tabular-nums">Chưa ({unansweredCount})</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded border border-amber-500 bg-amber-100 dark:bg-amber-950/75 shrink-0" />
                  <span className="tabular-nums">Xem lại ({flaggedCount})</span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleRequestSubmitExam}
                className="w-full py-2.5 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-semibold hover:opacity-90 cursor-pointer"
              >
                Nộp bài thi ({answeredCount}/{totalCount} câu)
              </button>
            </aside>
          )}
        </div>
      </div>
    );
  }

  // ---------------- QUIZ & MOCK EXAM REVIEW / GRADING VIEW ----------------
  if (view === 'review' && activeQuiz) {
    const totalCount = activeQuiz.questions.length;
    const score = activeQuiz.questions.reduce(
      (acc, q, idx) => acc + (isQuestionCorrect(q, answers[idx]) ? 1 : 0),
      0
    );
    const pct = Math.round((score / Math.max(1, totalCount)) * 100);
    const score10 = ((score / Math.max(1, totalCount)) * 10).toFixed(1);
    const wrongCount = totalCount - score;

    const handleOneClickSaveWrongAndCards = () => {
      const missed = buildMissedItemsFromActiveQuiz(activeQuiz);
      if (missed.length === 0) return;
      if (onSaveMistakesAndCreateFlashcards) {
        const res = onSaveMistakesAndCreateFlashcards(missed);
        setMockSyncedResult(res);
      } else {
        onAddMistakes(missed);
        setMockSyncedResult({ mistakesSaved: missed.length, cardsCreated: 0 });
      }
    };

    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-8 py-6 sm:py-8 space-y-6">
        <div className="p-6 sm:p-8 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="space-y-1.5">
              <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">
                {autoSubmittedByTimeout
                  ? `Hết giờ (00:00) — hệ thống đã tự động nộp bài thi của ${displayUser.toLowerCase()} ⏱️`
                  : isRetestQuiz && resolvedInRetestCount > 0
                    ? `${displayCompanion} đã tự động đánh dấu “Đã vững” cho ${resolvedInRetestCount} lỗi sai ${displayUser.toLowerCase()} vừa vượt qua 🎯✨`
                    : pct >= 80
                      ? `${displayUser} làm chắc tay quá luôn ✨`
                      : isMockExam
                        ? `Hoàn thành bài Thi thử! Bấm nút bên dưới để lưu ngay ${wrongCount} câu sai vào Sổ lỗi sai & Thẻ nhớ SM-2 nhé 💛`
                        : `Không sao đâu ${displayUser.toLowerCase()}, ${displayCompanion.toLowerCase()} đã lưu các câu sai vào Sổ lỗi sai để mình cùng vá nhé 💛`}
              </p>
              <h1 className="text-2xl font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                {activeQuiz.title}
              </h1>
              <div className="flex flex-wrap items-center gap-3 pt-1 text-sm text-[#44403C] dark:text-[#D6D1C8] tabular-nums">
                <span className="inline-flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  Đúng <strong className="text-[#1C1917] dark:text-[#F2EFE9]">{score}/{totalCount}</strong> câu ({pct}%)
                </span>
                <span>·</span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-[#6B655E] dark:text-[#9B958C]" />
                  Thời gian làm bài: <strong className="font-mono text-[#1C1917] dark:text-[#F2EFE9]">{formatSecondsTimer(elapsedSeconds)}</strong> / {activeQuiz.timeLimitMinutes}:00
                </span>
              </div>
            </div>

            {/* Prominent 10-point Scale Score Card */}
            <div className="shrink-0 px-6 py-4 rounded-xl border border-[#E6E2DA] dark:border-[#34322E] bg-[#FAF9F6] dark:bg-[#141312] text-center min-w-[140px]">
              <span className="block text-[11px] font-medium uppercase tracking-wider text-[#6B655E] dark:text-[#9B958C]">
                Điểm thang 10
              </span>
              <span
                className={`block mt-1 text-3xl font-mono font-bold tabular-nums ${
                  Number(score10) >= 8
                    ? 'text-[#15803D] dark:text-[#4ADE80]'
                    : Number(score10) >= 5
                      ? 'text-[#B45309] dark:text-[#FBBF24]'
                      : 'text-[#B91C1C] dark:text-[#F87171]'
                }`}
              >
                {score10} <span className="text-base font-normal text-[#6B655E] dark:text-[#9B958C]">/ 10</span>
              </span>
            </div>
          </div>

          {/* 1-Click Sync Action Bar for Mock Exam (and quick navigation actions) */}
          <div className="pt-4 border-t border-[#EFECE6] dark:border-[#262422] flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {isMockExam && wrongCount > 0 && !mockSyncedResult && (
                <button
                  type="button"
                  onClick={handleOneClickSaveWrongAndCards}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-semibold hover:opacity-90 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-amber-400 dark:text-amber-600" />
                  <span>Lưu câu sai vào Sổ lỗi sai &amp; Tạo Thẻ nhớ SM-2 🔄 ({wrongCount} câu)</span>
                </button>
              )}

              {isMockExam && mockSyncedResult && (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#15803D]/50 bg-[#F0FDF4] dark:bg-[#12261A] text-xs font-medium text-[#15803D] dark:text-[#86EFAC]">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>
                      Đã lưu {mockSyncedResult.mistakesSaved} câu sai vào Sổ lỗi sai &amp; tạo {mockSyncedResult.cardsCreated} Thẻ nhớ SM-2 ✓
                    </span>
                  </span>
                  {onOpenMistakeFlashcards && (
                    <button
                      type="button"
                      onClick={onOpenMistakeFlashcards}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium cursor-pointer"
                    >
                      <Layers className="w-3.5 h-3.5" />
                      <span>Ôn Thẻ nhớ lỗi sai ngay →</span>
                    </button>
                  )}
                </div>
              )}

              {!isMockExam && wrongCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setView('library');
                    setSubTab('mistakes');
                  }}
                  className="px-3.5 py-2 rounded-lg border border-[#B45309]/40 bg-[#FFFBEB] dark:bg-[#261E10] text-xs font-medium text-[#B45309] dark:text-[#FBBF24] cursor-pointer"
                >
                  Mở Sổ lỗi sai ({wrongCount})
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  isMockExam
                    ? handleStartMockExam()
                    : startQuiz(activeQuiz)
                }
                className="px-4 py-2 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#262422] cursor-pointer"
              >
                {isMockExam ? 'Thi thử đề mới' : 'Làm lại'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setView('library');
                  if (isMockExam) setSubTab('mock_exam');
                }}
                className="px-4 py-2 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FAF9F6] dark:bg-[#141312] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] cursor-pointer"
              >
                {isMockExam ? 'Về Phòng Thi thử' : 'Về thư viện Quiz'}
              </button>
            </div>
          </div>
        </div>

        {/* Filter toggle for wrong answers */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9]">
            {reviewFilterWrongOnly && wrongCount > 0
              ? `Danh sách câu sai & Giải thích (${wrongCount} câu)`
              : 'Giải thích chi tiết từng câu'}
          </h2>
          {wrongCount > 0 && (
            <div className="inline-flex p-0.5 rounded-lg bg-[#EAE6DE] dark:bg-[#262422]">
              <button
                type="button"
                onClick={() => setReviewFilterWrongOnly(false)}
                className={`px-3 py-1 rounded-md text-xs cursor-pointer ${
                  !reviewFilterWrongOnly
                    ? 'bg-[#FFFFFF] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] font-medium'
                    : 'text-[#57534E] dark:text-[#A8A29E]'
                }`}
              >
                Tất cả ({totalCount})
              </button>
              <button
                type="button"
                onClick={() => setReviewFilterWrongOnly(true)}
                className={`px-3 py-1 rounded-md text-xs cursor-pointer ${
                  reviewFilterWrongOnly
                    ? 'bg-[#FFFFFF] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] font-medium'
                    : 'text-[#57534E] dark:text-[#A8A29E]'
                }`}
              >
                Chỉ câu sai ({wrongCount})
              </button>
            </div>
          )}
        </div>

        <div className="space-y-4">
          {activeQuiz.questions.map((q, idx) => {
            const ans = answers[idx];
            const isCorrect = isQuestionCorrect(q, ans);
            if (reviewFilterWrongOnly && isCorrect) return null;
            const qType = getQuestionType(q);
            const expectedIndices = getExpectedIndices(q);

            return (
              <div
                key={q.id}
                className="p-5 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm font-medium text-[#1C1917] dark:text-[#F2EFE9] leading-relaxed whitespace-pre-wrap">
                    <span className="font-mono text-xs text-[#6B655E] dark:text-[#9B958C] mr-2">Câu {idx + 1}.</span>
                    <InlineMathText text={q.question} />
                  </p>
                  <span
                    className={`text-xs font-medium whitespace-nowrap shrink-0 ${
                      isCorrect
                        ? 'text-[#15803D] dark:text-[#4ADE80]'
                        : 'text-[#B45309] dark:text-[#FBBF24]'
                    }`}
                  >
                    {isCorrect
                      ? `Chuẩn rồi ${displayUser.toLowerCase()} ơi ✨`
                      : `Cần xem lại 💛`}
                  </span>
                </div>

                {q.codeSnippet && (
                  <pre className="p-3 rounded-lg bg-[#1C1917] text-[#FAF9F6] font-mono text-xs overflow-x-auto">
                    <code>{q.codeSnippet}</code>
                  </pre>
                )}

                {isQuestionTextInput(q) ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    <div
                      className={`px-3 py-2 rounded-lg border ${
                        isCorrect
                          ? 'border-[#15803D]/50 bg-[#F0FDF4] dark:bg-[#12261A] text-[#15803D] dark:text-[#86EFAC]'
                          : 'border-[#B91C1C]/50 bg-[#FEF2F2] dark:bg-[#2A1515] text-[#B91C1C] dark:text-[#FCA5A5]'
                      }`}
                    >
                      <span className="block text-[10px] opacity-80">{displayUser} đã điền:</span>
                      <span className="font-mono font-medium">{formatUserAnswer(q, ans)}</span>
                    </div>
                    <div className="px-3 py-2 rounded-lg border border-[#15803D]/50 bg-[#F0FDF4] dark:bg-[#12261A] text-[#15803D] dark:text-[#86EFAC]">
                      <span className="block text-[10px] opacity-80">Đáp án chuẩn:</span>
                      <span className="font-mono font-medium">
                        {(q.acceptedAnswers || []).join(' / ')}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-1.5 text-xs">
                    {q.options.map((opt, optIdx) => {
                      const isRightOpt =
                        qType === 'multiple' ? expectedIndices.includes(optIdx) : optIdx === q.correctIndex;
                      const pickedByUser =
                        qType === 'multiple'
                          ? Array.isArray(ans) && ans.includes(optIdx)
                          : ans === optIdx;
                      const isPickedWrong = pickedByUser && !isRightOpt;
                      return (
                        <div
                          key={optIdx}
                          className={`px-3 py-2 rounded-lg border flex items-center justify-between gap-2 ${
                            isRightOpt
                              ? 'border-[#15803D]/50 bg-[#F0FDF4] dark:bg-[#12261A] text-[#15803D] dark:text-[#86EFAC]'
                              : isPickedWrong
                                ? 'border-[#B91C1C]/50 bg-[#FEF2F2] dark:bg-[#2A1515] text-[#B91C1C] dark:text-[#FCA5A5]'
                                : 'border-transparent text-[#57534E] dark:text-[#A8A29E]'
                          }`}
                        >
                          <span>
                            {['A', 'B', 'C', 'D'][optIdx] || optIdx + 1}. <InlineMathText text={opt} />
                          </span>
                          {isRightOpt && (
                            <span className="font-medium shrink-0">
                              {pickedByUser ? 'Đúng ✓' : 'Đáp án đúng'}
                            </span>
                          )}
                          {isPickedWrong && <span className="font-medium shrink-0">{displayUser} đã chọn</span>}
                        </div>
                      );
                    })}
                  </div>
                )}

                {q.explanation && (
                  <div className="pt-2.5 border-t border-[#EFECE6] dark:border-[#262422] text-xs text-[#44403C] dark:text-[#D6D1C8] leading-relaxed">
                    <strong className="font-semibold text-[#1C1917] dark:text-[#F2EFE9]">Giải thích: </strong>
                    <InlineMathText text={q.explanation} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // ---------------- MANUAL CREATE QUIZ VIEW ----------------
  if (view === 'create') {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-8 py-6 sm:py-8 space-y-6">
        <div className="flex items-center justify-between pb-4 border-b border-[#E6E2DA] dark:border-[#2D2B28]">
          <button
            type="button"
            onClick={() => setView('library')}
            className="inline-flex items-center gap-1.5 text-xs text-[#6B655E] hover:text-[#1C1917] dark:hover:text-[#F2EFE9] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Quay lại thư viện Quiz</span>
          </button>
          <h1 className="text-lg font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9]">
            Soạn đề tự luyện mới (4 dạng câu hỏi)
          </h1>
        </div>

        <form onSubmit={handleSaveManualQuiz} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-5 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19]">
            <div className="sm:col-span-3">
              <label className="block text-xs text-[#6B655E] dark:text-[#9B958C] mb-1">Tiêu đề đề thi</label>
              <input
                type="text"
                required
                value={manualTitle}
                onChange={(e) => setManualTitle(e.target.value)}
                placeholder="Ví dụ: Kiểm tra C++ Con trỏ & Toán Rời Rạc"
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs text-[#6B655E] dark:text-[#9B958C] mb-1">Lĩnh vực</label>
              <select
                value={manualDomain}
                onChange={(e) => setManualDomain(e.target.value as DomainId)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9]"
              >
                {DOMAINS.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.icon} {d.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#6B655E] dark:text-[#9B958C] mb-1">Giới hạn (phút)</label>
              <input
                type="number"
                min={1}
                max={90}
                value={manualMinutes}
                onChange={(e) => setManualMinutes(Number(e.target.value) || 5)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9]"
              />
            </div>
          </div>

          {manualQuestions.map((q, qIdx) => {
            const qType = getQuestionType(q);
            const expectedIndices = q.correctIndices || [q.correctIndex];
            return (
              <div
                key={q.id}
                className="p-5 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-[#6B655E] dark:text-[#9B958C]">
                      Câu hỏi {qIdx + 1}
                    </span>
                    <select
                      value={qType}
                      onChange={(e) => {
                        const nextType = e.target.value as QuizQuestionType;
                        const next = [...manualQuestions];
                        next[qIdx] = {
                          ...next[qIdx],
                          type: nextType,
                          options: next[qIdx].options.length === 4 ? next[qIdx].options : ['', '', '', ''],
                          correctIndices: next[qIdx].correctIndices?.length ? next[qIdx].correctIndices : [0],
                          acceptedAnswers: next[qIdx].acceptedAnswers?.length ? next[qIdx].acceptedAnswers : [''],
                        };
                        setManualQuestions(next);
                      }}
                      className="px-2 py-1 text-xs rounded-md border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9]"
                    >
                      {(Object.keys(QUESTION_TYPE_LABELS) as QuizQuestionType[]).map((tKey) => (
                        <option key={tKey} value={tKey}>
                          {QUESTION_TYPE_LABELS[tKey]}
                        </option>
                      ))}
                    </select>
                  </div>

                  {manualQuestions.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setManualQuestions((prev) => prev.filter((_, idx) => idx !== qIdx))
                      }
                      className="text-xs text-[#6B655E] hover:text-[#B91C1C] cursor-pointer"
                    >
                      Xóa câu
                    </button>
                  )}
                </div>

                <input
                  type="text"
                  required
                  value={q.question}
                  onChange={(e) => {
                    const next = [...manualQuestions];
                    next[qIdx] = { ...next[qIdx], question: e.target.value };
                    setManualQuestions(next);
                  }}
                  placeholder="Nhập nội dung câu hỏi..."
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9]"
                />

                {qType === 'code_output' && (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <label className="text-xs text-[#6B655E] dark:text-[#9B958C]">Ngôn ngữ:</label>
                      <select
                        value={q.codeLanguage || 'cpp'}
                        onChange={(e) => {
                          const next = [...manualQuestions];
                          next[qIdx] = { ...next[qIdx], codeLanguage: e.target.value };
                          setManualQuestions(next);
                        }}
                        className="px-2 py-1 text-xs rounded border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312]"
                      >
                        <option value="cpp">C++</option>
                        <option value="python">Python</option>
                        <option value="javascript">JavaScript</option>
                      </select>
                    </div>
                    <textarea
                      rows={4}
                      value={q.codeSnippet || ''}
                      onChange={(e) => {
                        const next = [...manualQuestions];
                        next[qIdx] = { ...next[qIdx], codeSnippet: e.target.value };
                        setManualQuestions(next);
                      }}
                      placeholder="Dán đoạn code cần đoán Output..."
                      className="w-full px-3 py-2 font-mono text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9]"
                    />
                  </div>
                )}

                {qType === 'fill_blank' ? (
                  <div>
                    <label className="block text-xs text-[#6B655E] dark:text-[#9B958C] mb-1">
                      Các đáp án được chấp nhận (phân tách bằng dấu phẩy `,`)
                    </label>
                    <input
                      type="text"
                      value={(q.acceptedAnswers || []).join(', ')}
                      onChange={(e) => {
                        const next = [...manualQuestions];
                        next[qIdx] = {
                          ...next[qIdx],
                          acceptedAnswers: e.target.value.split(',').map((s) => s.trim()),
                        };
                        setManualQuestions(next);
                      }}
                      placeholder="Ví dụ: O(log n), log n"
                      className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9]"
                    />
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {q.options.map((opt, optIdx) => {
                      const activeOpt =
                        qType === 'multiple'
                          ? expectedIndices.includes(optIdx)
                          : q.correctIndex === optIdx;
                      return (
                        <div key={optIdx} className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              const next = [...manualQuestions];
                              if (qType === 'multiple') {
                                const updated = activeOpt
                                  ? expectedIndices.filter((i) => i !== optIdx)
                                  : [...expectedIndices, optIdx];
                                next[qIdx] = { ...next[qIdx], correctIndices: updated };
                              } else {
                                next[qIdx] = { ...next[qIdx], correctIndex: optIdx };
                              }
                              setManualQuestions(next);
                            }}
                            className={`w-6 h-6 border text-xs font-mono shrink-0 flex items-center justify-center cursor-pointer ${
                              qType === 'multiple' ? 'rounded-md' : 'rounded-full'
                            } ${
                              activeOpt
                                ? 'bg-[#1C1917] border-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:border-[#F2EFE9] dark:text-[#141312]'
                                : 'border-[#D8D3C8] dark:border-[#34322E] text-[#6B655E]'
                            }`}
                            title={qType === 'multiple' ? 'Tick đáp án đúng' : 'Chọn làm đáp án đúng'}
                          >
                            {['A', 'B', 'C', 'D'][optIdx]}
                          </button>
                          <input
                            type="text"
                            required
                            value={opt}
                            onChange={(e) => {
                              const next = [...manualQuestions];
                              const opts = [...next[qIdx].options];
                              opts[optIdx] = e.target.value;
                              next[qIdx] = { ...next[qIdx], options: opts };
                              setManualQuestions(next);
                            }}
                            placeholder={`Phương án ${['A', 'B', 'C', 'D'][optIdx]}`}
                            className="flex-1 px-2.5 py-1.5 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9]"
                          />
                        </div>
                      );
                    })}
                  </div>
                )}

                <input
                  type="text"
                  value={q.explanation}
                  onChange={(e) => {
                    const next = [...manualQuestions];
                    next[qIdx] = { ...next[qIdx], explanation: e.target.value };
                    setManualQuestions(next);
                  }}
                  placeholder="Giải thích đáp án đúng (hiển thị sau khi nộp bài)..."
                  className="w-full px-3 py-1.5 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#6B655E] dark:text-[#9B958C]"
                />
              </div>
            );
          })}

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={() =>
                setManualQuestions((prev) => [
                  ...prev,
                  {
                    id: createId('q'),
                    type: 'single',
                    question: '',
                    options: ['', '', '', ''],
                    correctIndex: 0,
                    correctIndices: [0],
                    acceptedAnswers: [''],
                    codeLanguage: 'cpp',
                    codeSnippet: '',
                    explanation: '',
                  },
                ])
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Thêm câu hỏi</span>
            </button>

            <button
              type="submit"
              disabled={!manualTitle.trim() || !manualQuestions.some(isManualQuestionValid)}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium disabled:opacity-40 cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Lưu bài Quiz</span>
            </button>
          </div>
        </form>
      </div>
    );
  }

  // ---------------- QUIZ LIBRARY & MISTAKE BANK VIEW ----------------
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-8 py-6 sm:py-8 space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#E6E2DA] dark:border-[#2D2B28]">
        <div>
          <h1 className="text-2xl sm:text-3xl font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9]">
            Quiz tự luyện & Sổ lỗi sai 📖
          </h1>
          <p className="mt-1 text-sm text-[#6B655E] dark:text-[#9B958C]">
            4 dạng câu hỏi (1 chọn, nhiều chọn, điền khuyết, đoán output) kèm đồng hồ tạm dừng & vá lỗ hổng cùng {displayCompanion.toLowerCase()} ✨
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setGenError(null);
              setSelectedDeckForGen(decks[0]?.id || '');
              setDeckGenOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#22201E] whitespace-nowrap cursor-pointer"
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Tạo từ bộ thẻ</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setGenError(null);
              setDocGenOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#22201E] whitespace-nowrap cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>AI tạo từ tài liệu</span>
          </button>
          <button
            type="button"
            onClick={() => setView('create')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tự soạn Quiz</span>
          </button>
        </div>
      </div>

      {/* Sub-navigation: Quizzes vs Mock Exam (45-60m) vs Mistake Bank ("Vá lỗ hổng") */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap p-1 rounded-lg bg-[#F3F1EC] dark:bg-[#22201E] gap-1">
          <button
            type="button"
            onClick={() => setSubTab('quizzes')}
            className={`px-3.5 py-1.5 rounded-md text-xs transition-colors whitespace-nowrap cursor-pointer ${
              subTab === 'quizzes'
                ? 'bg-[#FFFFFF] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] font-medium'
                : 'text-[#57534E] dark:text-[#A8A29E] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
            }`}
          >
            Thư viện Quiz ({quizzes.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('mock_exam')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs transition-colors whitespace-nowrap cursor-pointer ${
              subTab === 'mock_exam'
                ? 'bg-[#FFFFFF] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] font-semibold'
                : 'text-[#57534E] dark:text-[#A8A29E] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
            }`}
          >
            <Timer className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
            <span>Thi thử 45–60 phút ⏱️</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('mistakes')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs transition-colors whitespace-nowrap cursor-pointer ${
              subTab === 'mistakes'
                ? 'bg-[#FFFFFF] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] font-medium'
                : 'text-[#57534E] dark:text-[#A8A29E] hover:text-[#1C1917] dark:hover:text-[#F2EFE9]'
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            <span className="tabular-nums">Vá lỗ hổng · Sổ lỗi sai ({unresolvedMistakesCount})</span>
          </button>
        </div>

        {subTab === 'quizzes' && (
          <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-xs text-[#1C1917] dark:text-[#F2EFE9] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={shuffleQuestions}
              onChange={(e) => setShuffleQuestions(e.target.checked)}
              className="rounded"
            />
            <Shuffle className="w-3.5 h-3.5 text-[#6B655E] dark:text-[#9B958C]" />
            <span>Trộn câu hỏi 🔀</span>
          </label>
        )}
      </div>

      {/* SUBTAB: MOCK EXAM SETUP (THI THỬ 45–60 PHÚT) */}
      {subTab === 'mock_exam' && (
        <div className="space-y-6">
          <div className="p-6 sm:p-8 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#EFECE6] dark:border-[#262422]">
              <div>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-100 text-amber-950 border border-amber-300 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-700 text-xs font-medium">
                  <Timer className="w-3.5 h-3.5" />
                  Chế độ Phòng thi chuẩn · Ẩn đáp án cho tới khi nộp bài
                </span>
                <h2 className="mt-2 text-2xl font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                  Thi thử 45–60 phút ⏱️
                </h2>
                <p className="mt-1 text-sm text-[#57534E] dark:text-[#A8A29E] leading-relaxed">
                  Ngân hàng {STANDARD_MOCK_BANK.length} câu hỏi chuẩn 5 môn (CS101 50 câu phủ Bài 1 → Hash/DP &amp; ENG101 50 câu TOEIC 0→800+). Đồng hồ đếm ngược cảnh báo cam dưới 5 phút, bảng điều hướng 1..N, chấm thang 10 và đồng bộ câu sai sang Thẻ nhớ SM-2 trong 1 chạm.
                </p>
              </div>
            </div>

            {/* Step 1: Select Subject */}
            <div className="space-y-2.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#57534E] dark:text-[#A8A29E]">
                1. Chọn môn thi thử
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {MOCK_EXAM_SUBJECTS.map((subj) => {
                  const active = mockSubject === subj.id;
                  const poolCount =
                    subj.id === 'ALL5'
                      ? STANDARD_MOCK_BANK.length
                      : STANDARD_MOCK_BANK.filter((q) => q.subject === subj.id).length;

                  return (
                    <button
                      key={subj.id}
                      type="button"
                      onClick={() => setMockSubject(subj.id)}
                      className={`text-left p-4 rounded-xl border transition-all cursor-pointer ${
                        active
                          ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF9F6] dark:border-[#F2EFE9] dark:bg-[#F2EFE9] dark:text-[#141312]'
                          : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] hover:border-[#A8A29E] dark:hover:border-[#57534E]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold">
                          {subj.icon} {subj.shortLabel}
                        </span>
                        <span
                          className={`text-[11px] font-mono tabular-nums px-1.5 py-0.5 rounded ${
                            active
                              ? 'bg-white/15 dark:bg-black/15'
                              : 'bg-[#EAE6DE] dark:bg-[#262422] text-[#57534E] dark:text-[#A8A29E]'
                          }`}
                        >
                          {poolCount} câu
                        </span>
                      </div>
                      <p
                        className={`mt-1.5 text-xs leading-relaxed ${
                          active
                            ? 'text-[#E7E5E4] dark:text-[#44403C]'
                            : 'text-[#57534E] dark:text-[#A8A29E]'
                        }`}
                      >
                        {subj.subtitle}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2 & 3: Duration (45 / 60 mins) & Question Count (15 / 20 / 30) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
              <div className="space-y-2.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#57534E] dark:text-[#A8A29E]">
                  2. Thời lượng làm bài
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  {([45, 60] as const).map((mins) => {
                    const active = mockDurationMinutes === mins;
                    return (
                      <button
                        key={mins}
                        type="button"
                        onClick={() => setMockDurationMinutes(mins)}
                        className={`px-4 py-3 rounded-xl border text-left transition-colors cursor-pointer ${
                          active
                            ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF9F6] dark:border-[#F2EFE9] dark:bg-[#F2EFE9] dark:text-[#141312]'
                            : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] hover:border-[#A8A29E]'
                        }`}
                      >
                        <span className="block text-sm font-mono font-semibold tabular-nums">
                          {mins} phút
                        </span>
                        <span
                          className={`block text-[11px] mt-0.5 ${
                            active
                              ? 'text-[#E7E5E4] dark:text-[#44403C]'
                              : 'text-[#57534E] dark:text-[#A8A29E]'
                          }`}
                        >
                          {mins === 45 ? 'Chuẩn kiểm tra giữa kỳ' : 'Chuẩn đề thi cuối kỳ'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#57534E] dark:text-[#A8A29E]">
                  3. Số lượng câu hỏi
                </label>
                <div className="grid grid-cols-3 gap-2.5">
                  {([15, 20, 30] as const).map((cnt) => {
                    const active = mockQuestionCount === cnt;
                    return (
                      <button
                        key={cnt}
                        type="button"
                        onClick={() => setMockQuestionCount(cnt)}
                        className={`px-3 py-3 rounded-xl border text-center transition-colors cursor-pointer ${
                          active
                            ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF9F6] dark:border-[#F2EFE9] dark:bg-[#F2EFE9] dark:text-[#141312]'
                            : 'border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-[#1C1917] dark:text-[#F2EFE9] hover:border-[#A8A29E]'
                        }`}
                      >
                        <span className="block text-sm font-mono font-semibold tabular-nums">
                          {cnt} câu
                        </span>
                        <span
                          className={`block text-[11px] mt-0.5 ${
                            active
                              ? 'text-[#E7E5E4] dark:text-[#44403C]'
                              : 'text-[#57534E] dark:text-[#A8A29E]'
                          }`}
                        >
                          ~{(mockDurationMinutes / cnt).toFixed(1)}p/câu
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Exam rules summary & Start CTA */}
            {(() => {
              const selectedPoolSize =
                mockSubject === 'ALL5'
                  ? STANDARD_MOCK_BANK.length
                  : STANDARD_MOCK_BANK.filter((q) => q.subject === mockSubject).length;
              const effectiveQuestionCount = Math.min(mockQuestionCount, selectedPoolSize);
              return (
                <div className="pt-4 border-t border-[#EFECE6] dark:border-[#262422] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="text-xs text-[#57534E] dark:text-[#A8A29E] space-y-1">
                    <p>
                      • Chế độ phòng thi thật: <strong>ẩn đáp án</strong> cho tới khi bấm <strong>Nộp bài thi</strong> hoặc hết giờ <code>00:00</code>.
                    </p>
                    <p>
                      • Hỗ trợ <strong>Bảng điều hướng 1..{effectiveQuestionCount}</strong> (Đã làm / Chưa làm / Đánh dấu xem lại 🚩) &amp; cảnh báo cam khi dưới 5 phút.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleStartMockExam}
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-sm font-semibold hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>Bắt đầu Thi thử ({effectiveQuestionCount} câu · {mockDurationMinutes}p)</span>
                  </button>
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* SUBTAB 1: QUIZ LIST + QUICK CURRICULUM LAUNCHER + SCORE HISTORY CHART */}
      {subTab === 'quizzes' && (
        <div className="space-y-6">
          {/* 1-Click Curriculum Quiz Generator (CS101 C++ V2 & ENG101 TOEIC V2) */}
          <section className="p-4 sm:p-5 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Trình tạo Quiz nhanh từ Giáo trình V2</span>
              </div>
              <p className="text-xs sm:text-sm text-[#57534E] dark:text-[#A8A29E]">
                Rút ngẫu nhiên 10 câu bẫy trọng tâm từ 12 bài C++ (38 quiz) hoặc 16 bài TOEIC (111 quiz) để kiểm tra nhanh bất kỳ lúc nào.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleQuickCurriculumQuiz('cpp')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] text-xs font-semibold text-[#1C1917] dark:text-[#F2EFE9] hover:border-indigo-400 cursor-pointer"
              >
                <span>💻 Quiz 10 câu C++ V2</span>
              </button>
              <button
                type="button"
                onClick={() => handleQuickCurriculumQuiz('toeic')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-semibold hover:opacity-90 cursor-pointer"
              >
                <span>🌿 Quiz 10 câu TOEIC 0→800+</span>
              </button>
            </div>
          </section>

          {recentAttemptsHistory.length > 0 && (
            <section className="p-5 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  <h2 className="text-sm font-semibold text-[#1C1917] dark:text-[#F2EFE9]">
                    Biểu đồ điểm số các lượt làm gần đây
                  </h2>
                </div>
                <span className="text-xs text-[#6B655E] dark:text-[#9B958C] tabular-nums">
                  {recentAttemptsHistory.length} lượt gần nhất
                </span>
              </div>

              <div className="grid grid-cols-5 sm:grid-cols-10 gap-2.5 items-end pt-2 h-36">
                {recentAttemptsHistory.map((att) => {
                  const barTone =
                    att.pct >= 80
                      ? 'bg-[#15803D] dark:bg-[#4ADE80]'
                      : att.pct >= 50
                        ? 'bg-[#D97706] dark:bg-[#FBBF24]'
                        : 'bg-[#B91C1C] dark:bg-[#F87171]';
                  return (
                    <div
                      key={att.id}
                      className="flex flex-col items-center justify-end h-full gap-1.5 group"
                      title={`${att.quizTitle}: ${att.score}/${att.total} (${att.pct}%) · ${formatShortDateVi(att.completedAt)}`}
                    >
                      <span className="text-[10px] font-mono tabular-nums text-[#1C1917] dark:text-[#F2EFE9] font-medium">
                        {att.pct}%
                      </span>
                      <div className="w-full max-w-[30px] flex-1 flex items-end bg-[#F5F3EE] dark:bg-[#24221F] rounded-md overflow-hidden">
                        <div
                          className={`w-full rounded-t-md transition-all ${barTone}`}
                          style={{ height: `${Math.max(12, att.pct)}%` }}
                        />
                      </div>
                      <span className="text-[10px] font-mono tabular-nums text-[#6B655E] dark:text-[#9B958C] truncate max-w-full">
                        {formatShortDateVi(att.completedAt)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {quizzes.length === 0 ? (
            <div className="p-10 rounded-xl border border-dashed border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] text-center space-y-3">
              <p className="text-base font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                Chưa có bài Quiz nào trong thư viện
              </p>
              <p className="text-sm text-[#6B655E] dark:text-[#9B958C] max-w-md mx-auto">
                {displayUser} có thể tự soạn đề kiểm tra, nhờ {displayCompanion.toLowerCase()} tạo từ tài liệu, hoặc vào ngay Phòng Thi thử 45–60 phút.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setView('create')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tự soạn Quiz</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setGenError(null);
                    setDocGenOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>AI tạo từ tài liệu</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSubTab('mock_exam')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] cursor-pointer"
                >
                  <Timer className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                  <span>Vào Phòng Thi thử</span>
                </button>
              </div>
            </div>
          ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {quizzes.map((quiz) => {
              const latest = quiz.attempts[0];
              const bestScore =
                quiz.attempts.length > 0
                  ? Math.max(...quiz.attempts.map((a) => Math.round((a.score / Math.max(1, a.total)) * 100)))
                  : null;

              return (
                <div
                  key={quiz.id}
                  className="p-6 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] flex flex-col justify-between gap-5"
                >
                  <div>
                    <p className="text-xs text-[#6B655E] dark:text-[#9B958C] tabular-nums">
                      {DOMAIN_MAP[quiz.domain].icon} {DOMAIN_MAP[quiz.domain].label} · {quiz.questions.length} câu hỏi · {quiz.timeLimitMinutes} phút
                    </p>
                    <h2 className="mt-1.5 text-xl font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                      {quiz.title}
                    </h2>
                  </div>

                  <div className="space-y-4">
                    <div className="pt-3 border-t border-[#EFECE6] dark:border-[#262422] text-xs text-[#6B655E] dark:text-[#9B958C] tabular-nums">
                      {latest ? (
                        <span>
                          Lần gần nhất: <strong className="text-[#1C1917] dark:text-[#F2EFE9]">{latest.score}/{latest.total}</strong> ({formatShortDateVi(latest.completedAt)}) · Cao nhất: {bestScore}% · {quiz.attempts.length} lượt làm
                        </span>
                      ) : (
                        <span>Chưa có lịch sử làm bài — {displayUser.toLowerCase()} thử sức ngay nhé ✨</span>
                      )}
                    </div>

                    <div className="flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => startQuiz(quiz)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium whitespace-nowrap cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>Bắt đầu làm bài</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onDeleteQuiz(quiz.id)}
                        className="p-2 text-[#8A837A] hover:text-[#B91C1C] cursor-pointer"
                        aria-label="Xóa bài Quiz"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          )}
        </div>
      )}

      {/* SUBTAB 2: MISTAKE BANK ("VÁ LỖ HỔNG") */}
      {subTab === 'mistakes' && (
        <div className="space-y-5">
          {/* Action Banner + Filters */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'open', label: `Cần vá (${unresolvedMistakesCount})` },
                  { id: 'resolved', label: `Đã vững (${mistakes.length - unresolvedMistakesCount})` },
                  { id: 'all', label: `Tất cả (${mistakes.length})` },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setMistakeStatusFilter(f.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs transition-colors whitespace-nowrap cursor-pointer ${
                    mistakeStatusFilter === f.id
                      ? 'bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] font-medium'
                      : 'text-[#6B655E] dark:text-[#9B958C] hover:bg-[#EAE6DE] dark:hover:bg-[#22201E]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {mistakes.length > 0 && onSyncMistakesToFlashcards && (
                <button
                  type="button"
                  disabled={unlinkedMistakes.length === 0}
                  onClick={() => onSyncMistakesToFlashcards(unlinkedMistakes)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-xs font-medium whitespace-nowrap transition-colors ${
                    unlinkedMistakes.length > 0
                      ? 'border-amber-500/60 bg-amber-50 text-amber-950 hover:bg-amber-100 dark:border-amber-600/70 dark:bg-amber-950/50 dark:text-amber-200 dark:hover:bg-amber-950/80 cursor-pointer'
                      : 'border-[#15803D]/40 bg-[#F0FDF4] text-[#15803D] dark:bg-[#12261A] dark:text-[#86EFAC] cursor-default'
                  }`}
                >
                  <RefreshCw className="w-3.5 h-3.5 shrink-0" />
                  <span className="tabular-nums">
                    {unlinkedMistakes.length > 0
                      ? `Đồng bộ tất cả lỗi → Thẻ nhớ (${unlinkedMistakes.length})`
                      : 'Tất cả lỗi đã nối Thẻ nhớ ✓'}
                  </span>
                </button>
              )}

              {linkedMistakeIds.size > 0 && onOpenMistakeFlashcards && (
                <button
                  type="button"
                  onClick={onOpenMistakeFlashcards}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] bg-[#FFFFFF] dark:bg-[#1C1B19] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] hover:bg-[#F3F1EC] dark:hover:bg-[#262422] whitespace-nowrap cursor-pointer"
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span className="tabular-nums">Ôn Thẻ nhớ lỗi sai ({linkedMistakeIds.size})</span>
                </button>
              )}

              {unresolvedMistakesCount > 0 && (
                <button
                  type="button"
                  onClick={handleStartMistakeRetest}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium hover:opacity-90 whitespace-nowrap cursor-pointer"
                >
                  <Target className="w-3.5 h-3.5 text-amber-400 dark:text-amber-600" />
                  <span>Thi lại ngay các câu trong Sổ lỗi sai 🎯</span>
                </button>
              )}

              <select
                value={mistakeDomainFilter}
                onChange={(e) => setMistakeDomainFilter(e.target.value as DomainId | 'all')}
                className="px-3 py-1.5 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9]"
              >
                <option value="all">Tất cả lĩnh vực</option>
                {DOMAINS.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.icon} {d.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {mistakeError && (
            <div className="p-3 rounded-lg bg-[#FEF2F2] dark:bg-[#2A1515] text-xs text-[#B91C1C] dark:text-[#FCA5A5]">
              {mistakeError}
            </div>
          )}

          {filteredMistakes.length === 0 ? (
            <div className="p-10 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-center space-y-2">
              <CheckCircle2 className="w-7 h-7 text-[#15803D] dark:text-[#4ADE80] mx-auto" />
              <h3 className="text-lg font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                {mistakeStatusFilter === 'open'
                  ? `Không còn lỗ hổng nào cần vá, ${displayUser.toLowerCase()} giỏi quá ✨`
                  : 'Chưa có mục nào trong bộ lọc này'}
              </h3>
              <p className="text-xs text-[#6B655E] dark:text-[#9B958C]">
                Mỗi khi {displayUser.toLowerCase()} làm sai câu Quiz hoặc quên thẻ Flashcard nhiều lần, {displayCompanion.toLowerCase()} sẽ tự động ghi lại ở đây để mình cùng xử lý tận gốc 💛
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredMistakes.map((item) => {
                const isAnalyzing = analyzingMistakeId === item.id;
                const isLinkedToFlashcard = linkedMistakeIds.has(item.id);
                const matchedLesson = onJumpToLesson ? matchMistakeToLesson(item, subjects) : null;
                return (
                  <div
                    key={item.id}
                    className="p-5 sm:p-6 rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] space-y-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1 min-w-0 flex-1">
                        <p className="text-xs text-[#6B655E] dark:text-[#9B958C] tabular-nums">
                          {DOMAIN_MAP[item.domain].icon} {DOMAIN_MAP[item.domain].shortLabel} ·{' '}
                          {item.source === 'quiz' ? 'Sai trong Quiz' : `Flashcard hay quên (${item.lapseCount} lần)`} ·{' '}
                          {item.sourceTitle} · {formatShortDateVi(item.createdAt)}
                        </p>
                        <h3 className="text-base font-medium text-[#1C1917] dark:text-[#F2EFE9] leading-relaxed">
                          <InlineMathText text={item.prompt} />
                        </h3>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {onJumpToLesson && matchedLesson && (
                          <button
                            type="button"
                            onClick={() => onJumpToLesson(matchedLesson)}
                            title={`${matchedLesson.subjectCode} · ${matchedLesson.lessonTitle}`}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-indigo-500/45 bg-indigo-50/80 text-indigo-950 hover:bg-indigo-100/90 dark:border-indigo-500/50 dark:bg-indigo-950/45 dark:text-indigo-200 dark:hover:bg-indigo-950/75 text-xs font-medium whitespace-nowrap cursor-pointer"
                          >
                            <BookOpen className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                            <span>Ôn lại Bài {matchedLesson.lessonOrder} →</span>
                          </button>
                        )}

                        {onSyncMistakesToFlashcards &&
                          (isLinkedToFlashcard ? (
                            <button
                              type="button"
                              onClick={() => onOpenMistakeFlashcards?.()}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#15803D]/50 bg-[#F0FDF4] dark:bg-[#12261A] text-xs font-medium text-[#15803D] dark:text-[#86EFAC] hover:opacity-90 cursor-pointer"
                              title="Đã tạo thẻ nhớ SM-2 (#so-loi-sai) — bấm để mở bộ lọc ôn tập"
                            >
                              <Layers className="w-3.5 h-3.5" />
                              <span>Đã nối Thẻ nhớ ✓</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onSyncMistakesToFlashcards([item])}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-500/60 bg-amber-50 text-amber-950 hover:bg-amber-100 dark:border-amber-600/70 dark:bg-amber-950/50 dark:text-amber-200 dark:hover:bg-amber-950/80 text-xs font-medium cursor-pointer"
                            >
                              <Layers className="w-3.5 h-3.5" />
                              <span>+ Tạo Thẻ nhớ SM-2</span>
                            </button>
                          ))}

                        <button
                          type="button"
                          onClick={() => onToggleResolveMistake(item.id)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${
                            item.resolved
                              ? 'border-[#D8D3C8] dark:border-[#34322E] text-[#6B655E] dark:text-[#9B958C]'
                              : 'border-[#15803D]/50 text-[#15803D] dark:text-[#4ADE80] hover:bg-[#F0FDF4] dark:hover:bg-[#12261A]'
                          }`}
                        >
                          {item.resolved ? <RotateCcw className="w-3.5 h-3.5" /> : <Check className="w-3.5 h-3.5" />}
                          <span>{item.resolved ? 'Mở lại để ôn' : 'Đánh dấu đã vá'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteMistake(item.id)}
                          className="p-1.5 text-[#8A837A] hover:text-[#B91C1C] cursor-pointer"
                          aria-label="Xóa khỏi sổ lỗi sai"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Wrong vs Right Comparison */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      {item.userWrongAnswer && (
                        <div className="p-3 rounded-lg border border-[#B91C1C]/30 bg-[#FEF2F2]/60 dark:bg-[#2A1515]/50">
                          <span className="block text-[11px] text-[#B91C1C] dark:text-[#FCA5A5] font-medium mb-1">
                            Nhầm lẫn trước đó:
                          </span>
                          <p className="text-[#1C1917] dark:text-[#F2EFE9] leading-relaxed">
                            {item.userWrongAnswer}
                          </p>
                        </div>
                      )}
                      <div
                        className={`p-3 rounded-lg border border-[#15803D]/30 bg-[#F0FDF4]/60 dark:bg-[#12261A]/50 ${
                          !item.userWrongAnswer ? 'sm:col-span-2' : ''
                        }`}
                      >
                        <span className="block text-[11px] text-[#15803D] dark:text-[#86EFAC] font-medium mb-1">
                          Kiến thức / Đáp án chuẩn:
                        </span>
                        <p className="text-[#1C1917] dark:text-[#F2EFE9] leading-relaxed">
                          {item.correctAnswer}
                        </p>
                      </div>
                    </div>

                    {item.explanation && (
                      <p className="text-xs text-[#6B655E] dark:text-[#9B958C] leading-relaxed">
                        <strong className="font-medium text-[#1C1917] dark:text-[#F2EFE9]">Ghi chú nhanh:</strong>{' '}
                        {item.explanation}
                      </p>
                    )}

                    {/* AI Mistake Analysis */}
                    <div className="pt-3 border-t border-[#EFECE6] dark:border-[#262422] space-y-3">
                      <button
                        type="button"
                        disabled={isAnalyzing}
                        onClick={() => handleAnalyzeMistake(item)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium disabled:opacity-50 cursor-pointer"
                      >
                        {isAnalyzing ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Sparkles className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {item.aiAnalysis
                            ? `${displayCompanion} phân tích lại giúp ${displayUser.toLowerCase()} 💡`
                            : `${displayCompanion} phân tích lỗi sai giúp ${displayUser.toLowerCase()} 💡`}
                        </span>
                      </button>

                      {item.aiAnalysis && (
                        <div className="p-4 rounded-xl bg-[#F5F3EE] dark:bg-[#181715] border border-[#E6E2DA] dark:border-[#2D2B28]">
                          <MarkdownRenderer content={item.aiAnalysis} />
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Modal: Generate Quiz from Flashcard Deck */}
      {deckGenOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                Tạo Quiz từ bộ Flashcard ✨
              </h3>
              <button type="button" onClick={() => setDeckGenOpen(false)} className="p-1 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs text-[#6B655E] dark:text-[#9B958C] mb-1">Chọn bộ thẻ</label>
                <select
                  value={selectedDeckForGen}
                  onChange={(e) => setSelectedDeckForGen(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9]"
                >
                  {decks.map((dk) => (
                    <option key={dk.id} value={dk.id}>
                      {dk.title} ({cards.filter((c) => c.deckId === dk.id).length} thẻ)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs text-[#6B655E] dark:text-[#9B958C] mb-1">Số câu hỏi</label>
                <input
                  type="number"
                  min={3}
                  max={10}
                  value={deckGenCount}
                  onChange={(e) => setDeckGenCount(Number(e.target.value) || 5)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9]"
                />
              </div>

              <label className="flex items-start gap-2 text-xs text-[#1C1917] dark:text-[#F2EFE9] cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={deckGenUseAI}
                  onChange={(e) => setDeckGenUseAI(e.target.checked)}
                  className="mt-0.5"
                />
                <span>
                  Nhờ {displayCompanion.toLowerCase()} dùng AI biên soạn câu hỏi tình huống & giải thích chi tiết (bỏ chọn để tạo tức thì ngoại tuyến)
                </span>
              </label>

              {genError && (
                <p className="p-2.5 rounded-lg bg-[#FEF2F2] dark:bg-[#2A1515] text-xs text-[#B91C1C] dark:text-[#FCA5A5]">
                  {genError}
                </p>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeckGenOpen(false)}
                className="px-4 py-2 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] text-xs font-medium cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={genLoading}
                onClick={handleGenerateFromDeck}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium disabled:opacity-50 cursor-pointer"
              >
                {genLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Tạo & Làm bài</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Generate Quiz from Text / PDF via AI */}
      {docGenOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-xl border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FAF9F6] dark:bg-[#141312] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-editorial font-medium text-[#1C1917] dark:text-[#F2EFE9]">
                {displayCompanion} soạn Quiz từ Tài liệu / PDF ✨
              </h3>
              <button type="button" onClick={() => setDocGenOpen(false)} className="p-1 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <select
                  value={docDomain}
                  onChange={(e) => setDocDomain(e.target.value as DomainId)}
                  className="text-xs px-2.5 py-2 rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9]"
                >
                  {DOMAINS.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.icon} {d.label}
                    </option>
                  ))}
                </select>
                <input
                  ref={docFileRef}
                  type="file"
                  accept="application/pdf,image/*,.txt,.md"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    try {
                      const parsed = await readFileAsBase64(f);
                      setDocFile(parsed);
                    } catch {
                      setGenError('Không đọc được tệp.');
                    }
                  }}
                />
                <button
                  type="button"
                  onClick={() => docFileRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] text-xs font-medium text-[#1C1917] dark:text-[#F2EFE9] cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{docFile ? docFile.name : 'Đính kèm PDF / Ảnh'}</span>
                </button>
              </div>

              <textarea
                rows={5}
                value={docText}
                onChange={(e) => setDocText(e.target.value)}
                placeholder="Dán nội dung bài học, tài liệu kỹ thuật hoặc trích đoạn sách tại đây..."
                className="w-full p-3 text-sm rounded-lg border border-[#E6E2DA] dark:border-[#2D2B28] bg-[#FFFFFF] dark:bg-[#1C1B19] text-[#1C1917] dark:text-[#F2EFE9] focus:outline-none"
              />

              {genError && (
                <p className="p-2.5 rounded-lg bg-[#FEF2F2] dark:bg-[#2A1515] text-xs text-[#B91C1C] dark:text-[#FCA5A5]">
                  {genError}
                </p>
              )}
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDocGenOpen(false)}
                className="px-4 py-2 rounded-lg border border-[#D8D3C8] dark:border-[#34322E] text-xs font-medium cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={genLoading}
                onClick={handleGenerateFromDoc}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1C1917] text-[#FAF9F6] dark:bg-[#F2EFE9] dark:text-[#141312] text-xs font-medium disabled:opacity-50 cursor-pointer"
              >
                {genLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Tạo đề Quiz AI</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

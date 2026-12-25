import type { CurriculumLesson } from './curriculumData';
import type { CppArenaProblem } from './cppPracticeArenaData';
import type { TraceLessonSample } from './cppV3FoundationData';

export const CPP_B1_LESSONS: CurriculumLesson[] = [
  {
    id: 'cpp-b1-02-overflow-long-long',
    trackId: 'cpp',
    order: 6,
    chapterId: 'ch1',
    chapterTitle: 'Chặng 1: Nền tảng C++17',
    chapterLabel: 'Chặng 1 · Tràn số nguyên',
    chapterAccent: 'indigo',
    difficulty: 'Cơ bản',
    title: 'Bài 06: Tràn số nguyên (int vs long long) & Chia nguyên làm tròn lên',
    summary:
      'Làm chủ giới hạn bit của số nguyên 32-bit vs 64-bit: hiểu tận gốc vì sao `long long ans = a * b;` vẫn tràn ra số âm, cách nhân an toàn bằng `1LL *`, và công thức chia làm tròn lên chính xác 100% ở $10^{18}$.',
    estimatedMinutes: 18,
    quickSummary:
      'Luôn ước lượng giá trị TRUNG GIAN lớn nhất của biểu thức: vượt $2 \\times 10^9$ phải ép `1LL *` TRƯỚC phép nhân. Chia nguyên dương làm tròn lên dùng `(a + b - 1) / b` thay vì `ceil()`.',
    theoryMarkdown: `# Tràn số nguyên (int vs long long) & Chia nguyên làm tròn lên

> **Mạch kiến thức:** Ở **Bài 05**, bạn đã học bảng kiểu dữ liệu \`int\` (32-bit, tối đa $\\approx 2.14 \\times 10^9$) và \`long long\` (64-bit, tối đa $\\approx 9.22 \\times 10^{18}$). Nhưng biết kích thước thôi chưa đủ — **80% lỗi WA ở Chặng 1–2** đến từ việc phép tính trung gian bị **tràn ngầm** trước khi kịp gán sang \`long long\`!

## 1. Bẫy "gán muộn" khi nhân hai số \`int\`

Xét bài toán: có $n = 10^5$ sinh viên, mỗi bạn đóng học phí $p = 10^5$ đồng. Tổng là $10^{10}$.

\`\`\`cpp
int n = 100000, p = 100000;
long long sai  = n * p;        // SAI! n*p tính theo int -> tràn thành 1410065408!
long long dung = 1LL * n * p;  // ĐÚNG! 1LL ép vế phải lên 64-bit NGAY TỪ ĐẦU -> 10000000000
\`\`\`

**Quy tắc cốt lõi:** C++ đánh giá biểu thức theo kiểu của **các toán hạng tham gia phép toán**, hoàn toàn **không nhìn** kiểu của biến bên trái dấu \`=\`!

## 2. Công thức chia nguyên dương làm tròn lên không cần \`double\`

Cần chở $A$ kiện hàng, mỗi xe chở tối đa $B$ kiện ($A, B > 0$). Cần ít nhất $\\lceil A / B \\rceil$ xe:
- **Tránh dùng** \`(long long)ceil(1.0 * A / B)\` khi $A \\ge 10^{15}$, vì \`double\` chỉ giữ chính xác ~15–17 chữ số thập phân (dễ lệch 1 đơn vị!).
- **Công thức số nguyên tuyệt đối chuẩn:**

\`\`\`cpp
long long soXe = (A + B - 1) / B;
\`\`\`

Kiểm chứng nhanh bằng Dry-Run:
- Khi chia hết ($A = 9, B = 3$): \`(9 + 3 - 1) / 3 = 11 / 3 = 3\` (không bị dư lên 4!).
- Khi có dư ($A = 10, B = 3$): \`(10 + 3 - 1) / 3 = 12 / 3 = 4\`.
- *(Mẹo chống tràn cả \`A + B - 1\` khi $A \\approx 9 \\times 10^{18}$: viết \`A / B + (A % B != 0)\`!)*

> **Mở đường sang Bài 07:** Đã nắm chắc kiểu dữ liệu và biên an toàn của phép nhân/chia, sang **Bài 07** bạn sẽ làm chủ toàn bộ **Toán tử, độ ưu tiên & biểu thức logic** để chuẩn bị viết câu lệnh rẽ nhánh ở Chặng 2.`,
    comparisonTable: {
      title: 'Ngưỡng an toàn khi chọn kiểu số nguyên C++17',
      headers: ['Phạm vi kết quả trung gian', 'Kiểu bắt buộc', 'Ví dụ thực tế', 'Lưu ý quan trọng'],
      rows: [
        ['$|x| \\le 2 \\times 10^9$', '`int`', 'Điểm 0..100, chỉ số mảng $N \\le 10^6$', 'Nhanh, tiết kiệm RAM cho mảng lớn'],
        ['$|x| \\le 9 \\times 10^{18}$', '`long long`', 'Tích $10^9 \\times 10^9$, tổng $N$ số $10^9$', 'Đặt `1LL *` trước phép nhân 2 biến `int`'],
        ['Chia làm tròn lên $10^{12}..10^{18}$', '`long long` (nguyên)', 'Số xe, số trang, số ca thi', 'Dùng `(a + b - 1) / b` hoặc `a / b + (a % b != 0)`'],
      ],
    },
    workedExamples: [
      {
        title: 'Ví dụ 1: Tích hai số 10^9 — So sánh `a * b` vs `1LL * a * b`',
        scenario: 'Tính diện tích hình chữ nhật kích thước $a \\times b$ với $a, b \\le 10^9$.',
        code: `#include <iostream>
using namespace std;

int main() {
    int a, b;
    if (!(cin >> a >> b)) return 0;

    long long area = 1LL * a * b; // Ép sang 64-bit trước khi nhân
    cout << area << "\\n";
    return 0;
}`,
        input: '1000000 1000000',
        output: '1000000000000',
        explanation:
          'Nếu viết `long long area = a * b;`, `1000000 * 1000000` vượt quá $2.14 \\times 10^9$ và bị tràn 32-bit ngay trước khi gán. Thêm `1LL *` đẩy toàn bộ phép nhân lên 64-bit `long long`.',
      },
      {
        title: 'Ví dụ 2: Tính số phòng thi cần thiết (chia làm tròn lên an toàn)',
        scenario: 'Có `n` thí sinh ($n \\le 10^{12}$), mỗi phòng chứa tối đa `k` người. Tính số phòng ít nhất.',
        code: `#include <iostream>
using namespace std;

int main() {
    long long n, k;
    if (!(cin >> n >> k) || k <= 0) return 0;

    long long rooms = (n + k - 1) / k;
    cout << rooms << "\\n";
    return 0;
}`,
        input: '1000000000000 3',
        output: '333333333334',
        explanation:
          'Với `n = 10^12, k = 3`, công thức số nguyên `(n + k - 1) / k` cho kết quả chính xác tuyệt đối đến từng chữ số cuối cùng mà không cần dùng `double` hay `<cmath>`.',
      },
    ],
    commonPitfalls: [
      'Ghi `long long ans = a * b;` với `a, b` kiểu `int` — vẫn bị tràn ngay lúc nhân!',
      'Dùng `pow(2, k)` hoặc `ceil(1.0 * a / b)` trên số $10^{12}..10^{18}$ gây sai số làm tròn `double`.',
      'Viết `a / b + 1` cho chia làm tròn lên — sai ngay ở trường hợp chia hết (ví dụ `9 / 3 + 1 = 4` thay vì `3`).',
    ],
    exercises: [
      {
        id: 'cpp-b1-02-q1',
        difficulty: 'easy',
        title: 'Trace lỗi tràn số khi gán long long',
        prompt:
          'Cho đoạn code:\n```cpp\nint a = 100000, b = 100000;\nlong long s = a * b;\ncout << s;\n```\nVì sao biến `s` KHÔNG nhận đúng giá trị `10000000000` (10 tỷ)?',
        hint: 'Để ý kiểu dữ liệu của phép toán vế phải trước dấu `=`.',
        solutionMarkdown:
          'Vì `a` và `b` đều là `int`, tích `a * b` bị tính bằng số học 32-bit `int` (tràn quá $\\approx 2.14 \\times 10^9$) trước khi ép kiểu sang `long long`. Sửa: `1LL * a * b`.',
        mcqExercise: {
          partLabel: 'Trace & Debug · Overflow',
          options: [
            'Vì `long long` tối đa chỉ chứa $10^9$',
            '`cout` mặc định làm tròn số hàng tỷ',
            'Vì `a * b` nhân kiểu 32-bit bị tràn',
            'Do thiếu thư viện toán `<cmath>`',
          ],
          correctIndex: 2,
          optionExplanations: [
            'Sai: `long long` (64-bit) chứa tới $\\approx 9.22 \\times 10^{18}$.',
            'Sai: `cout` không tự cắt số nguyên.',
            'Chính xác! Phải đặt `1LL *` ở đầu biểu thức nhân: `1LL * a * b`.',
            'Sai: phép nhân không cần `<cmath>`.',
          ],
          takeaway: 'Luôn dùng `1LL *` hoặc khai báo `long long` từ đầu khi nhân các số $\\ge 10^5$.',
        },
      },
      {
        id: 'cpp-b1-02-q2',
        difficulty: 'medium',
        title: 'Trace công thức chia làm tròn lên',
        prompt:
          'Với `long long a = 1000000000000LL, b = 3;` ($10^{12}$ và $3$), biểu thức nào tính đúng $\\lceil a / b \\rceil = 333333333334$ không bị sai số dấu phẩy động?',
        hint: 'Thay `a = 10, b = 3` và `a = 9, b = 3` để kiểm tra biên chia hết.',
        solutionMarkdown:
          '`(a + b - 1) / b` cho kết quả chính xác 100% số nguyên mà không cần ép sang `double`.',
        mcqExercise: {
          partLabel: 'Trace & Debug · Chia nguyên',
          options: [
            'a / b + 1',
            '(long long)ceil((float)a / b)',
            '(a - 1) / b',
            '(a + b - 1) / b',
          ],
          correctIndex: 3,
          optionExplanations: [
            'Sai: khi `a = 9, b = 3` (chia hết) thì `a / b + 1` ra `4` (sai!).',
            'Sai: `float` chỉ giữ ~7 chữ số có nghĩa, sai hoàn toàn ở $10^{12}$.',
            'Sai: `(9 - 1) / 3 = 2`.',
            'Chính xác! `(9 + 3 - 1) / 3 = 11 / 3 = 3`, còn `(10 + 3 - 1) / 3 = 12 / 3 = 4`.',
          ],
          takeaway: 'Công thức làm tròn lên cho số nguyên dương: `(a + b - 1) / b`.',
        },
      },
      {
        id: 'cpp-b1-02-e1',
        difficulty: 'easy',
        title: 'Code: Tính số xe và tổng chi phí vận chuyển (Chống tràn 64-bit)',
        prompt: 'Nhập 3 số nguyên dương `n, cap, cost` ($1 \\le n, cap, cost \\le 10^9$): có `n` kiện hàng, mỗi xe chở tối đa `cap` kiện, giá mỗi xe là `cost`. In ra tổng tiền thuê xe ít nhất (kiểu `long long`).',
        hint: 'Số xe `trucks = (n + cap - 1) / cap`, rồi nhân `1LL * trucks * cost`.',
        solutionMarkdown: '```cpp\nlong long trucks = (n + cap - 1) / cap;\ncout << trucks * cost << "\\n";\n```',
        codeExercise: {
          language: 'cpp',
          starterCode: `#include <iostream>
using namespace std;

int main() {
    long long n, cap, cost;
    if (!(cin >> n >> cap >> cost)) return 0;
    // TODO: Tinh so xe it nhat va tong tien khong tran so
    return 0;
}
`,
          sampleSolution: `#include <iostream>
using namespace std;

int main() {
    long long n, cap, cost;
    if (!(cin >> n >> cap >> cost)) return 0;
    long long trucks = (n + cap - 1) / cap;
    cout << (trucks * cost) << "\\n";
    return 0;
}
`,
          testCases: [
            { label: 'Chia có dư', input: '10 3 50', expectedOutput: '200' },
            { label: 'Chia hết tròn', input: '9 3 50', expectedOutput: '150' },
            { label: 'Số lớn vượt 32-bit', input: '1000000000 2 100000', expectedOutput: '50000000000000' },
          ],
        },
      },
    ],
  },
  {
    id: 'cpp-b1-01-big-o-practical',
    trackId: 'cpp',
    order: 17,
    chapterId: 'ch5',
    chapterTitle: 'Chặng 5: Chuỗi, Big-O, STL & Struct',
    chapterLabel: 'Chặng 5 · Big-O & Né TLE',
    chapterAccent: 'rose',
    difficulty: 'Trung bình',
    title: 'Bài 17: Phân tích Big-O thực chiến & Chiến lược né TLE trong 1 giây',
    summary:
      'Đọc giới hạn `N` trên đề bài là biết ngay thuật toán nào chạy qua 1 giây hay bị TLE: quy tắc $10^8$ phép tính/giây, phát hiện vòng lặp ẩn trong `strlen` / copy `vector`, và tư duy tối ưu $O(N^2) \\to O(N \\log N) / O(N)$.',
    estimatedMinutes: 20,
    quickSummary:
      '1 giây CPU chạy khoảng $10^8$ phép tính cơ bản: $N \\le 5000 \\Rightarrow O(N^2)$ ổn; $N \\le 2\\cdot 10^5 \\Rightarrow$ cần $O(N \\log N)$ hoặc $O(N)$; $N \\ge 10^9 \\Rightarrow$ buộc $O(\\log N)$ hoặc $O(1)$.',
    theoryMarkdown: `# Phân tích Big-O thực chiến & Chiến lược né TLE trong 1 giây

> **Mạch kiến thức:** Đến hết Bài 16, bạn đã giải được rất nhiều bài bằng vòng lặp, mảng 1D/2D và chuỗi. Nhưng từ bài thi giữa kỳ / lập trình thi đấu trở đi, cùng một bài toán có **2 cách viết đều đúng logic** — cách $O(N^2)$ bị **TLE (Quá thời gian)** khi $N = 10^5$, còn cách $O(N \\log N)$ hoặc $O(N)$ chạy xong trong **0.02 giây**! Bài 17 là chiếc "kính chiếu yêu" trước khi bạn học **STL \`sort / set / map\` ở Bài 18**.

## 1. Quy tắc vàng $10^8$ phép tính / giây

Khi đọc một đề bài C++, việc đầu tiên là **nhìn ngay giới hạn $N$**:

- **$N \\le 20$:** Cho phép vét cạn Quay lui $O(2^N)$ hoặc $O(N!)$ (sẽ học ở Bài 22).
- **$N \\le 500$:** 3 vòng lặp lồng $O(N^3) \\approx 1.25 \\times 10^8$ (như nhân ma trận ở Bài 14).
- **$N \\le 5\\,000$:** 2 vòng lặp lồng $O(N^2) \\approx 2.5 \\times 10^7$ chạy thoải mái.
- **$N \\le 2 \\cdot 10^5$:** **CẤM $O(N^2)$** ($4 \\times 10^{10}$ bước $\\rightarrow$ TLE!). Phải dùng **$O(N \\log N)$** (\`std::sort\`, tìm kiếm nhị phân) hoặc **$O(N)$** (Prefix Sum, Two Pointers, Sliding Window).
- **$N \\le 10^9$ hoặc $10^{18}$:** **CẤM cả $O(N)$!** Bắt buộc dùng công thức toán **$O(1)$** (ví dụ $1+2+\\dots+N = \\frac{N(N+1)}{2}$) hoặc chia đôi **$O(\\log N)$** (~60 bước cho $10^{18}$!).

## 2. Ba "sát thủ TLE ngầm" dù nhìn code tưởng là $O(N)$

1. **Gọi \`strlen(s)\` trong điều kiện \`for\`:** Với \`char s[]\`, \`strlen(s)\` phải quét lại từ đầu chuỗi đến \`'\\0'\` tốn $O(N)$ **ở mỗi vòng lặp** $\\Rightarrow$ tổng biến thành $O(N^2)$! (Còn \`std::string::size()\` là $O(1)$).
2. **Copy \`vector\` / \`string\` khi truyền vào hàm:** Quên \`const &\` khiến mỗi lần gọi hàm copy nguyên mảng $O(N)$ (đã học ở Bài 11).
3. **Dùng \`endl\` trong vòng lặp $10^5$ dòng:** Xả bộ đệm $10^5$ lần thay vì dùng \`"\\n"\` + Fast I/O (đã học ở Bài 04).

> **Mở đường sang Bài 18:** Biết vì sao $O(N^2)$ chết ở $N = 10^5$ rồi, sang **Bài 18** bạn sẽ nhận bộ vũ khí **STL (\`vector\`, \`sort\`, \`set\`, \`map\`)** giúp đưa mọi bài sắp xếp và tra cứu xuống chuẩn **$O(N \\log N)$** chỉ trong vài dòng code!`,
    comparisonTable: {
      title: 'Bản đồ giới hạn N → Độ phức tạp cần chọn (giới hạn 1 giây)',
      headers: ['Giới hạn N trên đề', 'Độ phức tạp an toàn', 'Số bước ước tính', 'Kỹ thuật tiêu biểu'],
      rows: [
        ['$N \\le 10^{18}$', '$O(1)$ hoặc $O(\\log N)$', '$1 \\dots 60$', 'Công thức toán, lũy thừa nhị phân, tìm kiếm nhị phân'],
        ['$N \\le 10^{12}$', '$O(\\sqrt{N})$', '$\\le 10^6$', 'Kiểm tra nguyên tố, đếm ước đến $\\sqrt{N}$'],
        ['$N \\le 10^6$', '$O(N)$ hoặc $O(N \\log N)$', '$10^6 \\dots 2\\cdot 10^7$', 'Prefix Sum, Two Pointers, `std::sort`, `map/set`'],
        ['$N \\le 5\\,000$', '$O(N^2)$', '$\\le 2.5\\cdot 10^7$', 'Hai vòng lặp lồng, duyệt ma trận'],
        ['$N \\le 20$', '$O(2^N)$', '$\\le 10^6$', 'Quay lui chọn/bỏ (Backtracking · Bài 22)'],
      ],
    },
    workedExamples: [
      {
        title: 'Ví dụ 1: Tối ưu bài tính tổng 1 + 2 + ... + N từ O(N) xuống O(1)',
        scenario: 'Với $N = 10^9$, vòng lặp `for` tốn 1 tỷ bước (TLE), còn công thức Gauss chạy đúng 1 phép tính!',
        code: `#include <iostream>
using namespace std;

int main() {
    long long n;
    if (!(cin >> n)) return 0;

    // Chia số chẵn trước để tránh tràn 64-bit khi n lớn!
    long long ans = (n % 2 == 0) ? (n / 2) * (n + 1) : n * ((n + 1) / 2);
    cout << ans << "\\n";
    return 0;
}`,
        input: '1000000000',
        output: '500000000500000000',
        explanation:
          'Vòng `for` mất hơn 1 giây với $N = 10^9$, trong khi công thức $N(N+1)/2$ chạy $O(1)$ tức thì (< 1ms). Chia số chẵn trước giúp mở rộng biên an toàn gấp đôi.',
      },
      {
        title: 'Ví dụ 2: Đếm số lần chia đôi x /= 2 — Sức mạnh O(log N)',
        scenario: 'Cho $x = 10^{18}$, mỗi bước chia đôi `x /= 2` cho đến khi `x == 0`. Đếm xem vòng lặp chỉ chạy bao nhiêu lần.',
        code: `#include <iostream>
using namespace std;

int main() {
    long long x;
    if (!(cin >> x)) return 0;

    int steps = 0;
    while (x > 0) {
        x /= 2;
        steps++;
    }
    cout << steps << "\\n";
    return 0;
}`,
        input: '1000000000000000000',
        output: '60',
        explanation:
          'Dù $x = 10^{18}$ (một tỷ tỷ), vòng lặp $O(\\log_2 x)$ chỉ chạy đúng **60 bước**! Đó là lý do các thuật toán chia đôi (Binary Search, `std::map`, `std::sort`) cực kỳ nhanh.',
      },
    ],
    commonPitfalls: [
      'Dùng 2 vòng `for` kiểm tra từng cặp $(i, j)$ với $N = 10^5$ gây $10^{10}$ bước → TLE.',
      'Truyền `vector<int> a` theo giá trị (copy nguyên mảng mỗi lần gọi hàm) thay vì `const vector<int>& a`.',
      'Gọi `strlen(cstr)` bên trong điều kiện vòng `for` biến thuật toán duyệt chuỗi $O(N)$ thành $O(N^2)$!',
    ],
    exercises: [
      {
        id: 'cpp-b1-01-q1',
        difficulty: 'easy',
        title: 'Debug thuật toán bị TLE với N = 10^9',
        prompt:
          'Đề bài cho $N \\le 10^9$, yêu cầu tính $1 + 2 + \\dots + N$. Đoạn code sau gặp lỗi gì khi chấm trên hệ thống có giới hạn 1 giây?\n```cpp\nlong long sum = 0;\nfor (long long i = 1; i <= n; ++i) sum += i;\n```',
        hint: '1 giây CPU C++ chạy khoảng $10^8$ phép tính, trong khi $10^9$ vòng lặp lớn hơn 10 lần.',
        solutionMarkdown:
          'Vòng lặp chạy $10^9$ lần gây **TLE (Time Limit Exceeded)**. Cần thay bằng công thức $O(1)$: `N * (N + 1) / 2` (chia số chẵn trước để không tràn).',
        mcqExercise: {
          partLabel: 'Trace & Debug · Big-O TLE',
          options: [
            'TLE do O(N) với N=10^9 vượt 10^8 bước/s',
            'Compile Error do biến đếm kiểu `long long`',
            'Runtime Error do tràn bộ nhớ RAM hệ thống',
            'Chạy AC nhanh gọn dưới 0.05 giây trên máy',
          ],
          correctIndex: 0,
          optionExplanations: [
            'Chính xác! Với $N = 10^9$, vòng lặp $O(N)$ mất vài giây -> TLE. Đổi sang công thức $O(1)$!',
            'Sai: `long long` dùng trong vòng lặp hợp lệ.',
            'Sai: chỉ tốn vài byte biến đơn.',
            'Sai: có thể trên đề $10^5$ thì qua nhưng $10^9$ sẽ TLE.',
          ],
          takeaway: 'Thấy $N \\ge 10^8$ -> nghĩ ngay công thức toán $O(1)$ hoặc $O(\\sqrt{N})$ / $O(\\log N)$.',
        },
      },
      {
        id: 'cpp-b1-01-q2',
        difficulty: 'medium',
        title: 'Phát hiện độ phức tạp của đoạn vòng lặp chia đôi',
        prompt:
          'Độ phức tạp thời gian của đoạn code sau là bao nhiêu?\n```cpp\nfor (long long x = n; x > 0; x /= 2) {\n    cout << x << " ";\n}\n```',
        hint: 'Mỗi bước `x` giảm đi một nửa -> số bước tỉ lệ với số lần chia 2 tới khi bằng 0.',
        solutionMarkdown: 'Mỗi vòng chia đôi `x` -> độ phức tạp là $O(\\log N)$. Ngay cả khi $N = 10^{18}$, vòng lặp chỉ chạy tối đa ~60 lần!',
        mcqExercise: {
          partLabel: 'Trace & Debug · Độ phức tạp O(log N)',
          options: ['O(1)', 'O(log N)', 'O(sqrt(N))', 'O(N)'],
          correctIndex: 1,
          optionExplanations: [
            'Sai: số bước tăng nhẹ theo `N`.',
            'Chính xác! Chia đôi liên tục là $O(\\log_2 N)$.',
            'Sai.',
            'Sai.',
          ],
          takeaway: 'Bước nhảy nhân/chia theo lũy thừa (`x *= 2` hoặc `x /= 2`) luôn chạy cực nhanh $O(\\log N)$.',
        },
      },
      {
        id: 'cpp-b1-01-e1',
        difficulty: 'medium',
        title: 'Code: Tổng các bội số của k trong đoạn [1, N] trong O(1)',
        prompt: 'Cho 2 số nguyên dương `N` và `k` ($1 \\le k \\le N \\le 10^9$). Tính tổng tất cả các số chia hết cho `k` trong đoạn `[1, N]` trong $O(1)$ (không dùng vòng lặp!).',
        hint: 'Có `m = N / k` bội số: $k \cdot (1 + 2 + \\dots + m) = k \cdot \\frac{m(m+1)}{2}$.',
        solutionMarkdown: '```cpp\nlong long m = n / k;\nlong long ans = k * (m * (m + 1) / 2);\n```',
        codeExercise: {
          language: 'cpp',
          starterCode: `#include <iostream>
using namespace std;

int main() {
    long long n, k;
    if (!(cin >> n >> k)) return 0;
    // TODO: Tinh tong cac boi cua k trong [1..n] bang cong thuc O(1)
    return 0;
}
`,
          sampleSolution: `#include <iostream>
using namespace std;

int main() {
    long long n, k;
    if (!(cin >> n >> k)) return 0;
    long long m = n / k;
    long long sumM = (m % 2 == 0) ? (m / 2) * (m + 1) : m * ((m + 1) / 2);
    cout << (k * sumM) << "\\n";
    return 0;
}
`,
          testCases: [
            { label: 'Bội của 3 trong 1..10', input: '10 3', expectedOutput: '18' },
            { label: 'N lớn 10^9, k=5', input: '1000000000 5', expectedOutput: '100000000500000000' },
            { label: 'k bằng N', input: '7 7', expectedOutput: '7' },
          ],
        },
      },
    ],
  },
  {
    id: 'cpp-b1-03-getline-eof-whitespace',
    trackId: 'cpp',
    order: 16,
    chapterId: 'ch5',
    chapterTitle: 'Chặng 5: Chuỗi, Big-O, STL & Struct',
    chapterLabel: 'Chặng 5 · getline(), EOF & Định dạng',
    chapterAccent: 'rose',
    difficulty: 'Trung bình',
    title: 'Bài 16: Làm chủ Input/Output: getline() sau cin >>, Đọc EOF & Định dạng sạch',
    summary:
      'Xử lý dứt điểm 3 bài toán I/O thực chiến hay làm rớt test nhất: trôi dòng `getline()` sau `cin >> n`, đọc luồng dữ liệu không biết trước độ dài tới EOF, và in danh sách không thừa khoảng trắng cuối dòng.',
    estimatedMinutes: 20,
    quickSummary:
      'Trộn `cin >>` với `getline` → luôn viết `getline(cin >> ws, s)`. Đọc đến hết file (EOF) → dùng `while (cin >> x)` (tránh `!cin.eof()`). In cách nhau bởi 1 dấu cách → dùng cờ `bool first = true;`.',
    theoryMarkdown: `# Làm chủ Input/Output: getline() sau cin >>, Đọc EOF & Định dạng sạch

> **Mạch kiến thức:** Ở **Bài 15**, bạn đã biết \`std::string\` và thấy \`cin >> name\` chỉ đọc được **1 từ không khoảng trắng** (như \`An\`), còn \`getline(cin, fullName)\` đọc được **cả dòng có dấu cách** (như \`Nguyen Van An\`). Nhưng ngay khi trộn \`cin >> n\` với \`getline()\`, 90% người mới bị lỗi **trôi mất dòng đầu tiên**! Bài 16 giải quyết gọn gàng cả 3 bẫy I/O thực chiến.

## 1. Vì sao \`getline()\` bị nuốt thành chuỗi rỗng sau \`cin >> n\`?

Hình dung bộ đệm bàn phím (Input Buffer) khi người dùng nhập:
\`\`\`text
2\\nNguyen Van An\\nTran Thi Binh\\n
 ^-- cin >> n dừng NGAY TRƯỚC ký tự '\\n' này!
\`\`\`
1. \`cin >> n\` lấy số \`2\` rồi **để lại nguyên dấu \`\\n\`** trong bộ đệm.
2. Lệnh \`getline(cin, name)\` ngay sau đó đụng ngay \`\\n\` $\\Rightarrow$ tưởng là dòng trống $\\Rightarrow$ trả về \`""\` và nuốt mất 1 lượt đọc!

### Cách sửa sạch và an toàn nhất trong C++17:
\`\`\`cpp
int n;
cin >> n;
string fullName;
getline(cin >> ws, fullName); // ws tự nuốt sạch dấu cách & \\n còn sót!
\`\`\`
*(So với \`cin.ignore()\`, \`cin >> ws\` an toàn hơn nhiều vì xử lý được cả trường hợp có khoảng trắng thừa hoặc \`\\r\\n\` của file Windows!)*

## 2. Đọc đến hết luồng dữ liệu (EOF — End Of File)

Khi đề không cho trước số lượng \`n\` (đọc tới khi hết file):
- **Chuẩn C++17:** \`while (cin >> x) { ... }\` (hoặc \`while (getline(cin, line)) { ... }\`).
- **TUYỆT ĐỐI TRÁNH** \`while (!cin.eof())\`: vì cờ \`eof\` chỉ bật **SAU KHI** một phép đọc đã thất bại, khiến vòng lặp chạy dư thêm 1 lần và xử lý lặp lại số cuối cùng!

## 3. Tách từng từ bằng \`stringstream\` & In không dư dấu cách cuối

- Muốn đếm từ hoặc chuẩn hóa họ tên nhiều dấu cách thừa: nạp dòng vào \`istringstream iss(line);\` rồi lặp \`while (iss >> word)\`!
- Muốn in dãy không dư khoảng trắng cuối dòng (tránh Presentation Error):
\`\`\`cpp
bool first = true;
for (int x : res) {
    if (!first) cout << ' ';
    cout << x;
    first = false;
}
\`\`\`

> **Mở đường sang Bài 17:** Khi đã đọc sạch dữ liệu kích thước lớn không mất dòng hay dư dấu cách, câu hỏi tiếp theo là: *"Với 100.000 hồ sơ đọc vào, thuật toán của mình có chạy kịp dưới 1 giây không?"* — đó là trọng tâm của **Bài 17: Big-O thực chiến**.`,
    comparisonTable: {
      title: 'Chọn đúng kỹ thuật đọc dữ liệu cho từng dạng Input',
      headers: ['Dạng dữ liệu đầu vào', 'Cú pháp chuẩn C++17', 'Lỗi cần tránh'],
      rows: [
        ['1 từ không khoảng trắng', '`cin >> word;`', 'Dùng cho họ tên nhiều từ (sẽ bị cắt ở dấu cách đầu)'],
        ['Cả dòng văn bản sau `cin >> n`', '`getline(cin >> ws, line);`', 'Gọi `getline(cin, line)` trực tiếp (bị trôi dòng trống)'],
        ['Không cho trước `n` (đọc tới EOF)', '`while (cin >> x)`', 'Dùng `while (!cin.eof())` (lặp phần tử cuối 2 lần!)'],
        ['Tách các từ trong 1 dòng nhiều dấu cách', '`istringstream iss(line); while (iss >> w)`', 'Đếm số dấu cách `+ 1` (sai khi có nhiều dấu cách liên tiếp)'],
      ],
    },
    workedExamples: [
      {
        title: 'Ví dụ 1: Đọc N họ tên đầy đủ (có khoảng trắng) rồi chuẩn hóa 1 dấu cách',
        scenario: 'Nhập `n` và `n` dòng họ tên có thể dư dấu cách đầu/giữa/cuối; in ra từng họ tên gọn sạch bằng `getline(cin >> ws, ...)` + `istringstream`.',
        code: `#include <iostream>
#include <sstream>
#include <string>
using namespace std;

int main() {
    int n;
    if (!(cin >> n)) return 0;

    for (int i = 0; i < n; ++i) {
        string line;
        getline(cin >> ws, line);
        istringstream iss(line);
        string word;
        bool first = true;
        while (iss >> word) {
            if (!first) cout << ' ';
            cout << word;
            first = false;
        }
        cout << "\\n";
    }
    return 0;
}`,
        input: '2\n   Nguyen   Van   An  \nTran   Binh',
        output: `Nguyen Van An
Tran Binh`,
        explanation:
          '`getline(cin >> ws, line)` nuốt sạch `\\n` sau `cin >> n` và mọi khoảng trắng đầu dòng; `istringstream` tự động bỏ mọi dấu cách thừa giữa các từ, còn cờ `first` đảm bảo không dư dấu cách ở cuối dòng.',
      },
      {
        title: 'Ví dụ 2: Thống kê luồng số nguyên tới EOF (không cho trước N)',
        scenario: 'Đọc liên tiếp các số nguyên cho tới hết dữ liệu, in ra số lượng và tổng.',
        code: `#include <iostream>
using namespace std;

int main() {
    long long x, sum = 0;
    int cnt = 0;
    while (cin >> x) {
        sum += x;
        cnt++;
    }
    cout << cnt << " " << sum << "\\n";
    return 0;
}`,
        input: '10 20 -5\n15',
        output: '4 40',
        explanation:
          '`while (cin >> x)` vừa đọc vừa kiểm tra hợp lệ — tự dừng sạch sẽ ngay khi gặp EOF mà không bị lặp số `15` hai lần.',
      },
    ],
    commonPitfalls: [
      'Gọi `cin >> n; getline(cin, s);` khiến dòng đầu tiên bị nuốt mất thành chuỗi rỗng `""`.',
      'Dùng `while (!cin.eof())` làm đọc lặp phần tử cuối 2 lần!',
      'Đếm số từ bằng cách đếm số dấu cách rồi cộng 1 — sai ngay khi có 2 dấu cách liên tiếp hoặc dòng rỗng.',
    ],
    exercises: [
      {
        id: 'cpp-b1-03-q1',
        difficulty: 'easy',
        title: 'Sửa lỗi trôi getline() sau cin >> n',
        prompt:
          'Input gồm dòng 1 là số `n = 2`, tiếp theo là `2` dòng tên `An` và `Binh`:\n```cpp\nint n; cin >> n;\nstring s;\ngetline(cin, s);\ncout << "[" << s << "]";\n```\nKết quả in ra `[]` (rỗng) ở lần `getline` đầu. Vì sao và sửa sao cho gọn an toàn nhất?',
        hint: 'Ký tự `\\n` sau số `2` vẫn nằm trong buffer của `cin`.',
        solutionMarkdown:
          '`cin >> n` để lại ký tự `\\n`. Viết `getline(cin >> ws, s);` giúp bỏ qua toàn bộ khoảng trắng / xuống dòng còn sót rồi mới đọc cả dòng `An`.',
        mcqExercise: {
          partLabel: 'Trace & Debug · getline & buffer',
          options: [
            'Do biến chuỗi `s` chưa được khởi tạo thành `""`',
            'Do hàm `getline` chỉ đọc được kiểu số nguyên',
            'Do thiếu dòng tắt đồng bộ `cin.tie(nullptr)`',
            'Do còn sót `\\n`; sửa bằng `getline(cin >> ws, s)`',
          ],
          correctIndex: 3,
          optionExplanations: [
            'Sai: `std::string` tự động rỗng khi khai báo.',
            'Sai: `getline` chuyên đọc cả dòng văn bản.',
            'Sai: `cin.tie` không ảnh hưởng ký tự `\\n` trong bộ đệm.',
            'Chính xác! `cin >> ws` dọn sạch mọi ký tự trống đầu dòng trước khi `getline` đọc.',
          ],
          takeaway: 'Luôn nhớ `getline(cin >> ws, line)` khi đọc dòng văn bản sau `cin >>`.',
        },
      },
      {
        id: 'cpp-b1-03-q2',
        difficulty: 'medium',
        title: 'Bẫy đọc EOF với while (!cin.eof())',
        prompt:
          'Cách nào chuẩn C++ nhất để đọc một dãy số nguyên không cho trước độ dài cho tới khi hết dữ liệu (EOF)?',
        hint: 'Trạng thái EOF chỉ bật SAU khi một phép đọc thực sự chạm cuối file và thất bại.',
        solutionMarkdown:
          'Viết `while (cin >> x)`: toán tử `>>` tự động đọc rồi kiểm tra thành công trước khi đi tiếp vào thân vòng lặp.',
        mcqExercise: {
          partLabel: 'Trace & Debug · EOF Stream',
          options: [
            'while (cin >> x) { sum += x; }',
            'while (!cin.eof()) { cin >> x; sum += x; }',
            'while (cin != NULL) { cin >> x; }',
            'do { cin >> x; } while (x != -1);',
          ],
          correctIndex: 0,
          optionExplanations: [
            'Chính xác! `while (cin >> x)` vừa đọc vừa kiểm tra đọc thành công.',
            'Sai: khi đọc xong số cuối cùng, `eof()` vẫn là `false`, nên vòng lặp chạy thêm 1 lần nữa dùng lại giá trị cũ!',
            'Sai cú pháp C++ hiện đại.',
            'Sai: nếu input không có `-1` làm sentinel sẽ lặp vô hạn.',
          ],
          takeaway: 'Luôn dùng `while (cin >> x)` hoặc `while (getline(cin, line))` cho bài toán đọc EOF.',
        },
      },
      {
        id: 'cpp-b1-03-e1',
        difficulty: 'easy',
        title: 'Code: Đọc N dòng họ tên sau `cin >> n` và đếm tổng số từ',
        prompt: 'Dòng 1 nhập số nguyên `n` (1 <= n <= 50). `n` dòng tiếp theo mỗi dòng là một câu/họ tên (có thể có nhiều dấu cách thừa). In ra tổng số từ trên cả `n` dòng.',
        hint: 'Đọc từng dòng bằng `getline(cin >> ws, line)`, rồi dùng `istringstream iss(line)` đếm `while (iss >> w) totalWords++;`.',
        solutionMarkdown: '```cpp\nint total = 0;\nfor (int i = 0; i < n; ++i) {\n    string line, w;\n    getline(cin >> ws, line);\n    istringstream iss(line);\n    while (iss >> w) total++;\n}\n```',
        codeExercise: {
          language: 'cpp',
          starterCode: `#include <iostream>
#include <sstream>
#include <string>
using namespace std;

int main() {
    int n;
    if (!(cin >> n)) return 0;
    int totalWords = 0;
    // TODO: Doc n dong bang getline(cin >> ws, line) va dem tong so tu
    cout << totalWords << "\\n";
    return 0;
}
`,
          sampleSolution: `#include <iostream>
#include <sstream>
#include <string>
using namespace std;

int main() {
    int n;
    if (!(cin >> n)) return 0;
    int totalWords = 0;
    for (int i = 0; i < n; ++i) {
        string line, w;
        getline(cin >> ws, line);
        istringstream iss(line);
        while (iss >> w) totalWords++;
    }
    cout << totalWords << "\\n";
    return 0;
}
`,
          testCases: [
            { label: '2 dòng họ tên có dấu cách thừa', input: '2\n  Nguyen   Van An \nTran Thi Binh', expectedOutput: '6' },
            { label: '1 dòng 1 từ', input: '1\nScholarOS', expectedOutput: '1' },
          ],
        },
      },
    ],
  },
  {
    id: 'cpp-b1-04-struct-basics',
    trackId: 'cpp',
    order: 19,
    chapterId: 'ch5',
    chapterTitle: 'Chặng 5: Chuỗi, Big-O, STL & Struct',
    chapterLabel: 'Chặng 5 · Struct & Lambda Comparator',
    chapterAccent: 'rose',
    difficulty: 'Trung bình',
    title: 'Bài 19: Struct, vector<Struct> & Lambda Comparator chuẩn Strict Weak Ordering',
    summary:
      'Chấm dứt cảnh quản lý rời rạc 4–5 mảng song song dễ lệch chỉ số: gom dữ liệu vào `struct`, lưu trong `vector<Struct>`, và viết lambda `std::sort` đa tiêu chí an toàn tuyệt đối (Strict Weak Ordering).',
    estimatedMinutes: 22,
    quickSummary:
      'Dùng `struct` để đóng gói bản ghi (tên, điểm, tọa độ) vào 1 đối tượng duy nhất; khi viết comparator cho `std::sort`, kiểm tra từng tiêu chí bằng `if (a.x != b.x) return ...;` và CHỈ dùng `<` hoặc `>` (cấm `<=`, `>=`!).',
    theoryMarkdown: `# Struct, vector<Struct> & Lambda Comparator chuẩn Strict Weak Ordering

> **Mạch kiến thức:** Ở Chặng 4–5, nếu quản lý sinh viên bằng 4 mảng rời \`name[i]\`, \`math[i]\`, \`cpp[i]\`, \`eng[i]\`, thì chỉ cần bạn \`sort\` mảng điểm mà quên đổi chỗ mảng tên là toàn bộ bảng điểm sẽ bị **râu ông nọ cắm cằm bà kia**! Kết hợp \`vector\` + \`std::sort\` ở **Bài 18** với \`struct\` ở bài này giải quyết triệt để vấn đề đó.

## 1. Khai báo \`struct\` — Gom bản ghi thành 1 khối thống nhất

\`\`\`cpp
struct Point {
    long long x, y;
};

vector<Point> pts(n);
for (int i = 0; i < n; ++i) {
    cin >> pts[i].x >> pts[i].y;
}
\`\`\`

Khi gọi \`std::sort(pts.begin(), pts.end(), ...)\`, C++ tự động hoán đổi **trọn vẹn cả bản ghi** (mọi trường đi liền nhau), không bao giờ bị lệch!

## 2. Viết Lambda Comparator đa tiêu chí theo mẫu "thác nước"

Muốn sắp xếp theo tiêu chí 1 $\\rightarrow$ nếu hòa xét tiêu chí 2 $\\rightarrow$ nếu hòa xét tiêu chí 3, hãy luôn viết theo đúng khuôn mẫu rõ ràng này:

\`\`\`cpp
sort(pts.begin(), pts.end(), [](const Point& a, const Point& b) {
    long long da = a.x * a.x + a.y * a.y;
    long long db = b.x * b.x + b.y * b.y;
    if (da != db) return da < db; // Tiêu chí 1: gần gốc tọa độ hơn đứng trước
    if (a.x != b.x) return a.x < b.x; // Tiêu chí 2: x nhỏ hơn đứng trước
    return a.y < b.y;                 // Tiêu chí 3: y nhỏ hơn đứng trước
});
\`\`\`

## 3. Luật sống còn: Strict Weak Ordering (Cấm \`<=\` và \`>=\`!)

\`std::sort\` yêu cầu hàm so sánh \`cmp(a, b)\` trả về \`true\` **khi và chỉ khi \`a\` đứng TRƯỚC HẲN \`b\`**:
- Với 2 phần tử bằng nhau, \`cmp(x, x)\` **BẮT BUỘC phải trả về \`false\`**!
- Nếu viết nhầm \`return a.score >= b.score;\`, thuật toán IntroSort của C++ sẽ quét vượt ranh giới mảng và **crash SIGSEGV (Runtime Error)** trên bộ test có nhiều giá trị trùng nhau!

## 4. Mẹo tránh sai số số thực trong Comparator

- Thay vì so sánh \`sqrt(x*x + y*y)\` bằng \`double\`, hãy so sánh bình phương \`x*x + y*y\` bằng \`long long\`.
- Thay vì so sánh điểm trung bình \`(m + c + e) / 3.0\`, hãy so sánh trực tiếp tổng nguyên \`m + c + e\`.

> **Mở đường sang Bài 20:** Toàn bộ công cụ Chặng 0–5 đã sẵn sàng — sang **Bài 20 (Mini-Project 2)** bạn sẽ tự tay hoàn thiện trọn vẹn **Bảng xếp hạng Sinh viên 3 tiêu chí** bằng \`struct + vector + std::sort\`!`,
    comparisonTable: {
      title: 'Mảng song song rời rạc vs vector<Struct>',
      headers: ['Tiêu chí', 'Nhiều mảng song song (`name[]`, `score[]`)', '`vector<Student>` + `struct`'],
      rows: [
        ['Sắp xếp theo điểm', 'Phải tự swap tay cả 4 mảng (rất dễ lệch)', '`std::sort` 1 dòng, mọi trường tự đi cùng nhau'],
        ['Truyền vào hàm', 'Phải truyền 4–5 tham số cồng kềnh', 'Truyền 1 tham số `const vector<Student>&`'],
        ['Mở rộng thêm trường mới', 'Sửa ở khắp mọi nơi', 'Chỉ thêm 1 dòng trong `struct Student`'],
      ],
    },
    workedExamples: [
      {
        title: 'Ví dụ 1: Sắp xếp danh sách điểm 2D gần gốc tọa độ (0, 0) nhất',
        scenario: 'Cho `n` điểm nguyên `(x, y)`. Sắp xếp tăng dần theo khoảng cách tới `(0, 0)` (hòa thì `x` tăng, rồi `y` tăng) bằng số nguyên `long long`.',
        code: `#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

struct Point {
    long long x, y;
};

int main() {
    int n;
    if (!(cin >> n)) return 0;
    vector<Point> pts(n);
    for (int i = 0; i < n; ++i) cin >> pts[i].x >> pts[i].y;

    sort(pts.begin(), pts.end(), [](const Point& a, const Point& b) {
        long long da = a.x * a.x + a.y * a.y;
        long long db = b.x * b.x + b.y * b.y;
        if (da != db) return da < db;
        if (a.x != b.x) return a.x < b.x;
        return a.y < b.y;
    });

    for (const auto& p : pts) {
        cout << p.x << " " << p.y << "\\n";
    }
    return 0;
}`,
        input: '3\n3 4\n0 5\n1 1',
        output: `1 1
0 5
3 4`,
        explanation:
          'Điểm `(1, 1)` có $d^2 = 2$ gần nhất. Hai điểm `(3, 4)` và `(0, 5)` cùng có $d^2 = 25$, nhờ tiêu chí phụ `a.x < b.x` nên `(0, 5)` đứng trước `(3, 4)` — chính xác 100% không cần `sqrt`.',
      },
      {
        title: 'Ví dụ 2: Lọc và xếp top sản phẩm có giá trị tồn kho lớn nhất',
        scenario: 'Mỗi mặt hàng gồm `code`, `price`, `qty`. Sắp xếp giảm dần theo `revenue = price * qty`, nếu hòa xếp theo `code` tăng dần.',
        code: `#include <iostream>
#include <vector>
#include <string>
#include <algorithm>
using namespace std;

struct Item {
    string code;
    long long price, qty;
    long long revenue() const { return price * qty; }
};

int main() {
    vector<Item> ds = {{"B02", 50, 4}, {"A01", 100, 2}, {"C03", 80, 3}};
    sort(ds.begin(), ds.end(), [](const Item& a, const Item& b) {
        if (a.revenue() != b.revenue()) return a.revenue() > b.revenue();
        return a.code < b.code;
    });
    for (const auto& it : ds) {
        cout << it.code << " " << it.revenue() << "\\n";
    }
    return 0;
}`,
        output: `C03 240
A01 200
B02 200`,
        explanation:
          'Viết hẳn hàm thành viên `revenue() const` ngay trong `struct` giúp code comparator vừa ngắn gọn vừa không phải tính lặp lại ở nhiều chỗ.',
      },
    ],
    commonPitfalls: [
      'Trả về `a.score >= b.score` trong comparator khiến `std::sort` vi phạm strict weak ordering và crash trên dữ liệu bằng nhau!',
      'Dùng `sqrt(x*x + y*y)` bằng `double` để so sánh khoảng cách gây sai số làm tròn, trong khi so sánh `x*x + y*y` bằng `long long` chính xác 100%!',
      'Quên `const Item&` trong lambda khiến mỗi lần so sánh trong `std::sort` lại copy nguyên cả `struct` (rất chậm nếu chứa `string` dài).',
    ],
    exercises: [
      {
        id: 'cpp-b1-04-q1',
        difficulty: 'medium',
        title: 'Debug lỗi Comparator dẫn tới Crash trong std::sort',
        prompt:
          'Đoạn code sắp xếp điểm giảm dần sau thỉnh thoảng gây **Runtime Error (SIGSEGV)** khi mảng có nhiều giá trị bằng nhau:\n```cpp\nsort(v.begin(), v.end(), [](const Student& a, const Student& b) {\n    return a.score >= b.score;\n});\n```\nLỗi nằm ở đâu?',
        hint: 'Hàm so sánh `comp(x, x)` của `std::sort` bắt buộc phải trả về `false`.',
        solutionMarkdown:
          'Dùng `>=` khiến khi `a.score == b.score`, comparator trả về `true`, làm vòng lặp phân hoạch của `std::sort` vượt quá giới hạn mảng! Phải sửa thành `a.score > b.score`.',
        mcqExercise: {
          partLabel: 'Trace & Debug · Sort Comparator',
          options: [
            'Vì chưa viết dấu `;` ở cuối hàm lambda',
            'Vì `std::sort` chỉ nhận mảng số nguyên `int`',
            'Vì `>=` trả `true` khi bằng nhau; phải dùng `>`',
            'Vì tham số `Student` cấm dùng từ khóa `const`',
          ],
          correctIndex: 2,
          optionExplanations: [
            'Sai.',
            'Sai.',
            'Chính xác! C++ quy định nếu hai phần tử tương đương, comparator bắt buộc phải trả `false`.',
            'Sai: dùng `const &` rất tốt để tránh copy thừa.',
          ],
          takeaway: 'Luôn kiểm tra: hàm `cmp(a, a)` có trả về `false` không? Chỉ dùng `<` hoặc `>`.',
        },
      },
      {
        id: 'cpp-b1-04-q2',
        difficulty: 'easy',
        title: 'Tránh sai số thực khi sắp xếp khoảng cách 2D',
        prompt:
          'Để sắp xếp các điểm nguyên `(x, y)` (`|x|, |y| <= 10^4`) theo khoảng cách Euclid tới gốc `(0, 0)` tăng dần, biểu thức so sánh nào chính xác tuyệt đối?',
        hint: 'Khoảng cách $\\sqrt{x^2 + y^2}$ luôn đồng biến với $x^2 + y^2$.',
        solutionMarkdown:
          'So sánh bình phương khoảng cách `a.x * a.x + a.y * a.y < b.x * b.x + b.y * b.y` trên `long long` tránh được hoàn toàn hàm `sqrt` và sai số `double`.',
        mcqExercise: {
          partLabel: 'Trace & Debug · Geometry Precision',
          options: [
            'sqrt(a.x * a.x + a.y * a.y) < sqrt(b.x * b.x + b.y * b.y)',
            'abs(a.x) + abs(a.y) < abs(b.x) + abs(b.y)',
            'a.x * a.x + a.y * a.y < b.x * b.x + b.y * b.y (long long)',
            'static_cast<double>(a.x + a.y) < b.x + b.y',
          ],
          correctIndex: 2,
          optionExplanations: [
            'Có thể có sai số làm tròn dấu phẩy động nếu số rất lớn.',
            'Sai: đó là khoảng cách Manhattan, khác Euclid!',
            'Chính xác! Số nguyên `long long` không bao giờ sai số làm tròn.',
            'Sai: cộng tọa độ không phản ánh khoảng cách.',
          ],
          takeaway: 'Khi so sánh độ dài hoặc bán kính, hãy bình phương cả 2 vế bằng số nguyên `long long`.',
        },
      },
      {
        id: 'cpp-b1-04-e1',
        difficulty: 'medium',
        title: 'Code: Sắp xếp điểm 2D gần gốc (0, 0) nhất bằng Struct',
        prompt: 'Nhập `n` (1 <= n <= 1000) và `n` cặp tọa độ nguyên `x y` ($|x|, |y| \\le 10^4$). Sắp xếp tăng dần theo khoảng cách tới `(0, 0)` (nếu bằng nhau thì `x` tăng dần, rồi `y` tăng dần) và in `n` dòng `x y`.',
        hint: 'Dùng `struct Point { long long x, y; };` và so sánh `a.x*a.x + a.y*a.y`.',
        solutionMarkdown: 'So sánh bình phương khoảng cách trên `long long`, sau đó lần lượt xét `x` và `y`.',
        codeExercise: {
          language: 'cpp',
          starterCode: `#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

struct Point {
    long long x, y;
};

int main() {
    int n;
    if (!(cin >> n)) return 0;
    vector<Point> pts(n);
    for (int i = 0; i < n; ++i) cin >> pts[i].x >> pts[i].y;

    // TODO: Sort theo khoang cach den (0, 0) tang dan -> x tang -> y tang

    for (int i = 0; i < n; ++i) {
        cout << pts[i].x << " " << pts[i].y << "\\n";
    }
    return 0;
}
`,
          sampleSolution: `#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

struct Point {
    long long x, y;
};

int main() {
    int n;
    if (!(cin >> n)) return 0;
    vector<Point> pts(n);
    for (int i = 0; i < n; ++i) cin >> pts[i].x >> pts[i].y;

    sort(pts.begin(), pts.end(), [](const Point& a, const Point& b) {
        long long da = a.x * a.x + a.y * a.y;
        long long db = b.x * b.x + b.y * b.y;
        if (da != db) return da < db;
        if (a.x != b.x) return a.x < b.x;
        return a.y < b.y;
    });

    for (int i = 0; i < n; ++i) {
        cout << pts[i].x << " " << pts[i].y << "\\n";
    }
    return 0;
}
`,
          testCases: [
            { label: 'Hòa khoảng cách (3,4) vs (0,5)', input: '3\n3 4\n0 5\n1 1', expectedOutput: '1 1\n0 5\n3 4' },
            { label: 'Điểm đối xứng trục tọa độ', input: '3\n0 -2\n0 2\n-2 0', expectedOutput: '-2 0\n0 -2\n0 2' },
          ],
        },
      },
    ],
  },
  {
    id: 'cpp-b1-05-struct-mini-project',
    trackId: 'cpp',
    order: 20,
    chapterId: 'ch5',
    chapterTitle: 'Chặng 5: Chuỗi, Big-O, STL & Struct',
    chapterLabel: 'Chặng 5 · Mini-Project 2',
    chapterAccent: 'rose',
    difficulty: 'Trung bình',
    title: 'Bài 20: Mini-Project 2 — Bảng xếp hạng Sinh viên (Struct + Sort 3 tiêu chí)',
    summary:
      'Điểm hội tụ của toàn bộ Chặng 0 → Chặng 5: kết hợp Fast I/O, kiểu dữ liệu nguyên chính xác, `struct`, `vector` và `std::sort` 3 tiêu chí để xây dựng bảng xếp hạng ScholarRank chạy thật trên C++17.',
    estimatedMinutes: 25,
    quickSummary:
      'Gom hồ sơ vào `struct Student`, giữ tổng nguyên `sum = math + cpp + eng` (không chia 3.0 để tránh sai số float), sắp xếp theo tầng `sum` giảm → `cpp` giảm → `name` tăng rồi in hạng `i + 1`.',
    theoryMarkdown: `# Mini-Project 2: Bảng xếp hạng Sinh viên (Struct + Sort 3 tiêu chí)

> **Mạch kiến thức:** Đây là **cột mốc tổng hợp lớn nhất** kết thúc toàn bộ 5 chặng nền tảng! Nhìn lại hành trình bạn vừa đi:
> - **Chặng 0–1 (Bài 01–07):** Đọc lỗi, Fast I/O, biến, chống tràn số nguyên và phép tính tổng không mất độ chính xác.
> - **Chặng 2–3 (Bài 08–11):** Rẽ nhánh, vòng lặp, đóng gói hàm & tham chiếu \`const &\`.
> - **Chặng 4–5 (Bài 12–19):** Mảng/vector, chuỗi tên, Big-O $O(N \\log N)$, \`struct\` & Lambda Comparator chuẩn Strict Weak Ordering.

## 1. Đặc tả bài toán chuẩn

Quản lý $N$ sinh viên ($1 \\le N \\le 1000$), mỗi dòng gồm:
- \`name\` (chuỗi 1 từ không dấu cách), \`math\` ($0..100$), \`cpp\` ($0..100$), \`eng\` ($0..100$).

**Quy tắc xếp hạng 3 tầng:**
1. Tổng điểm \`sum = math + cpp + eng\` **giảm dần** (\`a.sum > b.sum\`).
2. Nếu hòa tổng → điểm \`cpp\` **giảm dần** (\`a.cpp > b.cpp\`).
3. Nếu vẫn hòa cả hai → tên \`name\` **tăng dần** theo thứ tự từ điển (\`a.name < b.name\`).

In $N$ dòng dạng \`hang name sum\` với \`hang\` chạy từ \`1\` đến \`N\`.

## 2. Chạy thử bằng tay trên bộ dữ liệu mẫu ScholarRank

\`\`\`text
Input:               Tính sum:           Kết quả sau sort 3 tiêu chí:
4                    An:   80+90+70=240  1 An 240    (sum=240, cpp=90, "An" < "Chi")
An   80 90 70        Binh: 90+80+70=240  2 Chi 240   (sum=240, cpp=90)
Binh 90 80 70        Chi:  80+90+70=240  3 Binh 240  (sum=240, cpp=80 < 90)
Chi  80 90 70        Dung: 60+70+80=210  4 Dung 210  (sum=210)
Dung 60 70 80
\`\`\`

> **Mở đường sang Chặng 6 (Bài 21–22):** Sau khi có danh sách điểm sinh viên đã tổ chức gọn gàng, hai bài chuyên sâu cuối khóa sẽ giúp bạn nâng cấp tốc độ và tư duy thuật toán lên tầm cao mới: **ghép cặp trong $O(N)$ bằng Hash Table (Bài 21)** và **chọn nhóm tối ưu bằng Quay lui / Quy hoạch động DP (Bài 22)**!`,
    workedExamples: [
      {
        title: 'Ví dụ 1: Chạy trọn vẹn bộ dữ liệu ScholarRank 4 sinh viên',
        scenario: 'Kiểm chứng cả 3 tầng tiêu chí: `An` vs `Chi` hòa cả `sum` lẫn `cpp` (xét tên), `Chi` vs `Binh` hòa `sum` (xét `cpp`), `Dung` xếp sau theo `sum`.',
        code: `#include <iostream>
#include <vector>
#include <string>
#include <algorithm>
using namespace std;

struct Student {
    string name;
    int math, cpp, eng, sum;
};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    if (!(cin >> n)) return 0;
    vector<Student> ds(n);
    for (int i = 0; i < n; ++i) {
        cin >> ds[i].name >> ds[i].math >> ds[i].cpp >> ds[i].eng;
        ds[i].sum = ds[i].math + ds[i].cpp + ds[i].eng;
    }

    sort(ds.begin(), ds.end(), [](const Student& a, const Student& b) {
        if (a.sum != b.sum) return a.sum > b.sum;
        if (a.cpp != b.cpp) return a.cpp > b.cpp;
        return a.name < b.name;
    });

    for (int i = 0; i < n; ++i) {
        cout << (i + 1) << " " << ds[i].name << " " << ds[i].sum << "\\n";
    }
    return 0;
}`,
        input: '4\nAn 80 90 70\nBinh 90 80 70\nChi 80 90 70\nDung 60 70 80',
        output: `1 An 240
2 Chi 240
3 Binh 240
4 Dung 210`,
        explanation:
          'Ba bạn `An`, `Binh`, `Chi` đều tổng `240`, nhưng `An` và `Chi` có điểm `cpp = 90 > 80` nên đứng trên `Binh`. Giữa `An` và `Chi`, tiêu chí 3 `a.name < b.name` đặt `An` hạng 1 và `Chi` hạng 2.',
      },
      {
        title: 'Ví dụ 2: Xử lý thứ hạng đồng hạng (Competition Ranking: 1, 1, 3, 4)',
        scenario: 'Mở rộng thực tế: nếu muốn những bạn có cùng tổng điểm `sum` nhận cùng số hạng, chỉ cần so sánh `ds[i].sum` với bạn ngay trước đó!',
        code: `#include <iostream>
#include <vector>
#include <string>
using namespace std;

struct Entry { string name; int sum; };

int main() {
    vector<Entry> ds = {{"An", 240}, {"Chi", 240}, {"Binh", 240}, {"Dung", 210}};
    int currentRank = 1;
    for (int i = 0; i < (int)ds.size(); ++i) {
        if (i > 0 && ds[i].sum < ds[i - 1].sum) {
            currentRank = i + 1;
        }
        cout << "Hang " << currentRank << ": " << ds[i].name << " (" << ds[i].sum << ")\\n";
    }
    return 0;
}`,
        output: `Hang 1: An (240)
Hang 1: Chi (240)
Hang 1: Binh (240)
Hang 4: Dung (210)`,
        explanation:
          'Lưu ý trong bài nộp chấm bên dưới đề yêu cầu in thứ tự vị trí `i + 1` (1, 2, 3, 4). Mẫu đồng hạng này giúp bạn xử lý nhanh khi gặp đề thi yêu cầu Competition Ranking!',
      },
    ],
    commonPitfalls: [
      'Đảo nhầm thứ tự giảm dần (`>`) và tăng dần (`<`) trong cùng một hàm comparator (nhất là tiêu chí 3 tên tăng dần!).',
      'Quên cộng `i + 1` khi in thứ hạng (in từ `0` thay vì `1`) hoặc dùng `>=` trong comparator gây Crash.',
      'Tính điểm trung bình `(math + cpp + eng) / 3.0` kiểu `double` để so sánh thay vì giữ tổng nguyên `sum`.',
    ],
    exercises: [
      {
        id: 'cpp-b1-05-q1',
        difficulty: 'easy',
        title: 'Trace thứ tự sắp xếp khi tổng điểm bằng nhau',
        prompt:
          'Có 2 sinh viên: `An (Toán=80, C++=90, Anh=70 -> Tổng 240)` và `Binh (Toán=85, C++=85, Anh=70 -> Tổng 240)`. Theo quy tắc xếp hạng trên, ai đứng thứ 1?',
        hint: 'Tổng bằng nhau (240) -> xét tiêu chí 2: điểm `cpp` cao hơn.',
        solutionMarkdown: '`An` có điểm C++ = 90 > `Binh` (85) nên `An` đứng trước.',
        mcqExercise: {
          partLabel: 'Trace & Debug · Tie-break',
          options: [
            'An vì điểm C++ cao hơn (90 > 85)',
            'Binh vì điểm Toán cao hơn (85 > 80)',
            'An vì tên bắt đầu bằng A trước B',
            'Bằng tổng nên giữ nguyên thứ tự nhập',
          ],
          correctIndex: 0,
          optionExplanations: [
            'Chính xác! Cả hai cùng tổng 240, tiêu chí phụ là `cpp` (90 > 85).',
            'Sai: tiêu chí thứ hai xét điểm `cpp`.',
            'Sai: chỉ xét `name` khi cả `sum` lẫn `cpp` đều bằng nhau.',
            'Sai.',
          ],
          takeaway: 'Viết tiêu chí theo đúng tầng `if (a.x != b.x) return ...` từ trên xuống dưới.',
        },
      },
      {
        id: 'cpp-b1-05-q2',
        difficulty: 'medium',
        title: 'Trace tránh sai số float khi tính xếp hạng trung bình',
        prompt:
          'Vì sao trong các bài xếp hạng trung bình cộng `(toan + cpp + anh) / 3.0`, người code kinh nghiệm thường chỉ so sánh trực tiếp tổng `toan + cpp + anh`?',
        hint: 'Chia cùng một hằng số dương 3 không làm thay đổi thứ tự lớn/bé.',
        solutionMarkdown:
          'Vì $A / 3 > B / 3 \\iff A > B$, nên so sánh tổng nguyên `int` vừa nhanh hơn vừa loại bỏ 100% sai số `double` khi hai tổng bằng nhau.',
        mcqExercise: {
          partLabel: 'Trace & Debug · Exact Integer Math',
          options: [
            'Vì phép chia nguyên không hỗ trợ số thực 3.0',
            'Vì tổng nguyên giữ nguyên thứ tự mà không lệch số thực',
            'Vì kiểu `double` không lưu được trong `struct`',
            'Vì tổng ba môn luôn nhỏ hơn điểm trung bình',
          ],
          correctIndex: 1,
          optionExplanations: [
            'Sai.',
            'Chính xác! Nguyên tắc vàng khi thi thuật toán: nhân chéo hoặc bỏ mẫu số chung dương để giữ số nguyên.',
            'Sai.',
            'Sai.',
          ],
          takeaway: 'Luôn giữ phép so sánh ở miền số nguyên bất cứ khi nào có thể.',
        },
      },
      {
        id: 'cpp-b1-05-proj',
        difficulty: 'medium',
        title: 'Mini-Project Code: Bảng xếp hạng Sinh viên (Struct)',
        prompt:
          'Nhập `n` (1 <= n <= 1000), tiếp theo `n` dòng mỗi dòng gồm `name math cpp eng` (`name` chuỗi không dấu cách; điểm nguyên 0..100).\n' +
          'Sắp xếp giảm dần theo `sum = math + cpp + eng` -> nếu bằng thì `cpp` giảm dần -> nếu vẫn bằng thì `name` tăng dần.\n' +
          'In `n` dòng theo mẫu: `hang name sum` (hạng 1..n).',
        hint: 'Định nghĩa `struct Student { string name; int math, cpp, eng, sum; };`, đọc vào `vector<Student>` rồi dùng `sort`.',
        solutionMarkdown: 'Đọc `n` sinh viên, tính `sum = math + cpp + eng`, sắp xếp 3 tầng bằng `std::sort` và in `i + 1`.',
        codeExercise: {
          language: 'cpp',
          starterCode: `#include <iostream>
#include <vector>
#include <string>
#include <algorithm>
using namespace std;

struct Student {
    string name;
    int math, cpp, eng, sum;
};

int main() {
    int n;
    if (!(cin >> n)) return 0;
    vector<Student> ds(n);
    for (int i = 0; i < n; ++i) {
        cin >> ds[i].name >> ds[i].math >> ds[i].cpp >> ds[i].eng;
        ds[i].sum = ds[i].math + ds[i].cpp + ds[i].eng;
    }

    // TODO: Dùng sort sắp xếp theo sum giảm -> cpp giảm -> name tăng, rồi in (i+1) name sum

    return 0;
}
`,
          sampleSolution: `#include <iostream>
#include <vector>
#include <string>
#include <algorithm>
using namespace std;

struct Student {
    string name;
    int math, cpp, eng, sum;
};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    if (!(cin >> n)) return 0;
    vector<Student> ds(n);
    for (int i = 0; i < n; ++i) {
        cin >> ds[i].name >> ds[i].math >> ds[i].cpp >> ds[i].eng;
        ds[i].sum = ds[i].math + ds[i].cpp + ds[i].eng;
    }
    sort(ds.begin(), ds.end(), [](const Student& a, const Student& b) {
        if (a.sum != b.sum) return a.sum > b.sum;
        if (a.cpp != b.cpp) return a.cpp > b.cpp;
        return a.name < b.name;
    });
    for (int i = 0; i < n; ++i) {
        if (i) cout << "\\n";
        cout << (i + 1) << " " << ds[i].name << " " << ds[i].sum;
    }
    return 0;
}
`,
          testCases: [
            { label: 'Mẫu cơ bản 3 sinh viên', input: '3\nAn 80 90 70\nBinh 85 85 70\nChi 90 80 80', expectedOutput: '1 Chi 250\n2 An 240\n3 Binh 240' },
            { label: '1 sinh viên', input: '1\nHung 95 100 90', expectedOutput: '1 Hung 285' },
            { label: 'Hòa cả tổng lẫn C++ -> xét tên A-Z', input: '3\nTuan 70 80 50\nLinh 60 80 60\nBao 75 80 45', expectedOutput: '1 Bao 200\n2 Linh 200\n3 Tuan 200' },
            { label: 'Điểm 0 tuyệt đối', input: '2\nZero 0 0 0\nOne 0 1 0', expectedOutput: '1 One 1\n2 Zero 0' },
            { label: 'Điểm tối đa 300', input: '2\nMinh 100 100 100\nHa 99 100 100', expectedOutput: '1 Minh 300\n2 Ha 299' },
            { label: 'Sắp lại hoàn toàn ngược thứ tự nhập', input: '4\nD 50 50 50\nC 60 60 60\nB 70 70 70\nA 80 80 80', expectedOutput: '1 A 240\n2 B 210\n3 C 180\n4 D 150' },
          ],
        },
      },
    ],
  },
];

export const CPP_B1_TRACE_SAMPLES: Record<string, TraceLessonSample> = {
  'cpp-b1-02-overflow-long-long': {
    id: 'cpp-b1-02-overflow-long-long',
    practiceProblemId: 'cpp-b1-p01',
    title: 'Trace bẫy tràn int khi nhân với 1LL',
    codeLines: [
      'int a = 100000, b = 100000;',
      'long long bad = a * b; // tràn int 32-bit!',
      'long long good = 1LL * a * b;',
    ],
    steps: [
      {
        lineNumber: 1,
        variables: { a: '100000', b: '100000' },
        explanation: 'Hai biến int 32-bit đều nằm dưới ngưỡng 2 tỷ.',
      },
      {
        lineNumber: 2,
        variables: { bad: '1410065408 (overflow)' },
        explanation: 'Tích 10^10 tính trong int32 trước nên bị tràn thành số rác!',
        questionPrompt: 'Làm sao sửa đúng phép nhân 10^5 * 10^5 trong C++?',
        options: ['Dùng 1LL * a * b', 'Ép sau khi nhân (long long)(a * b)', 'Đổi biến bad sang float'],
        correctOptionIndex: 0,
      },
      {
        lineNumber: 3,
        variables: { good: '10000000000' },
        explanation: '`1LL * a` ép biểu thức thành long long 64-bit trước khi nhân với `b`.',
      },
    ],
  },
  'cpp-b1-01-big-o-practical': {
    id: 'cpp-b1-01-big-o-practical',
    practiceProblemId: 'cpp-b1-p13',
    title: 'Trace Hai con trỏ O(N) đếm cặp a[l] + a[r] <= K',
    codeLines: [
      'int l = 0, r = n - 1; long long cnt = 0;',
      'while (l < r) {',
      '  if (a[l] + a[r] <= K) { cnt += (r - l); ++l; }',
      '  else --r;',
      '}',
    ],
    steps: [
      {
        lineNumber: 1,
        variables: { l: '0', r: '3', cnt: '0', a: '[1, 2, 4, 7]', K: '6' },
        explanation: 'Đặt 2 con trỏ ở hai đầu mảng đã sắp xếp tăng dần.',
      },
      {
        lineNumber: 3,
        variables: { l: '1', r: '3', cnt: '0' },
        explanation: 'a[0]+a[3] = 1+7 = 8 > 6 -> sang nhánh else giảm r xuống 2.',
      },
      {
        lineNumber: 3,
        variables: { l: '0', r: '2', cnt: '2' },
        explanation: 'a[0]+a[2] = 1+4 = 5 <= 6 -> tất cả (0,1), (0,2) đều thỏa -> cộng (2-0)=2 và tăng l.',
        questionPrompt: 'Vì sao khi a[l] + a[r] <= K ta cộng được ngay (r - l) cặp mà không cần lặp?',
        options: ['Vì mọi phần tử giữa l và r đều <= a[r]', 'Vì K chia hết cho r', 'Vì l tăng luôn gấp đôi r'],
        correctOptionIndex: 0,
      },
    ],
  },
  'cpp-b1-03-getline-eof-whitespace': {
    id: 'cpp-b1-03-getline-eof-whitespace',
    practiceProblemId: 'cpp-b1-p05',
    title: 'Trace dọn \\n trong buffer trước getline()',
    codeLines: [
      'int n; cin >> n;',
      'string line;',
      'getline(cin >> ws, line);',
    ],
    steps: [
      {
        lineNumber: 1,
        variables: { n: '2', buffer: '"\\n  nguyen van a  "' },
        explanation: '`cin >> n` đọc xong số 2 và dừng lại ngay trước ký tự \\n.',
      },
      {
        lineNumber: 3,
        variables: { line: '"nguyen van a  "' },
        explanation: '`cin >> ws` nuốt hết \\n và dấu cách đầu dòng trước khi `getline` đọc tên.',
        questionPrompt: 'Nếu quên `>> ws` sau `cin >> n`, lần `getline` đầu tiên đọc được gì?',
        options: ['Chuỗi rỗng ""', 'Số n ở dòng 1', 'Lỗi biên dịch'],
        correctOptionIndex: 0,
      },
    ],
  },
  'cpp-b1-04-struct-basics': {
    id: 'cpp-b1-04-struct-basics',
    practiceProblemId: 'cpp-b1-p09',
    title: 'Trace Struct Point & Comparator khoảng cách bình phương',
    codeLines: [
      'long long da = a.x * a.x + a.y * a.y;',
      'long long db = b.x * b.x + b.y * b.y;',
      'if (da != db) return da < db;',
      'return a.x < b.x;',
    ],
    steps: [
      {
        lineNumber: 1,
        variables: { a: '(3, 4)', b: '(0, 5)', da: '25', db: '25' },
        explanation: 'Hai điểm (3, 4) và (0, 5) cùng cách gốc khoảng căn(25) = 5.',
      },
      {
        lineNumber: 4,
        variables: { 'b trước a?': 'true (0 < 3)' },
        explanation: 'Vì da == db = 25, nhảy xuống tiêu chí 2 so sánh hoành độ: 0 < 3 nên (0,5) xếp trước.',
      },
    ],
  },
};

// ======================= 15 NEW ARENA CODE PROBLEMS (cpp-b1-p01 .. p15, 8 TESTS EACH) =======================
export const CPP_B1_ARENA_PROBLEMS: CppArenaProblem[] = [
  {
    id: 'cpp-b1-p01',
    order: 56,
    title: 'Tích cặp số lớn nhất (Tránh tràn int 64-bit)',
    topic: 'basics',
    difficulty: 'easy',
    statement:
      'Cho 3 số nguyên $a, b, c$ ($|a|, |b|, |c| \\le 10^9$). Hãy tìm giá trị lớn nhất trong 3 tích: $a \\cdot b$, $b \\cdot c$, và $c \\cdot a$.\n\nLưu ý hai số âm nhân nhau ra số dương rất lớn tới $10^{18}$ — bắt buộc dùng `long long`!',
    inputFormat: 'Một dòng gồm 3 số nguyên $a, b, c$.',
    outputFormat: 'Một số nguyên là tích lớn nhất tìm được.',
    constraints: '$-10^9 \\le a, b, c \\le 10^9$.',
    starterCode: `#include <iostream>
#include <algorithm>
using namespace std;

int main() {
    long long a, b, c;
    if (!(cin >> a >> b >> c)) return 0;
    // TODO: Tính max(a*b, b*c, c*a)
    return 0;
}
`,
    sampleInput: '2 3 4',
    sampleOutput: '12',
    testCases: [
      { label: 'Mẫu cơ bản', input: '2 3 4', expectedOutput: '12' },
      { label: 'Hai số âm nhỏ tạo tích lớn', input: '-5 -4 3', expectedOutput: '20' },
      { label: 'Tràn int 10^6 * 10^6', input: '1000000 1000000 2', expectedOutput: '1000000000000' },
      { label: 'Cực biên âm -10^9 * -10^9', input: '-1000000000 -1000000000 1', expectedOutput: '1000000000000000000' },
      { label: 'Có số 0 làm tích max = 0', input: '0 -10 5', expectedOutput: '0' },
      { label: 'Toàn bộ âm', input: '-1 -2 -3', expectedOutput: '6' },
      { label: 'Một số dương, hai số lớn trái dấu', input: '-1000000 1000000 5', expectedOutput: '5000000' },
      { label: 'Tất cả bằng 0', input: '0 0 0', expectedOutput: '0' },
    ],
    hints: [
      'Khai báo `long long a, b, c;` ngay từ đầu để mọi phép nhân tự động chạy ở 64-bit.',
      'Dùng `max({a * b, b * c, c * a})` trong `<algorithm>`.',
      'Không quên trường hợp có 2 số âm nhân nhau lớn hơn cả số dương.',
    ],
    solutionCode: `#include <iostream>
#include <algorithm>
using namespace std;

int main() {
    long long a, b, c;
    if (!(cin >> a >> b >> c)) return 0;
    cout << max({a * b, b * c, c * a});
    return 0;
}
`,
    complexity: 'Thời gian $O(1)$, Bộ nhớ $O(1)$',
  },
  {
    id: 'cpp-b1-p02',
    order: 57,
    title: 'Chia xe chở hàng (Làm tròn lên chính xác 10^12)',
    topic: 'basics',
    difficulty: 'easy',
    statement:
      'Cần vận chuyển $A$ kiện hàng, mỗi xe tải chở tối đa $B$ kiện ($1 \\le A, B \\le 10^{12}$). Hỏi cần ít nhất bao nhiêu chuyến xe?\n\nTuyệt đối không dùng `double` vì dễ sai số làm tròn khi $A$ lên tới $10^{12}$.',
    inputFormat: 'Một dòng chứa hai số nguyên dương $A, B$.',
    outputFormat: 'Số nguyên duy nhất là $\\lceil A / B \\rceil$.',
    constraints: '$1 \\le A, B \\le 10^{12}$.',
    starterCode: `#include <iostream>
using namespace std;

int main() {
    long long a, b;
    if (!(cin >> a >> b)) return 0;
    // TODO: In kết quả làm tròn lên bằng số nguyên
    return 0;
}
`,
    sampleInput: '10 3',
    sampleOutput: '4',
    testCases: [
      { label: 'Mẫu 10 chia 3 dư 1 -> 4', input: '10 3', expectedOutput: '4' },
      { label: 'Chia hết 9 / 3 -> 3', input: '9 3', expectedOutput: '3' },
      { label: 'A < B', input: '1 1000000000', expectedOutput: '1' },
      { label: 'Số lớn 10^12 chia 3', input: '1000000000000 3', expectedOutput: '333333333334' },
      { label: 'A bằng B', input: '7 7', expectedOutput: '1' },
      { label: 'Dư đúng 1 kiện hàng', input: '1000000001 1000000000', expectedOutput: '2' },
      { label: 'Ví dụ lẻ 25 / 4', input: '25 4', expectedOutput: '7' },
      { label: 'Ví dụ chẵn 18 / 6', input: '18 6', expectedOutput: '3' },
    ],
    hints: [
      'Công thức số nguyên chuẩn: `(a + b - 1) / b`.',
      'Kiểm tra lại khi `a = 10^12, b = 10^12`: `a + b - 1 = 2 * 10^12 - 1` vẫn cực an toàn trong `long long` ($9 \\times 10^{18}$).',
      'Hoặc dùng `(a % b == 0) ? (a / b) : (a / b + 1)`.',
    ],
    solutionCode: `#include <iostream>
using namespace std;

int main() {
    long long a, b;
    if (!(cin >> a >> b)) return 0;
    cout << (a + b - 1) / b;
    return 0;
}
`,
    complexity: 'Thời gian $O(1)$, Bộ nhớ $O(1)$',
  },
  {
    id: 'cpp-b1-p03',
    order: 58,
    title: 'Tổng 1 đến N siêu tốc O(1) (Chống TLE)',
    topic: 'loops-func',
    difficulty: 'easy',
    statement:
      'Cho số nguyên dương $N$ ($1 \\le N \\le 10^9$). Hãy tính tổng $S = 1 + 2 + \\dots + N$.\n\nNếu dùng vòng lặp `for` từ 1 đến $N$, bài nộp sẽ bị TLE khi $N = 10^9$!',
    inputFormat: 'Một số nguyên dương $N$.',
    outputFormat: 'Tổng $S$.',
    constraints: '$1 \\le N \\le 10^9$.',
    starterCode: `#include <iostream>
using namespace std;

int main() {
    long long n;
    if (!(cin >> n)) return 0;
    // TODO: Tính tổng 1..N trong O(1)
    return 0;
}
`,
    sampleInput: '5',
    sampleOutput: '15',
    testCases: [
      { label: 'Mẫu N=5', input: '5', expectedOutput: '15' },
      { label: 'Biên nhỏ N=1', input: '1', expectedOutput: '1' },
      { label: 'N=10', input: '10', expectedOutput: '55' },
      { label: 'N=100 (Gauss)', input: '100', expectedOutput: '5050' },
      { label: 'N=10^6', input: '1000000', expectedOutput: '500000500000' },
      { label: 'Cực biên N=10^9', input: '1000000000', expectedOutput: '500000000500000000' },
      { label: 'N chẵn nhỏ N=2', input: '2', expectedOutput: '3' },
      { label: 'N lẻ lớn 999999', input: '999999', expectedOutput: '499999500000' },
    ],
    hints: [
      'Công thức Gauss: $S = \\frac{N(N+1)}{2}$.',
      'Chia đôi số chẵn trong hai thừa số `N` và `N + 1` trước khi nhân để tránh tràn số khi $N$ lớn.',
      'Dùng kiểu `long long`.',
    ],
    solutionCode: `#include <iostream>
using namespace std;

int main() {
    long long n;
    if (!(cin >> n)) return 0;
    long long ans = (n % 2 == 0) ? (n / 2) * (n + 1) : ((n + 1) / 2) * n;
    cout << ans;
    return 0;
}
`,
    complexity: 'Thời gian $O(1)$, Bộ nhớ $O(1)$',
  },
  {
    id: 'cpp-b1-p04',
    order: 59,
    title: 'Thống kê luồng dữ liệu EOF (Min, Max, Sum)',
    topic: 'loops-func',
    difficulty: 'easy',
    statement:
      'Cho một luồng số nguyên không cho biết trước số lượng phần tử (đọc cho tới hết file - EOF, đảm bảo có ít nhất 1 số).\n\nHãy tìm giá trị nhỏ nhất, giá trị lớn nhất và tổng tất cả các số trong luồng.',
    inputFormat: 'Một hoặc nhiều dòng chứa các số nguyên cách nhau bởi khoảng trắng hoặc xuống dòng.',
    outputFormat: 'Một dòng gồm 3 số cách nhau bởi dấu cách: `min max sum`.',
    constraints: 'Số phần tử $1 \\le M \\le 10^5$, mỗi số $|x| \\le 10^9$.',
    starterCode: `#include <iostream>
#include <algorithm>
using namespace std;

int main() {
    long long x;
    if (!(cin >> x)) return 0;
    long long mn = x, mx = x, sum = x;
    // TODO: Đọc tiếp while (cin >> x) tới EOF
    return 0;
}
`,
    sampleInput: '3 -1 7 2',
    sampleOutput: '-1 7 11',
    testCases: [
      { label: 'Mẫu 4 số', input: '3 -1 7 2', expectedOutput: '-1 7 11' },
      { label: 'Đúng 1 phần tử', input: '42', expectedOutput: '42 42 42' },
      { label: 'Toàn số âm', input: '-5 -10 -2', expectedOutput: '-10 -2 -17' },
      { label: 'Tổng vượt ngưỡng int', input: '1000000000 1000000000', expectedOutput: '1000000000 1000000000 2000000000' },
      { label: 'Toàn số 0', input: '0 0 0', expectedOutput: '0 0 0' },
      { label: 'Nhiều dòng khác nhau', input: '5\n-5', expectedOutput: '-5 5 0' },
      { label: 'Dãy tăng 1..5', input: '1 2 3 4 5', expectedOutput: '1 5 15' },
      { label: 'Hai biên âm dương lớn', input: '-1000000000 1000000000', expectedOutput: '-1000000000 1000000000 0' },
    ],
    hints: [
      'Đọc phần tử đầu tiên trước để làm giá trị khởi tạo cho `mn`, `mx`, `sum` (tránh bẫy khởi tạo `mx = 0` khi cả dãy toàn số âm!).',
      'Vòng lặp chuẩn EOF: `while (cin >> x)`.',
      'Cập nhật `sum` bằng `long long`.',
    ],
    solutionCode: `#include <iostream>
#include <algorithm>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    long long x;
    if (!(cin >> x)) return 0;
    long long mn = x, mx = x, sum = x;
    while (cin >> x) {
        mn = min(mn, x);
        mx = max(mx, x);
        sum += x;
    }
    cout << mn << " " << mx << " " << sum;
    return 0;
}
`,
    complexity: 'Thời gian $O(M)$, Bộ nhớ $O(1)$',
  },
  {
    id: 'cpp-b1-p05',
    order: 60,
    title: 'Chuẩn hóa Họ Tên qua getline (Bẫy cin >> N)',
    topic: 'strings-advanced',
    difficulty: 'easy',
    statement:
      'Cho số nguyên dương $N$ và $N$ dòng tiếp theo, mỗi dòng là một họ tên viết lộn xộn hoa/thường và dư khoảng trắng đầu/cuối/giữa.\n\nHãy chuẩn hóa từng họ tên: giữa các từ chỉ có đúng 1 dấu cách, chữ cái đầu mỗi từ viết hoa, các chữ còn lại viết thường.',
    inputFormat: 'Dòng 1: số $N$. Tiếp theo là $N$ dòng họ tên.',
    outputFormat: 'Gồm $N$ dòng họ tên đã chuẩn hóa.',
    constraints: '$1 \\le N \\le 100$, mỗi dòng dài tối đa 200 ký tự.',
    starterCode: `#include <iostream>
#include <sstream>
#include <string>
#include <cctype>
using namespace std;

int main() {
    int n;
    if (!(cin >> n)) return 0;
    // TODO: Đọc từng dòng bằng getline(cin >> ws, line) rồi chuẩn hóa qua stringstream
    return 0;
}
`,
    sampleInput: '2\n  nGUYEN   van  a  \n  tRAN  thi   BINH',
    sampleOutput: 'Nguyen Van A\nTran Thi Binh',
    testCases: [
      { label: 'Mẫu 2 tên lộn xộn', input: '2\n  nGUYEN   van  a  \n  tRAN  thi   BINH', expectedOutput: 'Nguyen Van A\nTran Thi Binh' },
      { label: '1 từ đơn viết hoa hết', input: '1\n  HUNG  ', expectedOutput: 'Hung' },
      { label: 'Đã chuẩn sẵn', input: '1\nLe Minh Khoa', expectedOutput: 'Le Minh Khoa' },
      { label: 'Dư nhiều dấu cách giữa', input: '1\na     b     c', expectedOutput: 'A B C' },
      { label: 'Ký tự thường toàn bộ', input: '2\npham hoai nam\ndao thu ha', expectedOutput: 'Pham Hoai Nam\nDao Thu Ha' },
      { label: '3 dòng xen kẽ', input: '3\n  vo  duc\nAN\n  bui   NGOC  anh ', expectedOutput: 'Vo Duc\nAn\nBui Ngoc Anh' },
      { label: 'Tên 4 âm tiết', input: '1\n  nguyen   HOANG  minh   TUAN ', expectedOutput: 'Nguyen Hoang Minh Tuan' },
      { label: '1 chữ cái', input: '1\n  z ', expectedOutput: 'Z' },
    ],
    hints: [
      'Dùng `getline(cin >> ws, line)` ở đầu mỗi lần lặp để không bao giờ bị trôi xuống dòng `\\n` sau `cin >> n`.',
      'Đưa `line` vào `istringstream iss(line)` rồi dùng `while (iss >> word)` để tách sạch mọi khoảng trắng.',
      'Ép `unsigned char` trước khi gọi `toupper` / `tolower`.',
    ],
    solutionCode: `#include <iostream>
#include <sstream>
#include <string>
#include <cctype>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    if (!(cin >> n)) return 0;
    for (int i = 0; i < n; ++i) {
        string line;
        if (!getline(cin >> ws, line)) break;
        istringstream iss(line);
        string word;
        bool first = true;
        while (iss >> word) {
            for (char& c : word) {
                c = static_cast<char>(tolower(static_cast<unsigned char>(c)));
            }
            word[0] = static_cast<char>(toupper(static_cast<unsigned char>(word[0])));
            if (!first) cout << " ";
            cout << word;
            first = false;
        }
        if (i + 1 < n) cout << "\\n";
    }
    return 0;
}
`,
    complexity: 'Thời gian $O(\\sum |S|)$, Bộ nhớ $O(\\max |S|)$',
  },
  {
    id: 'cpp-b1-p06',
    order: 61,
    title: 'Đếm từ & Tìm từ dài nhất trên 1 dòng',
    topic: 'strings-advanced',
    difficulty: 'easy',
    statement:
      'Cho một dòng văn bản $S$ gồm các từ (các chuỗi ký tự liên tiếp không chứa dấu cách) ngăn cách bởi một hoặc nhiều khoảng trắng.\n\nHãy đếm tổng số từ và tìm từ có độ dài lớn nhất (nếu nhiều từ dài bằng nhau, chọn từ xuất hiện ĐẦU TIÊN). Nếu dòng toàn khoảng trắng hoặc rỗng, in `0 -`.',
    inputFormat: 'Một dòng duy nhất chứa chuỗi $S$.',
    outputFormat: 'Một dòng gồm `so_tu tu_dai_nhat`.',
    constraints: 'Độ dài $|S| \\le 10^4$.',
    starterCode: `#include <iostream>
#include <sstream>
#include <string>
using namespace std;

int main() {
    string s;
    if (!getline(cin, s)) { cout << "0 -\\n"; return 0; }
    // TODO: Tách từ bằng istringstream, đếm & tìm từ dài nhất
    return 0;
}
`,
    sampleInput: 'hoc lap trinh cpp tai scholaros',
    sampleOutput: '6 scholaros',
    testCases: [
      { label: 'Mẫu câu 6 từ', input: 'hoc lap trinh cpp tai scholaros', expectedOutput: '6 scholaros' },
      { label: 'Hòa độ dài -> lấy từ đầu tiên', input: 'cat dog fox', expectedOutput: '3 cat' },
      { label: 'Chỉ toàn dấu cách', input: '     ', expectedOutput: '0 -' },
      { label: 'Một từ duy nhất', input: '  algorithm  ', expectedOutput: '1 algorithm' },
      { label: 'Nhiều khoảng trắng xen kẽ', input: 'toeic   reading   part5   practice', expectedOutput: '4 practice' },
      { label: 'Từ ngắn 1 ký tự xen từ dài', input: 'a bb ccc dd e', expectedOutput: '5 ccc' },
      { label: 'Có chữ số lẫn ký tự', input: 'v3 b1 cpp17', expectedOutput: '3 cpp17' },
      { label: 'Từ dài ở đầu câu', input: 'programming is fun', expectedOutput: '3 programming' },
    ],
    hints: [
      'Dùng `istringstream iss(s);` để không phải xử lý dấu cách thủ công.',
      'Chỉ cập nhật `best = word` khi `word.size() > best.size()` (dùng `>` nghiêm ngặt để giữ lại từ đầu tiên khi hòa độ dài!).',
      'Nếu `count == 0` in `0 -`.',
    ],
    solutionCode: `#include <iostream>
#include <sstream>
#include <string>
using namespace std;

int main() {
    string s;
    if (!getline(cin, s)) {
        cout << "0 -";
        return 0;
    }
    istringstream iss(s);
    string word, best;
    int cnt = 0;
    while (iss >> word) {
        ++cnt;
        if (word.size() > best.size()) best = word;
    }
    if (cnt == 0) cout << "0 -";
    else cout << cnt << " " << best;
    return 0;
}
`,
    complexity: 'Thời gian $O(|S|)$, Bộ nhớ $O(|S|)$',
  },
  {
    id: 'cpp-b1-p07',
    order: 62,
    title: 'Mảng cộng dồn Prefix Sum (Q truy vấn đoạn [L, R])',
    topic: 'array-prefix',
    difficulty: 'medium',
    statement:
      'Cho mảng $A$ gồm $N$ số nguyên ($1$-indexed) và $Q$ truy vấn. Mỗi truy vấn gồm cặp $(L, R)$ ($1 \\le L \\le R \\le N$).\n\nHãy in ra tổng $A_L + A_{L+1} + \\dots + A_R$ cho từng truy vấn trong $O(N + Q)$.',
    inputFormat:
      'Dòng 1: hai số $N, Q$. Dòng 2: $N$ số nguyên $A_1 \\dots A_N$. $Q$ dòng tiếp theo mỗi dòng gồm `L R`.',
    outputFormat: 'Gồm $Q$ dòng là kết quả từng truy vấn.',
    constraints: '$1 \\le N, Q \\le 10^5$, $|A_i| \\le 10^9$.',
    starterCode: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, q;
    if (!(cin >> n >> q)) return 0;
    // TODO: Xây mảng pref[0..n] kiểu long long rồi trả lời mỗi truy vấn trong O(1)
    return 0;
}
`,
    sampleInput: '5 3\n2 -1 4 0 5\n1 3\n2 5\n4 4',
    sampleOutput: '5\n8\n0',
    testCases: [
      { label: 'Mẫu 3 truy vấn', input: '5 3\n2 -1 4 0 5\n1 3\n2 5\n4 4', expectedOutput: '5\n8\n0' },
      { label: '1 phần tử 1 truy vấn', input: '1 1\n-7\n1 1', expectedOutput: '-7' },
      { label: 'Tổng vượt int 32-bit', input: '3 2\n1000000000 1000000000 1000000000\n1 3\n2 3', expectedOutput: '3000000000\n2000000000' },
      { label: 'Toàn số âm', input: '4 2\n-3 -2 -5 -1\n1 4\n2 3', expectedOutput: '-11\n-7' },
      { label: 'Biên đầu và cuối', input: '4 2\n10 20 30 40\n1 1\n4 4', expectedOutput: '10\n40' },
      { label: 'Tổng triệt tiêu bằng 0', input: '4 1\n5 -5 10 -10\n1 4', expectedOutput: '0' },
      { label: 'Truy vấn lặp giống nhau', input: '3 2\n1 2 3\n1 2\n1 2', expectedOutput: '3\n3' },
      { label: 'Mảng toàn 0', input: '3 2\n0 0 0\n1 3\n2 2', expectedOutput: '0\n0' },
    ],
    hints: [
      'Khởi tạo `vector<long long> pref(n + 1, 0);` với `pref[i] = pref[i - 1] + x`.',
      'Tổng đoạn `[L, R]` chính bằng `pref[R] - pref[L - 1]`.',
      'Dùng `ios::sync_with_stdio(false); cin.tie(nullptr);` để tăng tốc đọc ghi.',
    ],
    solutionCode: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, q;
    if (!(cin >> n >> q)) return 0;
    vector<long long> pref(n + 1, 0);
    for (int i = 1; i <= n; ++i) {
        long long x;
        cin >> x;
        pref[i] = pref[i - 1] + x;
    }
    while (q--) {
        int l, r;
        cin >> l >> r;
        cout << pref[r] - pref[l - 1];
        if (q) cout << "\\n";
    }
    return 0;
}
`,
    complexity: 'Thời gian $O(N + Q)$, Bộ nhớ $O(N)$',
  },
  {
    id: 'cpp-b1-p08',
    order: 63,
    title: 'Lọc phần tử đạt chuẩn (>= K) không thừa khoảng trắng',
    topic: 'array-prefix',
    difficulty: 'easy',
    statement:
      'Cho mảng $N$ số nguyên và ngưỡng chuẩn $K$. Hãy giữ nguyên thứ tự ban đầu và in ra tất cả các phần tử có giá trị $\\ge K$, cách nhau bởi đúng 1 khoảng trắng (không thừa dấu cách ở cuối dòng).\n\nNếu không có phần tử nào đạt chuẩn, in `EMPTY`.',
    inputFormat: 'Dòng 1: hai số nguyên $N, K$. Dòng 2: $N$ số nguyên.',
    outputFormat: 'Một dòng các phần tử thỏa mãn hoặc `EMPTY`.',
    constraints: '$1 \\le N \\le 10^5$, $|A_i|, |K| \\le 10^9$.',
    starterCode: `#include <iostream>
using namespace std;

int main() {
    int n;
    long long k;
    if (!(cin >> n >> k)) return 0;
    // TODO: Lọc >= k và in không dư khoảng trắng cuối dòng
    return 0;
}
`,
    sampleInput: '5 10\n4 10 25 9 12',
    sampleOutput: '10 25 12',
    testCases: [
      { label: 'Mẫu chuẩn 3 số', input: '5 10\n4 10 25 9 12', expectedOutput: '10 25 12' },
      { label: 'Không có phần tử nào đạt -> EMPTY', input: '3 100\n10 50 99', expectedOutput: 'EMPTY' },
      { label: 'Ngưỡng âm', input: '4 -3\n-5 -3 0 -10', expectedOutput: '-3 0' },
      { label: 'Đúng 1 phần tử đạt', input: '3 5\n1 5 2', expectedOutput: '5' },
      { label: 'Tất cả cùng đạt', input: '3 0\n0 1 2', expectedOutput: '0 1 2' },
      { label: 'Ngưỡng rất lớn 10^9', input: '3 1000000000\n999999999 1000000000 -1000000000', expectedOutput: '1000000000' },
      { label: 'N=1 không đạt', input: '1 1\n0', expectedOutput: 'EMPTY' },
      { label: 'N=1 vừa bằng K', input: '1 -10\n-10', expectedOutput: '-10' },
    ],
    hints: [
      'Dùng biến cờ `bool first = true;`: nếu `first` đang `true` thì chỉ in số rồi set `first = false`, ngược lại in `" "` trước rồi mới in số.',
      'Kết thúc vòng lặp nếu `first` vẫn là `true` thì in `EMPTY`.',
      'Thậm chí không cần lưu mảng `vector` (tốn $O(1)$ bộ nhớ).',
    ],
    solutionCode: `#include <iostream>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    long long k;
    if (!(cin >> n >> k)) return 0;
    bool first = true;
    for (int i = 0; i < n; ++i) {
        long long x;
        cin >> x;
        if (x >= k) {
            if (!first) cout << " ";
            cout << x;
            first = false;
        }
    }
    if (first) cout << "EMPTY";
    return 0;
}
`,
    complexity: 'Thời gian $O(N)$, Bộ nhớ $O(1)$',
  },
  {
    id: 'cpp-b1-p09',
    order: 64,
    title: 'Struct Điểm 2D — Sắp xếp gần gốc tọa độ (0, 0)',
    topic: 'struct-stl',
    difficulty: 'medium',
    statement:
      'Cho $N$ điểm nguyên trên mặt phẳng Oxy: $(x_i, y_i)$ ($|x_i|, |y_i| \\le 10^6$). Hãy sắp xếp các điểm theo thứ tự:\n1. Khoảng cách tới gốc tọa độ $(0, 0)$ tăng dần.\n2. Nếu hai điểm cách đều gốc $(0, 0)$ -> điểm có $x$ nhỏ hơn đứng trước.\n3. Nếu $x$ vẫn bằng nhau -> điểm có $y$ nhỏ hơn đứng trước.',
    inputFormat: 'Dòng 1: số $N$. $N$ dòng tiếp theo mỗi dòng 2 số $x, y$.',
    outputFormat: 'Gồm $N$ dòng tọa độ `x y` sau khi sắp xếp.',
    constraints: '$1 \\le N \\le 10^4$, $|x_i|, |y_i| \\le 10^6$.',
    starterCode: `#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

struct Point {
    long long x, y;
};

int main() {
    int n;
    if (!(cin >> n)) return 0;
    // TODO: Đọc điểm, sort theo bình phương khoảng cách (long long) -> x -> y
    return 0;
}
`,
    sampleInput: '4\n3 4\n0 5\n1 1\n0 -2',
    sampleOutput: '1 1\n0 -2\n0 5\n3 4',
    testCases: [
      { label: 'Mẫu (1,1)->(0,-2)->(0,5)->(3,4)', input: '4\n3 4\n0 5\n1 1\n0 -2', expectedOutput: '1 1\n0 -2\n0 5\n3 4' },
      { label: 'Gốc (0,0) luôn đầu tiên', input: '3\n1 0\n0 0\n0 -1', expectedOutput: '0 0\n0 -1\n1 0' },
      { label: 'Hòa khoảng cách lẫn hoành độ (x giống nhau)', input: '2\n2 3\n2 -3', expectedOutput: '2 -3\n2 3' },
      { label: 'Tọa độ lớn 10^6 tránh tràn int', input: '2\n1000000 0\n700000 700000', expectedOutput: '700000 700000\n1000000 0' },
      { label: '1 điểm duy nhất', input: '1\n-4 5', expectedOutput: '-4 5' },
      { label: 'Điểm trùng tọa độ nhau', input: '3\n1 2\n1 2\n0 1', expectedOutput: '0 1\n1 2\n1 2' },
      { label: '4 điểm đối xứng bán kính 1', input: '4\n1 0\n0 1\n-1 0\n0 -1', expectedOutput: '-1 0\n0 -1\n0 1\n1 0' },
      { label: '3 điểm cùng trục Y', input: '3\n0 10\n0 -2\n0 -10', expectedOutput: '0 -2\n0 -10\n0 10' },
    ],
    hints: [
      'Dùng bình phương khoảng cách `d2 = x * x + y * y` kiểu `long long` để không bao giờ bị sai số `sqrt`.',
      'With `10^6`: $10^6 \\cdot 10^6 + 10^6 \\cdot 10^6 = 2 \\cdot 10^{12}$, vừa khít an toàn trong `long long`!',
      'Viết đúng 3 tầng so sánh `d2`, `x`, `y`.',
    ],
    solutionCode: `#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

struct Point {
    long long x, y;
};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    if (!(cin >> n)) return 0;
    vector<Point> pts(n);
    for (int i = 0; i < n; ++i) cin >> pts[i].x >> pts[i].y;
    sort(pts.begin(), pts.end(), [](const Point& a, const Point& b) {
        long long da = a.x * a.x + a.y * a.y;
        long long db = b.x * b.x + b.y * b.y;
        if (da != db) return da < db;
        if (a.x != b.x) return a.x < b.x;
        return a.y < b.y;
    });
    for (int i = 0; i < n; ++i) {
        const auto& p = pts[i];
        if (i) cout << "\\n";
        cout << p.x << " " << p.y;
    }
    return 0;
}
`,
    complexity: 'Thời gian $O(N \\log N)$, Bộ nhớ $O(N)$',
  },
  {
    id: 'cpp-b1-p10',
    order: 65,
    title: 'Struct Đơn hàng — Top K doanh thu cao nhất',
    topic: 'struct-stl',
    difficulty: 'medium',
    statement:
      'Quản lý $N$ đơn hàng gồm mã đơn `id` (chuỗi không dấu cách), đơn giá `price` và số lượng `qty` ($1 \\le \\text{price}, \\text{qty} \\le 10^6$).\n\nTính giá trị mỗi đơn $\\text{total} = \\text{price} \\times \\text{qty}$ và in ra Top $K$ ($1 \\le K \\le N$) đơn hàng có $\\text{total}$ giảm dần; nếu hòa $\\text{total}$ thì xếp theo `id` tăng dần từ điển.',
    inputFormat: 'Dòng 1: hai số $N, K$. $N$ dòng tiếp theo mỗi dòng `id price qty`.',
    outputFormat: 'Gồm $K$ dòng, mỗi dòng `id total`.',
    constraints: '$1 \\le K \\le N \\le 10^4$, $1 \\le \\text{price}, \\text{qty} \\le 10^6$.',
    starterCode: `#include <iostream>
#include <vector>
#include <string>
#include <algorithm>
using namespace std;

struct Order {
    string id;
    long long total;
};

int main() {
    int n, k;
    if (!(cin >> n >> k)) return 0;
    // TODO: Đọc đơn hàng, tính 1LL * price * qty, sort rồi in K dòng đầu
    return 0;
}
`,
    sampleInput: '4 2\nORD01 500 3\nORD02 1000 2\nORD03 400 5\nORD04 100 2',
    sampleOutput: 'ORD02 2000\nORD03 2000',
    testCases: [
      { label: 'Mẫu Top 2 có hòa 2000', input: '4 2\nORD01 500 3\nORD02 1000 2\nORD03 400 5\nORD04 100 2', expectedOutput: 'ORD02 2000\nORD03 2000' },
      { label: 'Tràn int 10^6 * 10^6 = 10^12', input: '2 1\nA 1000000 1000000\nB 999999 1000000', expectedOutput: 'A 1000000000000' },
      { label: 'K = N in toàn bộ', input: '3 3\nZ 10 2\nA 10 2\nM 5 5', expectedOutput: 'M 25\nA 20\nZ 20' },
      { label: 'K = 1 phần tử duy nhất', input: '1 1\nX9 45 2', expectedOutput: 'X9 90' },
      { label: 'Tất cả total bằng nhau -> sắp theo mã', input: '3 2\nC1 10 1\nA1 2 5\nB1 5 2', expectedOutput: 'A1 10\nB1 10' },
      { label: 'Đơn giá 0 hoặc số lượng 0', input: '2 2\nFREE 0 100\nPAID 10 1', expectedOutput: 'PAID 10\nFREE 0' },
      { label: 'Thứ tự nhập ngược', input: '3 2\nD1 100 1\nD2 200 1\nD3 300 1', expectedOutput: 'D3 300\nD2 200' },
      { label: 'Mã dài ngắn khác nhau', input: '2 2\nAA 50 2\nA 50 2', expectedOutput: 'A 100\nAA 100' },
    ],
    hints: [
      'Nhớ dùng `long long price, qty;` khi tính `total = price * qty`.',
      'Comparator: `if (a.total != b.total) return a.total > b.total; return a.id < b.id;`.',
      'Vòng lặp in đúng `k` phần tử đầu tiên.',
    ],
    solutionCode: `#include <iostream>
#include <vector>
#include <string>
#include <algorithm>
using namespace std;

struct Order {
    string id;
    long long total;
};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, k;
    if (!(cin >> n >> k)) return 0;
    vector<Order> v(n);
    for (int i = 0; i < n; ++i) {
        long long price, qty;
        cin >> v[i].id >> price >> qty;
        v[i].total = price * qty;
    }
    sort(v.begin(), v.end(), [](const Order& a, const Order& b) {
        if (a.total != b.total) return a.total > b.total;
        return a.id < b.id;
    });
    for (int i = 0; i < k; ++i) {
        if (i) cout << "\\n";
        cout << v[i].id << " " << v[i].total;
    }
    return 0;
}
`,
    complexity: 'Thời gian $O(N \\log N)$, Bộ nhớ $O(N)$',
  },
  {
    id: 'cpp-b1-p11',
    order: 66,
    title: 'Đếm tần suất bằng map — Tìm số xuất hiện nhiều nhất',
    topic: 'hash-unordered',
    difficulty: 'easy',
    statement:
      'Cho mảng gồm $N$ số nguyên ($|a_i| \\le 10^9$ — không thể dùng mảng đếm thông thường `cnt[10^9]`).\n\nHãy tìm giá trị xuất hiện nhiều lần nhất và số lần xuất hiện của nó. Nếu nhiều số có cùng tần suất lớn nhất, chọn **số có giá trị nhỏ nhất**.',
    inputFormat: 'Dòng 1: số $N$. Dòng 2: $N$ số nguyên.',
    outputFormat: 'Một dòng gồm `gia_tri tan_suat`.',
    constraints: '$1 \\le N \\le 10^5$, $|a_i| \\le 10^9$.',
    starterCode: `#include <iostream>
#include <map>
using namespace std;

int main() {
    int n;
    if (!(cin >> n)) return 0;
    // TODO: Dùng map<long long, int> đếm tần suất và tìm max freq
    return 0;
}
`,
    sampleInput: '6\n5 2 5 3 2 5',
    sampleOutput: '5 3',
    testCases: [
      { label: 'Mẫu số 5 xuất hiện 3 lần', input: '6\n5 2 5 3 2 5', expectedOutput: '5 3' },
      { label: 'Hòa tần suất -> lấy số nhỏ hơn', input: '4\n10 2 10 2', expectedOutput: '2 2' },
      { label: 'Số âm lớn -10^9', input: '3\n-1000000000 5 -1000000000', expectedOutput: '-1000000000 2' },
      { label: 'Tất cả khác nhau hoàn toàn', input: '4\n9 1 7 3', expectedOutput: '1 1' },
      { label: 'Chỉ 1 phần tử', input: '1\n99', expectedOutput: '99 1' },
      { label: 'Tất cả giống nhau', input: '5\n0 0 0 0 0', expectedOutput: '0 5' },
      { label: 'Hai số âm hòa nhau', input: '4\n-5 -10 -5 -10', expectedOutput: '-10 2' },
      { label: 'Biên dương 10^9 thắng', input: '5\n1000000000 1 1000000000 2 1000000000', expectedOutput: '1000000000 3' },
    ],
    hints: [
      'Dùng `std::map<long long, int> freq;` — khóa đã tự sắp tăng dần từ bé đến lớn!',
      'Duyệt `for (const auto& [val, cnt] : freq)`: chỉ cập nhật khi `cnt > bestFreq` (nghiêm ngặt) thì mặc định giữ được `val` nhỏ nhất khi hòa!',
      'Mảng đếm `int c[a[i]]` sẽ sai khi `a[i] < 0` hoặc `10^9`, nên `map` là vũ khí chuẩn.',
    ],
    solutionCode: `#include <iostream>
#include <map>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    if (!(cin >> n)) return 0;
    map<long long, int> freq;
    for (int i = 0; i < n; ++i) {
        long long x;
        cin >> x;
        freq[x]++;
    }
    long long bestVal = 0;
    int bestFreq = -1;
    for (const auto& kv : freq) {
        if (kv.second > bestFreq) {
            bestFreq = kv.second;
            bestVal = kv.first;
        }
    }
    cout << bestVal << " " << bestFreq;
    return 0;
}
`,
    complexity: 'Thời gian $O(N \\log N)$, Bộ nhớ $O(N)$',
  },
  {
    id: 'cpp-b1-p12',
    order: 67,
    title: 'Two Sum O(N) — Tìm cặp phần tử khác vị trí có tổng bằng S',
    topic: 'hash-unordered',
    difficulty: 'medium',
    statement:
      'Cho mảng $N$ số nguyên và mục tiêu $S$. Hãy kiểm tra xem có tồn tại hai chỉ số khác nhau $i \\neq j$ sao cho $A_i + A_j = S$ hay không.\n\nYêu cầu chạy trong $O(N)$ trung bình bằng `unordered_set` (với $N = 10^5$, thuật toán $O(N^2)$ sẽ bị TLE).',
    inputFormat: 'Dòng 1: hai số nguyên $N, S$. Dòng 2: $N$ số nguyên.',
    outputFormat: 'In `YES` nếu tồn tại cặp thỏa mãn, ngược lại `NO`.',
    constraints: '$1 \\le N \\le 10^5$, $|A_i|, |S| \\le 10^9$.',
    starterCode: `#include <iostream>
#include <unordered_set>
using namespace std;

int main() {
    int n;
    long long s;
    if (!(cin >> n >> s)) return 0;
    // TODO: Dùng unordered_set<long long> kiểm tra (s - x) trước khi chèn x
    return 0;
}
`,
    sampleInput: '4 9\n2 7 11 15',
    sampleOutput: 'YES',
    testCases: [
      { label: 'Mẫu 2 + 7 = 9 -> YES', input: '4 9\n2 7 11 15', expectedOutput: 'YES' },
      { label: 'Bẫy tự cộng chính mình (4 + 4 = 8 nhưng chỉ có một số 4)', input: '3 8\n4 1 2', expectedOutput: 'NO' },
      { label: 'Có 2 số 4 khác vị trí -> YES', input: '3 8\n4 1 4', expectedOutput: 'YES' },
      { label: 'Số âm triệt tiêu dương', input: '4 0\n-5 3 8 5', expectedOutput: 'YES' },
      { label: 'Chỉ 1 phần tử -> NO', input: '1 10\n5', expectedOutput: 'NO' },
      { label: 'Không có cặp nào -> NO', input: '4 100\n1 2 3 4', expectedOutput: 'NO' },
      { label: 'Giá trị lớn 10^9 + 10^9 = 2*10^9', input: '3 2000000000\n5 1000000000 1000000000', expectedOutput: 'YES' },
      { label: 'Hai số 0 cộng nhau = 0', input: '3 0\n7 0 0', expectedOutput: 'YES' },
    ],
    hints: [
      'Với mỗi phần tử `x` vừa đọc: kiểm tra `seen.count(s - x)` TRƯỚC rồi mới `seen.insert(x)` SAU!',
      'Làm đúng thứ tự đó giúp tự động tránh bẫy ghép `x` với chính nó (`i == j`).',
      'Dùng `long long` để `s - x` không bị tràn số khi `s = -10^9, x = 10^9`.',
    ],
    solutionCode: `#include <iostream>
#include <unordered_set>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    long long s;
    if (!(cin >> n >> s)) return 0;
    unordered_set<long long> seen;
    seen.reserve(static_cast<size_t>(n) * 2);
    for (int i = 0; i < n; ++i) {
        long long x;
        cin >> x;
        if (seen.count(s - x)) {
            cout << "YES";
            return 0;
        }
        seen.insert(x);
    }
    cout << "NO";
    return 0;
}
`,
    complexity: 'Thời gian $O(N)$ trung bình, Bộ nhớ $O(N)$',
  },
  {
    id: 'cpp-b1-p13',
    order: 68,
    title: 'Hai con trỏ O(N) — Đếm số cặp có tổng <= K',
    topic: 'two-pointers-window',
    difficulty: 'medium',
    statement:
      'Cho mảng $N$ số nguyên ĐÃ SẮP XẾP TĂNG DẦN và một số $K$. Hãy đếm số cặp chỉ số $(i < j)$ sao cho $A_i + A_j \\le K$.\n\nSố cặp có thể lên tới $\\frac{N(N-1)}{2} \\approx 5 \\cdot 10^9$ (tràn `int`!) nên kết quả bắt buộc dùng `long long`.',
    inputFormat: 'Dòng 1: hai số $N, K$. Dòng 2: $N$ số nguyên tăng dần.',
    outputFormat: 'Một số nguyên là tổng số cặp thỏa mãn.',
    constraints: '$1 \\le N \\le 10^5$, $|A_i|, |K| \\le 2 \\cdot 10^9$.',
    starterCode: `#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

int main() {
    int n;
    long long k;
    if (!(cin >> n >> k)) return 0;
    // TODO: Hai con trỏ l = 0, r = n - 1 -> cộng (r - l) khi a[l] + a[r] <= k
    return 0;
}
`,
    sampleInput: '4 6\n1 2 4 7',
    sampleOutput: '3',
    testCases: [
      { label: 'Mẫu (1,2),(1,4),(2,4) = 3', input: '4 6\n1 2 4 7', expectedOutput: '3' },
      { label: 'Mọi cặp đều thỏa mãn n*(n-1)/2', input: '5 100\n1 2 3 4 5', expectedOutput: '10' },
      { label: 'Không cặp nào thỏa mãn', input: '4 3\n2 3 4 5', expectedOutput: '0' },
      { label: 'N = 1 -> 0 cặp', input: '1 10\n5', expectedOutput: '0' },
      { label: 'Có phần tử trùng nhau', input: '4 4\n2 2 2 2', expectedOutput: '6' },
      { label: 'Số âm và K âm', input: '4 -5\n-10 -4 -1 3', expectedOutput: '4' },
      { label: 'Vừa đúng bằng K', input: '3 5\n1 2 3', expectedOutput: '3' },
      { label: 'Giá trị lớn 10^9', input: '3 2000000000\n1000000000 1000000000 1000000001', expectedOutput: '1' },
    ],
    hints: [
      'Đặt `l = 0, r = n - 1`. Nếu `a[l] + a[r] <= k`, thì toàn bộ `r - l` cặp `(l, l+1), ..., (l, r)` đều `<= k`!',
      'Khi đó cộng `ans += (r - l)` và tăng `l++`; ngược lại nếu `> k` thì giảm `r--`.',
      'Nhớ `long long ans = 0` vì tối đa $\\frac{10^5 \\times 10^5}{2} = 5 \\cdot 10^9$.',
    ],
    solutionCode: `#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    long long k;
    if (!(cin >> n >> k)) return 0;
    vector<long long> a(n);
    for (int i = 0; i < n; ++i) cin >> a[i];
    int l = 0, r = n - 1;
    long long ans = 0;
    while (l < r) {
        if (a[l] + a[r] <= k) {
            ans += (r - l);
            ++l;
        } else {
            --r;
        }
    }
    cout << ans;
    return 0;
}
`,
    complexity: 'Thời gian $O(N)$, Bộ nhớ $O(N)$',
  },
  {
    id: 'cpp-b1-p14',
    order: 69,
    title: 'Cửa sổ trượt (Sliding Window) — Tổng đoạn K phần tử lớn nhất',
    topic: 'two-pointers-window',
    difficulty: 'easy',
    statement:
      'Cho mảng $N$ số nguyên ($|A_i| \\le 10^9$) và số nguyên dương $K \\le N$. Hãy tìm tổng lớn nhất của một dãy con gồm đúng $K$ phần tử ĐỨNG LIÊN TIẾP nhau.\n\nDùng cửa sổ trượt $O(N)$ (tránh 2 vòng `for` $O(N \\cdot K)$).',
    inputFormat: 'Dòng 1: hai số $N, K$. Dòng 2: $N$ số nguyên.',
    outputFormat: 'Một số nguyên là tổng lớn nhất của đoạn dài $K$.',
    constraints: '$1 \\le K \\le N \\le 10^5$, $|A_i| \\le 10^9$.',
    starterCode: `#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

int main() {
    int n, k;
    if (!(cin >> n >> k)) return 0;
    // TODO: Trượt cửa sổ cộng a[i], trừ a[i - k]
    return 0;
}
`,
    sampleInput: '6 3\n2 1 5 1 3 2',
    sampleOutput: '9',
    testCases: [
      { label: 'Mẫu [5, 1, 3] = 9', input: '6 3\n2 1 5 1 3 2', expectedOutput: '9' },
      { label: 'Toàn số âm -> max âm', input: '4 2\n-5 -2 -9 -1', expectedOutput: '-7' },
      { label: 'K = N cả mảng', input: '4 4\n10 -3 4 2', expectedOutput: '13' },
      { label: 'K = 1 lấy max toàn mảng', input: '4 1\n-10 42 7 0', expectedOutput: '42' },
      { label: 'Đoạn tốt nhất nằm ở cuối mảng', input: '5 2\n1 1 1 8 9', expectedOutput: '17' },
      { label: 'Tổng vượt int 32-bit', input: '3 2\n1000000000 1000000000 1000000000', expectedOutput: '2000000000' },
      { label: 'N = 1, K = 1', input: '1 1\n-99', expectedOutput: '-99' },
      { label: 'Xen kẽ dương âm', input: '5 3\n-5 10 -2 10 -5', expectedOutput: '18' },
    ],
    hints: [
      'Khởi tạo `best` bằng tổng của đúng `K` phần tử đầu tiên (KHÔNG khởi tạo `best = 0` kẻo sai khi cả mảng toàn số âm!).',
      'Từ `i = k` trở đi: `win += a[i] - a[i - k]; best = max(best, win);`.',
      'Kiểu `win` và `best` đều là `long long`.',
    ],
    solutionCode: `#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, k;
    if (!(cin >> n >> k)) return 0;
    vector<long long> a(n);
    for (int i = 0; i < n; ++i) cin >> a[i];
    long long win = 0;
    for (int i = 0; i < k; ++i) win += a[i];
    long long best = win;
    for (int i = k; i < n; ++i) {
        win += a[i] - a[i - k];
        best = max(best, win);
    }
    cout << best;
    return 0;
}
`,
    complexity: 'Thời gian $O(N)$, Bộ nhớ $O(N)$',
  },
  {
    id: 'cpp-b1-p15',
    order: 70,
    title: 'Struct Lịch họp (Interval Scheduling — Chọn tối đa không trùng)',
    topic: 'struct-stl',
    difficulty: 'hard',
    statement:
      'Một phòng họp nhận $N$ yêu cầu đặt lịch. Yêu cầu thứ $i$ bắt đầu lúc $s_i$ và kết thúc lúc $e_i$ ($0 \\le s_i < e_i \\le 10^9$). Hai cuộc họp $(s_a, e_a)$ và $(s_b, e_b)$ **không trùng nhau** nếu cuộc sau bắt đầu sau hoặc ngay khi cuộc trước kết thúc ($s_{\\text{sau}} \\ge e_{\\text{trước}}$).\n\nHãy tính số cuộc họp tối đa có thể phục vụ.',
    inputFormat: 'Dòng 1: số $N$. $N$ dòng tiếp theo mỗi dòng hai số $s_i, e_i$.',
    outputFormat: 'Số lượng cuộc họp tối đa có thể xếp.',
    constraints: '$1 \\le N \\le 10^5$, $0 \\le s_i < e_i \\le 10^9$.',
    starterCode: `#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

struct Meeting {
    long long s, e;
};

int main() {
    int n;
    if (!(cin >> n)) return 0;
    // TODO: Sort tăng dần theo thời điểm kết thúc e, chọn tham lam những lịch có s >= lastEnd
    return 0;
}
`,
    sampleInput: '4\n1 4\n2 3\n3 5\n4 6',
    sampleOutput: '2',
    testCases: [
      { label: 'Mẫu (2,3) & (3,5) -> 2', input: '4\n1 4\n2 3\n3 5\n4 6', expectedOutput: '2' },
      { label: 'Bẫy cuộc họp đầu dài nhất (0,10)', input: '4\n0 10\n1 2\n3 4\n5 6', expectedOutput: '3' },
      { label: 'Nối đuôi sát nút [1,2],[2,3],[3,4]', input: '3\n1 2\n2 3\n3 4', expectedOutput: '3' },
      { label: 'Tất cả giao nhau -> chỉ chọn 1', input: '3\n1 5\n2 6\n3 7', expectedOutput: '1' },
      { label: 'Chỉ 1 cuộc họp', input: '1\n5 9', expectedOutput: '1' },
      { label: 'Hòa thời điểm kết thúc e', input: '3\n1 5\n4 5\n5 8', expectedOutput: '2' },
      { label: 'Mốc lớn 10^9', input: '3\n0 100000000\n100000000 500000000\n400000000 1000000000', expectedOutput: '2' },
      { label: 'Chứa hoàn toàn nhau [1,8], [2,7], [3,4]', input: '3\n1 8\n2 7\n3 4', expectedOutput: '1' },
    ],
    hints: [
      'Chiến lược tham lam chuẩn: Sắp xếp tất cả cuộc họp theo thời gian **kết thúc $e$ tăng dần** (nếu $e$ bằng nhau, xếp $s$ tăng dần).',
      'Khởi tạo `lastEnd = -1` (vì $s_i \\ge 0$). Với mỗi cuộc họp: nếu `m.s >= lastEnd` thì chọn (`++cnt; lastEnd = m.e;`).',
      'Việc kết thúc sớm nhất luôn để lại nhiều quỹ thời gian rảnh nhất cho phần sau!',
    ],
    solutionCode: `#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

struct Meeting {
    long long s, e;
};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    if (!(cin >> n)) return 0;
    vector<Meeting> v(n);
    for (int i = 0; i < n; ++i) cin >> v[i].s >> v[i].e;
    sort(v.begin(), v.end(), [](const Meeting& a, const Meeting& b) {
        if (a.e != b.e) return a.e < b.e;
        return a.s < b.s;
    });
    long long lastEnd = -1;
    int cnt = 0;
    for (const auto& m : v) {
        if (m.s >= lastEnd) {
            ++cnt;
            lastEnd = m.e;
        }
    }
    cout << cnt;
    return 0;
}
`,
    complexity: 'Thời gian $O(N \\log N)$, Bộ nhớ $O(N)$',
  },
];

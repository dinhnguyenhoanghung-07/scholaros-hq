import type { CodeTestCase } from '../types';

export interface CppExamRubricItem {
  points: number;
  criterion: string;
}

export interface CppCuratedExamProblem {
  id: string;
  label: string;
  title: string;
  points: number;
  arrayFocusTag: string;
  difficulty: 'easy' | 'medium' | 'hard';
  statement: string;
  inputFormat: string;
  outputFormat: string;
  constraints: string;
  sampleInput: string;
  sampleOutput: string;
  starterCode: string;
  solutionCode: string;
  complexity: string;
  pitfall: string;
  hints: [string, string, string];
  rubric: CppExamRubricItem[];
  testCases: CodeTestCase[];
}

export interface CppCuratedExamSet {
  id: string;
  code: string;
  title: string;
  levelBadge: string;
  durationMinutes: number;
  totalPoints: number;
  focusSummary: string;
  rulesNote: string;
  problems: readonly CppCuratedExamProblem[];
}

export const CPP_CURATED_EXAM_SETS: readonly CppCuratedExamSet[] = [
  // =========================================================================
  // ĐỀ 1 (60p) — Mảng 1D & Hàm cơ bản
  // =========================================================================
  {
    id: 'cpp-exam-01',
    code: 'CS101-P01',
    title: 'Đề 01 · Mảng 1D & Hàm cơ bản',
    levelBadge: 'Cơ bản bám sát',
    durationMinutes: 60,
    totalPoints: 10,
    focusSummary: 'Thống kê cực trị (bẫy toàn âm), nguyên tố & chính phương, sắp xếp giữ phần tử lặp, tìm kiếm vị trí đầu tiên 1-based.',
    rulesNote: 'C++17 · stdin/stdout thuần (không in lời nhắc). Chỉ số xuất ra tính từ 1. Giá trị trong [-10⁹, 10⁹].',
    problems: [
      {
        id: 'cpp-ex01-a',
        label: 'Bài A (4,0đ)',
        title: 'Thống kê mảng: max, min, số nguyên tố & số chính phương',
        points: 4,
        arrayFocusTag: 'Mảng 1D + Hàm',
        difficulty: 'easy',
        statement:
          'Nhập `n` và mảng `n` số nguyên. Viết hàm kiểm tra số nguyên tố `isPrime(long long x)` và số chính phương `isSquare(long long x)`. Xuất trên **1 dòng** 4 số cách nhau 1 dấu cách: `max min so_nguyen_to so_chinh_phuong`. Đếm theo số lần xuất hiện (tính cả phần tử lặp); quy ước **0 là số chính phương**, số âm không nguyên tố và không chính phương.',
        inputFormat: 'Dòng 1: n (1 ≤ n ≤ 1000). Dòng 2: n số nguyên.',
        outputFormat: 'Một dòng gồm 4 số nguyên: max min demNT demCP.',
        constraints: '1 ≤ n ≤ 1000, -10⁹ ≤ a[i] ≤ 10⁹',
        sampleInput: '7\n-7 4 0 1 2 2 9',
        sampleOutput: '9 -7 2 4',
        starterCode: `#include <iostream>
#include <vector>
#include <cmath>
using namespace std;

bool isPrime(long long x) {
    // TODO: x < 2 -> false, duyệt d*d <= x
    return false;
}

bool isSquare(long long x) {
    // TODO: x < 0 -> false, quy ước 0 là số chính phương
    return false;
}

int main() {
    int n;
    if (!(cin >> n) || n <= 0) return 0;
    vector<long long> a(n);
    for (int i = 0; i < n; ++i) cin >> a[i];
    // TODO: khởi tạo mx = a[0], mn = a[0] rồi duyệt đếm
    return 0;
}`,
        solutionCode: `#include <iostream>
#include <vector>
#include <cmath>
using namespace std;

bool isPrime(long long x) {
    if (x < 2) return false;
    for (long long d = 2; d * d <= x; ++d) {
        if (x % d == 0) return false;
    }
    return true;
}

bool isSquare(long long x) {
    if (x < 0) return false;
    long long r = static_cast<long long>(llround(sqrt(static_cast<long double>(x))));
    return r * r == x;
}

int main() {
    int n;
    if (!(cin >> n) || n <= 0) return 0;
    vector<long long> a(n);
    for (int i = 0; i < n; ++i) cin >> a[i];
    long long mx = a[0], mn = a[0];
    int cntPrime = 0, cntSquare = 0;
    for (int i = 0; i < n; ++i) {
        if (a[i] > mx) mx = a[i];
        if (a[i] < mn) mn = a[i];
        if (isPrime(a[i])) ++cntPrime;
        if (isSquare(a[i])) ++cntSquare;
    }
    cout << mx << ' ' << mn << ' ' << cntPrime << ' ' << cntSquare << '\\n';
    return 0;
}`,
        complexity: 'O(n √M)',
        pitfall: 'Quên khởi tạo max/min = a[0] khi mảng toàn âm; quên tính 0 là chính phương hoặc tính nhầm 1 là số nguyên tố.',
        hints: [
          'Khởi tạo mx = a[0] và mn = a[0] sau khi đọc mảng (tuyệt đối không gán mx = 0).',
          'Trong isSquare(x), kiểm tra x < 0 trả false trước khi lấy sqrt; kiểm tra lại r * r == x bằng số nguyên.',
          'Với mẫu -7 4 0 1 2 2 9: NT là {2, 2} → 2; CP là {4, 0, 1, 9} → 4.',
        ],
        rubric: [
          { points: 1, criterion: 'Tìm đúng max và min trên mảng hỗn hợp lẫn toàn âm' },
          { points: 1, criterion: 'Hàm isPrime đúng biên (x < 2, số 2, số chính phương lẻ 49)' },
          { points: 1, criterion: 'Hàm isSquare đúng biên (x < 0, x = 0, x = 1, số lớn 10⁹)' },
          { points: 1, criterion: 'Đếm đủ phần tử lặp và xuất đúng định dạng 1 dòng' },
        ],
        testCases: [
          { label: 'Mẫu hỗn hợp', input: '7\n-7 4 0 1 2 2 9', expectedOutput: '9 -7 2 4' },
          { label: 'Toàn âm', input: '4\n-10 -3 -4 -9', expectedOutput: '-3 -10 0 0' },
          { label: 'Phần tử đơn 0', input: '1\n0', expectedOutput: '0 0 0 1' },
          { label: 'Biên 1 & 49', input: '4\n1 2 49 1000000000', expectedOutput: '1000000000 1 1 2' },
          { label: 'Lặp nhiều & CP lớn', input: '5\n999983 999983 999824400 1 4', expectedOutput: '999824400 1 2 3' },
        ],
      },
      {
        id: 'cpp-ex01-b',
        label: 'Bài B (3,0đ)',
        title: 'Sắp xếp mảng hai chiều tăng dần & giảm dần',
        points: 3,
        arrayFocusTag: 'Mảng 1D + Sắp xếp',
        difficulty: 'easy',
        statement:
          'Nhập `n` và mảng `n` số nguyên. In **2 dòng**: dòng 1 là mảng sắp xếp **tăng dần** (không giảm), dòng 2 là mảng sắp xếp **giảm dần** (không tăng). Giữ nguyên mọi phần tử lặp, các số cách nhau 1 dấu cách.',
        inputFormat: 'Dòng 1: n (1 ≤ n ≤ 1000). Dòng 2: n số nguyên.',
        outputFormat: 'Dòng 1: dãy tăng dần. Dòng 2: dãy giảm dần.',
        constraints: '1 ≤ n ≤ 1000, -10⁹ ≤ a[i] ≤ 10⁹',
        sampleInput: '4\n3 -2 1 3',
        sampleOutput: '-2 1 3 3\n3 3 1 -2',
        starterCode: `#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

int main() {
    int n;
    if (!(cin >> n) || n <= 0) return 0;
    vector<long long> a(n);
    for (int i = 0; i < n; ++i) cin >> a[i];
    // TODO: sắp tăng, in dòng 1, rồi in ngược cho dòng 2
    return 0;
}`,
        solutionCode: `#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

int main() {
    int n;
    if (!(cin >> n) || n <= 0) return 0;
    vector<long long> a(n);
    for (int i = 0; i < n; ++i) cin >> a[i];
    sort(a.begin(), a.end());
    for (int i = 0; i < n; ++i) cout << (i ? " " : "") << a[i];
    cout << '\\n';
    for (int i = n - 1; i >= 0; --i) cout << (i < n - 1 ? " " : "") << a[i];
    cout << '\\n';
    return 0;
}`,
        complexity: 'O(n log n)',
        pitfall: 'Loại bỏ phần tử trùng lặp hoặc in thừa khoảng trắng cuối dòng.',
        hints: [
          'Dùng sort(a.begin(), a.end()) hoặc 2 vòng for đổi chỗ để sắp tăng.',
          'Dòng 2 chỉ cần duyệt ngược từ i = n - 1 về 0 (chú ý biến i là int, không dùng size_t để tránh underflow!).',
          'Không dùng std::set vì sẽ làm mất phần tử trùng.',
        ],
        rubric: [
          { points: 1, criterion: 'Sắp xếp tăng dần chính xác và giữ nguyên phần tử lặp' },
          { points: 1, criterion: 'Sắp xếp giảm dần chính xác ở dòng 2' },
          { points: 1, criterion: 'Đúng biên n = 1, toàn trùng và không thừa dấu cách cuối dòng' },
        ],
        testCases: [
          { label: 'Mẫu hỗn hợp', input: '4\n3 -2 1 3', expectedOutput: '-2 1 3 3\n3 3 1 -2' },
          { label: 'Một phần tử', input: '1\n-5', expectedOutput: '-5\n-5' },
          { label: 'Toàn trùng', input: '4\n7 7 7 7', expectedOutput: '7 7 7 7\n7 7 7 7' },
          { label: 'Đã tăng sẵn', input: '5\n-9 -1 0 5 100', expectedOutput: '-9 -1 0 5 100\n100 5 0 -1 -9' },
        ],
      },
      {
        id: 'cpp-ex01-c',
        label: 'Bài C (3,0đ)',
        title: 'Tìm vị trí đầu tiên & số lần xuất hiện của x',
        points: 3,
        arrayFocusTag: 'Mảng 1D + Tìm kiếm',
        difficulty: 'easy',
        statement:
          'Nhập `n`, mảng `n` số nguyên gốc (KHÔNG sắp xếp!) và số nguyên `x`. In ra **vị trí đầu tiên** xuất hiện `x` (đánh số từ **1**) và **tổng số lần** `x` xuất hiện trong mảng, cách nhau 1 dấu cách. Nếu không có `x`, in `-1 0`.',
        inputFormat: 'Dòng 1: n (1 ≤ n ≤ 1000). Dòng 2: n số nguyên. Dòng 3: x.',
        outputFormat: 'Một dòng: vi_tri_dau so_lan (hoặc -1 0).',
        constraints: '1 ≤ n ≤ 1000, -10⁹ ≤ a[i], x ≤ 10⁹',
        sampleInput: '4\n3 7 2 7\n7',
        sampleOutput: '2 2',
        starterCode: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n;
    if (!(cin >> n) || n <= 0) return 0;
    vector<long long> a(n);
    for (int i = 0; i < n; ++i) cin >> a[i];
    long long x;
    cin >> x;
    // TODO: ghi nhận vị trí đầu tiên (1-based) đúng 1 lần và đếm số lần
    return 0;
}`,
        solutionCode: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n;
    if (!(cin >> n) || n <= 0) return 0;
    vector<long long> a(n);
    for (int i = 0; i < n; ++i) cin >> a[i];
    long long x;
    cin >> x;
    int firstPos = -1, cnt = 0;
    for (int i = 0; i < n; ++i) {
        if (a[i] == x) {
            if (firstPos == -1) firstPos = i + 1;
            ++cnt;
        }
    }
    cout << firstPos << ' ' << cnt << '\\n';
    return 0;
}`,
        complexity: 'O(n)',
        pitfall: 'Quên cộng 1 cho chỉ số 1-based, ghi đè thành vị trí cuối cùng, hoặc sắp xếp mảng trước khi tìm.',
        hints: [
          'Khởi tạo firstPos = -1 và cnt = 0.',
          'Khi a[i] == x: chỉ gán firstPos = i + 1 nếu firstPos == -1.',
          'Không bao giờ sắp xếp lại mảng trước khi tìm vị trí gốc.',
        ],
        rubric: [
          { points: 1, criterion: 'Tìm đúng vị trí đầu tiên 1-based khi x xuất hiện nhiều lần' },
          { points: 1, criterion: 'Đếm chính xác số lần xuất hiện và trả -1 0 khi vắng mặt' },
          { points: 1, criterion: 'Đúng biên x nằm ở đầu (1) hoặc cuối mảng (n)' },
        ],
        testCases: [
          { label: 'Mẫu có lặp', input: '4\n3 7 2 7\n7', expectedOutput: '2 2' },
          { label: 'Vắng mặt', input: '5\n1 2 3 4 5\n9', expectedOutput: '-1 0' },
          { label: 'Ở đầu mảng', input: '4\n-8 0 -8 1\n-8', expectedOutput: '1 2' },
          { label: 'Ở cuối mảng', input: '4\n1 2 3 1000000000\n1000000000', expectedOutput: '4 1' },
        ],
      },
    ],
  },

  // =========================================================================
  // ĐỀ 2 (60p) — Lọc, Tần suất & Kadane (Mảng 1D nâng dần)
  // =========================================================================
  {
    id: 'cpp-exam-02',
    code: 'CS101-P02',
    title: 'Đề 02 · Mảng 1D: Lọc, Tần suất & Kadane',
    levelBadge: 'Chuẩn thi thật',
    durationMinutes: 60,
    totalPoints: 10,
    focusSummary: 'Lọc/xóa/chèn phần tử giữ thứ tự, thống kê tần suất theo thứ tự xuất hiện đầu, tổng đoạn con liên tiếp lớn nhất (Kadane).',
    rulesNote: 'C++17 · stdin/stdout thuần. Chú ý kiểu long long cho tổng đoạn con vượt 32-bit.',
    problems: [
      {
        id: 'cpp-ex02-a',
        label: 'Bài A (3,0đ)',
        title: 'Lọc bỏ số âm, xóa mọi x rồi chèn đúng một x tại vị trí k',
        points: 3,
        arrayFocusTag: 'Mảng 1D + Xóa/Chèn',
        difficulty: 'medium',
        statement:
          'Nhập `n`, mảng `n` số nguyên, và cặp `x k`. Thực hiện theo đúng thứ tự: (1) lọc bỏ mọi số âm (`< 0`), (2) xóa mọi phần tử bằng `x`, (3) chèn **đúng một** giá trị `x` vào vị trí `k` (**1-based**, tính trên dãy **sau** khi lọc & xóa; nếu dãy rỗng thì `k = 1`). Giữ nguyên thứ tự tương đối các phần tử còn lại.',
        inputFormat: 'Dòng 1: n (1 ≤ n ≤ 1000). Dòng 2: n số nguyên. Dòng 3: x k (1 ≤ k ≤ m + 1, m là độ dài sau lọc & xóa).',
        outputFormat: 'Một dòng in dãy sau khi chèn.',
        constraints: '1 ≤ n ≤ 1000, -10⁹ ≤ a[i], x ≤ 10⁹',
        sampleInput: '6\n3 -1 2 3 0 5\n3 2',
        sampleOutput: '2 3 0 5',
        starterCode: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n;
    if (!(cin >> n) || n <= 0) return 0;
    vector<long long> a(n);
    for (int i = 0; i < n; ++i) cin >> a[i];
    long long x;
    int k;
    cin >> x >> k;
    // TODO: lọc a[i] >= 0 && a[i] != x sang vector mới rồi chèn x tại k - 1
    return 0;
}`,
        solutionCode: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n;
    if (!(cin >> n) || n <= 0) return 0;
    vector<long long> a(n);
    for (int i = 0; i < n; ++i) cin >> a[i];
    long long x;
    int k;
    cin >> x >> k;
    vector<long long> b;
    for (long long v : a) {
        if (v >= 0 && v != x) b.push_back(v);
    }
    int pos = k - 1;
    if (pos < 0) pos = 0;
    if (pos > static_cast<int>(b.size())) pos = static_cast<int>(b.size());
    b.insert(b.begin() + pos, x);
    for (size_t i = 0; i < b.size(); ++i) {
        cout << (i ? " " : "") << b[i];
    }
    cout << '\\n';
    return 0;
}`,
        complexity: 'O(n)',
        pitfall: 'Xóa trực tiếp trên mảng khi đang duyệt làm nhảy cóc phần tử, hoặc quên rằng x có thể âm (vẫn phải chèn x ở bước 3!).',
        hints: [
          'Tạo vector<long long> b chỉ chứa các phần tử thỏa (v >= 0 && v != x).',
          'Chèn x bằng b.insert(b.begin() + (k - 1), x) — kể cả khi b rỗng và k = 1 vẫn đúng.',
          'Nếu x < 0, bước 1 vẫn bỏ số âm của mảng gốc nhưng bước 3 vẫn chèn đúng 1 giá trị x!',
        ],
        rubric: [
          { points: 1, criterion: 'Lọc bỏ số âm và xóa sạch mọi x (giữ nguyên thứ tự)' },
          { points: 1, criterion: 'Xử lý chuẩn trường hợp rỗng sau lọc/xóa (m = 0, k = 1)' },
          { points: 1, criterion: 'Chèn đúng vị trí cuối mảng và trường hợp x âm' },
        ],
        testCases: [
          { label: 'Mẫu chèn giữa', input: '6\n3 -1 2 3 0 5\n3 2', expectedOutput: '2 3 0 5' },
          { label: 'Rỗng sau xóa', input: '3\n-5 2 2\n2 1', expectedOutput: '2' },
          { label: 'Chèn cuối, x âm', input: '4\n1 -2 0 4\n-7 4', expectedOutput: '1 0 4 -7' },
          { label: 'Chèn đầu dãy', input: '4\n5 0 8 5\n5 1', expectedOutput: '5 0 8' },
        ],
      },
      {
        id: 'cpp-ex02-b',
        label: 'Bài B (3,0đ)',
        title: 'Thống kê tần suất giữ nguyên thứ tự xuất hiện đầu tiên',
        points: 3,
        arrayFocusTag: 'Mảng 1D + Tần suất',
        difficulty: 'medium',
        statement:
          'Nhập `n` và mảng `n` số nguyên. In ra mỗi giá trị phân biệt kèm số lần xuất hiện trên 1 dòng (`gia_tri tan_suat`), theo **đúng thứ tự xuất hiện đầu tiên** trong mảng gốc (không sắp xếp tăng theo giá trị!).',
        inputFormat: 'Dòng 1: n (1 ≤ n ≤ 1000). Dòng 2: n số nguyên.',
        outputFormat: 'Nhiều dòng, mỗi dòng: gia_tri so_lan.',
        constraints: '1 ≤ n ≤ 1000, -10⁹ ≤ a[i] ≤ 10⁹',
        sampleInput: '5\n4 2 4 -1 2',
        sampleOutput: '4 2\n2 2\n-1 1',
        starterCode: `#include <iostream>
#include <vector>
#include <unordered_map>
using namespace std;

int main() {
    int n;
    if (!(cin >> n) || n <= 0) return 0;
    vector<long long> a(n);
    for (int i = 0; i < n; ++i) cin >> a[i];
    // TODO: đếm tần suất, duyệt lại a[] và đánh dấu đã in
    return 0;
}`,
        solutionCode: `#include <iostream>
#include <vector>
#include <map>
using namespace std;

int main() {
    int n;
    if (!(cin >> n) || n <= 0) return 0;
    vector<long long> a(n);
    map<long long, int> freq;
    for (int i = 0; i < n; ++i) {
        cin >> a[i];
        ++freq[a[i]];
    }
    for (long long v : a) {
        if (freq[v] > 0) {
            cout << v << ' ' << freq[v] << '\\n';
            freq[v] = 0;
        }
    }
    return 0;
}`,
        complexity: 'O(n log n)',
        pitfall: 'In thẳng vòng lặp for (auto [k, v] : map) khiến output bị sắp xếp tăng thay vì giữ thứ tự xuất hiện đầu tiên.',
        hints: [
          'Bước 1: Đếm freq[a[i]]++ bằng map (chịu được cả số âm và 10⁹).',
          'Bước 2: Duyệt lại mảng gốc a[] theo đúng thứ tự; nếu freq[v] > 0 thì in rồi gán freq[v] = 0.',
          'Không dùng mảng đánh dấu count[a[i]] trực tiếp vì a[i] có thể âm hoặc tới 10⁹!',
        ],
        rubric: [
          { points: 1, criterion: 'Đếm tần suất chính xác cho cả số âm và số lớn 10⁹' },
          { points: 1, criterion: 'Giữ nguyên thứ tự xuất hiện đầu tiên thay vì sắp theo khóa' },
          { points: 1, criterion: 'Đúng biên toàn phần tử trùng hoặc tất cả phân biệt' },
        ],
        testCases: [
          { label: 'Mẫu lặp xen kẽ', input: '5\n4 2 4 -1 2', expectedOutput: '4 2\n2 2\n-1 1' },
          { label: 'Toàn trùng', input: '4\n9 9 9 9', expectedOutput: '9 4' },
          { label: 'Tất cả khác nhau', input: '4\n10 -3 0 5', expectedOutput: '10 1\n-3 1\n0 1\n5 1' },
          { label: 'Biên cực lớn', input: '4\n-1000000000 1000000000 -1000000000 0', expectedOutput: '-1000000000 2\n1000000000 1\n0 1' },
        ],
      },
      {
        id: 'cpp-ex02-c',
        label: 'Bài C (4,0đ)',
        title: 'Tổng đoạn con liên tiếp lớn nhất (Kadane)',
        points: 4,
        arrayFocusTag: 'Mảng 1D + Kadane',
        difficulty: 'medium',
        statement:
          'Nhập `n` và mảng `n` số nguyên. Tìm **tổng lớn nhất** của một đoạn con liên tiếp **khác rỗng** (gồm ít nhất 1 phần tử). Khuyến khích dùng thuật toán Kadane `O(n)` và kiểu `long long`.',
        inputFormat: 'Dòng 1: n (1 ≤ n ≤ 1000). Dòng 2: n số nguyên.',
        outputFormat: 'Một số nguyên là tổng đoạn con lớn nhất.',
        constraints: '1 ≤ n ≤ 1000, -10⁹ ≤ a[i] ≤ 10⁹',
        sampleInput: '6\n-8 4 -1 3 -9 2',
        sampleOutput: '6',
        starterCode: `#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

int main() {
    int n;
    if (!(cin >> n) || n <= 0) return 0;
    vector<long long> a(n);
    for (int i = 0; i < n; ++i) cin >> a[i];
    // TODO: Kadane khởi tạo cur = best = a[0]
    return 0;
}`,
        solutionCode: `#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

int main() {
    int n;
    if (!(cin >> n) || n <= 0) return 0;
    vector<long long> a(n);
    for (int i = 0; i < n; ++i) cin >> a[i];
    long long cur = a[0], best = a[0];
    for (int i = 1; i < n; ++i) {
        cur = max(a[i], cur + a[i]);
        best = max(best, cur);
    }
    cout << best << '\\n';
    return 0;
}`,
        complexity: 'O(n)',
        pitfall: 'Reset cur = 0 khi âm làm trả 0 cho mảng toàn âm (sai!), hoặc dùng int gây tràn số khi cộng các số 10⁹.',
        hints: [
          'Khởi tạo cả cur và best bằng a[0] (đoạn con bắt buộc khác rỗng).',
          'Với mỗi i từ 1 đến n - 1: cur = max(a[i], cur + a[i]); best = max(best, cur);.',
          'Bắt buộc dùng kiểu long long để tránh tràn int 32-bit.',
        ],
        rubric: [
          { points: 1, criterion: 'Tìm đúng đoạn con tối ưu ở giữa mảng' },
          { points: 1, criterion: 'Xử lý đúng mảng toàn số âm (trả phần tử lớn nhất, không trả 0)' },
          { points: 1, criterion: 'Đúng biên n = 1 và mảng toàn 0' },
          { points: 1, criterion: 'Dùng long long không tràn số khi tổng vượt 2×10⁹' },
        ],
        testCases: [
          { label: 'Đoạn giữa', input: '6\n-8 4 -1 3 -9 2', expectedOutput: '6' },
          { label: 'Toàn âm', input: '4\n-5 -2 -9 -3', expectedOutput: '-2' },
          { label: 'Một phần tử âm', input: '1\n-100', expectedOutput: '-100' },
          { label: 'Toàn số 0', input: '3\n0 0 0', expectedOutput: '0' },
          { label: 'Tràn int 32-bit', input: '4\n1000000000 1000000000 1000000000 -5', expectedOutput: '3000000000' },
        ],
      },
    ],
  },

  // =========================================================================
  // ĐỀ 3 (75p) — Ma trận 2D & các trường hợp suy biến
  // =========================================================================
  {
    id: 'cpp-exam-03',
    code: 'CS101-P03',
    title: 'Đề 03 · Mảng 2D / Ma trận & Trường hợp suy biến',
    levelBadge: 'Chuẩn thi thật',
    durationMinutes: 75,
    totalPoints: 10,
    focusSummary: 'Hàng & cột tổng lớn nhất (hòa lấy chỉ số 1-based nhỏ nhất), tổng biên không cộng đúp góc/hàng đơn, tổng 2 đường chéo tâm tính 1 lần, chuyển vị.',
    rulesNote: 'C++17 · Ma trận m dòng × n cột (1 ≤ m, n ≤ 100). Chú ý ca suy biến 1×n, m×1, 1×1 và tràn long long.',
    problems: [
      {
        id: 'cpp-ex03-a',
        label: 'Bài A (3,0đ)',
        title: 'Hàng và cột có tổng lớn nhất (1-based, hòa lấy nhỏ nhất)',
        points: 3,
        arrayFocusTag: 'Mảng 2D + Hàng/Cột',
        difficulty: 'medium',
        statement:
          'Nhập ma trận `m × n`. In **2 dòng**: dòng 1 gồm chỉ số hàng (`1-based`) có tổng lớn nhất và tổng đó; dòng 2 gồm chỉ số cột (`1-based`) có tổng lớn nhất và tổng đó. Nếu hòa nhau, lấy **chỉ số nhỏ nhất**.',
        inputFormat: 'Dòng 1: m n (1 ≤ m, n ≤ 100). m dòng tiếp: n số nguyên.',
        outputFormat: 'Dòng 1: chi_so_hang tong_hang. Dòng 2: chi_so_cot tong_cot.',
        constraints: '1 ≤ m, n ≤ 100, -10⁹ ≤ a[i][j] ≤ 10⁹',
        sampleInput: '2 3\n1 2 3\n3 2 1',
        sampleOutput: '1 6\n1 4',
        starterCode: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    int m, n;
    if (!(cin >> m >> n)) return 0;
    vector<long long> rowSum(m, 0), colSum(n, 0);
    // TODO: cộng dồn vào rowSum[i] và colSum[j], tìm max dùng > chặt
    return 0;
}`,
        solutionCode: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    int m, n;
    if (!(cin >> m >> n)) return 0;
    vector<long long> rowSum(m, 0), colSum(n, 0);
    for (int i = 0; i < m; ++i) {
        for (int j = 0; j < n; ++j) {
            long long x;
            cin >> x;
            rowSum[i] += x;
            colSum[j] += x;
        }
    }
    int bestR = 0, bestC = 0;
    for (int i = 1; i < m; ++i) {
        if (rowSum[i] > rowSum[bestR]) bestR = i;
    }
    for (int j = 1; j < n; ++j) {
        if (colSum[j] > colSum[bestC]) bestC = j;
    }
    cout << (bestR + 1) << ' ' << rowSum[bestR] << '\\n';
    cout << (bestC + 1) << ' ' << colSum[bestC] << '\\n';
    return 0;
}`,
        complexity: 'O(m·n)',
        pitfall: 'Dùng >= làm chọn chỉ số lớn hơn khi hòa, hoặc khởi tạo bestSum = 0 làm sai khi toàn âm.',
        hints: [
          'Cộng trực tiếp vào hai vector<long long> rowSum(m, 0) và colSum(n, 0).',
          'Khởi tạo bestR = 0, bestC = 0 và chỉ cập nhật khi rowSum[i] > rowSum[bestR] (dấu > chặt).',
          'Nhớ cộng 1 khi in chỉ số 1-based.',
        ],
        rubric: [
          { points: 1, criterion: 'Hòa nhau lấy đúng chỉ số hàng/cột 1-based nhỏ nhất' },
          { points: 1, criterion: 'Đúng khi toàn bộ ma trận là số âm' },
          { points: 1, criterion: 'Dùng long long cho tổng hàng/cột vượt 32-bit' },
        ],
        testCases: [
          { label: 'Mẫu có hòa', input: '2 3\n1 2 3\n3 2 1', expectedOutput: '1 6\n1 4' },
          { label: 'Toàn âm', input: '2 2\n-5 -1\n-2 -8', expectedOutput: '1 -6\n1 -7' },
          { label: 'Tổng vượt 32-bit', input: '2 3\n1000000000 1000000000 1000000000\n1 2 3', expectedOutput: '1 3000000000\n3 1000000003' },
          { label: 'Ma trận 1x1', input: '1 1\n-9', expectedOutput: '1 -9\n1 -9' },
        ],
      },
      {
        id: 'cpp-ex03-b',
        label: 'Bài B (2,0đ)',
        title: 'Tổng các ô trên đường biên ma trận',
        points: 2,
        arrayFocusTag: 'Mảng 2D + Biên',
        difficulty: 'easy',
        statement:
          'Nhập ma trận `m × n`. Tính tổng các phần tử nằm trên **đường biên** (hàng đầu, hàng cuối, cột đầu hoặc cột cuối), **mỗi ô chỉ tính đúng 1 lần** kể cả 4 góc và các ca suy biến `1×n`, `m×1`, `1×1`.',
        inputFormat: 'Dòng 1: m n (1 ≤ m, n ≤ 100). m dòng tiếp: n số nguyên.',
        outputFormat: 'Một số nguyên là tổng biên.',
        constraints: '1 ≤ m, n ≤ 100, -10⁹ ≤ a[i][j] ≤ 10⁹',
        sampleInput: '3 3\n1 2 3\n4 5 6\n7 8 9',
        sampleOutput: '40',
        starterCode: `#include <iostream>
using namespace std;

int main() {
    int m, n;
    if (!(cin >> m >> n)) return 0;
    long long sum = 0;
    // TODO: cộng khi (i == 0 || i == m - 1 || j == 0 || j == n - 1)
    return 0;
}`,
        solutionCode: `#include <iostream>
using namespace std;

int main() {
    int m, n;
    if (!(cin >> m >> n)) return 0;
    long long sum = 0;
    for (int i = 0; i < m; ++i) {
        for (int j = 0; j < n; ++j) {
            long long x;
            cin >> x;
            if (i == 0 || i == m - 1 || j == 0 || j == n - 1) {
                sum += x;
            }
        }
    }
    cout << sum << '\\n';
    return 0;
}`,
        complexity: 'O(m·n)',
        pitfall: 'Viết 4 vòng lặp riêng khiến 4 góc hoặc hàng/cột đơn (1×n, m×1) bị cộng đúp.',
        hints: [
          'Dùng duy nhất 1 câu lệnh if (i == 0 || i == m - 1 || j == 0 || j == n - 1) sum += x;.',
          'Với 3×3 từ 1..9: tổng 45 trừ tâm 5 còn 40.',
          'Với 1×3 gồm [1, 2, 3]: cả 3 ô đều là biên nên kết quả bằng 6.',
        ],
        rubric: [
          { points: 1, criterion: 'Tính đúng ma trận có ô bên trong (không cộng đúp 4 góc)' },
          { points: 1, criterion: 'Đúng các ca suy biến 1×n, m×1 và 1×1' },
        ],
        testCases: [
          { label: '3×3 bỏ tâm', input: '3 3\n1 2 3\n4 5 6\n7 8 9', expectedOutput: '40' },
          { label: '1 hàng (1×4)', input: '1 4\n1 -2 3 4', expectedOutput: '6' },
          { label: '1 cột (3×1)', input: '3 1\n5\n-1\n2', expectedOutput: '6' },
          { label: '1×1', input: '1 1\n1000000000', expectedOutput: '1000000000' },
        ],
      },
      {
        id: 'cpp-ex03-c',
        label: 'Bài C (2,0đ)',
        title: 'Tổng hợp hai đường chéo ma trận vuông',
        points: 2,
        arrayFocusTag: 'Mảng 2D + Đường chéo',
        difficulty: 'easy',
        statement:
          'Nhập ma trận vuông `n × n` (Input dòng 1 ghi `m n` đảm bảo `m = n`). Tính tổng các phần tử nằm trên đường chéo chính **hoặc** đường chéo phụ (**ô tâm khi `n` lẻ chỉ tính 1 lần**).',
        inputFormat: 'Dòng 1: m n (1 ≤ m = n ≤ 100). n dòng tiếp: n số nguyên.',
        outputFormat: 'Một số nguyên là tổng 2 đường chéo.',
        constraints: '1 ≤ n ≤ 100, -10⁹ ≤ a[i][j] ≤ 10⁹',
        sampleInput: '3 3\n1 2 3\n4 5 6\n7 8 9',
        sampleOutput: '25',
        starterCode: `#include <iostream>
using namespace std;

int main() {
    int m, n;
    if (!(cin >> m >> n)) return 0;
    long long sum = 0;
    // TODO: cộng khi (i == j || i + j == n - 1)
    return 0;
}`,
        solutionCode: `#include <iostream>
using namespace std;

int main() {
    int m, n;
    if (!(cin >> m >> n)) return 0;
    long long sum = 0;
    for (int i = 0; i < m; ++i) {
        for (int j = 0; j < n; ++j) {
            long long x;
            cin >> x;
            if (i == j || i + j == n - 1) {
                sum += x;
            }
        }
    }
    cout << sum << '\\n';
    return 0;
}`,
        complexity: 'O(n²)',
        pitfall: 'Cộng 2 đường chéo riêng khiến ô tâm a[n/2][n/2] bị cộng 2 lần khi n lẻ.',
        hints: [
          'Dùng điều kiện OR duy nhất: i == j || i + j == n - 1.',
          'Với 3×3: 1+5+9+3+7 = 25 (tâm 5 chỉ tính 1 lần).',
          'Dùng long long cho sum để không tràn khi n lớn.',
        ],
        rubric: [
          { points: 1, criterion: 'Đúng ma trận lẻ (3×3 và 1×1, tâm chỉ tính 1 lần)' },
          { points: 1, criterion: 'Đúng ma trận chẵn (2×2 / 4×4, có số âm)' },
        ],
        testCases: [
          { label: '3×3 lẻ', input: '3 3\n1 2 3\n4 5 6\n7 8 9', expectedOutput: '25' },
          { label: '1×1', input: '1 1\n-7', expectedOutput: '-7' },
          { label: '2×2 chẵn', input: '2 2\n1 -2\n3 4', expectedOutput: '6' },
          { label: '4×4 tràn int', input: '4 4\n1000000000 0 0 1000000000\n0 1000000000 1000000000 0\n0 0 0 0\n0 0 0 0', expectedOutput: '4000000000' },
        ],
      },
      {
        id: 'cpp-ex03-d',
        label: 'Bài D (3,0đ)',
        title: 'In ma trận chuyển vị Aᵀ',
        points: 3,
        arrayFocusTag: 'Mảng 2D + Chuyển vị',
        difficulty: 'easy',
        statement:
          'Nhập ma trận `m × n`. Xuất ma trận chuyển vị kích thước **`n × m`** (không in dòng kích thước). Mỗi cột của ma trận gốc từ trên xuống trở thành một hàng của kết quả.',
        inputFormat: 'Dòng 1: m n (1 ≤ m, n ≤ 100). m dòng tiếp: n số nguyên.',
        outputFormat: 'n dòng, mỗi dòng m số nguyên cách nhau 1 dấu cách.',
        constraints: '1 ≤ m, n ≤ 100, -10⁹ ≤ a[i][j] ≤ 10⁹',
        sampleInput: '2 3\n1 2 3\n3 2 1',
        sampleOutput: '1 3\n2 2\n3 1',
        starterCode: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    int m, n;
    if (!(cin >> m >> n)) return 0;
    vector<vector<long long>> a(m, vector<long long>(n));
    for (int i = 0; i < m; ++i)
        for (int j = 0; j < n; ++j)
            cin >> a[i][j];
    // TODO: vòng ngoài j = 0..n-1, vòng trong i = 0..m-1
    return 0;
}`,
        solutionCode: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    int m, n;
    if (!(cin >> m >> n)) return 0;
    vector<vector<long long>> a(m, vector<long long>(n));
    for (int i = 0; i < m; ++i)
        for (int j = 0; j < n; ++j)
            cin >> a[i][j];
    for (int j = 0; j < n; ++j) {
        for (int i = 0; i < m; ++i) {
            cout << (i ? " " : "") << a[i][j];
        }
        cout << '\\n';
    }
    return 0;
}`,
        complexity: 'O(m·n)',
        pitfall: 'Nhầm thứ tự vòng lặp m×n thay vì n×m khi in ma trận chữ nhật không vuông.',
        hints: [
          'Không cần tạo ma trận mới: vòng ngoài duyệt cột j = 0..n-1, vòng trong duyệt hàng i = 0..m-1.',
          'In a[i][j] kèm dấu cách giữa các phần tử (tránh thừa khoảng trắng cuối dòng).',
          'Với 3×1 đầu vào, đầu ra là 1 dòng gồm 3 số.',
        ],
        rubric: [
          { points: 1, criterion: 'Đúng ma trận chữ nhật m ≠ n' },
          { points: 1, criterion: 'Đúng ca suy biến 1 cột (m×1) hoặc 1 hàng (1×n)' },
          { points: 1, criterion: 'Đúng giá trị âm & định dạng output không thừa khoảng trắng' },
        ],
        testCases: [
          { label: 'Chữ nhật 2×3', input: '2 3\n1 2 3\n3 2 1', expectedOutput: '1 3\n2 2\n3 1' },
          { label: 'Một cột 3×1', input: '3 1\n10\n20\n30', expectedOutput: '10 20 30' },
          { label: 'Có số âm 2×2', input: '2 2\n-1 4\n-3 0', expectedOutput: '-1 -3\n4 0' },
          { label: 'Một hàng 1×3', input: '1 3\n7 -8 9', expectedOutput: '7\n-8\n9' },
        ],
      },
    ],
  },

  // =========================================================================
  // ĐỀ 4 (90p) — Tổng hợp 1D + Ma trận 2D + Chuỗi ASCII
  // =========================================================================
  {
    id: 'cpp-exam-04',
    code: 'CS101-P04',
    title: 'Đề 04 · Tổng hợp: Prefix Sum, Xoay ma trận & Chuỗi',
    levelBadge: 'Nâng nhẹ · Tổng hợp',
    durationMinutes: 90,
    totalPoints: 10,
    focusSummary: 'Mảng cộng dồn O(1) mỗi truy vấn [l,r], xoay ma trận 90° cùng chiều kim đồng hồ, chuẩn hóa chuỗi ASCII bằng getline & đếm chữ số.',
    rulesNote: 'C++17 · Đề tổng hợp cuối kỳ 90 phút. Xử lý chắc các bẫy long long, kích thước chữ nhật và dòng rỗng.',
    problems: [
      {
        id: 'cpp-ex04-a',
        label: 'Bài A (3,0đ)',
        title: 'Truy vấn tổng đoạn [l, r] bằng mảng cộng dồn (Prefix Sum)',
        points: 3,
        arrayFocusTag: 'Mảng 1D + Prefix Sum',
        difficulty: 'medium',
        statement:
          'Nhập `n`, mảng `n` số nguyên (chỉ số `1..n`), sau đó nhập `q` truy vấn mỗi dòng gồm `l r` (`1 ≤ l ≤ r ≤ n`). Trả lời **tổng các phần tử từ vị trí `l` đến `r`** (tính cả hai đầu) trên từng dòng.',
        inputFormat: 'Dòng 1: n (1 ≤ n ≤ 1000). Dòng 2: n số. Dòng 3: q (1 ≤ q ≤ 10000). q dòng tiếp: l r.',
        outputFormat: 'q dòng, mỗi dòng là tổng đoạn [l, r].',
        constraints: '1 ≤ n ≤ 1000, 1 ≤ q ≤ 10000, -10⁹ ≤ a[i] ≤ 10⁹',
        sampleInput: '4\n4 -2 5 3\n2\n2 3\n1 4',
        sampleOutput: '3\n10',
        starterCode: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    if (!(cin >> n) || n <= 0) return 0;
    vector<long long> pref(n + 1, 0);
    // TODO: pref[i] = pref[i - 1] + x, mỗi truy vấn in pref[r] - pref[l - 1]
    return 0;
}`,
        solutionCode: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    if (!(cin >> n) || n <= 0) return 0;
    vector<long long> pref(n + 1, 0);
    for (int i = 1; i <= n; ++i) {
        long long x;
        cin >> x;
        pref[i] = pref[i - 1] + x;
    }
    int q;
    cin >> q;
    while (q--) {
        int l, r;
        cin >> l >> r;
        cout << (pref[r] - pref[l - 1]) << '\\n';
    }
    return 0;
}`,
        complexity: 'O(n + q)',
        pitfall: 'Dùng pref[r] - pref[l] (thiếu -1) hoặc quên khởi tạo pref[0] = 0; tràn int khi cộng 10⁹.',
        hints: [
          'Cấp phát vector<long long> pref(n + 1, 0) để pref[0] = 0 sẵn.',
          'Với 1-based [l, r]: tổng = pref[r] - pref[l - 1] (kiểm với l = 1, r = 1 phải bằng a[1]).',
          'Nhớ dùng long long cho pref[] và tắt đồng bộ cin/cout khi q lớn.',
        ],
        rubric: [
          { points: 1, criterion: 'Đúng truy vấn đoạn giữa và đoạn toàn mảng [1, n]' },
          { points: 1, criterion: 'Đúng truy vấn 1 phần tử [k, k] kể cả [1, 1]' },
          { points: 1, criterion: 'Dùng long long không tràn 32-bit' },
        ],
        testCases: [
          { label: 'Mẫu 2 truy vấn', input: '4\n4 -2 5 3\n2\n2 3\n1 4', expectedOutput: '3\n10' },
          { label: 'Một ô [1,1] & [3,3]', input: '3\n-5 0 8\n2\n1 1\n3 3', expectedOutput: '-5\n8' },
          { label: 'Tổng vượt 32-bit', input: '4\n1000000000 1000000000 1000000000 -1000000000\n2\n1 3\n1 4', expectedOutput: '3000000000\n2000000000' },
          { label: 'n = 1', input: '1\n42\n1\n1 1', expectedOutput: '42' },
        ],
      },
      {
        id: 'cpp-ex04-b',
        label: 'Bài B (3,0đ)',
        title: 'Xoay ma trận 90° cùng chiều kim đồng hồ',
        points: 3,
        arrayFocusTag: 'Mảng 2D + Xoay 90°',
        difficulty: 'medium',
        statement:
          'Nhập ma trận `m × n`. Xuất ma trận sau khi xoay **90° cùng chiều kim đồng hồ** (kích thước mới `n × m`, không in dòng kích thước).',
        inputFormat: 'Dòng 1: m n (1 ≤ m, n ≤ 100). m dòng tiếp: n số nguyên.',
        outputFormat: 'n dòng, mỗi dòng m số nguyên.',
        constraints: '1 ≤ m, n ≤ 100, -10⁹ ≤ a[i][j] ≤ 10⁹',
        sampleInput: '2 3\n1 2 3\n3 2 1',
        sampleOutput: '3 1\n2 2\n1 3',
        starterCode: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    int m, n;
    if (!(cin >> m >> n)) return 0;
    vector<vector<long long>> a(m, vector<long long>(n));
    for (int i = 0; i < m; ++i)
        for (int j = 0; j < n; ++j)
            cin >> a[i][j];
    // TODO: mỗi cột j gốc duyệt từ hàng dưới lên (i = m-1..0)
    return 0;
}`,
        solutionCode: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    int m, n;
    if (!(cin >> m >> n)) return 0;
    vector<vector<long long>> a(m, vector<long long>(n));
    for (int i = 0; i < m; ++i)
        for (int j = 0; j < n; ++j)
            cin >> a[i][j];
    for (int j = 0; j < n; ++j) {
        for (int i = m - 1; i >= 0; --i) {
            cout << (i < m - 1 ? " " : "") << a[i][j];
        }
        cout << '\\n';
    }
    return 0;
}`,
        complexity: 'O(m·n)',
        pitfall: 'Quay nhầm thành ngược chiều kim đồng hồ (duyệt j giảm dần thay vì i giảm dần).',
        hints: [
          'Nhẩm bằng ví dụ 2×3: hàng mới thứ 1 chính là cột 1 gốc đọc từ DƯỚI lên (3 1).',
          'Vòng ngoài j = 0..n-1, vòng trong i = m-1 về 0, in a[i][j].',
          'Cách tương đương: chuyển vị rồi đảo ngược từng hàng kết quả.',
        ],
        rubric: [
          { points: 1, criterion: 'Đúng hướng xoay 90° cùng chiều kim đồng hồ cho hình chữ nhật' },
          { points: 1, criterion: 'Đúng các ca suy biến 1 hàng (1×n) và 1 cột (m×1)' },
          { points: 1, criterion: 'Đúng ma trận vuông (kể cả số âm)' },
        ],
        testCases: [
          { label: 'Chữ nhật 2×3', input: '2 3\n1 2 3\n3 2 1', expectedOutput: '3 1\n2 2\n1 3' },
          { label: 'Một hàng 1×3', input: '1 3\n1 2 3', expectedOutput: '1\n2\n3' },
          { label: 'Một cột 3×1', input: '3 1\n1\n2\n3', expectedOutput: '3 2 1' },
          { label: 'Vuông 2×2 âm', input: '2 2\n-1 2\n3 -4', expectedOutput: '3 -1\n-4 2' },
        ],
      },
      {
        id: 'cpp-ex04-c',
        label: 'Bài C (4,0đ)',
        title: 'Chuẩn hóa chuỗi ASCII & đếm ký tự chữ số',
        points: 4,
        arrayFocusTag: 'Chuỗi ASCII + getline',
        difficulty: 'medium',
        statement:
          'Đọc đúng 1 dòng duy nhất bằng `getline` (chỉ gồm ký tự ASCII in được & dấu cách `\' \'`, có thể rỗng hoặc chỉ toàn khoảng trắng). Xuất **2 dòng**: (1) chuỗi đã xóa khoảng trắng đầu/cuối, gộp nhiều dấu cách liên tiếp thành 1 dấu cách, và đổi mọi chữ thường ASCII `a–z` thành chữ hoa `A–Z` (giữ chữ số & dấu câu; nếu rỗng sau chuẩn hóa thì in `EMPTY`); (2) tổng số **ký tự chữ số** (`0..9`) xuất hiện trong dòng gốc (đếm từng ký tự lặp).',
        inputFormat: 'Đúng 1 dòng ký tự ASCII (0 đến 1000 ký tự).',
        outputFormat: 'Dòng 1: chuỗi chuẩn hóa hoặc EMPTY. Dòng 2: số ký tự chữ số.',
        constraints: '0 ≤ |s| ≤ 1000',
        sampleInput: '  nGuYen   an  007!',
        sampleOutput: 'NGUYEN AN 007!\n3',
        starterCode: `#include <iostream>
#include <string>
using namespace std;

int main() {
    string s;
    getline(cin, s);
    // TODO: loại '\\r' cuối nếu có, trim, gộp space, đổi a..z -> A..Z, đếm '0'..'9'
    return 0;
}`,
        solutionCode: `#include <iostream>
#include <string>
using namespace std;

int main() {
    string s;
    getline(cin, s);
    if (!s.empty() && s.back() == '\\r') s.pop_back();
    int digitCount = 0;
    string out;
    bool pendingSpace = false;
    for (char c : s) {
        if (c >= '0' && c <= '9') ++digitCount;
        if (c == ' ') {
            if (!out.empty()) pendingSpace = true;
        } else {
            if (pendingSpace) {
                out.push_back(' ');
                pendingSpace = false;
            }
            if (c >= 'a' && c <= 'z') {
                out.push_back(static_cast<char>(c - 'a' + 'A'));
            } else {
                out.push_back(c);
            }
        }
    }
    cout << (out.empty() ? "EMPTY" : out) << '\\n';
    cout << digitCount << '\\n';
    return 0;
}`,
        complexity: 'O(|s|)',
        pitfall: 'Dùng cin >> s làm mất dấu cách, quên xử lý dòng rỗng / chỉ chứa dấu cách (EMPTY), hoặc đếm nhầm "007" thành 1 số thay vì 3 ký tự số.',
        hints: [
          'Dùng cờ bool pendingSpace: chỉ thêm 1 dấu cách khi out không rỗng VÀ gặp ký tự không phải space tiếp theo.',
          'Kiểm ký tự số bằng (c >= \'0\' && c <= \'9\') và đổi hoa bằng c - \'a\' + \'A\'.',
          'Nhớ xử lý cả trường hợp out.empty() → in "EMPTY" và cắt ký tự \'\\r\' nếu chạy Windows.',
        ],
        rubric: [
          { points: 1, criterion: 'Xóa khoảng trắng đầu/cuối và gộp nhiều space thành 1' },
          { points: 1, criterion: 'Xử lý đúng dòng rỗng và dòng chỉ chứa toàn dấu cách (EMPTY, 0)' },
          { points: 1, criterion: 'Chuyển đúng a–z thành A–Z và giữ nguyên dấu câu' },
          { points: 1, criterion: 'Đếm chính xác từng ký tự chữ số (kể cả số 0 lặp như 007 → 3)' },
        ],
        testCases: [
          { label: 'Mẫu gộp space & 007', input: '  nGuYen   an  007!', expectedOutput: 'NGUYEN AN 007!\n3' },
          { label: 'Dòng rỗng', input: '', expectedOutput: 'EMPTY\n0' },
          { label: 'Chỉ khoảng trắng', input: '     ', expectedOutput: 'EMPTY\n0' },
          { label: 'Dấu câu & chữ số', input: 'a,b!  9-0  z?', expectedOutput: 'A,B! 9-0 Z?\n2' },
          { label: 'Chữ số lặp 111000', input: '  111 000  ', expectedOutput: '111 000\n6' },
        ],
      },
    ],
  },
];

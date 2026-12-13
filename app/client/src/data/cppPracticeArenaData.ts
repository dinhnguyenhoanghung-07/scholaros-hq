import { CodeTestCase } from '../types';
import { CPP_B1_ARENA_PROBLEMS } from './cppPhaB1Data';

export type CppArenaTopicId =
  | 'basics'
  | 'loops-func'
  | 'array-prefix'
  | 'matrix-string-algo'
  | 'math-bit-rec'
  | 'two-pointers-window'
  | 'strings-advanced'
  | 'struct-stl'
  | 'hash-unordered'
  | 'backtrack-memo'
  | 'matrix-backtrack-dp';

export type CppArenaDifficulty = 'easy' | 'medium' | 'hard';

export interface CppArenaProblem {
  id: string;
  order?: number;
  title: string;
  topic: CppArenaTopicId;
  difficulty: CppArenaDifficulty;
  statement: string;
  inputFormat: string;
  outputFormat: string;
  constraints: string;
  starterCode: string;
  sampleInput: string;
  sampleOutput: string;
  testCases: CodeTestCase[];
  hints: [string, string, string] | string[];
  solutionCode: string;
  complexity: string;
  isAiGenerated?: boolean;
  createdAt?: string;
}

export interface CppArenaTopicMeta {
  id: CppArenaTopicId;
  stageLabel: string;
  shortLabel: string;
  title: string;
  description: string;
}

export const CPP_ARENA_TOPICS: CppArenaTopicMeta[] = [
  {
    id: 'basics',
    stageLabel: 'Chặng 1',
    shortLabel: 'Cơ bản & Rẽ nhánh',
    title: 'Biến, Toán tử & Rẽ nhánh',
    description: 'Xử lý điều kiện, kiểu số thực, biên logic và chuẩn hóa dữ liệu.',
  },
  {
    id: 'loops-func',
    stageLabel: 'Chặng 2',
    shortLabel: 'Vòng lặp & Hàm',
    title: 'Vòng lặp, Số học & Hàm',
    description: 'Số nguyên tố, phân tích thừa số, Euclid GCD/LCM và dãy quy hoạch nhỏ.',
  },
  {
    id: 'array-prefix',
    stageLabel: 'Chặng 3',
    shortLabel: 'Mảng 1D & Prefix Sum',
    title: 'Mảng 1 chiều & Prefix Sum',
    description: 'Quét mảng tối ưu, tần suất, xoay mảng, cộng dồn và thuật toán Kadane.',
  },
  {
    id: 'matrix-string-algo',
    stageLabel: 'Chặng 4',
    shortLabel: 'Ma trận, Chuỗi & Thuật toán',
    title: 'Mảng 2 chiều, Chuỗi & Thuật toán',
    description: 'Biến đổi ma trận vuông, xử lý chuỗi chuẩn hóa và tìm kiếm nhị phân.',
  },
  {
    id: 'math-bit-rec',
    stageLabel: 'Chặng 5',
    shortLabel: 'Số học, Bit & Đệ quy',
    title: 'Số học, Bitwise & Đệ quy',
    description: 'Thao tác bit, lũy thừa nhị phân modulo, sàng Eratosthenes và đệ quy có nhớ.',
  },
  {
    id: 'two-pointers-window',
    stageLabel: 'Chặng 6',
    shortLabel: 'Two Pointers & Window',
    title: 'Hai con trỏ & Cửa sổ trượt',
    description: 'Gộp mảng tuyến tính, tìm cặp tổng K, cửa sổ trượt cố định và biến thiên.',
  },
  {
    id: 'strings-advanced',
    stageLabel: 'Chặng 7',
    shortLabel: 'Chuỗi nâng cao',
    title: 'Chuỗi & Xử lý văn bản nâng cao',
    description: 'Anagram, nén RLE, phân tích từ, ký tự không lặp và số nguyên siêu lớn.',
  },
  {
    id: 'struct-stl',
    stageLabel: 'Chặng 8a',
    shortLabel: 'Struct & 5 STL lõi',
    title: 'Struct, Comparator & 5 STL cốt lõi',
    description: 'Strict Weak Ordering std::sort cùng vector, pair, map/set, stack/queue & priority_queue.',
  },
  {
    id: 'hash-unordered',
    stageLabel: 'Chặng 8b',
    shortLabel: 'Hash & unordered_map',
    title: 'Bảng băm unordered_map & Custom Hash chống TLE',
    description: 'Two Sum O(N), Prefix Sum + Hash, nén khóa 64-bit và chống Hash Collision bằng splitmix64.',
  },
  {
    id: 'backtrack-memo',
    stageLabel: 'Chặng 9a',
    shortLabel: 'Quay lui & Memo',
    title: 'Quay lui (Backtracking) & Đệ quy có nhớ',
    description: 'Sinh tập con, hoán vị, cắt tỉa nhánh cận và Top-down Memoization (memo = -1).',
  },
  {
    id: 'matrix-backtrack-dp',
    stageLabel: 'Chặng 9b',
    shortLabel: 'Bottom-up DP & Contest',
    title: 'Ma trận nâng cao, Bottom-up DP & Contest',
    description: 'Nhân ma trận, BFS/DFS đếm đảo, Balo 0/1 duyệt ngược, Coin Change & LIS.',
  },
];

export const CPP_ARENA_TOPIC_MAP: Record<CppArenaTopicId, CppArenaTopicMeta> = {
  basics: CPP_ARENA_TOPICS[0],
  'loops-func': CPP_ARENA_TOPICS[1],
  'array-prefix': CPP_ARENA_TOPICS[2],
  'matrix-string-algo': CPP_ARENA_TOPICS[3],
  'math-bit-rec': CPP_ARENA_TOPICS[4],
  'two-pointers-window': CPP_ARENA_TOPICS[5],
  'strings-advanced': CPP_ARENA_TOPICS[6],
  'struct-stl': CPP_ARENA_TOPICS[7],
  'hash-unordered': CPP_ARENA_TOPICS[8],
  'backtrack-memo': CPP_ARENA_TOPICS[9],
  'matrix-backtrack-dp': CPP_ARENA_TOPICS[10],
};

export const CPP_ARENA_PROBLEMS: CppArenaProblem[] = [
  // ============================================================================
  // CHẶNG 1 — BIẾN, TOÁN TỬ & RẼ NHÁNH (5 BÀI)
  // ============================================================================
  {
    id: 'cpp-s1-01',
    order: 1,
    title: 'Tính tiền điện bậc thang',
    topic: 'basics',
    difficulty: 'easy',
    statement:
      'Một hộ gia đình tiêu thụ $n$ số điện (kWh) trong tháng. Biểu giá điện lũy tiến 4 bậc được quy định như sau:\n\n' +
      '- **Bậc 1** ($0 \\to 50$ kWh đầu): $1\\,800$ đ/kWh\n' +
      '- **Bậc 2** (từ kWh thứ $51 \\to 100$): $2\\,000$ đ/kWh\n' +
      '- **Bậc 3** (từ kWh thứ $101 \\to 200$): $2\\,500$ đ/kWh\n' +
      '- **Bậc 4** (từ kWh thứ $201$ trở lên): $3\\,000$ đ/kWh\n\n' +
      'Hãy tính tổng số tiền điện (đồng) hộ gia đình phải trả.',
    inputFormat: 'Một dòng duy nhất chứa số nguyên $n$ là số kWh điện tiêu thụ.',
    outputFormat: 'Một số nguyên duy nhất là tổng tiền điện phải trả.',
    constraints: '$0 \\le n \\le 10^5$. Dùng `long long` để tránh tràn số với các bộ test lớn.',
    starterCode: `#include <iostream>
using namespace std;

int main() {
    long long n;
    if (!(cin >> n)) return 0;

    // TODO: Tính tiền điện theo 4 bậc thang
    long long total = 0;

    cout << total << "\\n";
    return 0;
}
`,
    sampleInput: '150',
    sampleOutput: '315000',
    testCases: [
      { label: 'Mẫu (150 kWh - Bậc 3)', input: '150', expectedOutput: '315000' },
      { label: 'Biên 0 kWh', input: '0', expectedOutput: '0' },
      { label: 'Bậc 1 (45 kWh)', input: '45', expectedOutput: '81000' },
      { label: 'Đúng mốc 100 kWh', input: '100', expectedOutput: '190000' },
      { label: 'Bậc 4 (250 kWh)', input: '250', expectedOutput: '590000' },
    ],
    hints: [
      'Chia làm 4 nhánh `if / else if`: `n <= 50`, `n <= 100`, `n <= 200`, và `n > 200`.',
      'Với $n = 150$: 50 số đầu tính giá 1800, 50 số tiếp tính giá 2000, và $(150 - 100) = 50$ số cuối tính giá 2500.',
      'Hãy khai báo `total` và các hằng số dùng hậu tố `LL` (vd `50LL * 1800`) để tuyệt đối không tràn `int`.',
    ],
    solutionCode: `#include <iostream>
using namespace std;

int main() {
    long long n;
    if (!(cin >> n)) return 0;

    long long total = 0;
    if (n <= 50) {
        total = n * 1800LL;
    } else if (n <= 100) {
        total = 50LL * 1800 + (n - 50) * 2000LL;
    } else if (n <= 200) {
        total = 50LL * 1800 + 50LL * 2000 + (n - 100) * 2500LL;
    } else {
        total = 50LL * 1800 + 50LL * 2000 + 100LL * 2500 + (n - 200) * 3000LL;
    }

    cout << total << "\\n";
    return 0;
}
`,
    complexity: 'Thời gian $O(1)$, Bộ nhớ $O(1)$',
  },
  {
    id: 'cpp-s1-02',
    order: 2,
    title: 'Kiểm tra tam giác & diện tích Heron',
    topic: 'basics',
    difficulty: 'easy',
    statement:
      'Cho 3 số thực $a, b, c$. Hãy kiểm tra xem $a, b, c$ có thể là độ dài 3 cạnh của một tam giác không suy biến hay không.\n\n' +
      'Nếu hợp lệ, tính diện tích tam giác theo công thức **Heron**:\n' +
      '$$p = \\frac{a + b + c}{2}, \\quad S = \\sqrt{p(p-a)(p-b)(p-c)}$$',
    inputFormat: 'Một dòng gồm 3 số thực $a, b, c$ cách nhau bởi khoảng trắng.',
    outputFormat:
      'Nếu tạo thành tam giác, in `VALID` cách một khoảng trắng rồi đến diện tích $S$ làm tròn đúng 2 chữ số thập phân. Ngược lại in `INVALID`.',
    constraints: '$-10^4 \\le a, b, c \\le 10^4$.',
    starterCode: `#include <iostream>
#include <iomanip>
#include <cmath>
using namespace std;

int main() {
    double a, b, c;
    if (!(cin >> a >> b >> c)) return 0;

    // TODO: Kiểm tra điều kiện tam giác và tính diện tích Heron

    return 0;
}
`,
    sampleInput: '3 4 5',
    sampleOutput: 'VALID 6.00',
    testCases: [
      { label: 'Tam giác vuông 3-4-5', input: '3 4 5', expectedOutput: 'VALID 6.00' },
      { label: 'Tam giác suy biến (1+2=3)', input: '1 2 3', expectedOutput: 'INVALID' },
      { label: 'Tam giác đều cạnh 5', input: '5 5 5', expectedOutput: 'VALID 10.83' },
      { label: 'Tam giác thường 7-8-9', input: '7 8 9', expectedOutput: 'VALID 26.83' },
      { label: 'Cạnh âm không hợp lệ', input: '-3 4 5', expectedOutput: 'INVALID' },
    ],
    hints: [
      'Một tam giác hợp lệ phải thỏa đồng thời: $a > 0, b > 0, c > 0$ và $a + b > c$, $a + c > b$, $b + c > a$.',
      'Trường hợp $a + b = c$ là tam giác suy biến (3 điểm thẳng hàng), đề bài yêu cầu in `INVALID`.',
      'Dùng `cout << fixed << setprecision(2) << area;` (thư viện `<iomanip>`) để in đúng 2 chữ số thập phân.',
    ],
    solutionCode: `#include <iostream>
#include <iomanip>
#include <cmath>
using namespace std;

int main() {
    double a, b, c;
    if (!(cin >> a >> b >> c)) return 0;

    if (a > 0 && b > 0 && c > 0 && a + b > c && a + c > b && b + c > a) {
        double p = (a + b + c) / 2.0;
        double area = sqrt(p * (p - a) * (p - b) * (p - c));
        cout << "VALID " << fixed << setprecision(2) << area << "\\n";
    } else {
        cout << "INVALID\\n";
    }
    return 0;
}
`,
    complexity: 'Thời gian $O(1)$, Bộ nhớ $O(1)$',
  },
  {
    id: 'cpp-s1-03',
    order: 3,
    title: 'Năm nhuận & số ngày trong tháng',
    topic: 'basics',
    difficulty: 'easy',
    statement:
      'Cho tháng $m$ và năm dương lịch $y$. Hãy xác định số ngày của tháng $m$ trong năm $y$.\n\n' +
      'Nhắc lại quy tắc lịch Gregory: Năm $y$ là **năm nhuận** nếu $y$ chia hết cho $400$, **hoặc** $y$ chia hết cho $4$ đồng thời không chia hết cho $100$.',
    inputFormat: 'Một dòng chứa hai số nguyên $m$ và $y$.',
    outputFormat: 'Một số nguyên là số ngày của tháng $m$ trong năm $y$.',
    constraints: '$1 \\le m \\le 12$, $1 \\le y \\le 9999$.',
    starterCode: `#include <iostream>
using namespace std;

int main() {
    int m, y;
    if (!(cin >> m >> y)) return 0;

    // TODO: Xác định số ngày của tháng m năm y

    return 0;
}
`,
    sampleInput: '2 2024',
    sampleOutput: '29',
    testCases: [
      { label: 'Tháng 2 năm nhuận 2024', input: '2 2024', expectedOutput: '29' },
      { label: 'Tháng 2 năm thế kỷ chia hết 400', input: '2 2000', expectedOutput: '29' },
      { label: 'Bẫy năm thế kỷ 1900 (không nhuận)', input: '2 1900', expectedOutput: '28' },
      { label: 'Tháng có 30 ngày', input: '4 2025', expectedOutput: '30' },
      { label: 'Tháng 12 có 31 ngày', input: '12 2025', expectedOutput: '31' },
    ],
    hints: [
      'Các tháng 4, 6, 9, 11 luôn có 30 ngày; các tháng 1, 3, 5, 7, 8, 10, 12 luôn có 31 ngày.',
      'Riêng tháng 2: kiểm tra `bool isLeap = (y % 400 == 0) || (y % 4 == 0 && y % 100 != 0);`.',
      'Có thể dùng `switch (m)` rất gọn và dễ đọc cho các nhóm tháng có cùng số ngày.',
    ],
    solutionCode: `#include <iostream>
using namespace std;

int main() {
    int m, y;
    if (!(cin >> m >> y)) return 0;

    bool isLeap = (y % 400 == 0) || (y % 4 == 0 && y % 100 != 0);
    int days = 31;
    switch (m) {
        case 4: case 6: case 9: case 11:
            days = 30;
            break;
        case 2:
            days = isLeap ? 29 : 28;
            break;
        default:
            days = 31;
            break;
    }

    cout << days << "\\n";
    return 0;
}
`,
    complexity: 'Thời gian $O(1)$, Bộ nhớ $O(1)$',
  },
  {
    id: 'cpp-s1-04',
    order: 4,
    title: 'Giải phương trình bậc 2 đầy đủ mọi trường hợp',
    topic: 'basics',
    difficulty: 'medium',
    statement:
      'Cho 3 hệ số thực $a, b, c$ của phương trình:\n' +
      '$$ax^2 + bx + c = 0$$\n' +
      'Hãy biện luận và giải đầy đủ mọi trường hợp (kể cả khi $a = 0$, vô nghiệm hay vô số nghiệm).',
    inputFormat: 'Một dòng chứa 3 số thực $a, b, c$.',
    outputFormat:
      '- Nếu vô số nghiệm: in `INF`\n' +
      '- Nếu vô nghiệm: in `NO`\n' +
      '- Nếu có 1 nghiệm duy nhất (bậc nhất hoặc nghiệm kép): in nghiệm đó làm tròn 2 chữ số thập phân\n' +
      '- Nếu có 2 nghiệm phân biệt: in theo thứ tự tăng dần `x1 x2`, mỗi số làm tròn 2 chữ số thập phân.',
    constraints: '$-10^4 \\le a, b, c \\le 10^4$. Chú ý không in `-0.00` (nếu $|x| < 10^{-9}$ hãy chuẩn hóa thành `0.00`).',
    starterCode: `#include <iostream>
#include <iomanip>
#include <cmath>
using namespace std;

double fixZero(double x) {
    return fabs(x) < 1e-9 ? 0.0 : x;
}

int main() {
    double a, b, c;
    if (!(cin >> a >> b >> c)) return 0;

    // TODO: Biện luận trường hợp a == 0 và a != 0

    return 0;
}
`,
    sampleInput: '1 -3 2',
    sampleOutput: '1.00 2.00',
    testCases: [
      { label: '2 nghiệm phân biệt', input: '1 -3 2', expectedOutput: '1.00 2.00' },
      { label: 'Nghiệm kép (Delta = 0)', input: '1 -2 1', expectedOutput: '1.00' },
      { label: 'Vô nghiệm (Delta < 0)', input: '1 0 1', expectedOutput: 'NO' },
      { label: 'Vô số nghiệm (0=0)', input: '0 0 0', expectedOutput: 'INF' },
      { label: 'Suy biến bậc nhất (a=0, b!=0)', input: '0 2 -5', expectedOutput: '2.50' },
    ],
    hints: [
      'Luôn xét riêng $a = 0$ trước! Khi đó phương trình trở thành $bx + c = 0$: nếu $b = 0$ thì kiểm tra $c = 0$ (`INF`) hay $c \\ne 0$ (`NO`).',
      'Khi $a \\ne 0$, tính $\\Delta = b^2 - 4ac$. Do sai số dấu phẩy động, so sánh với `EPS = 1e-9`.',
      'Khi có 2 nghiệm $x_1, x_2$, nhớ đảm bảo $x_1 < x_2$ (nếu $a < 0$, `(-b - sqrt(d)) / (2*a)` lại lớn hơn `(-b + sqrt(d)) / (2*a)` nên hãy dùng `if (x1 > x2) swap(x1, x2);`).',
    ],
    solutionCode: `#include <iostream>
#include <iomanip>
#include <cmath>
#include <algorithm>
using namespace std;

const double EPS = 1e-9;

double fixZero(double x) {
    return fabs(x) < EPS ? 0.0 : x;
}

int main() {
    double a, b, c;
    if (!(cin >> a >> b >> c)) return 0;

    cout << fixed << setprecision(2);
    if (fabs(a) < EPS) {
        if (fabs(b) < EPS) {
            cout << (fabs(c) < EPS ? "INF" : "NO") << "\\n";
        } else {
            cout << fixZero(-c / b) << "\\n";
        }
        return 0;
    }

    double delta = b * b - 4.0 * a * c;
    if (delta < -EPS) {
        cout << "NO\\n";
    } else if (fabs(delta) <= EPS) {
        cout << fixZero(-b / (2.0 * a)) << "\\n";
    } else {
        double s = sqrt(delta);
        double x1 = fixZero((-b - s) / (2.0 * a));
        double x2 = fixZero((-b + s) / (2.0 * a));
        if (x1 > x2) swap(x1, x2);
        cout << x1 << " " << x2 << "\\n";
    }
    return 0;
}
`,
    complexity: 'Thời gian $O(1)$, Bộ nhớ $O(1)$',
  },
  {
    id: 'cpp-s1-05',
    order: 5,
    title: 'Chuẩn hóa giờ phút giây +1 giây',
    topic: 'basics',
    difficulty: 'medium',
    statement:
      'Cho thời điểm hiện tại trên đồng hồ 24 giờ gồm giờ $h$, phút $m$, giây $s$. Hãy tính thời điểm sau đúng **1 giây** và in theo định dạng chuẩn `HH:MM:SS` (mỗi thành phần luôn đủ 2 chữ số, bổ sung số `0` ở đầu nếu nhỏ hơn 10).',
    inputFormat: 'Một dòng chứa 3 số nguyên $h, m, s$.',
    outputFormat: 'Một chuỗi duy nhất có dạng `HH:MM:SS`.',
    constraints: '$0 \\le h \\le 23$, $0 \\le m \\le 59$, $0 \\le s \\le 59$.',
    starterCode: `#include <iostream>
#include <iomanip>
using namespace std;

int main() {
    int h, m, s;
    if (!(cin >> h >> m >> s)) return 0;

    // TODO: Cộng 1 giây, xử lý nhớ phút/giờ/qua 24h và in định dạng HH:MM:SS

    return 0;
}
`,
    sampleInput: '23 59 59',
    sampleOutput: '00:00:00',
    testCases: [
      { label: 'Bình thường trong phút', input: '10 20 30', expectedOutput: '10:20:31' },
      { label: 'Nhớ sang phút mới', input: '10 20 59', expectedOutput: '10:21:00' },
      { label: 'Nhớ sang giờ mới', input: '10 59 59', expectedOutput: '11:00:00' },
      { label: 'Biên nửa đêm (23:59:59)', input: '23 59 59', expectedOutput: '00:00:00' },
      { label: 'Biên đầu ngày (00:00:00)', input: '0 0 0', expectedOutput: '00:00:01' },
    ],
    hints: [
      'Cách 1 (từng cấp): tăng `s++`; nếu `s == 60` thì `s = 0; m++`; nếu `m == 60` thì `m = 0; h++`; nếu `h == 24` thì `h = 0`.',
      'Cách 2 (đổi tổng giây): `int total = (h * 3600 + m * 60 + s + 1) % 86400;`, sau đó tách lại `h = total / 3600`, `m = (total % 3600) / 60`, `s = total % 60`.',
      'Dùng `cout << setfill(\'0\') << setw(2) << h << ":" << setw(2) << m << ":" << setw(2) << s;` để tự điền số 0 ở đầu.',
    ],
    solutionCode: `#include <iostream>
#include <iomanip>
using namespace std;

int main() {
    int h, m, s;
    if (!(cin >> h >> m >> s)) return 0;

    int total = (h * 3600 + m * 60 + s + 1) % 86400;
    h = total / 3600;
    m = (total % 3600) / 60;
    s = total % 60;

    cout << setfill('0') << setw(2) << h << ":"
         << setw(2) << m << ":"
         << setw(2) << s << "\\n";
    return 0;
}
`,
    complexity: 'Thời gian $O(1)$, Bộ nhớ $O(1)$',
  },

  // ============================================================================
  // CHẶNG 2 — VÒNG LẶP, SỐ HỌC & HÀM (5 BÀI)
  // ============================================================================
  {
    id: 'cpp-s2-01',
    order: 6,
    title: 'Đếm & tính tổng số nguyên tố trong đoạn [L, R]',
    topic: 'loops-func',
    difficulty: 'easy',
    statement:
      'Cho hai số nguyên $L$ và $R$ ($L \\le R$). Hãy viết hàm kiểm tra số nguyên tố `isPrime(int x)` và tính **số lượng** cũng như **tổng** tất cả các số nguyên tố nằm trong đoạn $[L, R]$.',
    inputFormat: 'Một dòng gồm hai số nguyên $L$ và $R$.',
    outputFormat: 'Một dòng chứa hai số nguyên cách nhau bởi khoảng trắng: `<số_lượng> <tổng>`.',
    constraints: '$-100 \\le L \\le R \\le 10^5$. Dùng `long long` cho tổng.',
    starterCode: `#include <iostream>
using namespace std;

bool isPrime(int x) {
    // TODO: Kiểm tra x có phải số nguyên tố hay không
    return false;
}

int main() {
    int L, R;
    if (!(cin >> L >> R)) return 0;

    int count = 0;
    long long sum = 0;
    // TODO: Duyệt từ L đến R

    cout << count << " " << sum << "\\n";
    return 0;
}
`,
    sampleInput: '1 10',
    sampleOutput: '4 17',
    testCases: [
      { label: 'Đoạn [1, 10]', input: '1 10', expectedOutput: '4 17' },
      { label: 'Đoạn [10, 20]', input: '10 20', expectedOutput: '4 60' },
      { label: 'Biên không có số nguyên tố', input: '-5 1', expectedOutput: '0 0' },
      { label: 'Biên đoạn đúng số 2', input: '2 2', expectedOutput: '1 2' },
      { label: 'Đoạn [1, 100]', input: '1 100', expectedOutput: '25 1060' },
    ],
    hints: [
      'Số nhỏ hơn 2 (bao gồm số âm, 0, 1) KHÔNG phải là số nguyên tố.',
      'Trong `isPrime(x)`, chỉ cần duyệt ước `i` từ $2$ đến $\\sqrt{x}$ bằng điều kiện `1LL * i * i <= x`.',
      'Với đoạn $[L, R]$ lớn hơn trong tương lai, có thể nâng cấp sang Sàng Eratosthenes $O(R \\log \\log R)$.',
    ],
    solutionCode: `#include <iostream>
using namespace std;

bool isPrime(int x) {
    if (x < 2) return false;
    for (int i = 2; 1LL * i * i <= x; ++i) {
        if (x % i == 0) return false;
    }
    return true;
}

int main() {
    int L, R;
    if (!(cin >> L >> R)) return 0;

    int count = 0;
    long long sum = 0;
    for (int x = max(2, L); x <= R; ++x) {
        if (isPrime(x)) {
            ++count;
            sum += x;
        }
    }
    cout << count << " " << sum << "\\n";
    return 0;
}
`,
    complexity: 'Thời gian $O((R - L)\\sqrt{R})$, Bộ nhớ $O(1)$',
  },
  {
    id: 'cpp-s2-02',
    order: 7,
    title: 'Phân tích thừa số nguyên tố',
    topic: 'loops-func',
    difficulty: 'medium',
    statement:
      'Cho số nguyên dương $n \\ge 2$. Hãy phân tích $n$ thành tích các thừa số nguyên tố theo thứ tự tăng dần:\n' +
      '$$n = p_1^{e_1} \\cdot p_2^{e_2} \\cdots p_k^{e_k}$$\n' +
      'Quy ước định dạng: Nếu số mũ $e_i > 1$ thì in `p^e`, nếu $e_i = 1$ thì chỉ in `p`. Các thừa số ngăn cách bởi ` * `.',
    inputFormat: 'Một số nguyên dương $n$.',
    outputFormat: 'Chuỗi biểu diễn phân tích thừa số nguyên tố của $n$.',
    constraints: '$2 \\le n \\le 2 \\cdot 10^9$. Yêu cầu thuật toán chạy trong $O(\\sqrt{n})$.',
    starterCode: `#include <iostream>
using namespace std;

int main() {
    long long n;
    if (!(cin >> n)) return 0;

    // TODO: Phân tích thừa số nguyên tố trong O(sqrt(n))

    return 0;
}
`,
    sampleInput: '360',
    sampleOutput: '2^3 * 3^2 * 5',
    testCases: [
      { label: 'Mẫu 360', input: '360', expectedOutput: '2^3 * 3^2 * 5' },
      { label: 'Số nhỏ 12', input: '12', expectedOutput: '2^2 * 3' },
      { label: 'Số nguyên tố nhỏ 17', input: '17', expectedOutput: '17' },
      { label: 'Số chính phương 100', input: '100', expectedOutput: '2^2 * 5^2' },
      { label: 'Số nguyên tố lớn 10^9 + 7', input: '1000000007', expectedOutput: '1000000007' },
    ],
    hints: [
      'Duyệt `i` từ $2$ khi `i * i <= n`. Mỗi khi `n % i == 0`, chia liên tiếp `n /= i` và đếm số mũ `cnt`.',
      'Sau khi vòng lặp kết thúc, nếu `n > 1` thì phần còn lại chính là một thừa số nguyên tố có số mũ 1!',
      'Dùng cờ `bool first = true;` để in dấu ` * ` trước mọi thừa số kể từ thừa số thứ hai trở đi.',
    ],
    solutionCode: `#include <iostream>
using namespace std;

int main() {
    long long n;
    if (!(cin >> n)) return 0;

    bool first = true;
    for (long long i = 2; i * i <= n; ++i) {
        if (n % i == 0) {
            int cnt = 0;
            while (n % i == 0) {
                n /= i;
                ++cnt;
            }
            if (!first) cout << " * ";
            first = false;
            cout << i;
            if (cnt > 1) cout << "^" << cnt;
        }
    }
    if (n > 1) {
        if (!first) cout << " * ";
        cout << n;
    }
    cout << "\\n";
    return 0;
}
`,
    complexity: 'Thời gian $O(\\sqrt{n})$, Bộ nhớ $O(1)$',
  },
  {
    id: 'cpp-s2-03',
    order: 8,
    title: 'Số thuận nghịch & tổng chữ số',
    topic: 'loops-func',
    difficulty: 'easy',
    statement:
      'Một số nguyên không âm gọi là **số thuận nghịch** (Palindrome number) nếu viết các chữ số của nó theo thứ tự ngược lại ta vẫn nhận được chính số đó (ví dụ: `0`, `7`, `12321`).\n\n' +
      'Cho số nguyên không âm $n$, hãy kiểm tra xem $n$ có phải số thuận nghịch không và tính tổng các chữ số của $n$.',
    inputFormat: 'Một số nguyên không âm $n$.',
    outputFormat: 'In `YES <tổng_chữ_số>` nếu thuận nghịch, ngược lại in `NO <tổng_chữ_số>`.',
    constraints: '$0 \\le n \\le 10^{18}$. Dùng `long long` (hoặc xử lý chuỗi).',
    starterCode: `#include <iostream>
using namespace std;

int main() {
    long long n;
    if (!(cin >> n)) return 0;

    // TODO: Tách từng chữ số để tạo số đảo ngược và tính tổng chữ số

    return 0;
}
`,
    sampleInput: '12321',
    sampleOutput: 'YES 9',
    testCases: [
      { label: 'Thuận nghịch 12321', input: '12321', expectedOutput: 'YES 9' },
      { label: 'Không thuận nghịch 1234', input: '1234', expectedOutput: 'NO 10' },
      { label: 'Biên số 0', input: '0', expectedOutput: 'YES 0' },
      { label: 'Số có số 0 ở giữa', input: '1001', expectedOutput: 'YES 2' },
      { label: 'Số lớn 64-bit', input: '1000000000001', expectedOutput: 'YES 2' },
    ],
    hints: [
      'Lưu lại bản sao `long long orig = n;` trước khi tách chữ số bằng vòng lặp `while (n > 0)`.',
      'Ở mỗi bước: `int d = n % 10; rev = rev * 10 + d; sum += d; n /= 10;`.',
      'Khi `orig == 0`, vòng `while (n > 0)` không chạy, `rev = 0`, `sum = 0`, kết quả vẫn đúng `YES 0`!',
    ],
    solutionCode: `#include <iostream>
using namespace std;

int main() {
    long long n;
    if (!(cin >> n)) return 0;

    long long orig = n;
    long long rev = 0;
    int digitSum = 0;
    while (n > 0) {
        int d = static_cast<int>(n % 10);
        rev = rev * 10 + d;
        digitSum += d;
        n /= 10;
    }

    cout << (rev == orig ? "YES " : "NO ") << digitSum << "\\n";
    return 0;
}
`,
    complexity: 'Thời gian $O(\\log_{10} n)$, Bộ nhớ $O(1)$',
  },
  {
    id: 'cpp-s2-04',
    order: 9,
    title: 'Ước chung lớn nhất & Bội chung nhỏ nhất (Euclid)',
    topic: 'loops-func',
    difficulty: 'medium',
    statement:
      'Cho hai số nguyên dương $a$ và $b$. Hãy tìm **Ước chung lớn nhất** $\\gcd(a, b)$ bằng thuật toán **Euclid** và **Bội chung nhỏ nhất** $\\text{lcm}(a, b)$:\n' +
      '$$\\text{lcm}(a, b) = \\frac{a}{\\gcd(a, b)} \\times b$$',
    inputFormat: 'Một dòng chứa hai số nguyên dương $a, b$.',
    outputFormat: 'Một dòng chứa hai số nguyên `gcd lcm` cách nhau một khoảng trắng.',
    constraints: '$1 \\le a, b \\le 10^9$. Chú ý thứ tự chia trước nhân sau để không bị tràn `long long`.',
    starterCode: `#include <iostream>
using namespace std;

long long gcdEuclid(long long a, long long b) {
    // TODO: Cài đặt thuật toán Euclid
    return 1;
}

int main() {
    long long a, b;
    if (!(cin >> a >> b)) return 0;

    long long g = gcdEuclid(a, b);
    long long l = (a / g) * b;
    cout << g << " " << l << "\\n";
    return 0;
}
`,
    sampleInput: '12 18',
    sampleOutput: '6 36',
    testCases: [
      { label: 'Mẫu 12 và 18', input: '12 18', expectedOutput: '6 36' },
      { label: 'Hai số nguyên tố cùng nhau', input: '7 13', expectedOutput: '1 91' },
      { label: 'Hai số bằng nhau', input: '24 24', expectedOutput: '24 24' },
      { label: 'Biên lớn gần 10^9 (test tràn số)', input: '1000000000 999999999', expectedOutput: '1 999999999000000000' },
      { label: 'Một số chia hết số kia', input: '100 25', expectedOutput: '25 100' },
    ],
    hints: [
      'Thuật toán Euclid lặp: khi `b != 0`, gán `r = a % b; a = b; b = r;`. Khi `b == 0`, trả về `a`.',
      'Tuyệt đối KHÔNG viết `(a * b) / g` vì với $a, b \\approx 10^9$ (hoặc $10^{10}$), `a * b` dễ tràn số trước khi chia!',
      'Hãy viết `(a / g) * b` với kiểu `long long` — kết quả vừa chính xác vừa an toàn.',
    ],
    solutionCode: `#include <iostream>
using namespace std;

long long gcdEuclid(long long a, long long b) {
    while (b != 0) {
        long long r = a % b;
        a = b;
        b = r;
    }
    return a;
}

int main() {
    long long a, b;
    if (!(cin >> a >> b)) return 0;

    long long g = gcdEuclid(a, b);
    long long l = (a / g) * b;
    cout << g << " " << l << "\\n";
    return 0;
}
`,
    complexity: 'Thời gian $O(\\log(\\min(a, b)))$, Bộ nhớ $O(1)$',
  },
  {
    id: 'cpp-s2-05',
    order: 10,
    title: 'Dãy Fibonacci & tìm số Fibo thứ N',
    topic: 'loops-func',
    difficulty: 'medium',
    statement:
      'Dãy Fibonacci được định nghĩa bởi:\n' +
      '$$F_0 = 0, \\quad F_1 = 1, \\quad F_n = F_{n-1} + F_{n-2} \\; (n \\ge 2)$$\n' +
      'Cho số nguyên $N$, hãy tính chính xác giá trị $F_N$ bằng vòng lặp (không dùng đệ quy ngây thơ $O(2^N)$ vì sẽ quá thời gian).',
    inputFormat: 'Một số nguyên $N$.',
    outputFormat: 'Một số nguyên duy nhất là $F_N$.',
    constraints: '$0 \\le N \\le 92$. Bắt buộc dùng `long long` vì $F_{92} \\approx 7.54 \\times 10^{18}$.',
    starterCode: `#include <iostream>
using namespace std;

int main() {
    int n;
    if (!(cin >> n)) return 0;

    // TODO: Tính F_n bằng 2 biến trạng thái (long long)

    return 0;
}
`,
    sampleInput: '10',
    sampleOutput: '55',
    testCases: [
      { label: 'Biên N = 0', input: '0', expectedOutput: '0' },
      { label: 'Biên N = 1', input: '1', expectedOutput: '1' },
      { label: 'Mẫu N = 10', input: '10', expectedOutput: '55' },
      { label: 'Vượt int 32-bit (N = 50)', input: '50', expectedOutput: '12586269025' },
      { label: 'Biên tối đa long long (N = 92)', input: '92', expectedOutput: '7540113804746346429' },
    ],
    hints: [
      'Xử lý trực tiếp 2 trường hợp cơ sở: `if (n == 0) cout << 0;` và `if (n == 1) cout << 1;`.',
      'Dùng 2 biến `long long f0 = 0, f1 = 1;` rồi lặp `i` từ $2$ đến $N$: `long long fn = f0 + f1; f0 = f1; f1 = fn;`.',
      'Cách này chỉ tốn $O(N)$ phép cộng và $O(1)$ bộ nhớ, chạy tức thì ngay cả ở $N = 92$.',
    ],
    solutionCode: `#include <iostream>
using namespace std;

int main() {
    int n;
    if (!(cin >> n)) return 0;

    if (n <= 1) {
        cout << n << "\\n";
        return 0;
    }

    long long f0 = 0, f1 = 1;
    for (int i = 2; i <= n; ++i) {
        long long fn = f0 + f1;
        f0 = f1;
        f1 = fn;
    }
    cout << f1 << "\\n";
    return 0;
}
`,
    complexity: 'Thời gian $O(N)$, Bộ nhớ $O(1)$',
  },

  // ============================================================================
  // CHẶNG 3 — MẢNG 1 CHIỀU & PREFIX SUM (5 BÀI)
  // ============================================================================
  {
    id: 'cpp-s3-01',
    order: 11,
    title: 'Tìm phần tử lớn thứ hai (xử lý trùng nhau)',
    topic: 'array-prefix',
    difficulty: 'easy',
    statement:
      'Cho mảng $n$ số nguyên $a_1, a_2, \\dots, a_n$. Hãy tìm giá trị **lớn thứ hai phân biệt** (tức là phần tử lớn nhất nhưng nhỏ hơn hẳn giá trị lớn nhất của mảng).\n\n' +
      'Nếu mảng không có giá trị lớn thứ hai (ví dụ $n < 2$ hoặc mọi phần tử đều bằng nhau), hãy in `NONE`.',
    inputFormat: 'Dòng 1 chứa số nguyên $n$. Dòng 2 chứa $n$ số nguyên $a_i$.',
    outputFormat: 'Giá trị lớn thứ hai phân biệt, hoặc `NONE` nếu không tồn tại.',
    constraints: '$1 \\le n \\le 10^5$, $-10^9 \\le a_i \\le 10^9$.',
    starterCode: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n;
    if (!(cin >> n)) return 0;
    vector<long long> a(n);
    for (int i = 0; i < n; ++i) cin >> a[i];

    // TODO: Tìm max1 và max2 trong 1 lượt duyệt O(N)

    return 0;
}
`,
    sampleInput: '5\n3 7 7 2 5',
    sampleOutput: '5',
    testCases: [
      { label: 'Có phần tử lớn nhất bị trùng', input: '5\n3 7 7 2 5', expectedOutput: '5' },
      { label: 'Mọi phần tử bằng nhau', input: '4\n5 5 5 5', expectedOutput: 'NONE' },
      { label: 'Mảng toàn số âm', input: '5\n-10 -3 -20 -3 -5', expectedOutput: '-5' },
      { label: 'Biên chỉ có 1 phần tử', input: '1\n42', expectedOutput: 'NONE' },
      { label: 'Mảng tăng dần chuẩn', input: '6\n1 2 3 4 5 6', expectedOutput: '5' },
    ],
    hints: [
      'Đừng khởi tạo `max1 = 0, max2 = 0` vì mảng có thể chứa toàn số âm! Hãy dùng `LLONG_MIN` (thư viện `<climits>`) hoặc cờ `bool hasSecond`.',
      'Với mỗi `x`: nếu `x > max1` thì cập nhật `max2 = max1; max1 = x;`. Ngược lại, nếu `x < max1 && x > max2` thì cập nhật `max2 = x;`.',
      'Điều kiện `x < max1` (chứ không phải `x <= max1`) chính là chìa khóa xử lý các phần tử lớn nhất trùng nhau.',
    ],
    solutionCode: `#include <iostream>
#include <vector>
#include <climits>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    if (!(cin >> n)) return 0;

    long long max1 = LLONG_MIN, max2 = LLONG_MIN;
    bool hasMax1 = false, hasMax2 = false;

    for (int i = 0; i < n; ++i) {
        long long x;
        cin >> x;
        if (!hasMax1 || x > max1) {
            if (hasMax1) {
                max2 = max1;
                hasMax2 = true;
            }
            max1 = x;
            hasMax1 = true;
        } else if (x < max1 && (!hasMax2 || x > max2)) {
            max2 = x;
            hasMax2 = true;
        }
    }

    if (!hasMax2) cout << "NONE\\n";
    else cout << max2 << "\\n";
    return 0;
}
`,
    complexity: 'Thời gian $O(N)$, Bộ nhớ $O(1)$',
  },
  {
    id: 'cpp-s3-02',
    order: 12,
    title: 'Lọc & đếm tần suất xuất hiện',
    topic: 'array-prefix',
    difficulty: 'medium',
    statement:
      'Cho mảng gồm $n$ số nguyên $a_1, a_2, \\dots, a_n$. Hãy thống kê tất cả các giá trị phân biệt cùng số lần xuất hiện của chúng, sắp xếp theo **giá trị tăng dần**.',
    inputFormat: 'Dòng 1 chứa số nguyên $n$. Dòng 2 chứa $n$ số nguyên $a_i$.',
    outputFormat: 'Gồm $k$ dòng (với $k$ là số giá trị phân biệt), mỗi dòng in `giá_trị tần_suất` theo thứ tự giá trị tăng dần.',
    constraints: '$1 \\le n \\le 10^5$, $-10^9 \\le a_i \\le 10^9$ (không dùng mảng đếm trực tiếp vì giá trị có thể âm hoặc rất lớn).',
    starterCode: `#include <iostream>
#include <map>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    if (!(cin >> n)) return 0;

    // TODO: Đếm tần suất và in theo giá trị tăng dần

    return 0;
}
`,
    sampleInput: '6\n4 2 4 1 2 4',
    sampleOutput: '1 1\n2 2\n4 3',
    testCases: [
      { label: 'Mẫu cơ bản', input: '6\n4 2 4 1 2 4', expectedOutput: '1 1\n2 2\n4 3' },
      { label: 'Có số âm và số 0', input: '5\n-5 -5 0 3 0', expectedOutput: '-5 2\n0 2\n3 1' },
      { label: 'Biên 1 phần tử', input: '1\n99', expectedOutput: '99 1' },
      { label: 'Tất cả giống nhau', input: '4\n7 7 7 7', expectedOutput: '7 4' },
      { label: 'Nhiều cặp trùng nhau', input: '5\n10 5 10 5 1', expectedOutput: '1 1\n5 2\n10 2' },
    ],
    hints: [
      'Cách 1 (STL `std::map`): `map<long long, int> freq;` tự động giữ khóa theo thứ tự tăng dần. Chỉ cần `freq[x]++`.',
      'Cách 2 (Sort + Gom nhóm): `sort(a.begin(), a.end())`, sau đó duyệt 1 lượt đếm độ dài mỗi đoạn giá trị giống nhau liên tiếp.',
      'Cả 2 cách đều đạt $O(N \\log N)$, hoạt động hoàn hảo với số âm và giá trị lên đến $10^9$.',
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

    for (const auto& [val, cnt] : freq) {
        cout << val << " " << cnt << "\\n";
    }
    return 0;
}
`,
    complexity: 'Thời gian $O(N \\log N)$, Bộ nhớ $O(N)$',
  },
  {
    id: 'cpp-s3-03',
    order: 13,
    title: 'Dịch xoay mảng phải k bước',
    topic: 'array-prefix',
    difficulty: 'medium',
    statement:
      'Cho mảng $n$ số nguyên và một số nguyên không âm $k$. Hãy dịch xoay vòng toàn bộ mảng sang **phải** đúng $k$ bước (phần tử cuối sẽ vòng lên đầu mảng ở mỗi bước).\n\n' +
      'Ví dụ: `[1, 2, 3, 4, 5]` xoay phải $k = 2$ bước thành `[4, 5, 1, 2, 3]`.',
    inputFormat: 'Dòng 1 chứa $n$ và $k$. Dòng 2 chứa $n$ số nguyên của mảng.',
    outputFormat: 'Một dòng chứa $n$ số nguyên sau khi xoay, cách nhau bởi khoảng trắng.',
    constraints: '$1 \\le n \\le 10^5$, $0 \\le k \\le 10^9$. Hãy tối ưu $O(N)$ bằng phép lấy dư $k \\bmod n$.',
    starterCode: `#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    long long k;
    if (!(cin >> n >> k)) return 0;
    vector<int> a(n);
    for (int i = 0; i < n; ++i) cin >> a[i];

    // TODO: Xoay mảng sang phải k bước

    return 0;
}
`,
    sampleInput: '5 2\n1 2 3 4 5',
    sampleOutput: '4 5 1 2 3',
    testCases: [
      { label: 'Mẫu xoay phải 2 bước', input: '5 2\n1 2 3 4 5', expectedOutput: '4 5 1 2 3' },
      { label: 'Biên k = 0', input: '5 0\n1 2 3 4 5', expectedOutput: '1 2 3 4 5' },
      { label: 'Biên k > n (k = 12)', input: '5 12\n1 2 3 4 5', expectedOutput: '4 5 1 2 3' },
      { label: 'Biên n = 1, k = 10^9', input: '1 1000000000\n9', expectedOutput: '9' },
      { label: 'Xoay phải 3 bước', input: '4 3\n10 20 30 40', expectedOutput: '20 30 40 10' },
    ],
    hints: [
      'Xoay $n$ bước thì mảng quay về y hệt ban đầu, nên bước đầu tiên luôn là `k %= n;`.',
      'Kỹ thuật 3 lần đảo ngược (không tốn thêm mảng phụ, $O(1)$ bộ nhớ): đảo cả mảng, đảo $k$ phần tử đầu, rồi đảo $n-k$ phần tử còn lại.',
      'Hoặc đơn giản hơn nữa: sau khi xoay phải $k$ bước, phần tử đứng ở chỉ số `i` mới chính là `a[(i - k + n) % n]`.',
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
    vector<int> a(n);
    for (int i = 0; i < n; ++i) cin >> a[i];

    int shift = static_cast<int>(k % n);
    if (shift > 0) {
        reverse(a.begin(), a.end());
        reverse(a.begin(), a.begin() + shift);
        reverse(a.begin() + shift, a.end());
    }

    for (int i = 0; i < n; ++i) {
        if (i > 0) cout << ' ';
        cout << a[i];
    }
    cout << "\\n";
    return 0;
}
`,
    complexity: 'Thời gian $O(N)$, Bộ nhớ $O(1)$ phụ trợ',
  },
  {
    id: 'cpp-s3-04',
    order: 14,
    title: 'Truy vấn tổng đoạn [L, R] bằng Prefix Sum',
    topic: 'array-prefix',
    difficulty: 'medium',
    statement:
      'Cho mảng $n$ số nguyên $a_1, a_2, \\dots, a_n$ và $q$ truy vấn. Mỗi truy vấn gồm hai chỉ số $L, R$ ($1 \\le L \\le R \\le n$), yêu cầu tính tổng:\n' +
      '$$S(L, R) = \\sum_{i=L}^{R} a_i$$\n' +
      'Hãy dùng **mảng cộng dồn (Prefix Sum)** $P[i] = a_1 + \\dots + a_i$ để trả lời mỗi truy vấn trong $O(1)$.',
    inputFormat:
      'Dòng 1 gồm $n, q$. Dòng 2 gồm $n$ số nguyên $a_1 \\dots a_n$. $q$ dòng tiếp theo mỗi dòng chứa 2 số nguyên $L, R$.',
    outputFormat: 'Gồm $q$ dòng, dòng thứ $j$ là kết quả tổng đoạn của truy vấn thứ $j$.',
    constraints: '$1 \\le n, q \\le 10^5$, $|a_i| \\le 10^9$. Dùng `long long` cho mảng cộng dồn.',
    starterCode: `#include <iostream>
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
        // TODO: Xây dựng mảng cộng dồn pref[i]
    }

    while (q--) {
        int l, r;
        cin >> l >> r;
        // TODO: In tổng đoạn [l, r] trong O(1)
    }
    return 0;
}
`,
    sampleInput: '5 3\n2 -1 4 3 5\n1 3\n2 5\n4 4',
    sampleOutput: '5\n11\n3',
    testCases: [
      { label: 'Mẫu 3 truy vấn hỗn hợp', input: '5 3\n2 -1 4 3 5\n1 3\n2 5\n4 4', expectedOutput: '5\n11\n3' },
      { label: 'Tổng vượt int 32-bit', input: '4 2\n1000000000 1000000000 1000000000 1000000000\n1 4\n2 3', expectedOutput: '4000000000\n2000000000' },
      { label: 'Mảng toàn số âm', input: '3 2\n-5 -2 -8\n1 3\n2 2', expectedOutput: '-15\n-2' },
      { label: 'Biên n = 1, q = 1', input: '1 1\n7\n1 1', expectedOutput: '7' },
    ],
    hints: [
      'Đặt `pref[0] = 0` và `pref[i] = pref[i - 1] + a[i]` với $i = 1 \\dots n$.',
      'Khi đó tổng đoạn $[L, R]$ là `pref[R] - pref[L - 1]` — không cần vòng lặp bên trong truy vấn!',
      'Dùng `ios::sync_with_stdio(false); cin.tie(nullptr);` để tăng tốc nhập xuất khi $q = 10^5$.',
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
        cout << (pref[r] - pref[l - 1]) << "\\n";
    }
    return 0;
}
`,
    complexity: 'Thời gian $O(N + Q)$, Bộ nhớ $O(N)$',
  },
  {
    id: 'cpp-s3-05',
    order: 15,
    title: 'Dãy con liên tiếp có tổng lớn nhất (Kadane)',
    topic: 'array-prefix',
    difficulty: 'hard',
    statement:
      'Cho mảng $n$ số nguyên $a_1, a_2, \\dots, a_n$ (có thể chứa cả số dương, số 0 và số âm). Hãy tìm **tổng lớn nhất** của một **dãy con liên tiếp khác rỗng** (tức phải chọn ít nhất 1 phần tử).\n\n' +
      'Ví dụ với mảng `[-2, 1, -3, 4, -1, 2, 1, -5, 4]`, dãy con `[4, -1, 2, 1]` có tổng lớn nhất bằng `6`.',
    inputFormat: 'Dòng 1 là số nguyên $n$. Dòng 2 là $n$ số nguyên $a_i$.',
    outputFormat: 'Một số nguyên duy nhất là tổng lớn nhất tìm được.',
    constraints: '$1 \\le n \\le 2 \\cdot 10^5$, $-10^9 \\le a_i \\le 10^9$. Yêu cầu thuật toán Kadane $O(N)$.',
    starterCode: `#include <iostream>
#include <algorithm>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    if (!(cin >> n)) return 0;

    // TODO: Cài đặt thuật toán Kadane O(N), nhớ xử lý mảng toàn số âm

    return 0;
}
`,
    sampleInput: '9\n-2 1 -3 4 -1 2 1 -5 4',
    sampleOutput: '6',
    testCases: [
      { label: 'Mẫu kinh điển Kadane', input: '9\n-2 1 -3 4 -1 2 1 -5 4', expectedOutput: '6' },
      { label: 'Bẫy mảng toàn số âm', input: '4\n-5 -2 -9 -3', expectedOutput: '-2' },
      { label: 'Biên 1 phần tử âm', input: '1\n-100', expectedOutput: '-100' },
      { label: 'Mảng toàn số dương', input: '5\n1 2 3 4 5', expectedOutput: '15' },
      { label: 'Đoạn tối ưu ở đầu mảng', input: '6\n5 -2 3 -1 2 -10', expectedOutput: '7' },
    ],
    hints: [
      'Gọi `cur` là tổng lớn nhất của dãy con liên tiếp kết thúc tại vị trí $i$. Công thức chuyển trạng thái: `cur = max(a[i], cur + a[i])`.',
      'Khởi tạo `cur = a[0]` và `best = a[0]` thay vì `0`! Nhờ vậy nếu mảng toàn số âm, đáp án vẫn là phần tử lớn nhất trong mảng.',
      'Cập nhật `best = max(best, cur)` ở mỗi bước duyệt từ phần tử thứ 2 đến $n$.',
    ],
    solutionCode: `#include <iostream>
#include <algorithm>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    if (!(cin >> n)) return 0;

    long long x;
    cin >> x;
    long long cur = x;
    long long best = x;

    for (int i = 1; i < n; ++i) {
        cin >> x;
        cur = max(x, cur + x);
        best = max(best, cur);
    }

    cout << best << "\\n";
    return 0;
}
`,
    complexity: 'Thời gian $O(N)$, Bộ nhớ $O(1)$',
  },

  // ============================================================================
  // CHẶNG 4 — MẢNG 2 CHIỀU, CHUỖI & THUẬT TOÁN (5 BÀI)
  // ============================================================================
  {
    id: 'cpp-s4-01',
    order: 16,
    title: 'Đường chéo chính/phụ & xoay ma trận 90°',
    topic: 'matrix-string-algo',
    difficulty: 'medium',
    statement:
      'Cho ma trận vuông $A$ kích thước $n \\times n$. Hãy thực hiện hai yêu cầu:\n\n' +
      '1. Tính **tổng đường chéo chính** ($i = j$) và **tổng đường chéo phụ** ($i + j = n - 1$).\n' +
      '2. In ra ma trận $A$ sau khi **xoay $90^\\circ$ theo chiều kim đồng hồ**.',
    inputFormat: 'Dòng 1 là số nguyên $n$. $n$ dòng sau mỗi dòng gồm $n$ số nguyên.',
    outputFormat:
      'Dòng 1 in hai số nguyên `mainDiag secDiag`. $n$ dòng tiếp theo in ma trận sau khi xoay $90^\\circ$ theo chiều kim đồng hồ.',
    constraints: '$1 \\le n \\le 100$, $|A[i][j]| \\le 10^6$.',
    starterCode: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n;
    if (!(cin >> n)) return 0;
    vector<vector<long long>> a(n, vector<long long>(n));
    for (int i = 0; i < n; ++i)
        for (int j = 0; j < n; ++j)
            cin >> a[i][j];

    // TODO: Tính tổng 2 đường chéo và xoay ma trận 90 độ theo chiều kim đồng hồ

    return 0;
}
`,
    sampleInput: '3\n1 2 3\n4 5 6\n7 8 9',
    sampleOutput: '15 15\n7 4 1\n8 5 2\n9 6 3',
    testCases: [
      { label: 'Ma trận 3x3 chuẩn', input: '3\n1 2 3\n4 5 6\n7 8 9', expectedOutput: '15 15\n7 4 1\n8 5 2\n9 6 3' },
      { label: 'Ma trận 2x2', input: '2\n1 2\n3 4', expectedOutput: '5 5\n3 1\n4 2' },
      { label: 'Biên ma trận 1x1', input: '1\n42', expectedOutput: '42 42\n42' },
      { label: 'Có phần tử âm', input: '2\n-1 5\n2 3', expectedOutput: '2 7\n2 -1\n3 5' },
    ],
    hints: [
      'Với chỉ số $0 \\dots n-1$: đường chéo chính gồm `a[i][i]`, đường chéo phụ gồm `a[i][n - 1 - i]`.',
      'Khi xoay $90^\\circ$ theo chiều kim đồng hồ: phần tử tại `(i, j)` trong ma trận mới chính là `a[n - 1 - j][i]` của ma trận cũ.',
      'Hoặc xoay tại chỗ: chuyển vị ma trận (`swap(a[i][j], a[j][i])` với `j > i`) rồi đảo ngược từng hàng.',
    ],
    solutionCode: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n;
    if (!(cin >> n)) return 0;
    vector<vector<long long>> a(n, vector<long long>(n));
    for (int i = 0; i < n; ++i)
        for (int j = 0; j < n; ++j)
            cin >> a[i][j];

    long long mainDiag = 0, secDiag = 0;
    for (int i = 0; i < n; ++i) {
        mainDiag += a[i][i];
        secDiag += a[i][n - 1 - i];
    }

    cout << mainDiag << " " << secDiag << "\\n";
    for (int i = 0; i < n; ++i) {
        for (int j = 0; j < n; ++j) {
            if (j > 0) cout << ' ';
            cout << a[n - 1 - j][i];
        }
        cout << "\\n";
    }
    return 0;
}
`,
    complexity: 'Thời gian $O(N^2)$, Bộ nhớ $O(N^2)$',
  },
  {
    id: 'cpp-s4-02',
    order: 17,
    title: 'Tìm điểm yên ngựa trên ma trận',
    topic: 'matrix-string-algo',
    difficulty: 'medium',
    statement:
      'Cho ma trận $A$ gồm $m$ hàng, $n$ cột. Phần tử $A[r][c]$ được gọi là **điểm yên ngựa** (Saddle Point) nếu nó đồng thời là **giá trị nhỏ nhất trên hàng $r$** và là **giá trị lớn nhất trên cột $c$**.\n\n' +
      'Hãy tìm tất cả các điểm yên ngựa trên ma trận (đánh số hàng và cột từ $1$).',
    inputFormat: 'Dòng 1 chứa hai số nguyên $m, n$. $m$ dòng sau mỗi dòng gồm $n$ số nguyên.',
    outputFormat:
      'Mỗi điểm yên ngựa in trên một dòng theo thứ tự từ trên xuống dưới, từ trái sang phải với dạng `r c val`. Nếu không tồn tại, in `NONE`.',
    constraints: '$1 \\le m, n \\le 100$, $|A[r][c]| \\le 10^9$.',
    starterCode: `#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

int main() {
    int m, n;
    if (!(cin >> m >> n)) return 0;
    vector<vector<long long>> a(m, vector<long long>(n));
    for (int i = 0; i < m; ++i)
        for (int j = 0; j < n; ++j)
            cin >> a[i][j];

    // TODO: Tính rowMin[i], colMax[j] và tìm các điểm yên ngựa

    return 0;
}
`,
    sampleInput: '3 3\n1 2 3\n4 5 6\n7 8 9',
    sampleOutput: '3 1 7',
    testCases: [
      { label: 'Ma trận 3x3 có 1 yên ngựa', input: '3 3\n1 2 3\n4 5 6\n7 8 9', expectedOutput: '3 1 7' },
      { label: 'Không có điểm yên ngựa', input: '2 2\n1 4\n3 2', expectedOutput: 'NONE' },
      { label: 'Ma trận chữ nhật 2x3', input: '2 3\n3 7 8\n9 11 13', expectedOutput: '2 1 9' },
      { label: 'Biên ma trận bằng nhau hết', input: '2 2\n5 5\n5 5', expectedOutput: '1 1 5\n1 2 5\n2 1 5\n2 2 5' },
    ],
    hints: [
      'Tính trước 2 mảng phụ: `rowMin[i]` (nhỏ nhất hàng $i$) và `colMax[j]` (lớn nhất cột $j$).',
      'Khi đó phần tử `(i, j)` là điểm yên ngựa khi và chỉ khi `a[i][j] == rowMin[i] && a[i][j] == colMax[j]`.',
      'Nhớ in chỉ số theo quy ước bắt đầu từ 1: `(i + 1) << " " << (j + 1) << " " << a[i][j]`.',
    ],
    solutionCode: `#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

int main() {
    int m, n;
    if (!(cin >> m >> n)) return 0;
    vector<vector<long long>> a(m, vector<long long>(n));
    for (int i = 0; i < m; ++i)
        for (int j = 0; j < n; ++j)
            cin >> a[i][j];

    vector<long long> rowMin(m), colMax(n);
    for (int i = 0; i < m; ++i) {
        rowMin[i] = a[i][0];
        for (int j = 1; j < n; ++j) rowMin[i] = min(rowMin[i], a[i][j]);
    }
    for (int j = 0; j < n; ++j) {
        colMax[j] = a[0][j];
        for (int i = 1; i < m; ++i) colMax[j] = max(colMax[j], a[i][j]);
    }

    bool found = false;
    for (int i = 0; i < m; ++i) {
        for (int j = 0; j < n; ++j) {
            if (a[i][j] == rowMin[i] && a[i][j] == colMax[j]) {
                cout << (i + 1) << " " << (j + 1) << " " << a[i][j] << "\\n";
                found = true;
            }
        }
    }
    if (!found) cout << "NONE\\n";
    return 0;
}
`,
    complexity: 'Thời gian $O(M \\cdot N)$, Bộ nhớ $O(M \\cdot N)$',
  },
  {
    id: 'cpp-s4-03',
    order: 18,
    title: 'Chuẩn hóa họ tên (xóa khoảng trắng & viết hoa đầu từ)',
    topic: 'matrix-string-algo',
    difficulty: 'easy',
    statement:
      'Cho một xâu họ tên chưa chuẩn (chữ cái Latinh không dấu và nhiều khoảng trắng thừa ở đầu, cuối hoặc giữa các từ). Hãy chuẩn hóa xâu sao cho:\n\n' +
      '- Không có khoảng trắng đầu/cuối xâu.\n' +
      '- Giữa hai từ liên tiếp chỉ có đúng **1** dấu cách.\n' +
      '- Chữ cái đầu mỗi từ viết HOA, các chữ cái còn lại của từ viết thường.',
    inputFormat: 'Một dòng chứa chuỗi họ tên $s$.',
    outputFormat: 'Chuỗi họ tên sau khi đã chuẩn hóa.',
    constraints: 'Độ dài $1 \\le |s| \\le 10^4$, chứa chữ cái Latinh và khoảng trắng.',
    starterCode: `#include <iostream>
#include <string>
#include <sstream>
#include <cctype>
using namespace std;

int main() {
    string line;
    if (!getline(cin, line)) return 0;

    // TODO: Tách từ bằng stringstream và chuẩn hóa từng từ

    return 0;
}
`,
    sampleInput: '   nGuYeN   vAn   An  ',
    sampleOutput: 'Nguyen Van An',
    testCases: [
      { label: 'Nhiều khoảng trắng thừa + hoa thường lộn xộn', input: '   nGuYeN   vAn   An  ', expectedOutput: 'Nguyen Van An' },
      { label: 'Chữ in hoa toàn bộ từ đầu', input: 'TRAN thi   bich', expectedOutput: 'Tran Thi Bich' },
      { label: 'Chỉ có 1 từ kèm khoảng trắng', input: '   aLENA   ', expectedOutput: 'Alena' },
      { label: 'Ba từ nhiều dấu cách', input: 'hoang    MINH  tuan', expectedOutput: 'Hoang Minh Tuan' },
      { label: 'Biên 1 ký tự đơn', input: 'x', expectedOutput: 'X' },
    ],
    hints: [
      'Dùng `stringstream ss(line); string word; while (ss >> word)` sẽ tự động bỏ sạch mọi khoảng trắng thừa!',
      'Với mỗi `word`: chuyển toàn bộ ký tự sang chữ thường bằng `tolower((unsigned char)c)`, rồi chuyển `word[0]` sang `toupper((unsigned char)word[0])`.',
      'Nối các từ lại với đúng 1 khoảng trắng ở giữa bằng cờ `bool first = true;`.',
    ],
    solutionCode: `#include <iostream>
#include <string>
#include <sstream>
#include <cctype>
using namespace std;

int main() {
    string line;
    if (!getline(cin, line)) return 0;

    stringstream ss(line);
    string word;
    bool first = true;
    while (ss >> word) {
        for (char& c : word) {
            c = static_cast<char>(tolower(static_cast<unsigned char>(c)));
        }
        word[0] = static_cast<char>(toupper(static_cast<unsigned char>(word[0])));
        if (!first) cout << ' ';
        first = false;
        cout << word;
    }
    cout << "\\n";
    return 0;
}
`,
    complexity: 'Thời gian $O(|s|)$, Bộ nhớ $O(|s|)$',
  },
  {
    id: 'cpp-s4-04',
    order: 19,
    title: 'Kiểm tra chuỗi đối xứng bỏ khoảng trắng & hoa thường',
    topic: 'matrix-string-algo',
    difficulty: 'medium',
    statement:
      'Cho một dòng văn bản $s$. Hãy kiểm tra xem sau khi **bỏ qua mọi khoảng trắng và dấu câu** (chỉ giữ lại chữ cái và chữ số) và **không phân biệt chữ hoa/thường**, chuỗi còn lại có phải là chuỗi đối xứng (Palindrome) hay không.',
    inputFormat: 'Một dòng chứa chuỗi $s$.',
    outputFormat: 'In `YES` nếu đối xứng, ngược lại in `NO`.',
    constraints: '$1 \\le |s| \\le 10^5$.',
    starterCode: `#include <iostream>
#include <string>
#include <cctype>
using namespace std;

int main() {
    string s;
    if (!getline(cin, s)) return 0;

    // TODO: Kiểm tra đối xứng bằng kỹ thuật 2 con trỏ (Two Pointers)

    return 0;
}
`,
    sampleInput: 'A man a plan a canal Panama',
    sampleOutput: 'YES',
    testCases: [
      { label: 'Câu đối xứng kinh điển', input: 'A man a plan a canal Panama', expectedOutput: 'YES' },
      { label: 'Không đối xứng', input: 'Race a car', expectedOutput: 'NO' },
      { label: 'Có dấu phẩy & chấm than', input: 'No lemon, no melon!', expectedOutput: 'YES' },
      { label: 'Chuỗi chữ số đối xứng', input: '12321', expectedOutput: 'YES' },
      { label: 'Câu bình thường', input: 'Hello World', expectedOutput: 'NO' },
    ],
    hints: [
      'Cách 1 (2 con trỏ, $O(1)$ bộ nhớ): đặt `l = 0, r = s.size() - 1`. Bỏ qua các ký tự `!isalnum((unsigned char)s[l])` và tương tự cho `r`.',
      'So sánh `tolower((unsigned char)s[l])` với `tolower((unsigned char)s[r])`. Nếu khác nhau thì in `NO` ngay.',
      'Cách 2: tạo chuỗi mới `clean` chỉ gồm các ký tự `isalnum` viết thường, rồi so sánh `clean[i]` với `clean[m - 1 - i]`.',
    ],
    solutionCode: `#include <iostream>
#include <string>
#include <cctype>
using namespace std;

int main() {
    string s;
    if (!getline(cin, s)) return 0;

    int l = 0;
    int r = static_cast<int>(s.size()) - 1;
    bool ok = true;

    while (l < r) {
        while (l < r && !isalnum(static_cast<unsigned char>(s[l]))) ++l;
        while (l < r && !isalnum(static_cast<unsigned char>(s[r]))) --r;
        if (tolower(static_cast<unsigned char>(s[l])) != tolower(static_cast<unsigned char>(s[r]))) {
            ok = false;
            break;
        }
        ++l;
        --r;
    }

    cout << (ok ? "YES" : "NO") << "\\n";
    return 0;
}
`,
    complexity: 'Thời gian $O(|s|)$, Bộ nhớ $O(1)$',
  },
  {
    id: 'cpp-s4-05',
    order: 20,
    title: 'Tìm kiếm nhị phân vị trí xuất hiện đầu tiên',
    topic: 'matrix-string-algo',
    difficulty: 'hard',
    statement:
      'Cho mảng $n$ số nguyên đã sắp xếp **không giảm** $a_1 \\le a_2 \\le \\dots \\le a_n$ (có thể có nhiều phần tử trùng nhau) và $q$ truy vấn.\n\n' +
      'Với mỗi giá trị $x$, hãy dùng **Tìm kiếm nhị phân (Binary Search)** để tìm **vị trí xuất hiện đầu tiên** (đánh số từ $1$) của $x$ trong mảng. Nếu $x$ không tồn tại trong mảng, in `-1`.',
    inputFormat:
      'Dòng 1 gồm $n, q$. Dòng 2 gồm $n$ số nguyên đã sắp xếp không giảm. $q$ dòng tiếp theo mỗi dòng chứa một số nguyên $x$.',
    outputFormat: 'Gồm $q$ dòng, mỗi dòng là vị trí xuất hiện đầu tiên (1-based) của $x$, hoặc `-1` nếu không tìm thấy.',
    constraints: '$1 \\le n, q \\le 10^5$, $|a_i|, |x| \\le 10^9$. Yêu cầu $O(\\log N)$ cho mỗi truy vấn.',
    starterCode: `#include <iostream>
#include <vector>
using namespace std;

int firstOccurrence(const vector<long long>& a, long long x) {
    // TODO: Cài đặt Binary Search tìm vị trí đầu tiên (trả về 1-based hoặc -1)
    return -1;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n, q;
    if (!(cin >> n >> q)) return 0;
    vector<long long> a(n);
    for (int i = 0; i < n; ++i) cin >> a[i];

    while (q--) {
        long long x;
        cin >> x;
        cout << firstOccurrence(a, x) << "\\n";
    }
    return 0;
}
`,
    sampleInput: '6 4\n1 2 2 2 5 9\n2\n5\n3\n9',
    sampleOutput: '2\n5\n-1\n6',
    testCases: [
      { label: 'Mẫu có nhiều phần tử trùng', input: '6 4\n1 2 2 2 5 9\n2\n5\n3\n9', expectedOutput: '2\n5\n-1\n6' },
      { label: 'Toàn bộ mảng giống nhau', input: '5 3\n4 4 4 4 4\n4\n3\n5', expectedOutput: '1\n-1\n-1' },
      { label: 'Biên mảng 1 phần tử', input: '1 2\n10\n10\n0', expectedOutput: '1\n-1' },
      { label: 'Mảng có số âm', input: '5 3\n-10 -5 -5 0 7\n-5\n-10\n7', expectedOutput: '2\n1\n5' },
    ],
    hints: [
      'Khởi tạo `l = 0, r = n - 1, ans = -1`. Tính `mid = l + (r - l) / 2` để tránh tràn số khi `l + r` lớn.',
      'Khi `a[mid] == x`: ĐỪNG `return` ngay! Hãy ghi nhận `ans = mid` rồi tiếp tục thu hẹp sang trái `r = mid - 1` để tìm vị trí sớm hơn.',
      'Nhớ cộng thêm 1 vào `ans` khi trả kết quả vì đề bài đánh số vị trí từ 1 (nếu `ans == -1` giữ nguyên `-1`).',
    ],
    solutionCode: `#include <iostream>
#include <vector>
using namespace std;

int firstOccurrence(const vector<long long>& a, long long x) {
    int l = 0;
    int r = static_cast<int>(a.size()) - 1;
    int ans = -1;
    while (l <= r) {
        int mid = l + (r - l) / 2;
        if (a[mid] == x) {
            ans = mid;
            r = mid - 1;
        } else if (a[mid] < x) {
            l = mid + 1;
        } else {
            r = mid - 1;
        }
    }
    return ans == -1 ? -1 : ans + 1;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n, q;
    if (!(cin >> n >> q)) return 0;
    vector<long long> a(n);
    for (int i = 0; i < n; ++i) cin >> a[i];

    while (q--) {
        long long x;
        cin >> x;
        cout << firstOccurrence(a, x) << "\\n";
    }
    return 0;
}
`,
    complexity: 'Thời gian $O((N + Q) \\log N)$ hoặc $O(N + Q \\log N)$, Bộ nhớ $O(N)$',
  },

  // ============================================================================
  // CHẶNG 5 — SỐ HỌC, BITWISE & ĐỆ QUY (5 BÀI)
  // ============================================================================
  {
    id: 'cpp-s5-01',
    order: 21,
    title: 'Kiểm tra lũy thừa của 2 & đếm số bit 1',
    topic: 'math-bit-rec',
    difficulty: 'easy',
    statement:
      'Cho số nguyên không âm $n$. Bằng các phép toán thao tác bit (Bitwise), hãy xác định:\n\n' +
      '1. $n$ có phải là **lũy thừa đúng của $2$** (tức tồn tại số nguyên $k \\ge 0$ sao cho $n = 2^k$) hay không.\n' +
      '2. Tổng số lượng **bit `1`** trong biểu diễn nhị phân của $n$ (Popcount).',
    inputFormat: 'Một dòng chứa số nguyên không âm $n$.',
    outputFormat: 'In `YES <số_bit_1>` nếu $n$ là lũy thừa của 2, ngược lại in `NO <số_bit_1>`.',
    constraints: '$0 \\le n \\le 10^{18}$. Dùng `unsigned long long` hoặc `long long` và cẩn thận với trường hợp biên $n = 0$.',
    starterCode: `#include <iostream>
using namespace std;

int main() {
    unsigned long long n;
    if (!(cin >> n)) return 0;

    // TODO: Kiểm tra lũy thừa của 2 bằng phép & và đếm số bit 1

    return 0;
}
`,
    sampleInput: '16',
    sampleOutput: 'YES 1',
    testCases: [
      { label: 'Lũy thừa của 2 (16 = 2^4)', input: '16', expectedOutput: 'YES 1' },
      { label: 'Biên n = 0 (không phải 2^k)', input: '0', expectedOutput: 'NO 0' },
      { label: 'Biên n = 1 (2^0)', input: '1', expectedOutput: 'YES 1' },
      { label: 'Nhiều bit 1 (15 = 1111_2)', input: '15', expectedOutput: 'NO 4' },
      { label: 'Lũy thừa lớn 64-bit (2^60)', input: '1152921504606846976', expectedOutput: 'YES 1' },
    ],
    hints: [
      'Một số nguyên dương $n > 0$ là lũy thừa của $2$ khi và chỉ khi nó có duy nhất một bit `1`, tương đương điều kiện `n > 0 && (n & (n - 1)) == 0`.',
      'Thuật toán Brian Kernighan: lặp `while (x > 0) { x &= (x - 1); ++cnt; }` — mỗi lần xóa đúng 1 bit `1` thấp nhất!',
      'Với GCC/Clang, có thể dùng sẵn hàm nội tại `__builtin_popcountll(n)` cho kiểu `unsigned long long`.',
    ],
    solutionCode: `#include <iostream>
using namespace std;

int main() {
    unsigned long long n;
    if (!(cin >> n)) return 0;

    bool isPow2 = (n > 0) && ((n & (n - 1)) == 0);
    int bits = __builtin_popcountll(n);

    cout << (isPow2 ? "YES " : "NO ") << bits << "\\n";
    return 0;
}
`,
    complexity: 'Thời gian $O(1)$ (hoặc $O(\\text{popcount}(n))$), Bộ nhớ $O(1)$',
  },
  {
    id: 'cpp-s5-02',
    order: 22,
    title: 'Lũy thừa nhị phân (a^b) % MOD',
    topic: 'math-bit-rec',
    difficulty: 'medium',
    statement:
      'Cho hai số nguyên không âm $a$ và $b$. Hãy tính giá trị:\n' +
      '$$a^b \\bmod (10^9 + 7)$$\n' +
      'bằng thuật toán **Lũy thừa nhị phân (Binary Exponentiation)** trong độ phức tạp $O(\\log b)$. Quy ước $0^0 = 1$.',
    inputFormat: 'Một dòng chứa hai số nguyên không âm $a$ và $b$.',
    outputFormat: 'Một số nguyên duy nhất là phần dư của $a^b$ khi chia cho $10^9 + 7$.',
    constraints: '$0 \\le a, b \\le 10^{18}$. Phải lấy dư `a %= MOD` trước khi nhân để không bị tràn `long long`.',
    starterCode: `#include <iostream>
using namespace std;

const long long MOD = 1000000007LL;

long long modPow(long long a, long long b) {
    // TODO: Cài đặt lũy thừa nhị phân theo từng bit của b
    return 1;
}

int main() {
    long long a, b;
    if (!(cin >> a >> b)) return 0;
    cout << modPow(a, b) << "\\n";
    return 0;
}
`,
    sampleInput: '2 10',
    sampleOutput: '1024',
    testCases: [
      { label: 'Mẫu 2^10', input: '2 10', expectedOutput: '1024' },
      { label: 'Biên số mũ 0 (3^0)', input: '3 0', expectedOutput: '1' },
      { label: 'Biên cơ số 0 (0^5)', input: '0 5', expectedOutput: '0' },
      { label: 'Số mũ lớn 10^9 (2^(10^9))', input: '2 1000000000', expectedOutput: '140625001' },
      { label: 'Cơ số lớn 10^18 (test a %= MOD)', input: '1000000000000000000 3', expectedOutput: '117649' },
    ],
    hints: [
      'Luôn chuẩn hóa `a %= MOD;` ngay từ đầu. Nếu quên bước này, `a * a` sẽ tràn `long long` ngay khi $a > 3 \\cdot 10^9$.',
      'Khởi tạo `res = 1`. Chừng nào `b > 0`: nếu bit cuối của `b` là 1 (`b & 1`), cập nhật `res = (res * a) % MOD`. Sau đó bình phương `a = (a * a) % MOD` và dịch phải `b >>= 1`.',
      'Với $b = 0$, vòng lặp không chạy và trả về `res = 1` (khớp quy ước $0^0 = 1$ và $a^0 = 1$).',
    ],
    solutionCode: `#include <iostream>
using namespace std;

const long long MOD = 1000000007LL;

long long modPow(long long a, long long b) {
    a %= MOD;
    long long res = 1;
    while (b > 0) {
        if (b & 1LL) res = (res * a) % MOD;
        a = (a * a) % MOD;
        b >>= 1;
    }
    return res;
}

int main() {
    long long a, b;
    if (!(cin >> a >> b)) return 0;
    cout << modPow(a, b) << "\\n";
    return 0;
}
`,
    complexity: 'Thời gian $O(\\log b)$, Bộ nhớ $O(1)$',
  },
  {
    id: 'cpp-s5-03',
    order: 23,
    title: 'Liệt kê số nguyên tố trong [1, N] bằng Sàng Eratosthenes',
    topic: 'math-bit-rec',
    difficulty: 'medium',
    statement:
      'Cho số nguyên dương $N$. Hãy cài đặt **Sàng nguyên tố Eratosthenes** để liệt kê tất cả các số nguyên tố thuộc đoạn $[1, N]$ theo thứ tự tăng dần.',
    inputFormat: 'Một số nguyên dương $N$.',
    outputFormat:
      'Một dòng gồm các số nguyên tố trong $[1, N]$ cách nhau đúng một khoảng trắng. Nếu không có số nguyên tố nào, in `NONE`.',
    constraints: '$1 \\le N \\le 10^5$.',
    starterCode: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    if (!(cin >> n)) return 0;

    // TODO: Cài đặt Sàng Eratosthenes và liệt kê các số nguyên tố <= n

    return 0;
}
`,
    sampleInput: '20',
    sampleOutput: '2 3 5 7 11 13 17 19',
    testCases: [
      { label: 'Mẫu N = 20', input: '20', expectedOutput: '2 3 5 7 11 13 17 19' },
      { label: 'Biên N = 1 (không có số nguyên tố)', input: '1', expectedOutput: 'NONE' },
      { label: 'Biên N = 2', input: '2', expectedOutput: '2' },
      { label: 'N = 10', input: '10', expectedOutput: '2 3 5 7' },
      { label: 'N = 50', input: '50', expectedOutput: '2 3 5 7 11 13 17 19 23 29 31 37 41 43 47' },
    ],
    hints: [
      'Tạo mảng đánh dấu `vector<bool> isPrime(n + 1, true);` và đặt `isPrime[0] = isPrime[1] = false;` (nếu `n >= 1`).',
      'Duyệt `p` từ $2$ đến khi `1LL * p * p <= n`: nếu `isPrime[p]` đúng, đánh dấu toàn bộ bội `j = p * p, p * p + p, ... <= n` là `false`.',
      'Chú ý không in khoảng trắng thừa ở cuối dòng — dùng biến cờ `bool first = true;` khi xuất kết quả.',
    ],
    solutionCode: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    if (!(cin >> n)) return 0;

    if (n < 2) {
        cout << "NONE\\n";
        return 0;
    }

    vector<bool> isPrime(n + 1, true);
    isPrime[0] = isPrime[1] = false;
    for (int p = 2; 1LL * p * p <= n; ++p) {
        if (isPrime[p]) {
            for (int j = p * p; j <= n; j += p) {
                isPrime[j] = false;
            }
        }
    }

    bool first = true;
    for (int i = 2; i <= n; ++i) {
        if (isPrime[i]) {
            if (!first) cout << ' ';
            first = false;
            cout << i;
        }
    }
    cout << "\\n";
    return 0;
}
`,
    complexity: 'Thời gian $O(N \\log \\log N)$, Bộ nhớ $O(N)$',
  },
  {
    id: 'cpp-s5-04',
    order: 24,
    title: 'Đổi hệ cơ số 10 sang Nhị phân & Hệ 16 bằng đệ quy',
    topic: 'math-bit-rec',
    difficulty: 'medium',
    statement:
      'Cho số nguyên không âm $n$ ở hệ thập phân (cơ số 10). Hãy viết **hàm đệ quy** `toBase(n, base)` để chuyển đổi $n$ sang:\n\n' +
      '- **Hệ nhị phân** (cơ số 2).\n' +
      '- **Hệ thập lục phân** (cơ số 16, dùng các chữ cái in hoa `A`–`F` cho giá trị $10$–$15$).',
    inputFormat: 'Một dòng chứa số nguyên không âm $n$.',
    outputFormat: 'Dòng 1 in biểu diễn nhị phân của $n$. Dòng 2 in biểu diễn hệ 16 (chữ hoa) của $n$.',
    constraints: '$0 \\le n \\le 10^{18}$. Chú ý xử lý chuẩn trường hợp biên $n = 0$ (in `0` ở cả hai dòng).',
    starterCode: `#include <iostream>
#include <string>
using namespace std;

const string DIGITS = "0123456789ABCDEF";

void printBase(unsigned long long n, int base) {
    // TODO: Cài đặt đệ quy chia liên tiếp cho base rồi in phần dư ngược lại
}

int main() {
    unsigned long long n;
    if (!(cin >> n)) return 0;

    // TODO: Gọi hàm đệ quy cho base = 2 và base = 16 (nhớ xử lý n == 0)

    return 0;
}
`,
    sampleInput: '255',
    sampleOutput: '11111111\nFF',
    testCases: [
      { label: 'Mẫu 255', input: '255', expectedOutput: '11111111\nFF' },
      { label: 'Biên n = 0', input: '0', expectedOutput: '0\n0' },
      { label: 'Số nhỏ 10 (A trong hệ 16)', input: '10', expectedOutput: '1010\nA' },
      { label: 'Lũy thừa của 16 (4096)', input: '4096', expectedOutput: '1000000000000\n1000' },
      { label: 'Số lớn 1000000', input: '1000000', expectedOutput: '11110100001001000000\nF4240' },
    ],
    hints: [
      'Với đệ quy: nếu `n >= base`, gọi đệ quy `printBase(n / base, base)` **trước**, sau đó mới in `DIGITS[n % base]`. Nhờ ngăn xếp lời gọi hàm, chữ số lớn nhất sẽ được in ra đầu tiên!',
      'Trường hợp cơ sở: khi `n < base`, không gọi đệ quy nữa mà in thẳng `DIGITS[n]` — cách này xử lý gọn luôn cả $n = 0$!',
      'Dùng bảng tra `const string DIGITS = "0123456789ABCDEF";` giúp chuyển phần dư $0 \\dots 15$ sang ký tự chỉ trong 1 dòng lệnh.',
    ],
    solutionCode: `#include <iostream>
#include <string>
using namespace std;

const string DIGITS = "0123456789ABCDEF";

void printBase(unsigned long long n, unsigned long long base) {
    if (n >= base) {
        printBase(n / base, base);
    }
    cout << DIGITS[n % base];
}

int main() {
    unsigned long long n;
    if (!(cin >> n)) return 0;

    printBase(n, 2);
    cout << "\\n";
    printBase(n, 16);
    cout << "\\n";
    return 0;
}
`,
    complexity: 'Thời gian $O(\\log n)$, Bộ nhớ $O(\\log n)$ ngăn xếp đệ quy',
  },
  {
    id: 'cpp-s5-05',
    order: 25,
    title: 'Đếm số cách bước cầu thang N bậc (1, 2 hoặc 3 bậc)',
    topic: 'math-bit-rec',
    difficulty: 'hard',
    statement:
      'Một cầu thang có $N$ bậc. Mỗi lần bạn có thể bước lên **1 bậc**, **2 bậc** hoặc **3 bậc**.\n\n' +
      'Hãy tính tổng số cách khác nhau để đi từ chân cầu thang (bậc $0$) lên đúng bậc thứ $N$. Sử dụng **đệ quy có nhớ (Memoization)** hoặc **Quy hoạch động (DP)** để đạt tốc độ $O(N)$.',
    inputFormat: 'Một số nguyên không âm $N$.',
    outputFormat: 'Một số nguyên duy nhất là số cách bước lên bậc thứ $N$.',
    constraints: '$0 \\le N \\le 60$. Quy ước có $1$ cách đứng ở bậc $0$. Dùng `long long` để lưu kết quả.',
    starterCode: `#include <iostream>
#include <vector>
using namespace std;

vector<long long> memo;

long long ways(int n) {
    // TODO: Cài đặt đệ quy có nhớ tính số cách bước lên bậc n
    return 0;
}

int main() {
    int n;
    if (!(cin >> n)) return 0;
    memo.assign(n + 1, -1);
    cout << ways(n) << "\\n";
    return 0;
}
`,
    sampleInput: '4',
    sampleOutput: '7',
    testCases: [
      { label: 'Mẫu N = 4 (7 cách)', input: '4', expectedOutput: '7' },
      { label: 'Biên N = 0', input: '0', expectedOutput: '1' },
      { label: 'Biên N = 1', input: '1', expectedOutput: '1' },
      { label: 'N = 10', input: '10', expectedOutput: '274' },
      { label: 'N = 40 (kiểm tra Memo/DP + long long)', input: '40', expectedOutput: '23837527729' },
    ],
    hints: [
      'Để đến bậc $n$, bước cuối cùng chỉ có thể xuất phát từ bậc $n-1$, $n-2$ hoặc $n-3$. Vậy công thức truy hồi là $f(n) = f(n-1) + f(n-2) + f(n-3)$.',
      'Trường hợp cơ sở: $f(0) = 1$, $f(1) = 1$, $f(2) = 2$ (hoặc $f(n) = 0$ nếu $n < 0$).',
      'Lưu kết quả vào mảng `memo[n]` để mỗi trạng thái chỉ tính đúng 1 lần — tránh bùng nổ $O(3^N)$ khi $N = 40$.',
    ],
    solutionCode: `#include <iostream>
#include <vector>
using namespace std;

vector<long long> memo;

long long ways(int n) {
    if (n < 0) return 0;
    if (n == 0) return 1;
    if (memo[n] != -1) return memo[n];
    return memo[n] = ways(n - 1) + ways(n - 2) + ways(n - 3);
}

int main() {
    int n;
    if (!(cin >> n)) return 0;
    memo.assign(n + 1, -1);
    cout << ways(n) << "\\n";
    return 0;
}
`,
    complexity: 'Thời gian $O(N)$, Bộ nhớ $O(N)$',
  },

  // ============================================================================
  // CHẶNG 6 — HAI CON TRỎ & CỬA SỔ TRƯỢT (5 BÀI)
  // ============================================================================
  {
    id: 'cpp-s6-01',
    order: 26,
    title: 'Gộp hai mảng đã sắp xếp tăng dần O(N + M)',
    topic: 'two-pointers-window',
    difficulty: 'easy',
    statement:
      'Cho hai mảng số nguyên $A$ (gồm $n$ phần tử) và $B$ (gồm $m$ phần tử), cả hai đều đã được sắp xếp **không giảm**.\n\n' +
      'Hãy gộp $A$ và $B$ thành một mảng duy nhất gồm $n + m$ phần tử vẫn giữ thứ tự **không giảm** bằng kỹ thuật **Hai con trỏ (Two Pointers)** trong thời gian tuyến tính $O(N + M)$ (không gọi `std::sort`).',
    inputFormat:
      'Dòng 1 chứa $n$ và $m$. Dòng 2 chứa $n$ số nguyên của mảng $A$. Dòng 3 chứa $m$ số nguyên của mảng $B$.',
    outputFormat: 'Một dòng gồm $n + m$ số nguyên đã gộp, cách nhau đúng một khoảng trắng.',
    constraints: '$1 \\le n, m \\le 10^5$, $-10^9 \\le A_i, B_j \\le 10^9$.',
    starterCode: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n, m;
    if (!(cin >> n >> m)) return 0;
    vector<long long> a(n), b(m);
    for (int i = 0; i < n; ++i) cin >> a[i];
    for (int j = 0; j < m; ++j) cin >> b[j];

    // TODO: Gộp mảng A và B bằng 2 con trỏ i, j trong O(N + M)

    return 0;
}
`,
    sampleInput: '4 3\n1 3 5 8\n2 3 7',
    sampleOutput: '1 2 3 3 5 7 8',
    testCases: [
      { label: 'Mẫu xen kẽ & có phần tử trùng', input: '4 3\n1 3 5 8\n2 3 7', expectedOutput: '1 2 3 3 5 7 8' },
      { label: 'Hai miền tách biệt hoàn toàn', input: '3 3\n1 2 3\n10 20 30', expectedOutput: '1 2 3 10 20 30' },
      { label: 'Có số âm và số 0', input: '3 4\n-10 -2 5\n-5 0 0 4', expectedOutput: '-10 -5 -2 0 0 4 5' },
      { label: 'Biên n = 1, m = 1', input: '1 1\n9\n4', expectedOutput: '4 9' },
      { label: 'Mảng B toàn phần tử nhỏ hơn A', input: '2 3\n100 200\n1 2 3', expectedOutput: '1 2 3 100 200' },
    ],
    hints: [
      'Đặt hai con trỏ `i = 0` (trên mảng `a`) và `j = 0` (trên mảng `b`).',
      'Khi `i < n && j < m`: so sánh `a[i]` và `b[j]`, đẩy phần tử nhỏ hơn vào mảng kết quả `c` rồi tăng con trỏ tương ứng.',
      'Đừng quên hai vòng `while (i < n)` và `while (j < m)` ở cuối để chép nốt các phần tử còn thừa của mảng dài hơn.',
    ],
    solutionCode: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n, m;
    if (!(cin >> n >> m)) return 0;
    vector<long long> a(n), b(m);
    for (int i = 0; i < n; ++i) cin >> a[i];
    for (int j = 0; j < m; ++j) cin >> b[j];

    vector<long long> res;
    res.reserve(n + m);
    int i = 0, j = 0;
    while (i < n && j < m) {
        if (a[i] <= b[j]) res.push_back(a[i++]);
        else res.push_back(b[j++]);
    }
    while (i < n) res.push_back(a[i++]);
    while (j < m) res.push_back(b[j++]);

    for (size_t k = 0; k < res.size(); ++k) {
        if (k > 0) cout << ' ';
        cout << res[k];
    }
    cout << "\\n";
    return 0;
}
`,
    complexity: 'Thời gian $O(N + M)$, Bộ nhớ $O(N + M)$',
  },
  {
    id: 'cpp-s6-02',
    order: 27,
    title: 'Tìm cặp phần tử có tổng bằng K trong mảng đã sắp xếp',
    topic: 'two-pointers-window',
    difficulty: 'easy',
    statement:
      'Cho mảng gồm $n$ số nguyên **đôi một khác nhau** đã sắp xếp tăng dần nghiêm ngặt $a_1 < a_2 < \\dots < a_n$ và một số nguyên $K$.\n\n' +
      'Hãy dùng kỹ thuật **Hai con trỏ đối đầu (Two Pointers)** để tìm cặp chỉ số $(i, j)$ ($1 \\le i < j \\le n$) sao cho $a_i + a_j = K$. Nếu có nhiều cặp thỏa mãn, in cặp có **chỉ số $i$ nhỏ nhất**.',
    inputFormat: 'Dòng 1 chứa $n$ và $K$. Dòng 2 chứa $n$ số nguyên tăng dần nghiêm ngặt.',
    outputFormat: 'In `i j` (đánh số từ 1) nếu tìm thấy, ngược lại in `-1`.',
    constraints: '$2 \\le n \\le 2 \\cdot 10^5$, $|a_i|, |K| \\le 10^{12}$. Yêu cầu thuật toán $O(N)$.',
    starterCode: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    long long k;
    if (!(cin >> n >> k)) return 0;
    vector<long long> a(n);
    for (int i = 0; i < n; ++i) cin >> a[i];

    // TODO: Đặt l = 0, r = n - 1 và dịch chuyển con trỏ trong O(N)

    return 0;
}
`,
    sampleInput: '6 9\n1 2 4 5 7 11',
    sampleOutput: '2 5',
    testCases: [
      { label: 'Mẫu có 2 cặp -> chọn i nhỏ nhất (2+7=9)', input: '6 9\n1 2 4 5 7 11', expectedOutput: '2 5' },
      { label: 'Không có cặp nào thỏa mãn', input: '5 100\n1 3 5 7 9', expectedOutput: '-1' },
      { label: 'Mảng có số âm & tổng âm', input: '5 -3\n-8 -4 -1 1 5', expectedOutput: '1 5' },
      { label: 'Biên n = 2 đúng bằng K', input: '2 10\n3 7', expectedOutput: '1 2' },
      { label: 'Tổng vượt int 32-bit', input: '4 3000000000\n500000000 1000000000 2000000000 2500000000', expectedOutput: '1 4' },
    ],
    hints: [
      'Đặt `l = 0, r = n - 1`. Tính `sum = a[l] + a[r]` (dùng `long long` để tránh tràn số).',
      'Nếu `sum == k`: in `(l + 1) << " " << (r + 1)` rồi dừng ngay! Vì `l` tăng từ trái sang phải, cặp gặp đầu tiên luôn có chỉ số `i` nhỏ nhất.',
      'Nếu `sum < k` thì cần tổng lớn hơn nên tăng `++l`; ngược lại `sum > k` thì giảm `--r`.',
    ],
    solutionCode: `#include <iostream>
#include <vector>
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
    while (l < r) {
        long long sum = a[l] + a[r];
        if (sum == k) {
            cout << (l + 1) << " " << (r + 1) << "\\n";
            return 0;
        }
        if (sum < k) ++l;
        else --r;
    }

    cout << "-1\\n";
    return 0;
}
`,
    complexity: 'Thời gian $O(N)$, Bộ nhớ $O(N)$',
  },
  {
    id: 'cpp-s6-03',
    order: 28,
    title: 'Tổng lớn nhất của dãy con liên tiếp độ dài K (Sliding Window)',
    topic: 'two-pointers-window',
    difficulty: 'medium',
    statement:
      'Cho mảng $n$ số nguyên $a_1, a_2, \\dots, a_n$ (có thể chứa số âm) và số nguyên dương $K$ ($1 \\le K \\le n$).\n\n' +
      'Hãy tìm **tổng lớn nhất** trong tất cả các **dãy con liên tiếp có độ dài đúng bằng $K$** bằng kỹ thuật **Cửa sổ trượt cố định (Fixed-size Sliding Window)**.',
    inputFormat: 'Dòng 1 chứa $n$ và $K$. Dòng 2 chứa $n$ số nguyên $a_i$.',
    outputFormat: 'Một số nguyên duy nhất là tổng lớn nhất của cửa sổ độ dài $K$.',
    constraints: '$1 \\le K \\le n \\le 2 \\cdot 10^5$, $-10^9 \\le a_i \\le 10^9$. Dùng `long long`.',
    starterCode: `#include <iostream>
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

    // TODO: Tính tổng cửa sổ đầu tiên độ dài k, sau đó trượt dần sang phải trong O(N)

    return 0;
}
`,
    sampleInput: '6 3\n2 1 5 1 3 2',
    sampleOutput: '9',
    testCases: [
      { label: 'Mẫu cửa sổ [5, 1, 3] = 9', input: '6 3\n2 1 5 1 3 2', expectedOutput: '9' },
      { label: 'Bẫy mảng toàn số âm', input: '5 2\n-5 -2 -8 -1 -4', expectedOutput: '-5' },
      { label: 'Biên K = 1', input: '4 1\n-3 7 2 5', expectedOutput: '7' },
      { label: 'Biên K = N', input: '4 4\n10 -2 3 5', expectedOutput: '16' },
      { label: 'Tổng vượt int 32-bit', input: '4 3\n1000000000 1000000000 1000000000 -500', expectedOutput: '3000000000' },
    ],
    hints: [
      'Tính trước tổng `windowSum` của $K$ phần tử đầu tiên `a[0..k-1]`, rồi gán `best = windowSum` (đừng khởi tạo `best = 0` vì mảng có thể toàn số âm!).',
      'Khi trượt cửa sổ từ chỉ số `i = k` đến `n - 1`: chỉ cần cộng phần tử mới vào và trừ phần tử vừa rời cửa sổ: `windowSum += a[i] - a[i - k]`.',
      'Cập nhật `best = max(best, windowSum)` sau mỗi bước trượt để đạt thời gian $O(N)$.',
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

    long long windowSum = 0;
    for (int i = 0; i < k; ++i) windowSum += a[i];
    long long best = windowSum;

    for (int i = k; i < n; ++i) {
        windowSum += a[i] - a[i - k];
        best = max(best, windowSum);
    }

    cout << best << "\\n";
    return 0;
}
`,
    complexity: 'Thời gian $O(N)$, Bộ nhớ $O(N)$',
  },
  {
    id: 'cpp-s6-04',
    order: 29,
    title: 'Độ dài đoạn con dài nhất có tổng <= S',
    topic: 'two-pointers-window',
    difficulty: 'medium',
    statement:
      'Cho mảng $n$ **số nguyên dương** $a_1, a_2, \\dots, a_n$ và số nguyên không âm $S$.\n\n' +
      'Hãy tìm **độ dài lớn nhất** của một **đoạn con liên tiếp** có tổng các phần tử **không vượt quá $S$**. Nếu không tồn tại đoạn con nào thỏa mãn, in `0`.',
    inputFormat: 'Dòng 1 chứa $n$ và $S$. Dòng 2 chứa $n$ số nguyên dương $a_i$.',
    outputFormat: 'Một số nguyên duy nhất là độ dài lớn nhất tìm được.',
    constraints: '$1 \\le n \\le 2 \\cdot 10^5$, $1 \\le a_i \\le 10^9$, $0 \\le S \\le 10^{15}$.',
    starterCode: `#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    long long s;
    if (!(cin >> n >> s)) return 0;
    vector<long long> a(n);
    for (int i = 0; i < n; ++i) cin >> a[i];

    // TODO: Dùng cửa sổ trượt biến thiên [l, r] trong O(N)

    return 0;
}
`,
    sampleInput: '7 20\n2 6 4 3 6 8 9',
    sampleOutput: '4',
    testCases: [
      { label: 'Mẫu đoạn [2, 6, 4, 3] độ dài 4', input: '7 20\n2 6 4 3 6 8 9', expectedOutput: '4' },
      { label: 'Mọi phần tử đều lớn hơn S', input: '4 5\n6 7 8 9', expectedOutput: '0' },
      { label: 'Tổng cả mảng <= S', input: '5 100\n10 20 15 25 30', expectedOutput: '5' },
      { label: 'Biên S = 0', input: '3 0\n1 2 3', expectedOutput: '0' },
      { label: 'Đoạn tối ưu nằm cuối mảng', input: '6 10\n9 8 2 3 2 3', expectedOutput: '4' },
    ],
    hints: [
      'Vì mọi $a_i > 0$, khi mở rộng đầu phải `r` thì tổng tăng, khi thu hẹp đầu trái `l` thì tổng giảm — tính đơn điệu hoàn hảo cho Cửa sổ trượt!',
      'Duyệt `r` từ `0` đến `n - 1`: cộng `sum += a[r]`. Trong khi `sum > s`, trừ `sum -= a[l]` và tăng `++l`.',
      'Sau vòng `while`, đoạn `[l, r]` luôn hợp lệ (kể cả khi `l = r + 1` cho độ dài `0`). Cập nhật `best = max(best, r - l + 1)`.',
    ],
    solutionCode: `#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    long long s;
    if (!(cin >> n >> s)) return 0;
    vector<long long> a(n);
    for (int i = 0; i < n; ++i) cin >> a[i];

    long long sum = 0;
    int l = 0;
    int best = 0;
    for (int r = 0; r < n; ++r) {
        sum += a[r];
        while (sum > s && l <= r) {
            sum -= a[l];
            ++l;
        }
        best = max(best, r - l + 1);
    }

    cout << best << "\\n";
    return 0;
}
`,
    complexity: 'Thời gian $O(N)$, Bộ nhớ $O(N)$',
  },
  {
    id: 'cpp-s6-05',
    order: 30,
    title: 'Xóa phần tử trùng lặp tại chỗ (Two Pointers)',
    topic: 'two-pointers-window',
    difficulty: 'hard',
    statement:
      'Cho mảng $n$ số nguyên đã sắp xếp **không giảm** $a_1 \\le a_2 \\le \\dots \\le a_n$.\n\n' +
      'Hãy dùng kỹ thuật **Hai con trỏ đọc – ghi (Fast & Slow Pointers)** để xóa các phần tử trùng lặp **tại chỗ** (không dùng thêm mảng phụ hay `std::set`), trả về số lượng phần tử duy nhất $k$ và $k$ phần tử duy nhất giữ nguyên thứ tự tăng dần.',
    inputFormat: 'Dòng 1 chứa số nguyên $n$. Dòng 2 chứa $n$ số nguyên đã sắp xếp không giảm.',
    outputFormat: 'Dòng 1 in số lượng phần tử duy nhất $k$. Dòng 2 in $k$ phần tử đó cách nhau đúng 1 khoảng trắng.',
    constraints: '$1 \\le n \\le 10^5$, $-10^9 \\le a_i \\le 10^9$. Bộ nhớ phụ $O(1)$.',
    starterCode: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    if (!(cin >> n)) return 0;
    vector<long long> a(n);
    for (int i = 0; i < n; ++i) cin >> a[i];

    // TODO: Dùng con trỏ ghi k và con trỏ đọc i để nén mảng tại chỗ

    return 0;
}
`,
    sampleInput: '8\n1 1 2 2 2 3 5 5',
    sampleOutput: '4\n1 2 3 5',
    testCases: [
      { label: 'Mẫu nhiều phần tử trùng', input: '8\n1 1 2 2 2 3 5 5', expectedOutput: '4\n1 2 3 5' },
      { label: 'Tất cả phần tử giống nhau', input: '5\n7 7 7 7 7', expectedOutput: '1\n7' },
      { label: 'Đã phân biệt sẵn', input: '4\n-10 -5 0 9', expectedOutput: '4\n-10 -5 0 9' },
      { label: 'Biên n = 1', input: '1\n42', expectedOutput: '1\n42' },
      { label: 'Có số âm và số 0 lặp lại', input: '7\n-3 -3 -1 0 0 0 2', expectedOutput: '4\n-3 -1 0 2' },
    ],
    hints: [
      'Phần tử đầu tiên `a[0]` chắc chắn được giữ lại, nên khởi tạo con trỏ ghi `int k = 1;`.',
      'Cho con trỏ đọc `i` chạy từ `1` đến `n - 1`: mỗi khi phát hiện giá trị mới `a[i] != a[k - 1]`, ghi đè `a[k++] = a[i]`.',
      'Sau vòng lặp, `k` chính là số lượng phần tử duy nhất và `a[0..k-1]` là dãy kết quả — giống hệt cơ chế bên trong `std::unique`!',
    ],
    solutionCode: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    if (!(cin >> n)) return 0;
    vector<long long> a(n);
    for (int i = 0; i < n; ++i) cin >> a[i];

    int k = 1;
    for (int i = 1; i < n; ++i) {
        if (a[i] != a[k - 1]) {
            a[k++] = a[i];
        }
    }

    cout << k << "\\n";
    for (int i = 0; i < k; ++i) {
        if (i > 0) cout << ' ';
        cout << a[i];
    }
    cout << "\\n";
    return 0;
}
`,
    complexity: 'Thời gian $O(N)$, Bộ nhớ phụ $O(1)$',
  },

  // ============================================================================
  // CHẶNG 7 — CHUỖI & XỬ LÝ VĂN BẢN NÂNG CAO (5 BÀI)
  // ============================================================================
  {
    id: 'cpp-s7-01',
    order: 31,
    title: 'Kiểm tra hai chuỗi Anagram (hoán vị ký tự)',
    topic: 'strings-advanced',
    difficulty: 'easy',
    statement:
      'Hai chuỗi $s$ và $t$ được gọi là **Anagram** (hoán vị ký tự) của nhau nếu có thể sắp xếp lại các ký tự của $s$ để thu được chính xác $t$ (tức mọi ký tự đều xuất hiện với số lần giống hệt nhau).\n\n' +
      'Cho hai chuỗi chỉ gồm chữ cái tiếng Anh viết thường (`a`–`z`). Hãy kiểm tra xem chúng có phải Anagram của nhau hay không.',
    inputFormat: 'Dòng 1 là chuỗi $s$. Dòng 2 là chuỗi $t$.',
    outputFormat: 'In `YES` nếu $s$ và $t$ là Anagram của nhau, ngược lại in `NO`.',
    constraints: '$1 \\le |s|, |t| \\le 10^5$, chỉ gồm chữ cái thường `a`–`z`. Yêu cầu $O(|s| + |t|)$.',
    starterCode: `#include <iostream>
#include <string>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    string s, t;
    if (!(cin >> s >> t)) return 0;

    // TODO: Đếm tần suất 26 chữ cái để kiểm tra Anagram trong O(N)

    return 0;
}
`,
    sampleInput: 'listen\nsilent',
    sampleOutput: 'YES',
    testCases: [
      { label: 'Mẫu listen & silent', input: 'listen\nsilent', expectedOutput: 'YES' },
      { label: 'Không phải Anagram (rat & car)', input: 'rat\ncar', expectedOutput: 'NO' },
      { label: 'Khác độ dài', input: 'ab\naba', expectedOutput: 'NO' },
      { label: 'Tần suất ký tự khác nhau cùng tập chữ', input: 'aab\nabb', expectedOutput: 'NO' },
      { label: 'Chuỗi dài lặp nhiều ký tự', input: 'anagram\nnagaram', expectedOutput: 'YES' },
    ],
    hints: [
      'Kiểm tra nhanh trước: nếu `s.size() != t.size()` thì chắc chắn in `NO` ngay!',
      'Dùng mảng đếm 26 phần tử `int cnt[26] = {0};`. Với mỗi ký tự `c` của `s` thì `cnt[c - \'a\']++`, với mỗi ký tự `c` của `t` thì `cnt[c - \'a\']--`.',
      'Hai chuỗi là Anagram khi và chỉ khi toàn bộ 26 giá trị trong `cnt` đều quay về `0`.',
    ],
    solutionCode: `#include <iostream>
#include <string>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    string s, t;
    if (!(cin >> s >> t)) return 0;

    if (s.size() != t.size()) {
        cout << "NO\\n";
        return 0;
    }

    int cnt[26] = {0};
    for (char c : s) cnt[c - 'a']++;
    for (char c : t) cnt[c - 'a']--;

    for (int i = 0; i < 26; ++i) {
        if (cnt[i] != 0) {
            cout << "NO\\n";
            return 0;
        }
    }
    cout << "YES\\n";
    return 0;
}
`,
    complexity: 'Thời gian $O(|s| + |t|)$, Bộ nhớ $O(1)$',
  },
  {
    id: 'cpp-s7-02',
    order: 32,
    title: 'Mã hóa độ dài chuỗi (Run-Length Encoding)',
    topic: 'strings-advanced',
    difficulty: 'easy',
    statement:
      'Cho một chuỗi $s$ chỉ gồm các chữ cái Latinh (không chứa khoảng trắng). Hãy nén chuỗi theo kỹ thuật **Run-Length Encoding (RLE)**: thay mỗi đoạn ký tự giống nhau liên tiếp bằng `<ký_tự><số_lần_lặp>`.\n\n' +
      'Ví dụ: `aaabbc` $\\to$ `a3b2c1`.',
    inputFormat: 'Một dòng chứa chuỗi $s$.',
    outputFormat: 'Chuỗi sau khi mã hóa RLE.',
    constraints: '$1 \\le |s| \\le 10^5$, phân biệt chữ hoa và chữ thường.',
    starterCode: `#include <iostream>
#include <string>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    string s;
    if (!(cin >> s)) return 0;

    // TODO: Gom từng đoạn ký tự giống nhau liên tiếp và xuất dạng <char><count>

    return 0;
}
`,
    sampleInput: 'aaabbc',
    sampleOutput: 'a3b2c1',
    testCases: [
      { label: 'Mẫu aaabbc', input: 'aaabbc', expectedOutput: 'a3b2c1' },
      { label: 'Biên 1 ký tự đơn', input: 'z', expectedOutput: 'z1' },
      { label: 'Mọi ký tự khác nhau', input: 'abcd', expectedOutput: 'a1b1c1d1' },
      { label: 'Ký tự lặp lại ở nhiều đoạn rời nhau', input: 'aaabbbaa', expectedOutput: 'a3b3a2' },
      { label: 'Độ dài đoạn >= 10 & phân biệt hoa thường', input: 'aaaaaaaaaaaaAA', expectedOutput: 'a12A2' },
    ],
    hints: [
      'Dùng vòng lặp `for (size_t i = 0; i < s.size(); )`: đặt `j = i` rồi tăng `j` chừng nào `j < s.size() && s[j] == s[i]`.',
      'Khi dừng, đoạn giống nhau có độ dài chính xác là `j - i`. In `s[i]` rồi `j - i`, sau đó gán `i = j` để nhảy sang nhóm tiếp theo.',
      'Cách viết vòng lặp 2 con trỏ `(i, j)` này tự động xử lý sạch luôn nhóm ký tự cuối cùng mà không cần thêm nhánh phụ sau vòng lặp!',
    ],
    solutionCode: `#include <iostream>
#include <string>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    string s;
    if (!(cin >> s)) return 0;

    string out;
    out.reserve(s.size() * 2);
    for (size_t i = 0; i < s.size(); ) {
        size_t j = i;
        while (j < s.size() && s[j] == s[i]) ++j;
        out.push_back(s[i]);
        out += to_string(j - i);
        i = j;
    }

    cout << out << "\\n";
    return 0;
}
`,
    complexity: 'Thời gian $O(|s|)$, Bộ nhớ $O(|s|)$',
  },
  {
    id: 'cpp-s7-03',
    order: 33,
    title: 'Đếm số từ & tìm từ dài nhất trong câu',
    topic: 'strings-advanced',
    difficulty: 'medium',
    statement:
      'Cho một dòng văn bản $s$ gồm các từ (ký tự không phải khoảng trắng) và có thể chứa nhiều khoảng trắng thừa ở đầu, cuối hoặc giữa các từ.\n\n' +
      'Hãy đếm **tổng số lượng từ** và tìm **từ dài nhất** trong câu. Nếu có nhiều từ cùng đạt độ dài lớn nhất, hãy chọn **từ xuất hiện đầu tiên**.',
    inputFormat: 'Một dòng duy nhất chứa chuỗi $s$.',
    outputFormat:
      'Nếu câu có ít nhất 1 từ, in `<số_từ> <từ_dài_nhất>`. Nếu câu rỗng hoặc chỉ toàn khoảng trắng, in `0`.',
    constraints: '$0 \\le |s| \\le 10^5$.',
    starterCode: `#include <iostream>
#include <string>
#include <sstream>
using namespace std;

int main() {
    string line;
    getline(cin, line);

    // TODO: Tách từ, đếm số lượng từ và cập nhật từ dài nhất đầu tiên

    return 0;
}
`,
    sampleInput: '   Lap trinh   Cplusplus   rat  thu vi  ',
    sampleOutput: '6 Cplusplus',
    testCases: [
      { label: 'Nhiều khoảng trắng đầu/giữa/cuối', input: '   Lap trinh   Cplusplus   rat  thu vi  ', expectedOutput: '6 Cplusplus' },
      { label: 'Nhiều từ đồng hạng độ dài -> lấy từ đầu', input: 'cat dog bird fish', expectedOutput: '4 bird' },
      { label: 'Chỉ có 1 từ kèm khoảng trắng', input: '  Hello  ', expectedOutput: '1 Hello' },
      { label: 'Biên chỉ toàn khoảng trắng', input: '     ', expectedOutput: '0' },
      { label: 'Từ dài nhất ở cuối câu', input: 'a bb ccc dddd', expectedOutput: '4 dddd' },
    ],
    hints: [
      'Đọc cả dòng bằng `getline(cin, line);` rồi dùng `stringstream ss(line); string word; while (ss >> word)` để tách từ sạch mọi dấu cách thừa.',
      'Để ưu tiên từ xuất hiện đầu tiên khi bằng độ dài, hãy dùng dấu so sánh lớn hơn nghiêm ngặt: `if (word.size() > longest.size()) longest = word;`.',
      'Nếu `wordCount == 0`, chỉ in `0` (không có dấu cách thừa đằng sau).',
    ],
    solutionCode: `#include <iostream>
#include <string>
#include <sstream>
using namespace std;

int main() {
    string line;
    getline(cin, line);

    stringstream ss(line);
    string word;
    int count = 0;
    string longest;

    while (ss >> word) {
        ++count;
        if (word.size() > longest.size()) {
            longest = word;
        }
    }

    if (count == 0) cout << "0\\n";
    else cout << count << " " << longest << "\\n";
    return 0;
}
`,
    complexity: 'Thời gian $O(|s|)$, Bộ nhớ $O(|s|)$',
  },
  {
    id: 'cpp-s7-04',
    order: 34,
    title: 'Tìm ký tự xuất hiện đầu tiên không lặp lại',
    topic: 'strings-advanced',
    difficulty: 'medium',
    statement:
      'Cho một chuỗi $s$ không chứa khoảng trắng (gồm các ký tự ASCII in được, **phân biệt chữ hoa và chữ thường**).\n\n' +
      'Hãy tìm **ký tự đầu tiên từ trái sang phải** có tần suất xuất hiện trong toàn chuỗi đúng bằng $1$.',
    inputFormat: 'Một dòng chứa chuỗi $s$.',
    outputFormat:
      'In `<chỉ_số_0_based> <ký_tự>` của ký tự đầu tiên không lặp lại. Nếu mọi ký tự đều xuất hiện từ 2 lần trở lên, in `-1`.',
    constraints: '$1 \\le |s| \\le 10^5$. Yêu cầu thời gian tuyến tính $O(|s|)$.',
    starterCode: `#include <iostream>
#include <string>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    string s;
    if (!(cin >> s)) return 0;

    // TODO: Duyệt 2 lượt với mảng tần suất 256 phần tử (ASCII)

    return 0;
}
`,
    sampleInput: 'loveleetcode',
    sampleOutput: '2 v',
    testCases: [
      { label: 'Mẫu loveleetcode -> vị trí 2 là v', input: 'loveleetcode', expectedOutput: '2 v' },
      { label: 'Ký tự ngay đầu chuỗi', input: 'leetcode', expectedOutput: '0 l' },
      { label: 'Mọi ký tự đều lặp lại', input: 'aabbcc', expectedOutput: '-1' },
      { label: 'Phân biệt hoa thường (AaBbA)', input: 'AaBbA', expectedOutput: '1 a' },
      { label: 'Biên chuỗi 1 ký tự', input: 'z', expectedOutput: '0 z' },
    ],
    hints: [
      'Dùng mảng đếm 256 phần tử `int freq[256] = {0};` để hỗ trợ đầy đủ cả chữ hoa, chữ thường và chữ số ASCII.',
      'Lượt 1: duyệt hết chuỗi tăng `freq[static_cast<unsigned char>(c)]++`.',
      'Lượt 2: duyệt lại từ `i = 0` đến `s.size() - 1`, gặp ký tự đầu tiên có `freq[(unsigned char)s[i]] == 1` thì in `i << " " << s[i]` và kết thúc ngay.',
    ],
    solutionCode: `#include <iostream>
#include <string>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    string s;
    if (!(cin >> s)) return 0;

    int freq[256] = {0};
    for (char c : s) {
        freq[static_cast<unsigned char>(c)]++;
    }

    for (size_t i = 0; i < s.size(); ++i) {
        if (freq[static_cast<unsigned char>(s[i])] == 1) {
            cout << i << " " << s[i] << "\\n";
            return 0;
        }
    }

    cout << "-1\\n";
    return 0;
}
`,
    complexity: 'Thời gian $O(|s|)$, Bộ nhớ $O(1)$',
  },
  {
    id: 'cpp-s7-05',
    order: 35,
    title: 'Cộng hai số nguyên rất lớn dạng chuỗi (BigInt)',
    topic: 'strings-advanced',
    difficulty: 'hard',
    statement:
      'Các kiểu nguyên chuẩn như `long long` chỉ chứa được tối đa 19 chữ số. Cho hai số nguyên không âm $A$ và $B$ rất lớn (mỗi số có thể dài tới **1000 chữ số**, nhập dưới dạng chuỗi).\n\n' +
      'Hãy cài đặt phép cộng thủ công từng chữ số từ phải sang trái để tính tổng $A + B$ chính xác tuyệt đối (bỏ các chữ số `0` vô nghĩa ở đầu kết quả nếu có).',
    inputFormat: 'Dòng 1 là chuỗi số $A$. Dòng 2 là chuỗi số $B$.',
    outputFormat: 'Một chuỗi duy nhất biểu diễn tổng $A + B$ (không có số `0` thừa ở đầu, trừ khi tổng bằng `0`).',
    constraints: '$1 \\le |A|, |B| \\le 1000$, chỉ gồm các chữ số `0`–`9`.',
    starterCode: `#include <iostream>
#include <string>
#include <algorithm>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    string a, b;
    if (!(cin >> a >> b)) return 0;

    // TODO: Cộng từ cuối hai chuỗi với biến nhớ carry, sau đó đảo ngược kết quả

    return 0;
}
`,
    sampleInput: '99999999999999999999\n1',
    sampleOutput: '100000000000000000000',
    testCases: [
      { label: 'Nhớ tràn liên tiếp 20 chữ số 9', input: '99999999999999999999\n1', expectedOutput: '100000000000000000000' },
      { label: 'Hai số khác độ dài rất lớn', input: '123456789012345678901234567890\n9876543210', expectedOutput: '123456789012345678911111111100' },
      { label: 'Biên 0 + 0', input: '0\n0', expectedOutput: '0' },
      { label: 'Có số 0 thừa ở đầu input', input: '000123\n00077', expectedOutput: '200' },
      { label: 'Cộng 2 số 25 chữ số nhớ nhiều vị trí', input: '5555555555555555555555555\n4444444444444444444444445', expectedOutput: '10000000000000000000000000' },
    ],
    hints: [
      'Đặt 2 chỉ số từ cuối chuỗi: `int i = a.size() - 1, j = b.size() - 1, carry = 0;`.',
      'Lặp `while (i >= 0 || j >= 0 || carry > 0)`: cộng `carry` với `(i >= 0 ? a[i--] - \'0\' : 0)` và `(j >= 0 ? b[j--] - \'0\' : 0)`. Đẩy `char(\'0\' + sum % 10)` vào `res` rồi `carry = sum / 10`.',
      'Bỏ các chữ số `0` ở cuối `res` trước khi `reverse(res.begin(), res.end())` (nhớ giữ lại ít nhất 1 ký tự `res.size() > 1` để tổng `0` vẫn in ra `"0"`!).',
    ],
    solutionCode: `#include <iostream>
#include <string>
#include <algorithm>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    string a, b;
    if (!(cin >> a >> b)) return 0;

    int i = static_cast<int>(a.size()) - 1;
    int j = static_cast<int>(b.size()) - 1;
    int carry = 0;
    string res;

    while (i >= 0 || j >= 0 || carry > 0) {
        int sum = carry;
        if (i >= 0) sum += a[i--] - '0';
        if (j >= 0) sum += b[j--] - '0';
        res.push_back(static_cast<char>('0' + (sum % 10)));
        carry = sum / 10;
    }

    while (res.size() > 1 && res.back() == '0') {
        res.pop_back();
    }
    reverse(res.begin(), res.end());

    cout << res << "\\n";
    return 0;
}
`,
    complexity: 'Thời gian $O(\\max(|A|, |B|))$, Bộ nhớ $O(\\max(|A|, |B|))$',
  },

  // ============================================================================
  // CHẶNG 8 — STRUCT, SẮP XẾP TÙY CHỈNH & STL (5 BÀI)
  // ============================================================================
  {
    id: 'cpp-s8-01',
    order: 36,
    title: 'Sắp xếp danh sách sinh viên (struct & comparator)',
    topic: 'struct-stl',
    difficulty: 'easy',
    statement:
      'Cho danh sách $n$ sinh viên, mỗi sinh viên gồm `name` (tên viết liền không dấu cách) và điểm trung bình `gpa` (số thực làm tròn đến 2 chữ số thập phân).\n\n' +
      'Hãy định nghĩa `struct Student` và sắp xếp danh sách bằng `std::sort` theo quy tắc:\n' +
      '1. Điểm **GPA giảm dần**.\n' +
      '2. Nếu hai sinh viên có cùng điểm GPA, xếp **tên theo thứ tự từ điển tăng dần** (`A` $\\to$ `Z`).',
    inputFormat: 'Dòng 1 là số nguyên $n$. $n$ dòng tiếp theo mỗi dòng gồm `name` và `gpa`.',
    outputFormat: 'Gồm $n$ dòng đã sắp xếp, mỗi dòng in `name gpa` với `gpa` luôn hiển thị đúng 2 chữ số thập phân.',
    constraints: '$1 \\le n \\le 10^4$, $0.00 \\le \\text{gpa} \\le 4.00$.',
    starterCode: `#include <iostream>
#include <vector>
#include <string>
#include <iomanip>
#include <algorithm>
#include <cmath>
using namespace std;

struct Student {
    string name;
    double gpa;
};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    if (!(cin >> n)) return 0;
    vector<Student> list(n);
    for (int i = 0; i < n; ++i) {
        cin >> list[i].name >> list[i].gpa;
    }

    // TODO: Viết comparator cho std::sort và in danh sách với setprecision(2)

    return 0;
}
`,
    sampleInput: '4\nMinh 3.5\nAn 3.8\nBinh 3.8\nCuong 3.2',
    sampleOutput: 'An 3.80\nBinh 3.80\nMinh 3.50\nCuong 3.20',
    testCases: [
      { label: 'Mẫu có 2 bạn cùng GPA 3.8', input: '4\nMinh 3.5\nAn 3.8\nBinh 3.8\nCuong 3.2', expectedOutput: 'An 3.80\nBinh 3.80\nMinh 3.50\nCuong 3.20' },
      { label: 'Tất cả cùng GPA -> xếp theo tên', input: '3\nZed 3.0\nAn 3.0\nKhoa 3.0', expectedOutput: 'An 3.00\nKhoa 3.00\nZed 3.00' },
      { label: 'Biên 1 sinh viên', input: '1\nLinh 4', expectedOutput: 'Linh 4.00' },
      { label: 'GPA phân biệt sát nhau', input: '4\nA 3.25\nB 3.26\nC 3.24\nD 3.25', expectedOutput: 'B 3.26\nA 3.25\nD 3.25\nC 3.24' },
      { label: 'Đã sắp xếp ngược sẵn', input: '3\nTrang 2.1\nNam 3.45\nHuy 3.99', expectedOutput: 'Huy 3.99\nNam 3.45\nTrang 2.10' },
    ],
    hints: [
      'Trong comparator lambda `[](const Student& a, const Student& b)`, cần tuân thủ **Strict Weak Ordering**: không được trả về `true` khi hai phần tử bằng nhau!',
      'Để tránh sai số dấu phẩy động khi so sánh `gpa`, hãy so sánh `fabs(a.gpa - b.gpa) > 1e-9` (hoặc quy đổi sang điểm nguyên `llround(gpa * 100)`).',
      'Khi in: `cout << fixed << setprecision(2);` một lần trước vòng lặp để mọi GPA luôn đủ 2 chữ số thập phân (vd `3.80`).',
    ],
    solutionCode: `#include <iostream>
#include <vector>
#include <string>
#include <iomanip>
#include <algorithm>
#include <cmath>
using namespace std;

struct Student {
    string name;
    double gpa;
};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    if (!(cin >> n)) return 0;
    vector<Student> list(n);
    for (int i = 0; i < n; ++i) {
        cin >> list[i].name >> list[i].gpa;
    }

    sort(list.begin(), list.end(), [](const Student& a, const Student& b) {
        long long ga = llround(a.gpa * 100.0);
        long long gb = llround(b.gpa * 100.0);
        if (ga != gb) return ga > gb;
        return a.name < b.name;
    });

    cout << fixed << setprecision(2);
    for (const auto& s : list) {
        cout << s.name << " " << s.gpa << "\\n";
    }
    return 0;
}
`,
    complexity: 'Thời gian $O(N \\log N)$, Bộ nhớ $O(N)$',
  },
  {
    id: 'cpp-s8-02',
    order: 37,
    title: 'Đếm tần suất từ trong đoạn văn bằng std::map',
    topic: 'struct-stl',
    difficulty: 'easy',
    statement:
      'Cho một đoạn văn gồm các từ tiếng Anh (chỉ gồm chữ cái Latinh và khoảng trắng/xuống dòng). Hãy chuẩn hóa mọi từ về **chữ thường**, đếm số lần xuất hiện của từng từ bằng `std::map` và in ra theo **thứ tự từ điển tăng dần**.',
    inputFormat: 'Một hoặc nhiều dòng văn bản (đọc đến hết luồng nhập `EOF`).',
    outputFormat: 'Mỗi dòng in `<từ_chữ_thường> <tần_suất>` theo thứ tự từ điển tăng dần.',
    constraints: 'Tổng số ký tự không vượt quá $10^5$.',
    starterCode: `#include <iostream>
#include <map>
#include <string>
#include <cctype>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    // TODO: Đọc từng từ bằng while (cin >> word), chuyển thường và đếm bằng std::map

    return 0;
}
`,
    sampleInput: 'Cpp is fun and cpp is fast',
    sampleOutput: 'and 1\ncpp 2\nfast 1\nfun 1\nis 2',
    testCases: [
      { label: 'Mẫu hoa thường lẫn lộn', input: 'Cpp is fun and cpp is fast', expectedOutput: 'and 1\ncpp 2\nfast 1\nfun 1\nis 2' },
      { label: 'Đoạn văn nhiều dòng', input: 'Code daily\nCODE clean\ncode fast', expectedOutput: 'clean 1\ncode 3\ndaily 1\nfast 1' },
      { label: 'Biên chỉ có 1 từ', input: 'Algorithm', expectedOutput: 'algorithm 1' },
      { label: 'Mọi từ giống nhau khác hoa thường', input: 'AI ai Ai aI', expectedOutput: 'ai 4' },
      { label: 'Mọi từ phân biệt xếp ngược', input: 'zeta beta alpha', expectedOutput: 'alpha 1\nbeta 1\nzeta 1' },
    ],
    hints: [
      'Dùng vòng lặp `string w; while (cin >> w)` để tự động đọc tất cả các từ xuyên qua mọi dấu cách và ký tự xuống dòng.',
      'Chuyển từng ký tự trong `w` sang chữ thường bằng `c = tolower(static_cast<unsigned char>(c))`, rồi tăng `freq[w]++`.',
      '`std::map<string, int>` tự động duy trì các khóa theo thứ tự từ điển tăng dần — chỉ cần duyệt `for (const auto& [word, cnt] : freq)` để in!',
    ],
    solutionCode: `#include <iostream>
#include <map>
#include <string>
#include <cctype>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    map<string, int> freq;
    string word;
    while (cin >> word) {
        for (char& c : word) {
            c = static_cast<char>(tolower(static_cast<unsigned char>(c)));
        }
        freq[word]++;
    }

    for (const auto& [w, cnt] : freq) {
        cout << w << " " << cnt << "\\n";
    }
    return 0;
}
`,
    complexity: 'Thời gian $O(W \\log U)$ (với $W$ là số từ, $U$ là số từ phân biệt), Bộ nhớ $O(U)$',
  },
  {
    id: 'cpp-s8-03',
    order: 38,
    title: 'Đếm phần tử phân biệt, Hợp & Giao 2 tập hợp (std::set)',
    topic: 'struct-stl',
    difficulty: 'medium',
    statement:
      'Cho hai dãy số nguyên $A$ (gồm $n$ phần tử) và $B$ (gồm $m$ phần tử), mỗi dãy có thể chứa các giá trị trùng lặp.\n\n' +
      'Hãy dùng `std::set` để xác định:\n' +
      '1. Số lượng giá trị phân biệt trong $A$ và trong $B$.\n' +
      '2. Tập **Hợp** ($A \\cup B$) sắp xếp tăng dần.\n' +
      '3. Tập **Giao** ($A \\cap B$) sắp xếp tăng dần.',
    inputFormat: 'Dòng 1 gồm $n, m$. Dòng 2 gồm $n$ số nguyên của $A$. Dòng 3 gồm $m$ số nguyên của $B$.',
    outputFormat:
      'Dòng 1: `|A| |B|`.\n' +
      'Dòng 2: Các phần tử của $A \\cup B$ tăng dần cách nhau 1 khoảng trắng.\n' +
      'Dòng 3: Các phần tử của $A \\cap B$ tăng dần cách nhau 1 khoảng trắng (nếu giao rỗng, in `EMPTY`).',
    constraints: '$1 \\le n, m \\le 10^5$, $-10^9 \\le A_i, B_j \\le 10^9$.',
    starterCode: `#include <iostream>
#include <set>
#include <vector>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n, m;
    if (!(cin >> n >> m)) return 0;

    set<long long> sa, sb;
    // TODO: Đọc dữ liệu vào sa, sb, sau đó tính Hợp và Giao

    return 0;
}
`,
    sampleInput: '5 4\n1 2 2 3 5\n3 4 5 5',
    sampleOutput: '4 3\n1 2 3 4 5\n3 5',
    testCases: [
      { label: 'Mẫu có giao và trùng lặp', input: '5 4\n1 2 2 3 5\n3 4 5 5', expectedOutput: '4 3\n1 2 3 4 5\n3 5' },
      { label: 'Hai tập rời nhau (Giao rỗng)', input: '3 3\n1 2 3\n4 5 6', expectedOutput: '3 3\n1 2 3 4 5 6\nEMPTY' },
      { label: 'Hai tập hoàn toàn giống nhau', input: '4 3\n5 5 2 2\n2 5 2', expectedOutput: '2 2\n2 5\n2 5' },
      { label: 'Có số âm và số 0', input: '4 4\n-5 0 3 -5\n0 -2 3 10', expectedOutput: '3 4\n-5 -2 0 3 10\n0 3' },
      { label: 'Biên mỗi tập 1 phần tử giống nhau', input: '1 1\n9\n9', expectedOutput: '1 1\n9\n9' },
    ],
    hints: [
      'Đưa mọi phần tử của $A$ vào `set<long long> sa` và của $B$ vào `set<long long> sb`. Số giá trị phân biệt chính là `sa.size()` và `sb.size()`.',
      'Tập Hợp: khởi tạo `set<long long> uni = sa; uni.insert(sb.begin(), sb.end());`.',
      'Tập Giao: duyệt từng phần tử `x` trong `sa`, nếu `sb.count(x)` khác 0 thì đưa `x` vào `vector<long long> inter`. Nếu `inter.empty()` thì in `EMPTY`.',
    ],
    solutionCode: `#include <iostream>
#include <set>
#include <vector>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n, m;
    if (!(cin >> n >> m)) return 0;

    set<long long> sa, sb;
    for (int i = 0; i < n; ++i) {
        long long x;
        cin >> x;
        sa.insert(x);
    }
    for (int j = 0; j < m; ++j) {
        long long x;
        cin >> x;
        sb.insert(x);
    }

    cout << sa.size() << " " << sb.size() << "\\n";

    set<long long> uni = sa;
    uni.insert(sb.begin(), sb.end());
    bool first = true;
    for (long long x : uni) {
        if (!first) cout << ' ';
        first = false;
        cout << x;
    }
    cout << "\\n";

    vector<long long> inter;
    for (long long x : sa) {
        if (sb.count(x)) inter.push_back(x);
    }
    if (inter.empty()) {
        cout << "EMPTY\\n";
    } else {
        for (size_t i = 0; i < inter.size(); ++i) {
            if (i > 0) cout << ' ';
            cout << inter[i];
        }
        cout << "\\n";
    }
    return 0;
}
`,
    complexity: 'Thời gian $O((N + M) \\log(N + M))$, Bộ nhớ $O(N + M)$',
  },
  {
    id: 'cpp-s8-04',
    order: 39,
    title: 'Kiểm tra dãy ngoặc hợp lệ ()[]{} bằng std::stack',
    topic: 'struct-stl',
    difficulty: 'medium',
    statement:
      'Cho một chuỗi $s$ chỉ gồm 6 loại ký tự ngoặc: `(`, `)`, `[`, `]`, `{`, `}`.\n\n' +
      'Chuỗi ngoặc gọi là **hợp lệ** nếu mọi ngoặc mở đều được đóng bởi đúng loại ngoặc tương ứng và theo đúng thứ tự lồng nhau (LIFO). Hãy kiểm tra bằng `std::stack`.',
    inputFormat: 'Một dòng chứa chuỗi ngoặc $s$.',
    outputFormat: 'In `YES` nếu dãy ngoặc hợp lệ, ngược lại in `NO`.',
    constraints: '$1 \\le |s| \\le 10^5$.',
    starterCode: `#include <iostream>
#include <stack>
#include <string>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    string s;
    if (!(cin >> s)) return 0;

    // TODO: Dùng std::stack<char> kiểm tra tính hợp lệ của dãy ngoặc

    return 0;
}
`,
    sampleInput: '({[]})',
    sampleOutput: 'YES',
    testCases: [
      { label: 'Lồng nhau chuẩn ({[]})', input: '({[]})', expectedOutput: 'YES' },
      { label: 'Đóng sai thứ tự ([)]', input: '([)]', expectedOutput: 'NO' },
      { label: 'Nhiều cụm liên tiếp ()[]{}', input: '()[]{}', expectedOutput: 'YES' },
      { label: 'Bẫy thừa ngoặc mở (((', input: '(((', expectedOutput: 'NO' },
      { label: 'Bẫy ngoặc đóng khi stack rỗng', input: ']()', expectedOutput: 'NO' },
    ],
    hints: [
      'Gặp ngoặc mở `(`, `[`, `{` thì đẩy (`push`) vào `stack<char> st`.',
      'Gặp ngoặc đóng: trước khi gọi `st.top()` BẮT BUỘC kiểm tra `if (st.empty())` để tránh lỗi bộ nhớ (RE)! Nếu rỗng hoặc đỉnh không khớp loại thì in `NO` ngay.',
      'Sau khi duyệt hết chuỗi, kết quả chỉ là `YES` khi `st.empty()` đúng (không còn ngoặc mở nào chưa đóng).',
    ],
    solutionCode: `#include <iostream>
#include <stack>
#include <string>
using namespace std;

bool isMatch(char open, char close) {
    return (open == '(' && close == ')') ||
           (open == '[' && close == ']') ||
           (open == '{' && close == '}');
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    string s;
    if (!(cin >> s)) return 0;

    stack<char> st;
    for (char c : s) {
        if (c == '(' || c == '[' || c == '{') {
            st.push(c);
        } else {
            if (st.empty() || !isMatch(st.top(), c)) {
                cout << "NO\\n";
                return 0;
            }
            st.pop();
        }
    }

    cout << (st.empty() ? "YES" : "NO") << "\\n";
    return 0;
}
`,
    complexity: 'Thời gian $O(|s|)$, Bộ nhớ $O(|s|)$',
  },
  {
    id: 'cpp-s8-05',
    order: 40,
    title: 'Tính giá trị biểu thức hậu tố (RPN) bằng std::stack',
    topic: 'struct-stl',
    difficulty: 'hard',
    statement:
      'Biểu thức hậu tố (**Reverse Polish Notation — RPN**) đặt toán tử ngay sau hai toán hạng của nó, nhờ đó không cần dùng dấu ngoặc. Ví dụ `(2 + 1) * 3` viết dưới dạng hậu tố là `2 1 + 3 *`.\n\n' +
      'Cho $n$ token của một biểu thức RPN hợp lệ (mỗi token là số nguyên có thể âm, hoặc toán tử `+`, `-`, `*`, `/`). Hãy tính giá trị biểu thức bằng `std::stack` (phép chia `/` lấy phần nguyên hướng về $0$ chuẩn C++).',
    inputFormat: 'Dòng 1 là số nguyên $n$ (số lượng token). Dòng 2 là $n$ token cách nhau bởi khoảng trắng.',
    outputFormat: 'Một số nguyên (`long long`) duy nhất là giá trị của biểu thức.',
    constraints: '$1 \\le n \\le 10^4$. Đảm bảo không chia cho 0 và mọi kết quả trung gian vừa trong `long long`.',
    starterCode: `#include <iostream>
#include <stack>
#include <string>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    if (!(cin >> n)) return 0;

    // TODO: Đọc n token, đẩy số vào stack<long long> và tính toán khi gặp toán tử

    return 0;
}
`,
    sampleInput: '5\n2 1 + 3 *',
    sampleOutput: '9',
    testCases: [
      { label: 'Mẫu (2 + 1) * 3', input: '5\n2 1 + 3 *', expectedOutput: '9' },
      { label: 'Phép chia nguyên 4 + (13 / 5)', input: '5\n4 13 5 / +', expectedOutput: '6' },
      { label: 'Kiểm tra đúng thứ tự phép trừ (10 - 3)', input: '3\n10 3 -', expectedOutput: '7' },
      { label: 'Số âm & chia hướng về 0 (-7 / 2 = -3)', input: '5\n-7 2 / -4 +', expectedOutput: '-7' },
      { label: 'Biểu thức nhiều tầng phức tạp', input: '9\n5 1 2 + 4 * + 3 -', expectedOutput: '14' },
    ],
    hints: [
      'Cẩn thận phân biệt dấu trừ `-` (toán tử, có `tok.size() == 1`) với số nguyên âm như `-7` (có `tok.size() > 1`)!',
      'Khi gặp toán tử: lấy phần tử trên đỉnh ra trước làm **toán hạng phải `b`**, lấy phần tử kế tiếp làm **toán hạng trái `a`**, rồi đẩy `a op b` lại vào stack!',
      'Dùng `stoll(tok)` để chuyển chuỗi số (cả số âm) sang `long long`.',
    ],
    solutionCode: `#include <iostream>
#include <stack>
#include <string>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    if (!(cin >> n)) return 0;

    stack<long long> st;
    for (int i = 0; i < n; ++i) {
        string tok;
        cin >> tok;
        if (tok == "+" || tok == "-" || tok == "*" || tok == "/") {
            long long b = st.top(); st.pop();
            long long a = st.top(); st.pop();
            if (tok == "+") st.push(a + b);
            else if (tok == "-") st.push(a - b);
            else if (tok == "*") st.push(a * b);
            else st.push(a / b);
        } else {
            st.push(stoll(tok));
        }
    }

    cout << st.top() << "\\n";
    return 0;
}
`,
    complexity: 'Thời gian $O(N)$, Bộ nhớ $O(N)$',
  },

  // ============================================================================
  // CHẶNG 9 — MA TRẬN NÂNG CAO, QUAY LUI & QUY HOẠCH ĐỘNG CƠ BẢN (5 BÀI)
  // ============================================================================
  {
    id: 'cpp-s9-01',
    order: 41,
    title: 'Nhân hai ma trận kích thước M×P và P×N',
    topic: 'matrix-backtrack-dp',
    difficulty: 'easy',
    statement:
      'Cho ma trận $A$ kích thước $M \\times P$ và ma trận $B$ kích thước $P \\times N$. Hãy tính ma trận tích $C = A \\times B$ kích thước $M \\times N$ theo định nghĩa:\n' +
      '$$C[i][j] = \\sum_{k=0}^{P-1} A[i][k] \\cdot B[k][j]$$',
    inputFormat:
      'Dòng 1 gồm ba số nguyên dương $M, P, N$. Tiếp theo là $M$ dòng của ma trận $A$ (mỗi dòng $P$ số), rồi $P$ dòng của ma trận $B$ (mỗi dòng $N$ số).',
    outputFormat: 'Gồm $M$ dòng, mỗi dòng $N$ số nguyên của ma trận tích $C$, cách nhau một khoảng trắng.',
    constraints: '$1 \\le M, P, N \\le 50$, $|A[i][k]|, |B[k][j]| \\le 10^5$. Dùng `long long` cho ma trận tích $C$.',
    starterCode: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int m, p, n;
    if (!(cin >> m >> p >> n)) return 0;

    vector<vector<long long>> a(m, vector<long long>(p));
    vector<vector<long long>> b(p, vector<long long>(n));
    for (int i = 0; i < m; ++i)
        for (int k = 0; k < p; ++k)
            cin >> a[i][k];
    for (int k = 0; k < p; ++k)
        for (int j = 0; j < n; ++j)
            cin >> b[k][j];

    // TODO: Tính ma trận tích C = A x B kích thước m x n

    return 0;
}
`,
    sampleInput: '2 3 2\n1 2 3\n4 5 6\n7 8\n9 10\n11 12',
    sampleOutput: '58 64\n139 154',
    testCases: [
      { label: 'Mẫu 2x3 nhân 3x2', input: '2 3 2\n1 2 3\n4 5 6\n7 8\n9 10\n11 12', expectedOutput: '58 64\n139 154' },
      { label: 'Nhân với ma trận đơn vị I2', input: '2 2 2\n5 -3\n2 7\n1 0\n0 1', expectedOutput: '5 -3\n2 7' },
      { label: 'Biên 1x1 nhân 1x1', input: '1 1 1\n-6\n7', expectedOutput: '-42' },
      { label: 'Vector cột 2x1 nhân vector hàng 1x3', input: '2 1 3\n2\n-3\n4 5 -1', expectedOutput: '8 10 -2\n-12 -15 3' },
      { label: 'Ma trận có nhiều phần tử 0 và âm', input: '2 2 2\n1 -1\n0 2\n3 4\n-2 5', expectedOutput: '5 -1\n-4 10' },
    ],
    hints: [
      'Khởi tạo ma trận kết quả `vector<vector<long long>> c(m, vector<long long>(n, 0));`.',
      'Dùng 3 vòng lặp lồng nhau `i` ($0 \\to m-1$), `k` ($0 \\to p-1$), `j` ($0 \\to n-1$): `c[i][j] += a[i][k] * b[k][j];` (thứ tự `i-k-j` tối ưu bộ nhớ đệm cache tốt hơn `i-j-k`).',
      'Nhớ in đúng định dạng không có khoảng trắng thừa ở cuối mỗi dòng.',
    ],
    solutionCode: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int m, p, n;
    if (!(cin >> m >> p >> n)) return 0;

    vector<vector<long long>> a(m, vector<long long>(p));
    vector<vector<long long>> b(p, vector<long long>(n));
    for (int i = 0; i < m; ++i)
        for (int k = 0; k < p; ++k)
            cin >> a[i][k];
    for (int k = 0; k < p; ++k)
        for (int j = 0; j < n; ++j)
            cin >> b[k][j];

    vector<vector<long long>> c(m, vector<long long>(n, 0));
    for (int i = 0; i < m; ++i) {
        for (int k = 0; k < p; ++k) {
            for (int j = 0; j < n; ++j) {
                c[i][j] += a[i][k] * b[k][j];
            }
        }
    }

    for (int i = 0; i < m; ++i) {
        for (int j = 0; j < n; ++j) {
            if (j > 0) cout << ' ';
            cout << c[i][j];
        }
        cout << "\\n";
    }
    return 0;
}
`,
    complexity: 'Thời gian $O(M \\cdot P \\cdot N)$, Bộ nhớ $O(M \\cdot N)$',
  },
  {
    id: 'cpp-s9-02',
    order: 42,
    title: 'Duyệt ma trận theo hình xoắn ốc (Spiral Order)',
    topic: 'matrix-backtrack-dp',
    difficulty: 'medium',
    statement:
      'Cho ma trận chữ nhật $A$ kích thước $M \\times N$. Hãy duyệt và in ra toàn bộ $M \\times N$ phần tử của ma trận theo **hình xoắn ốc chiều kim đồng hồ**, bắt đầu từ góc trên bên trái $A[0][0]$ đi sang phải, xuống dưới, sang trái, lên trên và lặp lại cho đến khi hết ma trận.',
    inputFormat: 'Dòng 1 gồm $M, N$. $M$ dòng tiếp theo mỗi dòng gồm $N$ số nguyên.',
    outputFormat: 'Một dòng chứa $M \\times N$ số nguyên theo thứ tự xoắn ốc, cách nhau một khoảng trắng.',
    constraints: '$1 \\le M, N \\le 100$, $|A[i][j]| \\le 10^9$. Cẩn thận với ma trận 1 hàng hoặc 1 cột!',
    starterCode: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int m, n;
    if (!(cin >> m >> n)) return 0;
    vector<vector<int>> a(m, vector<int>(n));
    for (int i = 0; i < m; ++i)
        for (int j = 0; j < n; ++j)
            cin >> a[i][j];

    // TODO: Dùng 4 biên top, bottom, left, right thu hẹp dần sau mỗi cạnh

    return 0;
}
`,
    sampleInput: '3 4\n1 2 3 4\n5 6 7 8\n9 10 11 12',
    sampleOutput: '1 2 3 4 8 12 11 10 9 5 6 7',
    testCases: [
      { label: 'Ma trận chữ nhật 3x4', input: '3 4\n1 2 3 4\n5 6 7 8\n9 10 11 12', expectedOutput: '1 2 3 4 8 12 11 10 9 5 6 7' },
      { label: 'Ma trận vuông 3x3', input: '3 3\n1 2 3\n4 5 6\n7 8 9', expectedOutput: '1 2 3 6 9 8 7 4 5' },
      { label: 'Biên ma trận 1 hàng (1x5)', input: '1 5\n10 20 30 40 50', expectedOutput: '10 20 30 40 50' },
      { label: 'Biên ma trận 1 cột (4x1)', input: '4 1\n1\n2\n3\n4', expectedOutput: '1 2 3 4' },
      { label: 'Biên ma trận 1x1', input: '1 1\n99', expectedOutput: '99' },
    ],
    hints: [
      'Dùng 4 biến biên: `top = 0, bottom = m - 1, left = 0, right = n - 1` và lặp `while (top <= bottom && left <= right)`.',
      'Đi cạnh trên (`left -> right`) rồi `++top`; đi cạnh phải (`top -> bottom`) rồi `--right`.',
      'Cực kỳ quan trọng: trước khi đi cạnh dưới phải kiểm tra `if (top <= bottom)`, và trước khi đi cạnh trái phải kiểm tra `if (left <= right)` để không in trùng trên ma trận 1 hàng / 1 cột!',
    ],
    solutionCode: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int m, n;
    if (!(cin >> m >> n)) return 0;
    vector<vector<int>> a(m, vector<int>(n));
    for (int i = 0; i < m; ++i)
        for (int j = 0; j < n; ++j)
            cin >> a[i][j];

    vector<int> res;
    res.reserve(m * n);
    int top = 0, bottom = m - 1, left = 0, right = n - 1;

    while (top <= bottom && left <= right) {
        for (int j = left; j <= right; ++j) res.push_back(a[top][j]);
        ++top;
        for (int i = top; i <= bottom; ++i) res.push_back(a[i][right]);
        --right;
        if (top <= bottom) {
            for (int j = right; j >= left; --j) res.push_back(a[bottom][j]);
            --bottom;
        }
        if (left <= right) {
            for (int i = bottom; i >= top; --i) res.push_back(a[i][left]);
            ++left;
        }
    }

    for (size_t i = 0; i < res.size(); ++i) {
        if (i > 0) cout << ' ';
        cout << res[i];
    }
    cout << "\\n";
    return 0;
}
`,
    complexity: 'Thời gian $O(M \\cdot N)$, Bộ nhớ $O(M \\cdot N)$',
  },
  {
    id: 'cpp-s9-03',
    order: 43,
    title: 'Đếm số vùng đảo trên lưới nhị phân (DFS / BFS)',
    topic: 'matrix-backtrack-dp',
    difficulty: 'medium',
    statement:
      'Cho bản đồ lưới nhị phân kích thước $M \\times N$, trong đó `1` biểu diễn **đất liền** và `0` biểu diễn **nước biển**.\n\n' +
      'Hai ô đất liền thuộc cùng một hòn đảo nếu chúng kề nhau theo **4 hướng** (trên, dưới, trái, phải — không tính đường chéo). Hãy đếm tổng số hòn đảo phân biệt trên bản đồ bằng **BFS** hoặc **DFS**.',
    inputFormat: 'Dòng 1 gồm $M, N$. $M$ dòng tiếp theo mỗi dòng gồm $N$ số (`0` hoặc `1`) cách nhau bởi khoảng trắng.',
    outputFormat: 'Một số nguyên duy nhất là số lượng hòn đảo.',
    constraints: '$1 \\le M, N \\le 100$.',
    starterCode: `#include <iostream>
#include <vector>
#include <queue>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int m, n;
    if (!(cin >> m >> n)) return 0;
    vector<vector<int>> grid(m, vector<int>(n));
    for (int i = 0; i < m; ++i)
        for (int j = 0; j < n; ++j)
            cin >> grid[i][j];

    // TODO: Duyệt mọi ô; gặp ô 1 thì tăng số đảo và loang BFS/DFS đánh dấu đã thăm

    return 0;
}
`,
    sampleInput: '4 5\n1 1 0 0 0\n1 1 0 0 0\n0 0 1 0 0\n0 0 0 1 1',
    sampleOutput: '3',
    testCases: [
      { label: 'Mẫu 3 hòn đảo rời nhau', input: '4 5\n1 1 0 0 0\n1 1 0 0 0\n0 0 1 0 0\n0 0 0 1 1', expectedOutput: '3' },
      { label: 'Biên toàn nước (0 đảo)', input: '2 3\n0 0 0\n0 0 0', expectedOutput: '0' },
      { label: 'Biên toàn đất liền (1 đảo)', input: '2 2\n1 1\n1 1', expectedOutput: '1' },
      { label: 'Các ô 1 chỉ chạm chéo (không nối 4 hướng)', input: '3 3\n1 0 1\n0 1 0\n1 0 1', expectedOutput: '5' },
      { label: 'Một đảo hình chữ U uốn lượn', input: '3 4\n1 0 0 1\n1 0 0 1\n1 1 1 1', expectedOutput: '1' },
    ],
    hints: [
      'Dùng 2 mảng hướng `int dr[4] = {-1, 1, 0, 0}; int dc[4] = {0, 0, -1, 1};` để duyệt 4 ô kề gọn gàng.',
      'Mỗi khi gặp `grid[i][j] == 1`: tăng `islands++`, gán `grid[i][j] = 0` (đánh dấu đã thăm trực tiếp trên lưới) rồi đẩy `(i, j)` vào `queue<pair<int,int>>` để loang BFS.',
      'Lưu ý đánh dấu `grid[nr][nc] = 0` **ngay khi đẩy vào hàng đợi** (thay vì lúc lấy ra) để mỗi ô chỉ được đẩy tối đa 1 lần.',
    ],
    solutionCode: `#include <iostream>
#include <vector>
#include <queue>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int m, n;
    if (!(cin >> m >> n)) return 0;
    vector<vector<int>> grid(m, vector<int>(n));
    for (int i = 0; i < m; ++i)
        for (int j = 0; j < n; ++j)
            cin >> grid[i][j];

    const int dr[4] = {-1, 1, 0, 0};
    const int dc[4] = {0, 0, -1, 1};
    int islands = 0;

    for (int i = 0; i < m; ++i) {
        for (int j = 0; j < n; ++j) {
            if (grid[i][j] == 1) {
                ++islands;
                queue<pair<int, int>> q;
                q.push({i, j});
                grid[i][j] = 0;
                while (!q.empty()) {
                    auto [r, c] = q.front();
                    q.pop();
                    for (int d = 0; d < 4; ++d) {
                        int nr = r + dr[d];
                        int nc = c + dc[d];
                        if (nr >= 0 && nr < m && nc >= 0 && nc < n && grid[nr][nc] == 1) {
                            grid[nr][nc] = 0;
                            q.push({nr, nc});
                        }
                    }
                }
            }
        }
    }

    cout << islands << "\\n";
    return 0;
}
`,
    complexity: 'Thời gian $O(M \\cdot N)$, Bộ nhớ $O(M \\cdot N)$',
  },
  {
    id: 'cpp-s9-04',
    order: 44,
    title: 'Sinh tất cả hoán vị độ dài N theo thứ tự từ điển (Quay lui)',
    topic: 'matrix-backtrack-dp',
    difficulty: 'hard',
    statement:
      'Cho số nguyên dương $N$. Hãy dùng thuật toán **Quay lui (Backtracking)** để liệt kê tất cả $N!$ hoán vị của tập $\\{1, 2, \\dots, N\\}$ theo **thứ tự từ điển tăng dần**.',
    inputFormat: 'Một số nguyên dương $N$.',
    outputFormat: 'Gồm $N!$ dòng, mỗi dòng là một hoán vị gồm $N$ số nguyên cách nhau đúng một khoảng trắng.',
    constraints: '$1 \\le N \\le 8$ (vì $8! = 40\\,320$).',
    starterCode: `#include <iostream>
#include <vector>
using namespace std;

int n;
vector<int> perm;
vector<bool> used;

void backtrack(int pos) {
    // TODO: Khi pos == n thì in hoán vị; ngược lại thử v từ 1..n chưa dùng
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    if (!(cin >> n)) return 0;
    perm.resize(n);
    used.assign(n + 1, false);
    backtrack(0);
    return 0;
}
`,
    sampleInput: '3',
    sampleOutput: '1 2 3\n1 3 2\n2 1 3\n2 3 1\n3 1 2\n3 2 1',
    testCases: [
      { label: 'Mẫu N = 3 (6 hoán vị)', input: '3', expectedOutput: '1 2 3\n1 3 2\n2 1 3\n2 3 1\n3 1 2\n3 2 1' },
      { label: 'Biên N = 1', input: '1', expectedOutput: '1' },
      { label: 'N = 2 (2 hoán vị)', input: '2', expectedOutput: '1 2\n2 1' },
      {
        label: 'N = 4 (24 hoán vị đúng thứ tự từ điển)',
        input: '4',
        expectedOutput:
          '1 2 3 4\n1 2 4 3\n1 3 2 4\n1 3 4 2\n1 4 2 3\n1 4 3 2\n' +
          '2 1 3 4\n2 1 4 3\n2 3 1 4\n2 3 4 1\n2 4 1 3\n2 4 3 1\n' +
          '3 1 2 4\n3 1 4 2\n3 2 1 4\n3 2 4 1\n3 4 1 2\n3 4 2 1\n' +
          '4 1 2 3\n4 1 3 2\n4 2 1 3\n4 2 3 1\n4 3 1 2\n4 3 2 1',
      },
    ],
    hints: [
      'Tại vị trí `pos`, duyệt các giá trị `v` tăng dần từ `1` đến `n` sẽ tự động sinh các hoán vị theo đúng thứ tự từ điển tăng dần!',
      'Nếu `!used[v]`: đánh dấu `used[v] = true; perm[pos] = v;`, gọi đệ quy `backtrack(pos + 1);`, sau đó **trả lại trạng thái (unchoose)** `used[v] = false;`.',
      'Khi `pos == n`, in các phần tử `perm[0..n-1]` cách nhau bởi đúng 1 khoảng trắng rồi xuống dòng bằng `"\\n"` (nhanh hơn `endl`).',
    ],
    solutionCode: `#include <iostream>
#include <vector>
using namespace std;

int n;
vector<int> perm;
vector<bool> used;

void backtrack(int pos) {
    if (pos == n) {
        for (int i = 0; i < n; ++i) {
            if (i > 0) cout << ' ';
            cout << perm[i];
        }
        cout << "\\n";
        return;
    }
    for (int v = 1; v <= n; ++v) {
        if (!used[v]) {
            used[v] = true;
            perm[pos] = v;
            backtrack(pos + 1);
            used[v] = false;
        }
    }
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    if (!(cin >> n)) return 0;
    perm.resize(n);
    used.assign(n + 1, false);
    backtrack(0);
    return 0;
}
`,
    complexity: 'Thời gian $O(N \\cdot N!)$, Bộ nhớ $O(N)$',
  },
  {
    id: 'cpp-s9-05',
    order: 45,
    title: 'Bài toán Balo 0/1 cơ bản (Knapsack DP)',
    topic: 'matrix-backtrack-dp',
    difficulty: 'hard',
    statement:
      'Có $N$ món đồ, món đồ thứ $i$ có trọng lượng $w_i$ và giá trị $v_i$. Bạn có một chiếc balo chịu được trọng lượng tối đa là $W$. Mỗi món đồ chỉ có thể **chọn nguyên vẹn (1)** hoặc **không chọn (0)**.\n\n' +
      'Hãy dùng **Quy hoạch động (0/1 Knapsack DP)** để tìm **tổng giá trị lớn nhất** có thể mang theo mà tổng trọng lượng không vượt quá $W$.',
    inputFormat: 'Dòng 1 gồm $N$ và $W$. $N$ dòng tiếp theo mỗi dòng gồm hai số nguyên dương $w_i$ và $v_i$.',
    outputFormat: 'Một số nguyên duy nhất (`long long`) là tổng giá trị lớn nhất đạt được.',
    constraints: '$1 \\le N \\le 100$, $1 \\le W \\le 10\\,000$, $1 \\le w_i \\le 10\\,000$, $1 \\le v_i \\le 10^9$.',
    starterCode: `#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n, W;
    if (!(cin >> n >> W)) return 0;

    vector<int> w(n);
    vector<long long> v(n);
    for (int i = 0; i < n; ++i) cin >> w[i] >> v[i];

    // TODO: Quy hoạch động 1 chiều dp[cap] (duyệt ngược cap từ W về w[i])

    return 0;
}
`,
    sampleInput: '3 50\n10 60\n20 100\n30 120',
    sampleOutput: '220',
    testCases: [
      { label: 'Mẫu kinh điển (chọn vật 2 + vật 3 = 220)', input: '3 50\n10 60\n20 100\n30 120', expectedOutput: '220' },
      { label: 'Bẫy tham lam (tỉ lệ v/w cao nhất không tối ưu)', input: '3 6\n4 5\n3 4\n3 4', expectedOutput: '8' },
      { label: 'Biên không vật nào nhét vừa balo', input: '2 3\n5 10\n4 8', expectedOutput: '0' },
      { label: 'Nhét vừa toàn bộ các vật', input: '3 10\n2 15\n3 25\n4 30', expectedOutput: '70' },
      { label: 'Giá trị lớn vượt int 32-bit', input: '3 5\n2 1000000000\n3 1000000000\n5 1500000000', expectedOutput: '2000000000' },
    ],
    hints: [
      'Gọi `dp[cap]` là giá trị lớn nhất đạt được với sức chứa tối đa `cap` ($0 \\le \\text{cap} \\le W$). Khởi tạo `vector<long long> dp(W + 1, 0);`.',
      'Với mỗi món đồ `(w[i], v[i])`, cập nhật `dp[cap] = max(dp[cap], dp[cap - w[i]] + v[i])`.',
      'Bí quyết sống còn của Balo 0/1 bản 1 chiều: phải duyệt `cap` **NGƯỢC từ `W` giảm về `w[i]`** để đảm bảo mỗi món đồ chỉ được chọn tối đa 1 lần!',
    ],
    solutionCode: `#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n, W;
    if (!(cin >> n >> W)) return 0;

    vector<int> w(n);
    vector<long long> v(n);
    for (int i = 0; i < n; ++i) cin >> w[i] >> v[i];

    vector<long long> dp(W + 1, 0);
    for (int i = 0; i < n; ++i) {
        for (int cap = W; cap >= w[i]; --cap) {
            dp[cap] = max(dp[cap], dp[cap - w[i]] + v[i]);
        }
    }

    cout << dp[W] << "\\n";
    return 0;
}
`,
    complexity: 'Thời gian $O(N \\cdot W)$, Bộ nhớ $O(W)$',
  },

  // ============================================================================
  // CHẶNG 8b — HASH TABLE & BẪY UNORDERED_MAP (4 BÀI)
  // ============================================================================
  {
    id: 'cpp-s8b-01',
    order: 46,
    title: 'Đếm cặp tổng bằng K (Hash Table O(N))',
    topic: 'hash-unordered',
    difficulty: 'easy',
    statement:
      'Cho $n$ số nguyên ($1 \\le n \\le 10^5$, $|a_i| \\le 10^9$) và số nguyên $K$. Đếm số cặp chỉ số $(i < j)$ thỏa $a_i + a_j = K$.',
    inputFormat: 'Dòng 1 chứa $n, K$. Dòng 2 chứa $n$ số nguyên.',
    outputFormat: 'Một số nguyên `long long` là số cặp tìm được.',
    constraints: '$1 \\le n \\le 10^5$, $|a_i|, |K| \\le 10^9$. Phải dùng `CustomHash` + `reserve`.',
    starterCode: `#include <iostream>
#include <unordered_map>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n; long long k;
    if (!(cin >> n >> k)) return 0;
    // TODO: Đếm cặp i < j có a[i] + a[j] == k
    return 0;
}
`,
    sampleInput: '5 6\n1 5 7 -1 5',
    sampleOutput: '3',
    testCases: [
      { label: 'Mẫu chuẩn', input: '5 6\n1 5 7 -1 5', expectedOutput: '3' },
      { label: 'Toàn phần tử giống nhau', input: '4 10\n5 5 5 5', expectedOutput: '6' },
      { label: 'Số âm lớn', input: '6 0\n-1000000000 1000000000 0 0 -1000000000 1000000000', expectedOutput: '5' },
    ],
    hints: [
      'Dùng `unordered_map<long long, long long>` với `reserve(n * 2)`.',
      'Khi đọc `x`, cộng `cnt[k - x]` vào đáp án (dùng `.find()` để tránh chèn rác) trước rồi mới `cnt[x]++`.',
      'Gắn `CustomHash splitmix64` để chống test hack hash collision.',
    ],
    solutionCode: `#include <iostream>
#include <unordered_map>
#include <chrono>
using namespace std;

struct CustomHash {
    static uint64_t splitmix64(uint64_t x) {
        x += 0x9e3779b97f4a7c15ULL;
        x = (x ^ (x >> 30)) * 0xbf58476d1ce4e5b9ULL;
        x = (x ^ (x >> 27)) * 0x94d049bb133111ebULL;
        return x ^ (x >> 31);
    }
    size_t operator()(uint64_t x) const {
        static const uint64_t R = chrono::steady_clock::now().time_since_epoch().count();
        return splitmix64(x + R);
    }
};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n; long long k;
    if (!(cin >> n >> k)) return 0;
    unordered_map<long long, long long, CustomHash> cnt;
    cnt.reserve(static_cast<size_t>(n) * 2 + 1);
    long long ans = 0;
    for (int i = 0; i < n; ++i) {
        long long x; cin >> x;
        auto it = cnt.find(k - x);
        if (it != cnt.end()) ans += it->second;
        cnt[x]++;
    }
    cout << ans << "\\n";
    return 0;
}
`,
    complexity: 'Thời gian $O(N)$, Bộ nhớ $O(N)$',
  },
  {
    id: 'cpp-s8b-02',
    order: 47,
    title: 'Đếm số đoạn con có tổng đúng bằng K (Prefix + Hash)',
    topic: 'hash-unordered',
    difficulty: 'medium',
    statement:
      'Cho mảng $n$ số nguyên ($1 \\le n \\le 10^5$, có thể chứa số âm) và số $K$. Hãy đếm **số lượng đoạn con liên tiếp `[L..R]`** có tổng phần tử đúng bằng $K$.',
    inputFormat: 'Dòng 1: $n, K$. Dòng 2: $n$ số nguyên.',
    outputFormat: 'Một số `long long` là số lượng đoạn con thỏa mãn.',
    constraints: '$|a_i| \\le 10^9$. Có số âm nên Two Pointers KHÔNG dùng được!',
    starterCode: `#include <iostream>
#include <unordered_map>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n; long long k;
    if (!(cin >> n >> k)) return 0;
    // TODO: Prefix Sum + unordered_map lưu tần suất pref đã xuất hiện
    return 0;
}
`,
    sampleInput: '5 0\n1 -1 1 -1 1',
    sampleOutput: '6',
    testCases: [
      { label: 'Xen kẽ 1, -1 tổng 0', input: '5 0\n1 -1 1 -1 1', expectedOutput: '6' },
      { label: 'Mảng toàn 0', input: '4 0\n0 0 0 0', expectedOutput: '10' },
      { label: 'Số âm và K bất kỳ', input: '5 7\n3 4 7 2 -3', expectedOutput: '2' },
    ],
    hints: [
      'Gọi `pref` là tổng từ đầu đến `i`. Tổng đoạn `(j..i]` bằng `K` tương đương `pref[j] = pref - K`.',
      'Khởi tạo `cnt[0] = 1` ngay trước vòng lặp (đại diện đoạn bắt đầu từ vị trí 0).',
      'Dùng `.find(pref - k)` cộng vào `ans` trước khi tăng `cnt[pref]++`.',
    ],
    solutionCode: `#include <iostream>
#include <unordered_map>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n; long long k;
    if (!(cin >> n >> k)) return 0;
    unordered_map<long long, long long> cnt;
    cnt.reserve(static_cast<size_t>(n) * 2 + 1);
    cnt[0] = 1;
    long long pref = 0, ans = 0;
    for (int i = 0; i < n; ++i) {
        long long x; cin >> x;
        pref += x;
        auto it = cnt.find(pref - k);
        if (it != cnt.end()) ans += it->second;
        cnt[pref]++;
    }
    cout << ans << "\\n";
    return 0;
}
`,
    complexity: 'Thời gian $O(N)$, Bộ nhớ $O(N)$',
  },
  {
    id: 'cpp-s8b-03',
    order: 48,
    title: 'Đoạn con liên tiếp dài nhất không trùng phần tử',
    topic: 'hash-unordered',
    difficulty: 'medium',
    statement:
      'Cho $n$ số nguyên ($1 \\le n \\le 10^5$, $|a_i| \\le 10^9$). Tìm độ dài đoạn con liên tiếp dài nhất sao cho mọi giá trị trong đoạn xuất hiện tối đa 1 lần.',
    inputFormat: 'Dòng 1: $n$. Dòng 2: $n$ số nguyên.',
    outputFormat: 'Độ dài lớn nhất tìm được.',
    constraints: 'Giá trị tới $10^9$ nên không thể dùng mảng đánh dấu `cnt[10^9]`.',
    starterCode: `#include <iostream>
#include <unordered_map>
#include <algorithm>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    if (!(cin >> n)) return 0;
    // TODO: Cửa sổ trượt + unordered_map lastPos
    return 0;
}
`,
    sampleInput: '8\n1 2 1 3 2 7 4 2',
    sampleOutput: '5',
    testCases: [
      { label: 'Mẫu chuẩn', input: '8\n1 2 1 3 2 7 4 2', expectedOutput: '5' },
      { label: 'Toàn khác nhau', input: '4\n10 20 30 40', expectedOutput: '4' },
      { label: 'Toàn giống nhau', input: '4\n7 7 7 7', expectedOutput: '1' },
    ],
    hints: [
      'Duy trì cửa sổ `[left..right]` và `unordered_map<long long, int> lastPos`.',
      'Khi thấy `x` có `lastPos[x] >= left`, cập nhật `left = lastPos[x] + 1`.',
      'Cập nhật `lastPos[x] = right` và `best = max(best, right - left + 1)`.',
    ],
    solutionCode: `#include <iostream>
#include <unordered_map>
#include <algorithm>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    if (!(cin >> n)) return 0;
    unordered_map<long long, int> lastPos;
    lastPos.reserve(static_cast<size_t>(n) * 2 + 1);
    int left = 0, best = 0;
    for (int right = 0; right < n; ++right) {
        long long x; cin >> x;
        auto it = lastPos.find(x);
        if (it != lastPos.end() && it->second >= left) left = it->second + 1;
        lastPos[x] = right;
        best = max(best, right - left + 1);
    }
    cout << best << "\\n";
    return 0;
}
`,
    complexity: 'Thời gian $O(N)$, Bộ nhớ $O(N)$',
  },
  {
    id: 'cpp-s8b-04',
    order: 49,
    title: 'Đếm số điểm lưới 2D phân biệt (Nén Pair 64-bit)',
    topic: 'hash-unordered',
    difficulty: 'easy',
    statement:
      'Cho $n$ tọa độ nguyên $(x_i, y_i)$ ($|x_i|, |y_i| \\le 10^9$). Có nhiều điểm trùng nhau. Hãy đếm xem có bao nhiêu **tọa độ phân biệt** mà không dùng `std::set` $O(N\\log N)$.',
    inputFormat: 'Dòng 1: $n$. $n$ dòng sau mỗi dòng gồm 2 số $x_i, y_i$.',
    outputFormat: 'Một số nguyên là số điểm phân biệt.',
    constraints: '$1 \\le n \\le 10^5$, chú ý tọa độ có thể âm.',
    starterCode: `#include <iostream>
#include <unordered_set>
#include <cstdint>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    if (!(cin >> n)) return 0;
    // TODO: Nén (x, y) sang uint64_t bằng uint32_t rồi đưa vào unordered_set
    return 0;
}
`,
    sampleInput: '5\n-3 5\n1 2\n-3 5\n0 -1\n1 2',
    sampleOutput: '3',
    testCases: [
      { label: 'Có điểm trùng và âm', input: '5\n-3 5\n1 2\n-3 5\n0 -1\n1 2', expectedOutput: '3' },
      { label: 'Bẫy dấu âm trên y', input: '3\n1 -1\n0 -1\n1 -1', expectedOutput: '2' },
    ],
    hints: [
      '`unordered_set<pair<int,int>>` không biên dịch được nếu thiếu hàm băm cho `pair`.',
      'Nén thành số 64-bit không dấu: `(uint64_t(uint32_t(x)) << 32) | uint32_t(y)`.',
      'Phải ép `uint32_t(y)` trước để tránh bit dấu của số âm lấp đầy 32 bit cao.',
    ],
    solutionCode: `#include <iostream>
#include <unordered_set>
#include <cstdint>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    if (!(cin >> n)) return 0;
    unordered_set<uint64_t> seen;
    seen.reserve(static_cast<size_t>(n) * 2 + 1);
    for (int i = 0; i < n; ++i) {
        int x, y; cin >> x >> y;
        uint64_t key = (static_cast<uint64_t>(static_cast<uint32_t>(x)) << 32) |
                        static_cast<uint32_t>(y);
        seen.insert(key);
    }
    cout << seen.size() << "\\n";
    return 0;
}
`,
    complexity: 'Thời gian $O(N)$, Bộ nhớ $O(N)$',
  },

  // ============================================================================
  // CHẶNG 9a — QUAY LUI (BACKTRACKING) & ĐỆ QUY CÓ NHỚ (3 BÀI)
  // ============================================================================
  {
    id: 'cpp-s9a-01',
    order: 50,
    title: 'Quay lui: Đếm số tập con tổng bằng S',
    topic: 'backtrack-memo',
    difficulty: 'easy',
    statement:
      'Cho $n$ số nguyên dương ($1 \\le n \\le 20$) và tổng mục tiêu $S$. Đếm số tập con có tổng đúng bằng $S$ bằng Quay lui + cắt tỉa nhánh cận.',
    inputFormat: 'Dòng 1: $n, S$. Dòng 2: $n$ số nguyên dương.',
    outputFormat: 'Số lượng tập con có tổng bằng $S$.',
    constraints: '$S = 0$ tính tập rỗng là `1` cách.',
    starterCode: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n; long long S;
    if (!(cin >> n >> S)) return 0;
    vector<long long> a(n);
    for (int i = 0; i < n; ++i) cin >> a[i];
    // TODO: Quay lui dfs(idx, curSum)
    return 0;
}
`,
    sampleInput: '4 5\n1 2 3 2',
    sampleOutput: '3',
    testCases: [
      { label: 'Mẫu chuẩn', input: '4 5\n1 2 3 2', expectedOutput: '3' },
      { label: 'Tổng S = 0', input: '3 0\n1 2 3', expectedOutput: '1' },
      { label: 'Không có cách nào', input: '3 10\n2 2 2', expectedOutput: '0' },
    ],
    hints: [
      'Ở mỗi phần tử `a[idx]`, thử 2 nhánh: không chọn và chọn.',
      'Nếu `curSum > S` (vì mọi phần tử $> 0$), return cắt tỉa ngay.',
      'Tại `idx == n`, tăng đáp án nếu `curSum == S`.',
    ],
    solutionCode: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n; long long S;
    if (!(cin >> n >> S)) return 0;
    vector<long long> a(n);
    for (int i = 0; i < n; ++i) cin >> a[i];
    long long ans = 0;
    auto dfs = [&](auto& self, int idx, long long cur) -> void {
        if (cur > S) return;
        if (idx == n) {
            if (cur == S) ans++;
            return;
        }
        self(self, idx + 1, cur);
        self(self, idx + 1, cur + a[idx]);
    };
    dfs(dfs, 0, 0);
    cout << ans << "\\n";
    return 0;
}
`,
    complexity: 'Thời gian $O(2^N)$ với $N \\le 20$',
  },
  {
    id: 'cpp-s9a-02',
    order: 51,
    title: 'Quay lui sinh mọi dãy ngoặc đúng độ dài 2N',
    topic: 'backtrack-memo',
    difficulty: 'medium',
    statement:
      'Cho số nguyên $n$ ($1 \\le n \\le 8$). Hãy liệt kê theo **thứ tự từ điển** tất cả các xâu dấu ngoặc hợp lệ gồm đúng $n$ dấu `(` và $n$ dấu `)`.',
    inputFormat: 'Một số nguyên $n$.',
    outputFormat: 'Mỗi xâu ngoặc hợp lệ trên một dòng theo thứ tự từ điển (kí tự `(` nhỏ hơn `)`).',
    constraints: '$1 \\le n \\le 8$.',
    starterCode: `#include <iostream>
#include <string>
using namespace std;

int main() {
    int n;
    if (!(cin >> n)) return 0;
    // TODO: Quay lui theo dõi số ngoặc mở (open < n) và đóng (close < open)
    return 0;
}
`,
    sampleInput: '2',
    sampleOutput: '(())\n()()',
    testCases: [
      { label: 'n = 2', input: '2', expectedOutput: '(())\n()()' },
      { label: 'n = 3', input: '3', expectedOutput: '((()))\n(()())\n(())()\n()(())\n()()()' },
    ],
    hints: [
      'Duy trì 2 bộ đếm: `open` (số `(` đã đặt) và `close` (số `)` đã đặt).',
      'Thử đặt `(` trước (nếu `open < n`) rồi hoàn tác `pop_back()`, sau đó mới thử `)` (chỉ khi `close < open`).',
      'Nhờ thứ tự `(` trước `)` nên kết quả tự động đúng thứ tự từ điển!',
    ],
    solutionCode: `#include <iostream>
#include <string>
using namespace std;

int main() {
    int n;
    if (!(cin >> n)) return 0;
    string cur;
    auto dfs = [&](auto& self, int open, int close) -> void {
        if (static_cast<int>(cur.size()) == 2 * n) {
            cout << cur << "\\n";
            return;
        }
        if (open < n) {
            cur.push_back('(');
            self(self, open + 1, close);
            cur.pop_back();
        }
        if (close < open) {
            cur.push_back(')');
            self(self, open, close + 1);
            cur.pop_back();
        }
    };
    dfs(dfs, 0, 0);
    return 0;
}
`,
    complexity: 'Thời gian $O(\\frac{4^N}{\\sqrt{N}})$ (số Catalan)',
  },
  {
    id: 'cpp-s9a-03',
    order: 52,
    title: 'Đệ quy có nhớ (Memoization): Đường đi lưới tránh vật cản',
    topic: 'backtrack-memo',
    difficulty: 'medium',
    statement:
      'Cho lưới $m \\times n$ ($1 \\le m, n \\le 100$) gồm `.` (đi được) và `#` (tường chắn). Từ ô `(0, 0)` chỉ được đi xuống hoặc sang phải. Đếm số đường đi tới `(m-1, n-1)` chia dư $10^9 + 7$ bằng Top-down DP (`memo = -1`).',
    inputFormat: 'Dòng 1: $m, n$. $m$ dòng sau mỗi dòng $n$ ký tự `.` hoặc `#`.',
    outputFormat: 'Số đường đi modulo $10^9 + 7$.',
    constraints: 'Nếu ô `(0,0)` hoặc `(m-1,n-1)` là `#`, đáp án là `0`.',
    starterCode: `#include <iostream>
#include <vector>
#include <string>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int m, n;
    if (!(cin >> m >> n)) return 0;
    vector<string> grid(m);
    for (int i = 0; i < m; ++i) cin >> grid[i];
    // TODO: Đệ quy có nhớ khởi tạo memo = -1
    return 0;
}
`,
    sampleInput: '3 3\n...\n.#.\n...',
    sampleOutput: '2',
    testCases: [
      { label: 'Lưới 3x3 có 1 vật cản giữa', input: '3 3\n...\n.#.\n...', expectedOutput: '2' },
      { label: 'Đích bị chặn', input: '2 2\n..\n.#', expectedOutput: '0' },
      { label: 'Không có vật cản 3x4', input: '3 4\n....\n....\n....', expectedOutput: '10' },
    ],
    hints: [
      'Khởi tạo bảng `memo[m][n]` toàn **`-1`** (vì 0 đường đi là giá trị hợp lệ nếu bị chặn!).',
      'Nếu `grid[r][c] == \'#\'` -> trả ngay `0`. Nếu `(r, c) == (m-1, n-1)` -> trả `1`.',
      'Trả về `(dfs(r+1, c) + dfs(r, c+1)) % MOD` và lưu lại vào `memo[r][c]`.',
    ],
    solutionCode: `#include <iostream>
#include <vector>
#include <string>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int m, n;
    if (!(cin >> m >> n)) return 0;
    vector<string> grid(m);
    for (int i = 0; i < m; ++i) cin >> grid[i];
    const long long MOD = 1000000007LL;
    vector<vector<long long>> memo(m, vector<long long>(n, -1));
    auto dfs = [&](auto& self, int r, int c) -> long long {
        if (r >= m || c >= n || grid[r][c] == '#') return 0;
        if (r == m - 1 && c == n - 1) return 1;
        if (memo[r][c] != -1) return memo[r][c];
        long long res = (self(self, r + 1, c) + self(self, r, c + 1)) % MOD;
        return memo[r][c] = res;
    };
    cout << dfs(dfs, 0, 0) << "\\n";
    return 0;
}
`,
    complexity: 'Thời gian $O(m \\cdot n)$, Bộ nhớ $O(m \\cdot n)$',
  },

  // ============================================================================
  // CHẶNG 9b — BOTTOM-UP DP & CONTEST BỔ SUNG (3 BÀI -> TỔNG ARENA 55 BÀI)
  // ============================================================================
  {
    id: 'cpp-s9b-01',
    order: 53,
    title: 'Đổi xu tối thiểu (Unbounded Coin Change)',
    topic: 'matrix-backtrack-dp',
    difficulty: 'medium',
    statement:
      'Cho $n$ mệnh giá xu và tổng tiền $S$ ($1 \\le S \\le 10^4$). Mỗi mệnh giá dùng không giới hạn số lần. Tìm số đồng xu tối thiểu để đổi đúng $S$ (hoặc `-1` nếu không thể).',
    inputFormat: 'Dòng 1: $n, S$. Dòng 2: $n$ số nguyên dương.',
    outputFormat: 'Số xu ít nhất hoặc `-1`.',
    constraints: '$1 \\le n \\le 100, 1 \\le S \\le 10^4$.',
    starterCode: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, S;
    if (!(cin >> n >> S)) return 0;
    vector<int> coins(n);
    for (int i = 0; i < n; ++i) cin >> coins[i];
    // TODO: Bottom-up DP duyệt xuôi dp[x]
    return 0;
}
`,
    sampleInput: '3 6\n1 3 4',
    sampleOutput: '2',
    testCases: [
      { label: 'Bẫy tham lam (1,3,4 đổi 6 = 3+3)', input: '3 6\n1 3 4', expectedOutput: '2' },
      { label: 'Không thể đổi', input: '2 7\n2 4', expectedOutput: '-1' },
      { label: 'Mệnh giá chuẩn', input: '3 11\n1 2 5', expectedOutput: '3' },
    ],
    hints: [
      'Khởi tạo `vector<int> dp(S + 1, 1e9); dp[0] = 0;`.',
      'Với mỗi `c`, duyệt XUÔI `x` từ `c` đến `S` vì một đồng xu được phép dùng nhiều lần.',
      'Nếu `dp[S] >= 1e9` thì in `-1`.',
    ],
    solutionCode: `#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, S;
    if (!(cin >> n >> S)) return 0;
    vector<int> coins(n);
    for (int i = 0; i < n; ++i) cin >> coins[i];
    const int INF = 1e9;
    vector<int> dp(S + 1, INF);
    dp[0] = 0;
    for (int c : coins) {
        for (int x = c; x <= S; ++x) {
            dp[x] = min(dp[x], dp[x - c] + 1);
        }
    }
    cout << (dp[S] >= INF ? -1 : dp[S]) << "\\n";
    return 0;
}
`,
    complexity: 'Thời gian $O(n \\cdot S)$, Bộ nhớ $O(S)$',
  },
  {
    id: 'cpp-s9b-02',
    order: 54,
    title: 'Dãy con tăng nghiêm ngặt dài nhất (LIS)',
    topic: 'matrix-backtrack-dp',
    difficulty: 'medium',
    statement:
      'Cho mảng $n$ số nguyên ($1 \\le n \\le 2000$). Tìm độ dài dãy con tăng nghiêm ngặt dài nhất.',
    inputFormat: 'Dòng 1: $n$. Dòng 2: $n$ số nguyên.',
    outputFormat: 'Độ dài LIS.',
    constraints: 'Phần tử đứng sau phải **lớn hơn hẳn** (`>`) phần tử đứng trước.',
    starterCode: `#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    if (!(cin >> n)) return 0;
    vector<long long> a(n);
    for (int i = 0; i < n; ++i) cin >> a[i];
    // TODO: Bottom-up DP O(N^2) tính LIS
    return 0;
}
`,
    sampleInput: '6\n10 9 2 5 3 7',
    sampleOutput: '3',
    testCases: [
      { label: 'Mẫu chuẩn', input: '6\n10 9 2 5 3 7', expectedOutput: '3' },
      { label: 'Giảm dần', input: '4\n8 6 4 2', expectedOutput: '1' },
      { label: 'Bằng nhau toàn bộ', input: '4\n5 5 5 5', expectedOutput: '1' },
    ],
    hints: [
      'Đặt `dp[i]` = độ dài dãy tăng dài nhất kết thúc tại `i`, ban đầu mọi `dp[i] = 1`.',
      'Với mỗi `j < i`: nếu `a[j] < a[i]` thì `dp[i] = max(dp[i], dp[j] + 1)`.',
      'Kết quả là giá trị lớn nhất trên toàn mảng `dp`.',
    ],
    solutionCode: `#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    if (!(cin >> n)) return 0;
    vector<long long> a(n);
    for (int i = 0; i < n; ++i) cin >> a[i];
    vector<int> dp(n, 1);
    int ans = 0;
    for (int i = 0; i < n; ++i) {
        for (int j = 0; j < i; ++j) {
            if (a[j] < a[i]) dp[i] = max(dp[i], dp[j] + 1);
        }
        ans = max(ans, dp[i]);
    }
    cout << ans << "\\n";
    return 0;
}
`,
    complexity: 'Thời gian $O(N^2)$, Bộ nhớ $O(N)$',
  },
  {
    id: 'cpp-s9b-03',
    order: 55,
    title: 'Trộm nhà không liền kề (House Robber 1D DP)',
    topic: 'matrix-backtrack-dp',
    difficulty: 'easy',
    statement:
      'Có $n$ ngôi nhà trên một dãy phố, nhà $i$ có lượng tiền $a_i$ ($0 \\le a_i \\le 10^9$). Bạn không được chọn hai nhà đứng sát cạnh nhau. Tìm tổng tiền lớn nhất có thể lấy.',
    inputFormat: 'Dòng 1: $n$ ($1 \\le n \\le 10^5$). Dòng 2: $n$ số nguyên.',
    outputFormat: 'Một số `long long` là tổng lớn nhất.',
    constraints: 'Chú ý tổng vượt `int` 32-bit.',
    starterCode: `#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    if (!(cin >> n)) return 0;
    // TODO: Quy hoạch động tối ưu O(1) bộ nhớ (take, skip)
    return 0;
}
`,
    sampleInput: '5\n2 7 9 3 1',
    sampleOutput: '12',
    testCases: [
      { label: 'Mẫu (2 + 9 + 1 = 12)', input: '5\n2 7 9 3 1', expectedOutput: '12' },
      { label: 'Chỉ 1 nhà', input: '1\n42', expectedOutput: '42' },
      { label: 'Số lớn tràn int', input: '4\n1000000000 5 5 1000000000', expectedOutput: '2000000000' },
    ],
    hints: [
      'Đặt `dp[i]` = tổng lớn nhất xét tới nhà `i`: lựa chọn giữ nguyên `dp[i-1]` (bỏ nhà `i`) hoặc `dp[i-2] + a[i]` (chọn nhà `i`).',
      'Chỉ cần 2 biến `prev2 = 0, prev1 = 0` duyệt tuyến tính $O(N)$ với $O(1)$ RAM.',
      'Dùng `long long` cho tổng.',
    ],
    solutionCode: `#include <iostream>
#include <algorithm>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    if (!(cin >> n)) return 0;
    long long prev2 = 0, prev1 = 0;
    for (int i = 0; i < n; ++i) {
        long long x; cin >> x;
        long long cur = max(prev1, prev2 + x);
        prev2 = prev1;
        prev1 = cur;
    }
    cout << prev1 << "\\n";
    return 0;
}
`,
    complexity: 'Thời gian $O(N)$, Bộ nhớ $O(1)$',
  },
  ...CPP_B1_ARENA_PROBLEMS,
];

import { CurriculumLesson } from './curriculumData';
import { CPP_B1_TRACE_SAMPLES } from './cppPhaB1Data';

export interface TraceStepSample {
  lineNumber: number;
  variables: Record<string, string>;
  explanation: string;
  questionPrompt?: string;
  options?: string[];
  correctOptionIndex?: number;
}

export interface TraceLessonSample {
  practiceProblemId: string;
  id: string;
  title: string;
  codeLines: string[];
  steps: TraceStepSample[];
}

export const CPP_TRACE_SAMPLES: Record<string, TraceLessonSample> = {
  'cpp-0-01-setup-errors': {
    id: 'cpp-0-01-setup-errors',
    practiceProblemId: 'cpp-s1-05',
    title: 'Trace bẫy chia nguyên & dấu = vs ==',
    codeLines: [
      'int a = 5, b = 2;',
      'int x = a / b;',
      'double y = 1.0 * a / b;',
      'bool same = (x == 2);',
    ],
    steps: [
      {
        lineNumber: 1,
        variables: { a: '5', b: '2' },
        explanation: 'Khởi tạo hai biến số nguyên a = 5 và b = 2 trong RAM.',
      },
      {
        lineNumber: 2,
        variables: { a: '5', b: '2', x: '2' },
        explanation: '5 / 2 giữa hai số int thực hiện chia lấy phần nguyên → x = 2 (mất .5!).',
        questionPrompt: 'Trước khi chạy dòng 2, biến x nhận giá trị nào?',
        options: ['2.5', '2', '3'],
        correctOptionIndex: 1,
      },
      {
        lineNumber: 3,
        variables: { a: '5', b: '2', x: '2', y: '2.5' },
        explanation: 'Nhân 1.0 ép a thành double trước khi chia b → y = 2.5 chính xác.',
      },
      {
        lineNumber: 4,
        variables: { a: '5', b: '2', x: '2', y: '2.5', same: 'true' },
        explanation: 'Toán tử == dùng để so sánh (khác hoàn toàn với = gán giá trị!).',
      },
    ],
  },
  'cpp-0-02-dry-run-trace': {
    id: 'cpp-0-02-dry-run-trace',
    practiceProblemId: 'cpp-s2-03',
    title: 'Dry-Run theo dõi tổng cộng dồn',
    codeLines: [
      'int sum = 0;',
      'for (int i = 1; i <= 3; ++i) {',
      '    sum += i * 2;',
      '}',
    ],
    steps: [
      {
        lineNumber: 1,
        variables: { sum: '0' },
        explanation: 'Khởi tạo biến tích lũy sum = 0 trước vòng lặp.',
      },
      {
        lineNumber: 3,
        variables: { i: '1', sum: '2' },
        explanation: 'Lượt i = 1: sum = 0 + 1*2 = 2.',
      },
      {
        lineNumber: 3,
        variables: { i: '2', sum: '6' },
        explanation: 'Lượt i = 2: sum = 2 + 2*2 = 6.',
        questionPrompt: 'Hết lượt i = 2, giá trị của sum là bao nhiêu?',
        options: ['4', '6', '8'],
        correctOptionIndex: 1,
      },
      {
        lineNumber: 3,
        variables: { i: '3', sum: '12' },
        explanation: 'Lượt i = 3: sum = 6 + 3*2 = 12. Tiếp theo i = 4 > 3 nên thoát vòng lặp.',
      },
    ],
  },
  'cpp-bridge-loop-array': {
    id: 'cpp-bridge-loop-array',
    practiceProblemId: 'cpp-s3-01',
    title: 'Trace chỉ số mảng 0-based (Chống Off-by-One)',
    codeLines: [
      'vector<int> a = {4, 7, 9};',
      'int best = a[0];',
      'for (int i = 1; i < (int)a.size(); ++i) {',
      '    if (a[i] > best) best = a[i];',
      '}',
    ],
    steps: [
      {
        lineNumber: 1,
        variables: { 'a.size()': '3', 'a[0..2]': '[4, 7, 9]' },
        explanation: 'Mảng có 3 phần tử nên chỉ số hợp lệ chỉ từ 0 đến 2 (KHÔNG có a[3]!).',
      },
      {
        lineNumber: 2,
        variables: { best: '4' },
        explanation: 'Mẹo an toàn: luôn khởi tạo best = a[0] thay vì best = 0 (tránh sai khi mảng toàn số âm!).',
      },
      {
        lineNumber: 4,
        variables: { i: '1', 'a[1]': '7', best: '7' },
        explanation: 'i = 1 < 3: 7 > 4 nên cập nhật best = 7.',
        questionPrompt: 'Điều kiện dừng an toàn của i phải là gì?',
        options: ['i <= a.size()', 'i < a.size()', 'i < a.size() - 1'],
        correctOptionIndex: 1,
      },
      {
        lineNumber: 4,
        variables: { i: '2', 'a[2]': '9', best: '9' },
        explanation: 'i = 2 < 3: 9 > 7 nên cập nhật best = 9. Lượt i = 3 dừng, không bao giờ chạm a[3] (UB).',
      },
    ],
  },
  'cpp-bridge-func-ref': {
    id: 'cpp-bridge-func-ref',
    practiceProblemId: 'cpp-s2-04',
    title: 'Trace Tham trị vs Tham chiếu (&)',
    codeLines: [
      'void tangCopy(int x) { x += 5; }',
      'void tangThat(int& x) { x += 5; }',
      'int score = 10;',
      'tangCopy(score);',
      'tangThat(score);',
    ],
    steps: [
      {
        lineNumber: 3,
        variables: { score: '10' },
        explanation: 'Biến gốc score nằm ở một ô nhớ riêng có giá trị 10.',
      },
      {
        lineNumber: 4,
        variables: { score: '10', 'copy x': '15 (bị hủy)' },
        explanation: 'tangCopy(score) chỉ sửa bản sao; biến score gốc bên ngoài VẪN LÀ 10.',
        questionPrompt: 'Ngay sau dòng tangCopy(score), score bằng bao nhiêu?',
        options: ['15', '10', '5'],
        correctOptionIndex: 1,
      },
      {
        lineNumber: 5,
        variables: { score: '15' },
        explanation: 'tangThat(score) dùng int& tham chiếu thẳng tới ô nhớ score → score tăng thành 15.',
      },
    ],
  },
  'cpp-5': {
    id: 'cpp-5',
    practiceProblemId: 'cpp-s2-01',
    title: 'for vs do-while khi điều kiện sai ngay từ đầu (CP03)',
    codeLines: [
      'int x = 10, cFor = 0, cDo = 0;',
      'for (int i = x; i < 5; ++i) cFor++;',
      'do { cDo++; } while (x < 5);',
    ],
    steps: [
      {
        lineNumber: 1,
        variables: { x: '10', cFor: '0', cDo: '0' },
        explanation: 'Khởi tạo x = 10 (điều kiện x < 5 đang SAI ngay từ đầu!).',
      },
      {
        lineNumber: 2,
        variables: { x: '10', cFor: '0', cDo: '0' },
        explanation: 'for kiểm tra điều kiện TRƯỚC: 10 < 5 sai → thân KHÔNG chạy lần nào (cFor = 0).',
        questionPrompt: 'Sau dòng 2, cFor bằng bao nhiêu?',
        options: ['0', '1', '5'],
        correctOptionIndex: 0,
      },
      {
        lineNumber: 3,
        variables: { x: '10', cFor: '0', cDo: '1' },
        explanation: 'do-while chạy thân TRƯỚC rồi mới kiểm tra điều kiện: cDo tăng lên 1 dù 10 < 5 sai!',
      },
    ],
  },
  'cpp-6': {
    id: 'cpp-6',
    practiceProblemId: 'cpp-s2-04',
    title: 'Truyền tham trị (bản sao) vs tham chiếu int& (N07)',
    codeLines: [
      'void doiSai(int a, int b) { int t = a; a = b; b = t; }',
      'void doiDung(int& a, int& b) { int t = a; a = b; b = t; }',
      'int x = 3, y = -2; doiSai(x, y); doiDung(x, y);',
    ],
    steps: [
      {
        lineNumber: 1,
        variables: { x: '3', y: '-2', note: 'doiSai chỉ nhận bản sao' },
        explanation: 'Không có dấu &, hàm doiSai chỉ hoán đổi hai bản sao cục bộ rồi hủy khi thoát hàm.',
      },
      {
        lineNumber: 3,
        variables: { x: '3', y: '-2', 'sau doiSai': 'x=3, y=-2' },
        explanation: 'Gọi doiSai(x, y) xong, biến gốc x, y vẫn nguyên (3, -2)!',
        questionPrompt: 'Sau khi gọi doiDung(x, y), giá trị x và y là?',
        options: ['3 và -2', '-2 và 3', '0 và 0'],
        correctOptionIndex: 1,
      },
      {
        lineNumber: 3,
        variables: { x: '-2', y: '3', 'sau doiDung': 'x=-2, y=3' },
        explanation: 'Tham chiếu & trỏ thẳng vào ô nhớ gốc của x và y → đổi chỗ thành công!',
      },
    ],
  },
  'cpp-7': {
    id: 'cpp-7',
    practiceProblemId: 'cpp-s3-01',
    title: 'Tìm Max trên mảng toàn âm & chỉ số đầu tiên (N09, N10 · CP05)',
    codeLines: [
      'int a[3] = {-8, -2, -9};',
      'int mx = a[0], pos = 0;',
      'for (int i = 1; i < 3; ++i)',
      '    if (a[i] > mx) { mx = a[i]; pos = i; }',
    ],
    steps: [
      {
        lineNumber: 1,
        variables: { 'a[0..2]': '[-8, -2, -9]' },
        explanation: 'Mảng toàn số âm! Nếu khởi tạo mx = 0 sẽ trả sai thành 0.',
      },
      {
        lineNumber: 2,
        variables: { mx: '-8', pos: '0' },
        explanation: 'Khởi tạo chuẩn: mx = a[0] = -8 (bắt buộc kiểm n > 0 trước).',
      },
      {
        lineNumber: 4,
        variables: { i: '1', 'a[1]': '-2', mx: '-2', pos: '1' },
        explanation: '-2 > -8 nên cập nhật mx = -2, pos = 1 (dùng > giữ vị trí đầu tiên nếu trùng).',
        questionPrompt: 'Nếu i = 2 có a[2] = -9, mx và pos có đổi không?',
        options: ['Không đổi (-2, pos=1)', 'Đổi thành (-9, pos=2)', 'Đổi thành 0'],
        correctOptionIndex: 0,
      },
    ],
  },
  'cpp-8': {
    id: 'cpp-8',
    practiceProblemId: 'cpp-s4-01',
    title: 'Tổng từng hàng ma trận 2×3 — reset tổng đúng chỗ (N15 · CP06)',
    codeLines: [
      'int a[2][3] = {{1, 2, 3}, {4, 5, 6}};',
      'for (int i = 0; i < 2; ++i) {',
      '    long long tong = 0;',
      '    for (int j = 0; j < 3; ++j) tong += a[i][j];',
      '    cout << tong << "\\n";',
      '}',
    ],
    steps: [
      {
        lineNumber: 2,
        variables: { i: '0', tong: '0' },
        explanation: 'Bắt đầu hàng 0: đặt tong = 0 BÊN TRONG vòng i (quên dòng này sẽ ra 6 và 21!).',
      },
      {
        lineNumber: 4,
        variables: { i: '0', 'j=0..2': '1→3→6', output: '6' },
        explanation: 'Cộng 1 + 2 + 3 = 6 rồi in dòng đầu tiên.',
        questionPrompt: 'Vào hàng i = 1, tong bắt đầu từ số mấy?',
        options: ['6', '0', '4'],
        correctOptionIndex: 1,
      },
      {
        lineNumber: 5,
        variables: { i: '1', 'j=0..2': '4→9→15', output: '6\\n15' },
        explanation: 'Đặt lại tong = 0, cộng 4 + 5 + 6 = 15. Muốn tổng từng cột (N16) thì đảo j ra ngoài, i vào trong!',
      },
    ],
  },
  'cpp-9': {
    id: 'cpp-9',
    practiceProblemId: 'cpp-s4-03',
    title: 'Bẫy getline sau cin >> (dùng numeric_limits) & lọc chữ số P02 (CP08)',
    codeLines: [
      'int n; cin >> n;',
      'cin.ignore(numeric_limits<streamsize>::max(), \'\\n\');',
      'string s; getline(cin, s);',
      '// Với s = "A7 z7B!" => chữ số: 7 7 | đổi hoa: "a7 z7b!"',
    ],
    steps: [
      {
        lineNumber: 1,
        variables: { input: '"3\\r\\nA7 z7B!"', n: '3' },
        explanation: 'cin >> n đọc số 3 nhưng để sót khoảng trắng / ký tự \\r\\n trong bộ đệm!',
      },
      {
        lineNumber: 2,
        variables: { buffer: '"A7 z7B!"' },
        explanation: 'Dùng cin.ignore(numeric_limits<streamsize>::max(), \'\\n\') sạch hơn cin.ignore() trần vì nuốt gọn cả khoảng trắng thừa và \\r\\n.',
        questionPrompt: 'Nếu quên dòng 2, getline(cin, s) sẽ đọc được gì?',
        options: ['"A7 z7B!"', 'Chuỗi rỗng ""', 'Số 3'],
        correctOptionIndex: 1,
      },
      {
        lineNumber: 3,
        variables: { s: '"A7 z7B!"', digits: '"7 7"', lower: '"a7 z7b!"' },
        explanation: 'Duyệt từng ký tự: giữ cả số lặp (7 7) và chỉ đổi A–Z ASCII thành a–z!',
      },
    ],
  },
  ...CPP_B1_TRACE_SAMPLES,
};

export const CPP_V3_FOUNDATION_LESSONS: CurriculumLesson[] = [
  {
    id: 'cpp-0-01-setup-errors',
    trackId: 'cpp',
    order: 1,
    chapterId: 'ch0',
    chapterTitle: 'Chặng 0: Khởi động & Tư duy Debug',
    chapterLabel: 'Chặng 0 · Khởi động C++17',
    chapterAccent: 'teal',
    difficulty: 'Cơ bản',
    title: 'Bài 01: Làm quen C++17, Đọc thông báo lỗi & Bẫy số nguyên',
    summary:
      'Bước đầu tiên trước khi học cú pháp chuyên sâu: hiểu luồng biên dịch g++ -std=c++17, phân biệt rạch ròi 3 nhóm lỗi Compile / Runtime / Logic và tránh ngay 2 cái bẫy khiến người mới mất điểm oan (chia nguyên 7/2 và gán = trong if).',
    estimatedMinutes: 18,
    quickSummary:
      'Biên dịch C++ đi qua 2 pha: dịch sang mã máy (bắt lỗi CE) rồi mới chạy (có thể gặp RE/UB hoặc WA). Muốn chia ra số thập phân phải ép kiểu TRƯỚC phép chia: static_cast<double>(a) / b hoặc 1.0 * a / b.',
    theoryMarkdown: `# Làm quen C++17, Đọc thông báo lỗi & Bẫy số nguyên

> **Mạch kiến thức:** Đây là **vạch xuất phát** của khóa C++17. Trước khi học sâu về \`cin/cout\`, kiểu dữ liệu hay vòng lặp ở Chặng 1–2, bạn cần biết **đọc hiểu tiếng nói của trình biên dịch** và né những cái bẫy ngầm kinh điển nhất.

## 1. Một chương trình C++17 chạy như thế nào?

Khác với Python chạy từng dòng, C++ là ngôn ngữ **biên dịch (compiled)**:
1. Bạn viết mã nguồn \`.cpp\`.
2. Trình biên dịch \`g++ -std=c++17\` kiểm tra toàn bộ cú pháp và dịch sang tệp thực thi mã máy siêu nhanh.
3. Hệ điều hành chạy tệp mã máy bắt đầu từ hàm \`int main()\`.

\`\`\`cpp
#include <iostream>   // Thư viện nhập/xuất cin, cout
#include <iomanip>    // Thư viện định dạng fixed, setprecision
using namespace std;

int main() {
    cout << "Xin chao C++17!\\n";
    return 0;         // 0 = chương trình kết thúc an toàn
}
\`\`\`

## 2. Phân biệt 3 nhóm lỗi bạn chắc chắn sẽ gặp

Đừng hoảng khi màn hình báo chữ đỏ — mỗi nhóm lỗi đều có cách trị dứt điểm:

1. **Compile Error (CE — Lỗi biên dịch):** Quên dấu \`;\`, thiếu \`#include\`, gõ sai tên biến hoặc đóng thiếu ngoặc \`}\`. Chương trình **chưa thể chạy**, nhưng đây là lỗi dễ sửa nhất vì trình biên dịch chỉ đích danh số dòng (hãy luôn đọc **dòng lỗi đầu tiên** từ trên xuống!).
2. **Runtime Error / Undefined Behavior (RE / UB — Lỗi lúc chạy):** Chương trình dịch thành công nhưng "sập" giữa chừng do chia cho \`0\`, truy cập ngoài biên mảng \`a[n]\`, hoặc tràn stack. Với **Undefined Behavior**, cùng một đoạn code chạy trên máy này có thể ra số ngẫu nhiên, chạy trên máy chấm lại crash — tuyệt đối không tin output may rủi!
3. **Wrong Answer (WA — Lỗi logic):** Chương trình chạy êm ru nhưng ra sai kết quả đề bài (ví dụ \`7 / 2\` ra \`3\` thay vì \`3.5\`, hoặc nhầm \`if (x = 5)\` thay vì \`if (x == 5)\`).

## 3. Hai cái bẫy số 1 của người mới học C++

### Bẫy A: Phép chia hai số nguyên luôn cắt bỏ phần thập phân
Trong C++, **kiểu của hai toán hạng quyết định kiểu kết quả phép toán**, diễn ra **TRƯỚC** khi gán sang biến bên trái:

\`\`\`cpp
double sai  = 7 / 2;                    // 7/2 tính theo int -> 3, rồi mới gán thành 3.0!
double dung = static_cast<double>(7) / 2; // 7.0 / 2 -> 3.50 (chuẩn!)
double gon  = 7.0 / 2;                  // Hoặc 1.0 * a / b khi a, b là biến nguyên
\`\`\`

### Bẫy B: Quên kiểm tra đầu vào & nhầm \`=\` với \`==\`
- Luôn kiểm tra \`if (!(cin >> a >> b)) return 0;\` để tránh xử lý giá trị rác khi luồng nhập rỗng.
- Dấu \`=\` là **gán giá trị**, còn \`==\` mới là **so sánh bằng**.

> **Mở đường sang Bài 02:** Khi chương trình hết lỗi biên dịch (CE) nhưng vẫn ra Wrong Answer (WA), làm sao tìm ra dòng sai trong 30 giây? Bài 02 sẽ trang bị cho bạn kỹ năng **Dry-Run (Trace tay từng dòng RAM)**.`,
    comparisonTable: {
      title: 'Phân loại 3 nhóm lỗi cốt lõi trong C++17',
      headers: ['Nhóm lỗi', 'Thời điểm xảy ra', 'Nguyên nhân hay gặp', 'Cách xử lý nhanh'],
      rows: [
        ['Compile Error (CE)', 'Lúc biên dịch', 'Quên `;`, thiếu `#include`, sai tên biến', 'Đọc lỗi đầu tiên và nhảy đúng số dòng compiler báo'],
        ['Runtime Error (RE/UB)', 'Lúc đang chạy', 'Chia `0`, vượt chỉ số mảng, tràn bộ nhớ', 'Kiểm tra điều kiện biên trước khi chia hoặc truy cập'],
        ['Wrong Answer (WA)', 'Sau khi chạy xong', 'Chia nguyên `a/b`, sai công thức, nhầm `=` với `==`', 'Trace tay từng biến (Bài 02) & thử bộ test nhỏ'],
      ],
    },
    workedExamples: [
      {
        title: 'Ví dụ 1: So sánh chia nguyên (7 / 2) và chia thực làm tròn 2 chữ số',
        scenario: 'Tính điểm trung bình 3 môn (80, 90, 71) để thấy rõ sự khác biệt giữa chia nguyên và chia thực ép kiểu đúng.',
        code: `#include <iostream>
#include <iomanip>
using namespace std;

int main() {
    int tong = 80 + 90 + 71; // 241
    double sai = tong / 3;
    double dung = static_cast<double>(tong) / 3;

    cout << fixed << setprecision(2);
    cout << "Chia nguyen (sai): " << sai << "\\n";
    cout << "Chia thuc (dung):  " << dung << "\\n";
    return 0;
}`,
        output: `Chia nguyen (sai): 80.00
Chia thuc (dung):  80.33`,
        explanation:
          'Bước 1: Biến `tong = 241` và số `3` đều là `int`.\nBước 2: `tong / 3` tính ra `80` (mất hẳn `.333...`) rồi mới gán vào biến `double sai` thành `80.00`.\nBước 3: Ép `static_cast<double>(tong)` trước phép chia giúp kết quả là `80.3333...`, sau đó `fixed << setprecision(2)` hiển thị gọn `80.33`.',
      },
      {
        title: 'Ví dụ 2: Đọc an toàn và tránh lỗi gán nhầm trong câu lệnh kiểm tra',
        scenario: 'Nhập một điểm số nguyên và kiểm tra có bằng điểm tối đa 100 hay không, tránh viết nhầm `=` thành `==`.',
        code: `#include <iostream>
using namespace std;

int main() {
    int score;
    if (!(cin >> score)) return 0;

    if (score == 100) {
        cout << "Dat diem tuyet doi 100!\\n";
    } else {
        cout << "Con thieu " << (100 - score) << " diem.\\n";
    }
    return 0;
}`,
        input: '85',
        output: 'Con thieu 15 diem.',
        explanation:
          'Bước 1: `if (!(cin >> score)) return 0;` bảo vệ chương trình khi không có dữ liệu đầu vào.\nBước 2: Dùng `score == 100` (hai dấu bằng) để so sánh; nếu viết nhầm `score = 100`, C++ sẽ gán đè `score` thành `100` và luôn nhảy vào nhánh đúng!',
      },
    ],
    commonPitfalls: [
      'Viết `double avg = (a + b) / 2;` khi `a, b` là số nguyên — kết quả đã bị cắt phần lẻ trước khi gán vào `avg`.',
      'Nhầm toán tử gán `=` với so sánh `==` bên trong điều kiện `if (...)`.',
      'Thấy nhiều dòng lỗi đỏ rồi đi sửa từ dòng cuối lên — trong C++ một lỗi thiếu `;` ở đầu có thể kéo theo 10 lỗi giả ở dưới; luôn sửa từ lỗi ĐẦU TIÊN.',
      'Tin vào output may rủi của Undefined Behavior (chia 0, đọc biến chưa khởi tạo) thay vì chặn ngay từ logic.',
    ],
    exercises: [
      {
        id: 'cpp-0-01-q1',
        difficulty: 'easy',
        title: 'Quiz bẫy 1: Chia nguyên trong C++',
        prompt: 'Trong C++17, giá trị của `double ans = 7 / 2;` là bao nhiêu?',
        hint: 'Hai toán hạng `7` và `2` đều là số nguyên `int`, phép chia xảy ra TRƯỚC khi gán vào `double`.',
        solutionMarkdown: 'Vì `7` và `2` đều là `int`, `7 / 2` tính ra `3` trước, rồi mới ép `3` thành `3.0`. Muốn ra `3.5` phải viết `7.0 / 2`.',
        mcqExercise: {
          partLabel: 'C++ Trap · Integer Division',
          options: ['3.0 (tức 3)', '3.5', '3.50000', 'Lỗi biên dịch'],
          correctIndex: 0,
          optionExplanations: [
            'Chính xác! Phép `7 / 2` chia nguyên cho kết quả `3` rồi mới gán vào `ans`.',
            'Sai: chỉ ra 3.5 khi ít nhất một số là số thực như `7.0 / 2`.',
            'Sai: thiếu ép kiểu thực nên phần thập phân đã bị cắt trước phép gán.',
            'Sai: C++ cho phép chuyển ngầm `int` sang `double`.',
          ],
          takeaway: 'Luôn dùng `1.0 * a / b` hoặc `static_cast<double>(a) / b` khi cần chia thực.',
        },
      },
      {
        id: 'cpp-0-01-e1',
        difficulty: 'easy',
        title: 'Code: Tính trung bình cộng 2 số nguyên làm tròn 2 chữ số',
        prompt: 'Nhập vào 2 số nguyên `a` và `b`. In ra trung bình cộng `(a + b) / 2.0` đúng chuẩn với 2 chữ số sau dấu phẩy.',
        hint: 'Dùng `cout << fixed << setprecision(2) << (static_cast<double>(a) + b) / 2.0 << "\\n";` và nhớ `#include <iomanip>`.',
        solutionMarkdown: '```cpp\n#include <iostream>\n#include <iomanip>\nusing namespace std;\nint main() {\n    long long a, b;\n    if (!(cin >> a >> b)) return 0;\n    cout << fixed << setprecision(2) << (static_cast<double>(a) + b) / 2.0 << "\\n";\n    return 0;\n}\n```',
        codeExercise: {
          language: 'cpp',
          starterCode: `#include <iostream>
#include <iomanip>
using namespace std;

int main() {
    long long a, b;
    if (!(cin >> a >> b)) return 0;
    // TODO: In trung binh cong 2 chu so thap phan
    return 0;
}
`,
          sampleSolution: `#include <iostream>
#include <iomanip>
using namespace std;

int main() {
    long long a, b;
    if (!(cin >> a >> b)) return 0;
    cout << fixed << setprecision(2) << (static_cast<double>(a) + b) / 2.0 << "\\n";
    return 0;
}
`,
          testCases: [
            { label: 'Số lẻ tổng lẻ', input: '5 2', expectedOutput: '3.50' },
            { label: 'Số âm bù trừ', input: '-3 4', expectedOutput: '0.50' },
          ],
        },
      },
    ],
  },
  {
    id: 'cpp-0-02-dry-run-trace',
    trackId: 'cpp',
    order: 2,
    chapterId: 'ch0',
    chapterTitle: 'Chặng 0: Khởi động & Tư duy Debug',
    chapterLabel: 'Chặng 0 · Tư duy Trace RAM',
    chapterAccent: 'teal',
    difficulty: 'Cơ bản',
    title: 'Bài 02: Tư duy Dry-Run — Trace tay từng dòng biến đổi RAM',
    summary:
      'Bí quyết hết sợ Wrong Answer: đóng vai CPU lập bảng trạng thái RAM cho từng biến qua từng dòng lệnh trước khi bấm chạy, tìm ra dòng lệch logic chỉ trong 30 giây.',
    estimatedMinutes: 18,
    quickSummary:
      'Dry-Run = kẻ bảng mỗi cột là 1 biến, mỗi dòng là 1 bước thực thi. Luôn dự đoán trước khi chạy và kiểm tra 3 mốc biên: dữ liệu nhỏ nhất, bằng 0/âm, và bước cuối cùng.',
    theoryMarkdown: `# Tư duy Dry-Run — Trace tay từng dòng biến đổi RAM

> **Mạch kiến thức:** Ở **Bài 01**, bạn đã phân biệt được Compile Error với Wrong Answer. Khi code chạy được mà ra số sai, đoán mò hay sửa đại sẽ rất mất thời gian. **Dry-Run (chạy khô trên giấy)** là kỹ năng nền tảng theo bạn suốt cả 22 bài — đặc biệt khi làm vòng lặp (Bài 09), mảng (Bài 13) và ma trận (Bài 14).

## 1. Dry-Run thực sự là gì?

Máy tính **không đọc lướt** và **không đoán ý bạn** — CPU chỉ làm chính xác từng lệnh từ trên xuống dưới và ghi đè giá trị mới vào các ô nhớ RAM.

Khi thực hiện Dry-Run, bạn kẻ một **bảng trạng thái biến** gồm:
- Cột 1: Dòng lệnh vừa thực thi.
- Các cột tiếp theo: Giá trị hiện tại của từng biến trong RAM.
- Cột cuối: Ghi chú / giá trị in ra màn hình.

### Minh họa bảng Trace cho bài hoán đổi 2 biến (lỗi kinh điển!)

Giả sử bạn muốn đổi chỗ \`a = 80\` và \`b = 90\`, nhưng viết thiếu biến tạm:

\`\`\`cpp
int a = 80, b = 90;
a = b; // Dòng 1
b = a; // Dòng 2
\`\`\`

| Bước | Lệnh vừa chạy | \`a\` trong RAM | \`b\` trong RAM | Nhận xét |
| --- | --- | :---: | :---: | --- |
| Khởi tạo | \`int a = 80, b = 90;\` | \`80\` | \`90\` | Đúng trạng thái ban đầu |
| Bước 1 | \`a = b;\` | **\`90\`** | \`90\` | Giá trị \`80\` cũ của \`a\` đã bị **ghi đè mất**! |
| Bước 2 | \`b = a;\` | \`90\` | **\`90\`** | Cả hai đều bằng \`90\` → tìm ra bug trong 5 giây! |

**Cách sửa chuẩn:** Thêm biến tạm \`int tmp = a; a = b; b = tmp;\` (và về sau ở Bài 11 bạn sẽ viết hẳn hàm \`swap(int& a, int& b)\`).

## 2. Quy trình 3 bước tự Debug không cần đoán mò

1. **Dự đoán trước khi chạy:** Tự viết kết quả bạn mong đợi cho một bộ test siêu nhỏ (2–3 số). Nếu kết quả máy ra khác → bug nằm ở **dòng đầu tiên** mà bảng trace của bạn lệch khỏi giá trị in ra.
2. **Soi 3 nhóm test biên kinh điển:**
   - Biên bằng \`0\` hoặc số âm (ví dụ chia cho \`0\`, điểm bằng \`0\`).
   - Biên nhỏ nhất (\`n = 1\`) và biên lớn nhất (\`10^9\`).
   - Dòng đầu tiên và dòng cuối cùng của một chuỗi phép tính.
3. **In dấu vết tạm (\`cerr\`):** Khi chưa chắc biến đang chứa gì, in tạm trạng thái biến ra để so sánh với bảng nháp rồi xóa sau khi tìm ra bug.

> **Mở đường sang Bài 03:** Đã biết đọc lỗi (Bài 01) và trace tay từng nhánh (Bài 02), bạn hoàn toàn sẵn sàng ghép thành sản phẩm thực tế đầu tiên: **Máy tính CLI an toàn chia 0**!`,
    workedExamples: [
      {
        title: 'Ví dụ 1: Trace từng bước cộng dồn tổng điểm 3 môn (An: 80, 90, 70)',
        scenario: 'Theo dõi biến `sum` thay đổi sau mỗi phép `+=` để hiểu rõ cơ chế ghi đè trong RAM.',
        code: `#include <iostream>
using namespace std;

int main() {
    int sum = 0;
    cout << "Khoi tao: sum = " << sum << "\\n";

    sum += 80; // Cong Toan
    cout << "Sau Toan: sum = " << sum << "\\n";

    sum += 90; // Cong C++
    cout << "Sau C++:  sum = " << sum << "\\n";

    sum += 70; // Cong Anh
    cout << "Sau Anh:  sum = " << sum << "\\n";
    return 0;
}`,
        output: `Khoi tao: sum = 0
Sau Toan: sum = 80
Sau C++:  sum = 170
Sau Anh:  sum = 240`,
        explanation:
          'Bước 1: `sum` bắt đầu từ `0` (nếu quên `= 0`, biến cục bộ trong C++ sẽ chứa số rác ngẫu nhiên trong RAM!).\nBước 2: Mỗi lệnh `sum += x` đọc giá trị cũ của `sum`, cộng thêm `x` rồi ghi đè trở lại đúng ô nhớ `sum` (`0 -> 80 -> 170 -> 240`).',
      },
      {
        title: 'Ví dụ 2: Hoán đổi 2 biến đúng bằng biến tạm `tmp`',
        scenario: 'Nhập 2 số nguyên `a, b`, hoán đổi giá trị của chúng rồi in ra `a` và `b` mới.',
        code: `#include <iostream>
using namespace std;

int main() {
    int a, b;
    if (!(cin >> a >> b)) return 0;

    int tmp = a; // Cất giữ giá trị gốc của a
    a = b;       // Ghi b sang a
    b = tmp;     // Trả giá trị gốc của a vào b

    cout << a << " " << b << "\\n";
    return 0;
}`,
        input: '80 90',
        output: '90 80',
        explanation:
          'Trace RAM với `a = 80, b = 90`:\n• Sau `tmp = a`: `tmp = 80, a = 80, b = 90`.\n• Sau `a = b`: `tmp = 80, a = 90, b = 90`.\n• Sau `b = tmp`: `tmp = 80, a = 90, b = 80`. Kết quả hoán đổi chính xác!',
      },
    ],
    commonPitfalls: [
      'Khai báo biến cục bộ `int sum;` mà quên khởi tạo `= 0`, khiến biến mang giá trị rác ngẫu nhiên trong RAM.',
      'Ghi đè giá trị cũ trước khi kịp dùng (như lỗi `a = b; b = a;` làm mất giá trị gốc của `a`).',
      'Chỉ đọc code bằng mắt rồi "tin là đúng" thay vì đặt số thật vào trace từng dòng.',
    ],
    exercises: [
      {
        id: 'cpp-0-02-q1',
        difficulty: 'easy',
        title: 'Quiz: Truy vết giá trị biến qua phép nhân dồn',
        prompt: 'Cho `int s = 1; for (int i = 1; i <= 4; ++i) s *= i;` — sau 4 bước nhân dồn, `s` bằng bao nhiêu?',
        hint: 'Kẻ bảng 4 dòng `i = 1, 2, 3, 4`: `1 * 1 -> 1 * 2 -> 2 * 3 -> 6 * 4`.',
        solutionMarkdown: 'Mỗi lượt lấy `s` hiện tại nhân `i`: `1 -> 1 -> 2 -> 6 -> 24` (chính là $4!$).',
        mcqExercise: {
          partLabel: 'Dry-Run Trace',
          options: ['10', '24', '6', '12'],
          correctIndex: 1,
          optionExplanations: [
            'Sai: 10 là phép cộng 1+2+3+4, còn đây là toán tử nhân dồn `*=`.',
            'Chính xác! `s` lần lượt là 1, 2, 6, 24.',
            'Sai: 6 là thiếu lượt cuối `i = 4`.',
            'Sai: kiểm tra lại phép nhân `6 * 4`.',
          ],
          takeaway: 'Luôn kẻ bảng cột `i | s` cho từng bước để thấy rõ biến đổi trong RAM.',
        },
      },
      {
        id: 'cpp-0-02-e1',
        difficulty: 'easy',
        title: 'Code: Hoán đổi vòng tròn 3 biến (a, b, c) → (b, c, a)',
        prompt: 'Nhập 3 số nguyên `a b c`. Hãy xoay trái 1 vị trí sao cho `a` nhận giá trị cũ của `b`, `b` nhận giá trị cũ của `c`, và `c` nhận giá trị cũ của `a`, rồi in `a b c` mới.',
        hint: 'Cất giá trị gốc của `a` vào biến tạm `tmp` trước khi gán `a = b; b = c; c = tmp;`.',
        solutionMarkdown: '```cpp\nint tmp = a;\na = b;\nb = c;\nc = tmp;\n```',
        codeExercise: {
          language: 'cpp',
          starterCode: `#include <iostream>
using namespace std;

int main() {
    int a, b, c;
    if (!(cin >> a >> b >> c)) return 0;
    // TODO: Xoay trai (a, b, c) -> (b, c, a) khong lam mat gia tri goc
    cout << a << " " << b << " " << c << "\\n";
    return 0;
}
`,
          sampleSolution: `#include <iostream>
using namespace std;

int main() {
    int a, b, c;
    if (!(cin >> a >> b >> c)) return 0;
    int tmp = a;
    a = b;
    b = c;
    c = tmp;
    cout << a << " " << b << " " << c << "\\n";
    return 0;
}
`,
          testCases: [
            { label: 'Ba số dương', input: '10 20 30', expectedOutput: '20 30 10' },
            { label: 'Có số âm và 0', input: '-5 0 7', expectedOutput: '0 7 -5' },
            { label: 'Ba số giống nhau', input: '4 4 4', expectedOutput: '4 4 4' },
          ],
        },
      },
    ],
  },
  {
    id: 'cpp-0-03-cli-mini-project',
    trackId: 'cpp',
    order: 3,
    chapterId: 'ch0',
    chapterTitle: 'Chặng 0: Khởi động & Tư duy Debug',
    chapterLabel: 'Chặng 0 · Mini-Project 1',
    chapterAccent: 'teal',
    difficulty: 'Cơ bản',
    title: 'Bài 03: Mini-Project 1 — Máy tính điểm CLI an toàn chia 0',
    summary:
      'Tổng kết Chặng 0 bằng sản phẩm đầu tay: đọc biểu thức `a op b` (+, -, *, /), áp dụng trace tay cho 2 nhánh chia hợp lệ / chia 0 và in kết quả chuẩn 2 chữ số thập phân.',
    estimatedMinutes: 20,
    quickSummary:
      'Luôn kiểm tra `b == 0` TRƯỚC khi thực hiện `a / b` để chặn Runtime Error. Khung đọc-xử lý-in này chính là nền tảng để bước sang Chặng 1 (I/O, Kiểu dữ liệu & Toán tử).',
    theoryMarkdown: `# Mini-Project 1: Máy tính điểm CLI an toàn chia 0

> **Mạch kiến thức:** Sau khi biết đọc lỗi & ép kiểu chia thực (**Bài 01**) và trace từng nhánh RAM (**Bài 02**), ta ghép hai kỹ năng đó thành chương trình hoàn chỉnh đầu tiên. Đây cũng là bước chạy đà trước khi học bài bản về \`cin/cout\` (Bài 04) và cấu trúc rẽ nhánh đầy đủ (Bài 08).

## 1. Kiến trúc 3 tầng của mọi chương trình CLI chuẩn

Mọi bài tập và dự án C++ sau này — kể cả bảng xếp hạng sinh viên ở Bài 20 — đều đi theo đúng 3 bước:
1. **Input (Đọc dữ liệu an toàn):** \`if (!(cin >> a >> op >> b)) return 0;\`
2. **Process & Guard (Kiểm tra biên trước khi tính):** Với phép chia \`/\`, **bắt buộc** kiểm tra \`b == 0\` trước khi tính \`a / b\`.
3. **Output (Định dạng chuẩn):** Đặt \`cout << fixed << setprecision(2);\` để mọi phép tính hiển thị thống nhất 2 chữ số sau dấu phẩy.

## 2. Bảng kiểm thử (Test Matrix) trước khi nộp code

Trước khi bấm chấm bài, hãy tập thói quen tự thiết kế ít nhất 4 ca kiểm thử:

| Ca kiểm thử | Input | Kết quả kỳ vọng | Mục đích kiểm tra |
| --- | --- | --- | --- |
| Phép cộng cơ bản | \`7 + 2\` | \`9.00\` | Nhánh \`+\` và định dạng \`.00\` |
| Phép chia số lẻ | \`7 / 2\` | \`3.50\` | Chia thực bằng \`double\` không mất \`.50\` |
| **Biên chia cho 0** | \`9 / 0\` | \`ERROR_DIV_ZERO\` | Chặn lỗi Runtime Error / \`inf\` |
| Số thực & số âm | \`-2.5 * 4\` | \`-10.00\` | Hoạt động đúng với số âm và thập phân |

> **Mở đường sang Chặng 1 (Bài 04):** Bạn vừa dùng \`cin >>\`, \`cout <<\` và \`setprecision(2)\` ở mức làm quen. Sang **Bài 04**, ta sẽ mổ xẻ sâu cơ chế luồng nhập/xuất, ký tự thoát và kỹ thuật **Fast I/O** tăng tốc gấp nhiều lần khi dữ liệu lên hàng trăm nghìn dòng.`,
    workedExamples: [
      {
        title: 'Ví dụ 1: Kiểm tra phép tính trung bình 240 / 3 và chặn mẫu số 0',
        scenario: 'Mô phỏng nhanh nhánh chia an toàn với hai trường hợp: số môn hợp lệ (3) và số môn bằng 0.',
        code: `#include <iostream>
#include <iomanip>
using namespace std;

int main() {
    double tong = 240;
    double soMon = 3;

    cout << fixed << setprecision(2);
    if (soMon == 0) {
        cout << "ERROR_DIV_ZERO\\n";
    } else {
        cout << "Diem trung binh = " << (tong / soMon) << "\\n";
    }
    return 0;
}`,
        output: 'Diem trung binh = 80.00',
        explanation:
          'Kiểm tra `soMon == 0` ngay trước phép chia giúp chương trình không bao giờ in ra `inf` hay `nan` (hay sập với số nguyên).',
      },
      {
        title: 'Ví dụ 2: Đọc biểu thức `a op b` với hai phép toán `+` và `-`',
        scenario: 'Minh họa cách `cin >> a >> op >> b` tự động tách 2 số thực và ký tự phép toán dù có hay không có dấu cách xung quanh.',
        code: `#include <iostream>
#include <iomanip>
using namespace std;

int main() {
    double a, b;
    char op;
    if (!(cin >> a >> op >> b)) return 0;

    cout << fixed << setprecision(2);
    if (op == '+') cout << (a + b) << "\\n";
    else if (op == '-') cout << (a - b) << "\\n";
    else cout << "Phep toan chua ho tro\\n";
    return 0;
}`,
        input: '12.5 - 4',
        output: '8.50',
        explanation:
          '`cin >> a` đọc `12.5`, bỏ qua khoảng trắng rồi `cin >> op` đọc 1 ký tự `-`, sau đó `cin >> b` đọc `4`. Đây là lý do kiểu `char` rất tiện cho toán tử 1 ký tự.',
      },
    ],
    commonPitfalls: [
      'Tính trước `double res = a / b;` ở đầu chương trình rồi mới kiểm tra `if (b == 0)` — khi đó phép chia 0 đã xảy ra mất rồi!',
      'Dùng dấu ngoặc kép `"+"` thay vì ngoặc đơn `\'+\'` khi so sánh với biến `char op` (gây lỗi biên dịch).',
      'Quên dùng `else if` (viết rời nhiều `if`) hoặc quên `fixed << setprecision(2)` làm kết quả in `9` thay vì `9.00`.',
    ],
    exercises: [
      {
        id: 'cpp-0-03-e1',
        difficulty: 'easy',
        title: 'Mini-Project: Máy tính CLI an toàn chia 0',
        prompt: 'Đọc `double a`, `char op`, `double b`. Nếu `op == \'/\'` và `b == 0`, in `ERROR_DIV_ZERO`; với các trường hợp còn lại, in kết quả làm tròn 2 chữ số thập phân. Đề chỉ cho bốn phép toán +, -, *, /.',
        hint: 'Viết nhánh cộng trước, sau đó thêm trừ và nhân bằng `else if`. Ở nhánh chia, kiểm tra `b == 0` trước khi tính `a / b`.',
        solutionMarkdown: '```cpp\nif (op == \'/\' && b == 0) { cout << "ERROR_DIV_ZERO\\n"; return 0; }\n```',
        codeExercise: {
          language: 'cpp',
          starterCode: `#include <iostream>
#include <iomanip>
using namespace std;

int main() {
    double a, b;
    char op;
    if (!(cin >> a >> op >> b)) return 0;
    cout << fixed << setprecision(2); // Da dinh dang san
    if (op == '+') cout << (a + b);
    // TODO: Them else if cho -, *, /. Kiem tra b == 0 truoc khi chia.
    return 0;
}
`,
          sampleSolution: `#include <iostream>
#include <iomanip>
using namespace std;

int main() {
    double a, b;
    char op;
    if (!(cin >> a >> op >> b)) return 0;
    cout << fixed << setprecision(2);
    if (op == '+') cout << (a + b) << "\\n";
    else if (op == '-') cout << (a - b) << "\\n";
    else if (op == '*') cout << (a * b) << "\\n";
    else if (op == '/') {
        if (b == 0) cout << "ERROR_DIV_ZERO\\n";
        else cout << (a / b) << "\\n";
    }
    return 0;
}
`,
          testCases: [
            { label: 'Phép cộng', input: '7 + 2', expectedOutput: '9.00' },
            { label: 'Phép trừ', input: '2 - 7', expectedOutput: '-5.00' },
            { label: 'Phép chia hợp lệ', input: '7 / 2', expectedOutput: '3.50' },
            { label: 'Chặn chia 0 an toàn', input: '9 / 0', expectedOutput: 'ERROR_DIV_ZERO' },
            { label: 'Phép nhân số âm', input: '-2.5 * 4', expectedOutput: '-10.00' },
          ],
        },
      },
    ],
  },
  {
    id: 'cpp-bridge-func-ref',
    trackId: 'cpp',
    order: 11,
    chapterId: 'ch3',
    chapterTitle: 'Chặng 3: Hàm, Tham chiếu & Đệ quy',
    chapterLabel: 'Chặng 3 · Bộ nhớ & Tham chiếu (&)',
    chapterAccent: 'violet',
    difficulty: 'Cơ bản',
    title: 'Bài 11: Bộ nhớ RAM, Tham trị vs Tham chiếu (&) & const T&',
    summary:
      'Giải mã triệt để vì sao truyền biến thường vào hàm không đổi được biến gốc: hiểu mô hình ô nhớ RAM, cách dùng tham chiếu `T&` để cập nhật dữ liệu thật và `const T&` để tránh copy mảng lớn gây TLE.',
    estimatedMinutes: 18,
    quickSummary:
      'Dùng `T x` cho số nhỏ chỉ đọc; dùng `T& x` khi hàm CẦN sửa trực tiếp biến gốc (`swap`, bộ đếm); dùng `const T& x` khi chỉ đọc `string` / `vector` để tránh copy tốn $O(N)$ RAM và thời gian.',
    theoryMarkdown: `# Bộ nhớ RAM, Tham trị vs Tham chiếu (&) & const T&

> **Mạch kiến thức:** Ở **Bài 10**, bạn đã biết tách chương trình thành các hàm trả về giá trị. Nhưng nếu một hàm cần **sửa cùng lúc 2 biến** (như đổi chỗ \`a, b\` hoặc vừa cộng \`sumClass\` vừa tăng \`validCount\`), hoặc cần **đọc một mảng 100.000 phần tử** mà không làm chương trình chậm rì thì sao? Bài 11 giải quyết dứt điểm nút thắt đó trước khi ta bước sang **Chặng 4: Mảng 1D & 2D**.

## 1. Hình dung RAM: Bản photo vs Bí danh trỏ thẳng ô nhớ gốc

Mỗi biến trong C++ là một **hộp chứa dữ liệu có địa chỉ riêng trong RAM** (bạn có thể xem địa chỉ bằng toán tử \`&tenBien\`):

- **Tham trị (\`int x\` — Pass by Value):** Khi gọi \`tang(a)\`, C++ **photo giá trị của \`a\`** sang một hộp mới tên \`x\`. Mọi thay đổi lên \`x\` bên trong hàm chỉ diễn ra trên bản photo — khi hàm kết thúc, hộp \`x\` biến mất và biến gốc \`a\` **không hề suy suyển**!
- **Tham chiếu (\`int& x\` — Pass by Reference):** Dấu \`&\` nói với trình biên dịch: *"\`x\` không tạo hộp mới, mà là một **tên gọi khác (bí danh)** của đúng hộp \`a\` ở bên ngoài!"*. Vì dùng chung đúng một ô RAM, sửa \`x\` chính là sửa trực tiếp \`a\`.

\`\`\`cpp
void doiSai(int x, int y)  { int t = x; x = y; y = t; } // Chỉ đổi 2 bản photo!
void doiDung(int& x, int& y) { int t = x; x = y; y = t; } // Đổi thẳng a, b gốc!
\`\`\`

## 2. Quy tắc vàng \`const T&\` cho dữ liệu lớn (\`string\`, \`vector\`, \`struct\`)

Giả sử bạn có một mảng \`vector<int> a\` dài $10^5$ phần tử và gọi hàm \`tinhTong(a)\` bên trong một vòng lặp $10^4$ lần:
- Nếu viết \`long long tinhTong(vector<int> a)\`: mỗi lần gọi hàm, C++ phải **sao chép toàn bộ $10^5$ phần tử** $\\Rightarrow 10^9$ thao tác copy $\\Rightarrow$ **TLE ngay lập tức**!
- Nếu viết \`long long tinhTong(const vector<int>& a)\`:
  - Dấu \`&\` giúp truyền địa chỉ tức thì trong **$O(1)$**, không copy 1 byte dữ liệu thừa nào.
  - Từ khóa \`const\` khóa quyền ghi: nếu bên trong hàm bạn lỡ tay viết \`a[0] = 99;\`, trình biên dịch lập tức báo lỗi để bảo vệ dữ liệu gốc!

## 3. Cạm bẫy cần nhớ khi dùng tham chiếu

- Tham chiếu thường \`int& x\` **chỉ gắn được vào biến có địa chỉ thật** (lvalue), không truyền trực tiếp hằng số như \`doiDung(5, 10)\`.
- Ngược lại, \`const int& x\` chấp nhận cả biến lẫn hằng số tạm.

> **Mở đường sang Bài 12:** Khi đã kiểm soát chuẩn việc truyền biến đếm \`int& count\` và truyền mảng không copy \`const vector<int>&\`, ta bước sang **Chặng 4 (Bài 12)**: làm chủ chỉ số 0-based và tránh lỗi vượt biên mảng Off-by-One!`,
    comparisonTable: {
      title: 'Chọn đúng cách truyền tham số hàm trong C++17',
      headers: ['Cú pháp', 'Cơ chế RAM', 'Chi phí truyền', 'Sửa được biến gốc?', 'Khi nào nên dùng?'],
      rows: [
        ['`int x` (Tham trị)', 'Tạo bản sao mới', '$O(1)$ (rất nhẹ)', 'Không', 'Kiểu cơ bản (`int`, `long long`, `double`, `char`, `bool`) chỉ đọc'],
        ['`int& x` (Tham chiếu)', 'Dùng chung ô nhớ gốc', '$O(1)$', 'Có', 'Cần đổi biến gốc (`swap`, cập nhật bộ đếm / tổng / mảng)'],
        ['`const vector<int>& a`', 'Dùng chung ô nhớ, khóa ghi', '$O(1)$ (0 copy)', 'Không (bị khóa)', 'Chỉ đọc `string`, `vector`, `struct` — chuẩn C++17 hiện đại!'],
      ],
    },
    workedExamples: [
      {
        title: 'Ví dụ 1: So sánh trực tiếp Tham trị (không đổi) vs Tham chiếu (đổi thật)',
        scenario: 'Chạy 2 hàm `congThamTri` và `congThamChieu` trên cùng biến `score = 80` để thấy rõ kết quả khác biệt.',
        code: `#include <iostream>
using namespace std;

void congThamTri(int x) {
    x += 10; // Chỉ tăng bản sao x
}

void congThamChieu(int& x) {
    x += 10; // Tăng thẳng biến gốc
}

int main() {
    int score = 80;
    congThamTri(score);
    cout << "Sau tham tri:   " << score << "\\n";

    congThamChieu(score);
    cout << "Sau tham chieu: " << score << "\\n";
    return 0;
}`,
        output: `Sau tham tri:   80
Sau tham chieu: 90`,
        explanation:
          'Ở lời gọi thứ nhất, `score` được copy sang biến cục bộ `x = 80`, cộng lên `90` rồi hủy nên `score` vẫn là `80`. Ở lời gọi thứ hai, `int& x` trỏ thẳng ô nhớ của `score`, nên `score` tăng thật lên `90`.',
      },
      {
        title: 'Ví dụ 2: Cập nhật đồng thời tổng lớp và số phiếu hợp lệ bằng tham chiếu',
        scenario: 'Xây dựng hàm `ghiNhanPhieu(int diem, long long& tongLop, int& hopLe)` chỉ cộng những điểm thuộc [0, 100].',
        code: `#include <iostream>
using namespace std;

void ghiNhanPhieu(int diem, long long& tongLop, int& hopLe) {
    if (diem < 0 || diem > 100) return;
    tongLop += diem;
    hopLe++;
}

int main() {
    long long tong = 0;
    int dem = 0;
    ghiNhanPhieu(85, tong, dem);
    ghiNhanPhieu(105, tong, dem); // Phiếu sai -> bỏ qua
    ghiNhanPhieu(95, tong, dem);

    cout << "Hop le: " << dem << ", Tong: " << tong << "\\n";
    return 0;
}`,
        output: 'Hop le: 2, Tong: 180',
        explanation:
          'Vì một hàm C++ chỉ `return` được 1 giá trị đơn, dùng hai tham số tham chiếu `long long& tongLop` và `int& hopLe` giúp hàm cập nhật gọn gàng cả hai thống kê cho `main()`.',
      },
    ],
    commonPitfalls: [
      'Viết `void mySwap(int a, int b)` quên dấu `&` — hàm biên dịch và chạy không báo lỗi nhưng 2 biến bên ngoài không hề đổi chỗ!',
      'Truyền `vector<int> a` hoặc `string s` theo giá trị trong hàm gọi lặp nhiều lần khiến chương trình copy dữ liệu liên tục dẫn tới TLE.',
      'Quên từ khóa `const` khi chỉ đọc `vector<int>& a`, dẫn tới vô tình chỉnh sửa dữ liệu gốc ở chỗ không mong muốn.',
    ],
    exercises: [
      {
        id: 'cpp-bridge-fr-q1',
        difficulty: 'easy',
        title: 'Quiz Tham trị vs Tham chiếu',
        prompt: 'Nếu muốn viết hàm `void chuanHoa(vector<int>& a)` và một hàm chỉ đọc `long long tinhTong(const vector<int>& a)`, cách viết nào chuẩn C++17 nhất?',
        hint: 'Hàm cần sửa dùng `&`, hàm chỉ đọc mảng lớn dùng `const &` để tránh copy $O(N)$ mỗi lần gọi.',
        solutionMarkdown: 'Dùng `&` khi cần thay đổi mảng gốc và `const &` khi chỉ đọc để vừa nhanh $O(1)$ truyền tham số vừa an toàn.',
        mcqExercise: {
          partLabel: 'Bridge · Value vs Reference',
          options: [
            'Cả hai đều truyền `vector<int> a` bằng bản sao',
            'Hàm chỉ đọc bắt buộc dùng con trỏ thô `int*`',
            'Không thể truyền `vector` bằng tham chiếu C++',
            'Sửa dùng `vector<int>&`, đọc dùng `const vector<int>&`',
          ],
          correctIndex: 3,
          optionExplanations: [
            'Sai: copy vector mỗi lần gọi hàm gây chậm (TLE) và không sửa được mảng gốc.',
            'Sai: `const vector<int>&` an toàn và dễ đọc hơn nhiều.',
            'Sai: `vector` hỗ trợ tham chiếu hoàn toàn.',
            'Chính xác! Đây là chuẩn C++17 hiện đại, sạch và an toàn.',
          ],
          takeaway: 'Chỉ đọc mảng/string → luôn dùng `const T&`.',
        },
      },
      {
        id: 'cpp-bridge-fr-e1',
        difficulty: 'easy',
        title: 'Code: Viết hàm sắp xếp 2 số tăng dần bằng tham chiếu `int&`',
        prompt: 'Viết hàm `void sortTwo(int& a, int& b)` sao cho sau khi gọi hàm, luôn đảm bảo `a <= b`. Đọc 2 số nguyên từ input, gọi `sortTwo(x, y)` và in `x y`.',
        hint: 'Nếu `a > b` thì hoán đổi `a` và `b` (dùng biến tạm hoặc `swap(a, b)`).',
        solutionMarkdown: '```cpp\nvoid sortTwo(int& a, int& b) {\n    if (a > b) { int t = a; a = b; b = t; }\n}\n```',
        codeExercise: {
          language: 'cpp',
          starterCode: `#include <iostream>
using namespace std;

void sortTwo(int& a, int& b) {
    // TODO: Neu a > b thi doi cho a va b
}

int main() {
    int x, y;
    if (!(cin >> x >> y)) return 0;
    sortTwo(x, y);
    cout << x << " " << y << "\\n";
    return 0;
}
`,
          sampleSolution: `#include <iostream>
using namespace std;

void sortTwo(int& a, int& b) {
    if (a > b) {
        int tmp = a;
        a = b;
        b = tmp;
    }
}

int main() {
    int x, y;
    if (!(cin >> x >> y)) return 0;
    sortTwo(x, y);
    cout << x << " " << y << "\\n";
    return 0;
}
`,
          testCases: [
            { label: 'Đang ngược thứ tự', input: '90 70', expectedOutput: '70 90' },
            { label: 'Đã đúng thứ tự', input: '-5 12', expectedOutput: '-5 12' },
            { label: 'Hai số bằng nhau', input: '8 8', expectedOutput: '8 8' },
          ],
        },
      },
    ],
  },
  {
    id: 'cpp-bridge-loop-array',
    trackId: 'cpp',
    order: 12,
    chapterId: 'ch4',
    chapterTitle: 'Chặng 4: Mảng 1D & Ma trận 2D',
    chapterLabel: 'Chặng 4 · Chỉ số 0-based & vector',
    chapterAccent: 'amber',
    difficulty: 'Cơ bản',
    title: 'Bài 12: Tư duy chỉ số 0-based, Off-by-One & Mảng động vector',
    summary:
      'Cầu nối quan trọng nhất trước khi vào Mảng 1D & Ma trận 2D: hiểu rành mạch vị trí `0..n-1`, cách chặn lỗi Off-by-One (`i <= n`), khởi tạo Min/Max đúng với mảng toàn âm, và dùng `std::vector` an toàn.',
    estimatedMinutes: 18,
    quickSummary:
      'Mảng `n` phần tử có chỉ số hợp lệ `0 .. n-1` (KHÔNG có `a[n]`!). Luôn khởi tạo `best = a[0]` cho bài Min/Max thay vì `0`, và ưu tiên `vector<int> a(n)` thay cho VLA `int a[n]`.',
    theoryMarkdown: `# Tư duy chỉ số 0-based, Off-by-One & Mảng động vector

> **Mạch kiến thức:** Ở Chặng 2–3, bạn mới xử lý từng số rời rạc đọc vào rồi bỏ đi ngay (chỉ giữ lại \`sum\` hoặc \`count\`). Nhưng nếu đề yêu cầu **"tính điểm trung bình cả lớp, rồi đếm xem có bao nhiêu bạn điểm CAO HƠN trung bình"** thì bạn buộc phải **nhớ lại toàn bộ dãy điểm đã nhập**! Đó chính là lý do ta cần **Mảng (Array / \`std::vector\`)**.

## 1. Tại sao chỉ số mảng lại bắt đầu từ \`0\`?

Hãy tưởng tượng mảng là một dãy tủ đựng đồ đặt sát nhau trong RAM:
- \`a[0]\` là ngăn đầu tiên (cách vị trí bắt đầu \`0\` bước).
- \`a[1]\` là ngăn thứ hai (cách vị trí bắt đầu \`1\` bước).
- Với \`n\` ngăn tủ, ngăn cuối cùng là **\`a[n - 1]\`**!

\`\`\`text
Chỉ số (index):   [ 0 ]   [ 1 ]   [ 2 ]   [ 3 ]    <-- n = 4 -> cuối là n - 1 = 3
Giá trị scores:  | 240 | | 240 | | 240 | | 210 |
\`\`\`

## 2. Lỗi kinh điển số 1: Off-by-One (\`i <= n\` và \`a[i + 1]\`)

- Viết \`for (int i = 0; i <= n; ++i)\` làm vòng lặp chạy **\`n + 1\` lượt** và chạm vào \`a[n]\` — vùng RAM không thuộc về mảng (**Undefined Behavior**)!
- Khi so sánh phần tử kề nhau \`a[i]\` với \`a[i + 1]\`, vòng lặp **chỉ được chạy tới \`i < n - 1\`** (tức \`i <= n - 2\`). Nếu chạy tới \`i < n\`, ở lượt cuối \`a[n]\` sẽ tràn biên!

## 3. Lỗi kinh điển số 2: Khởi tạo \`mx = 0\` với mảng toàn số âm

Giả sử mảng là \`{-10, -5, -2}\`. Nếu bạn đặt \`int mx = 0;\`, thì vì \`0 > -2\`, vòng lặp không bao giờ cập nhật và trả về \`0\` — một con số **không hề tồn tại trong mảng**!
- **Quy tắc chuẩn:** Kiểm tra \`n > 0\`, đặt \`int mx = a[0];\`, rồi duyệt từ \`i = 1\` đến \`n - 1\`.

## 4. Dùng \`std::vector<int>\` an toàn trong C++17

Thay vì viết \`int a[n];\` (VLA — không phải chuẩn C++ ISO), hãy tập thói quen dùng \`vector<int> a(n);\`:
- Tự biết độ dài bằng \`a.size()\`, tự cấp phát và giải phóng RAM sạch sẽ.
- Có \`a.at(i)\` tự kiểm tra vượt biên khi cần debug.
- Dùng trực tiếp được với \`const vector<int>&\` mà bạn vừa học ở **Bài 11**!

> **Mở đường sang Bài 13:** Nắm chắc chỉ số \`0..n-1\` và vòng lặp an toàn rồi, sang **Bài 13** bạn sẽ làm chủ trọn bộ **7 thuật toán nền tảng trên Mảng 1 chiều** (tìm kiếm, lọc, đảo mảng, chèn/xóa, đếm tần suất, Prefix Sum, Kadane).`,
    comparisonTable: {
      title: 'Tránh 4 lỗi Off-by-One hay gặp nhất khi duyệt mảng',
      headers: ['Tình huống', 'Cách viết SAI (hay dính UB)', 'Cách viết CHUẨN C++17'],
      rows: [
        ['Duyệt toàn mảng `n` phần tử', '`for (int i = 0; i <= n; ++i)`', '`for (int i = 0; i < n; ++i)`'],
        ['Duyệt ngược từ cuối về đầu', '`for (int i = n; i >= 0; --i)`', '`for (int i = n - 1; i >= 0; --i)`'],
        ['So sánh cặp kề `a[i]` và `a[i+1]`', '`for (int i = 0; i < n; ++i)`', '`for (int i = 0; i + 1 < n; ++i)`'],
        ['Tìm giá trị lớn nhất', '`int mx = 0;`', '`int mx = a[0];` (sau khi chắc `n > 0`)'],
      ],
    },
    workedExamples: [
      {
        title: 'Ví dụ 1: Lưu toàn bộ điểm rồi đếm số bạn đạt từ trung bình lớp trở lên',
        scenario: 'Bài toán chứng minh vì sao cần mảng: phải đọc xong hết `n` điểm để tính trung bình, rồi mới duyệt lại lần 2 để đếm.',
        code: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n;
    if (!(cin >> n) || n <= 0) return 0;

    vector<int> scores(n);
    long long sum = 0;
    for (int i = 0; i < n; ++i) {
        cin >> scores[i];
        sum += scores[i];
    }

    int aboveOrEqual = 0;
    for (int i = 0; i < n; ++i) {
        // So sánh nguyên: scores[i] >= sum / n <=> scores[i] * n >= sum
        if (1LL * scores[i] * n >= sum) {
            aboveOrEqual++;
        }
    }
    cout << aboveOrEqual << "\\n";
    return 0;
}`,
        input: '4\n240 240 240 210',
        output: '3',
        explanation:
          'Tổng 4 bạn là `930` (trung bình `232.5`). Nhờ lưu lại trong `vector<int> scores(n)`, ta duyệt lại được từng bạn và so sánh nguyên `1LL * scores[i] * n >= sum` (tránh sai số `double`!) để đếm đúng `3` bạn.',
      },
      {
        title: 'Ví dụ 2: Tìm giá trị lớn nhất và chỉ số đầu tiên của nó (an toàn mảng âm)',
        scenario: 'Nhập mảng `n` số nguyên (có thể toàn số âm), in ra giá trị lớn nhất và vị trí 0-based đầu tiên đạt giá trị đó.',
        code: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n;
    if (!(cin >> n) || n <= 0) return 0;

    vector<int> a(n);
    for (int i = 0; i < n; ++i) cin >> a[i];

    int bestIdx = 0;
    for (int i = 1; i < n; ++i) {
        if (a[i] > a[bestIdx]) { // Dùng > (không >=) để giữ chỉ số ĐẦU TIÊN
            bestIdx = i;
        }
    }
    cout << a[bestIdx] << " " << bestIdx << "\\n";
    return 0;
}`,
        input: '4\n-10 -2 -5 -2',
        output: '-2 1',
        explanation:
          'Khởi tạo `bestIdx = 0` nên dù mảng toàn số âm vẫn trả về đúng `-2` tại chỉ số `1` (chỉ số đầu tiên đạt `-2`, không bị ghi đè bởi chỉ số `3`).',
      },
    ],
    commonPitfalls: [
      'Viết `for (int i = 0; i <= n; ++i)` truy cập `a[n]` gây lỗi vượt biên (Off-by-One / UB).',
      'Khởi tạo `int mx = 0;` hoặc `int mn = 0;` khiến sai hoàn toàn khi mảng toàn số âm hoặc toàn số dương.',
      'So sánh cặp phần tử kề `a[i]` và `a[i + 1]` nhưng vẫn để điều kiện `i < n` thay vì `i + 1 < n`.',
      'Dùng `a.size() - 1` khi `a` rỗng (`size() == 0`): vì `size()` là kiểu không dấu `size_t`, `0 - 1` bị tràn thành số dương khổng lồ!',
    ],
    exercises: [
      {
        id: 'cpp-bridge-la-q1',
        difficulty: 'easy',
        title: 'Quiz chống bẫy chỉ số mảng & khởi tạo Max',
        prompt: 'Cho `vector<int> v = {-10, -5, -2};` — nếu viết `int mx = 0; for (int x : v) mx = max(mx, x);` thì `mx` sai như thế nào?',
        hint: 'Không có phần tử nào trong `v` lớn hơn `0`.',
        solutionMarkdown: '`mx` giữ nguyên `0` — một giá trị KHÔNG hề có trong mảng! Phải khởi tạo `int mx = v[0];`.',
        mcqExercise: {
          partLabel: 'Bridge · Array Index & Max Init',
          options: [
            'Ra -2 đúng dù mảng chỉ toàn số âm',
            'Ra -10 vì chọn phần tử âm đầu tiên',
            'Ra 0 (sai vì 0 không nằm trong mảng)',
            'Lỗi biên dịch do so sánh âm với 0',
          ],
          correctIndex: 2,
          optionExplanations: [
            'Sai: vì `0 > -2` nên `max` không bao giờ cập nhật về `-2`.',
            'Sai.',
            'Chính xác! Mảng toàn số âm là test biên kinh điển giết chết `int mx = 0`.',
            'Sai: code biên dịch bình thường.',
          ],
          takeaway: 'Luôn gán `mx = v[0]` (sau khi chắc chắn `!v.empty()`).',
        },
      },
      {
        id: 'cpp-bridge-la-e1',
        difficulty: 'easy',
        title: 'Code: Đếm số cặp phần tử kề nhau tăng nghiêm ngặt (`a[i] < a[i + 1]`)',
        prompt: 'Nhập `n` (1 <= n <= 1000) và `n` số nguyên. Đếm xem có bao nhiêu vị trí `i` (`0 <= i <= n - 2`) thỏa mãn `a[i] < a[i + 1]`.',
        hint: 'Chú ý điều kiện dừng là `i + 1 < n` để tránh đọc vượt mảng `a[n]` (đặc biệt khi `n = 1` kết quả phải là `0`).',
        solutionMarkdown: '```cpp\nint cnt = 0;\nfor (int i = 0; i + 1 < n; ++i) {\n    if (a[i] < a[i + 1]) cnt++;\n}\n```',
        codeExercise: {
          language: 'cpp',
          starterCode: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n;
    if (!(cin >> n)) return 0;
    vector<int> a(n);
    for (int i = 0; i < n; ++i) cin >> a[i];

    int cnt = 0;
    // TODO: Dem so cap ke nhau a[i] < a[i + 1] khong bi Off-by-One
    cout << cnt << "\\n";
    return 0;
}
`,
          sampleSolution: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n;
    if (!(cin >> n)) return 0;
    vector<int> a(n);
    for (int i = 0; i < n; ++i) cin >> a[i];

    int cnt = 0;
    for (int i = 0; i + 1 < n; ++i) {
        if (a[i] < a[i + 1]) cnt++;
    }
    cout << cnt << "\\n";
    return 0;
}
`,
          testCases: [
            { label: 'Dãy hỗn hợp', input: '5\n1 3 3 5 2', expectedOutput: '2' },
            { label: 'Mảng 1 phần tử (test biên)', input: '1\n99', expectedOutput: '0' },
            { label: 'Dãy toàn âm tăng dần', input: '4\n-10 -5 -2 -1', expectedOutput: '3' },
          ],
        },
      },
    ],
  },
];

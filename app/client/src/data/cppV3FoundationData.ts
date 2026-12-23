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
    order: 0.1,
    chapterId: 'ch0',
    chapterTitle: 'Chặng 0: Khởi động, Đọc lỗi & Trace tay (V3)',
    chapterLabel: 'Chặng 0 · Khởi động C++17',
    chapterAccent: 'teal',
    difficulty: 'Cơ bản',
    title: 'Bài 0.1: Khởi động C++17, Đọc thông báo lỗi & Bẫy số nguyên',
    summary:
      'Làm quen g++ -std=c++17 ngay từ vạch xuất phát: phân biệt 3 loại lỗi Compile / Runtime / Logic và tránh 2 bẫy phổ biến nhất của người mới (5/2 vs 5.0/2, = vs ==).',
    estimatedMinutes: 15,
    theoryMarkdown: `### 1. Bắt đầu nhẹ nhàng: 3 loại lỗi bạn chắc chắn sẽ gặp
Đừng hoảng khi thấy chữ đỏ — compiler đang giúp bạn chỉ ra chỗ sai:
1. **Compile Error (CE — Lỗi cú pháp):** Quên dấu \`;\`, thiếu \`#include\`, viết sai tên biến. Code chưa chạy được nhưng dễ sửa nhất vì trình biên dịch báo rõ số dòng.
2. **Runtime Error (RE / UB — Lỗi khi chạy):** Chia cho \`0\`, truy cập ngoài chỉ số mảng \`a[n]\`, tràn stack đệ quy. Lưu ý **Undefined Behavior (UB)** trong C++ không có output cố định — luôn phòng tránh bằng kiểm tra biên.
3. **Wrong Answer (WA — Lỗi logic):** Code chạy ra số nhưng sai đề bài (ví dụ \`5 / 2 = 2\` thay vì \`2.5\`, hoặc viết \`if (x = 5)\` thay vì \`if (x == 5)\`).

### 2. Nguyên tắc C++17 sạch từ ngày đầu
- Luôn kiểm tra \`if (!(cin >> n)) return 0;\` tránh đọc dữ liệu rác.
- Khi cần phép chia thực, ép kiểu rõ ràng \`static_cast<double>(a) / b\` hoặc \`1.0 * a / b\`.`,
    commonPitfalls: [
      'Viết `5 / 2` trong C++ trả về `2` (chia lấy nguyên) chứ không phải `2.5`.',
      'Nhầm toán tử gán `=` với so sánh `==` bên trong `if (...)`.',
      'Với Undefined Behavior (truy cập ngoài mảng, chia 0), không dựa vào output chạy thử của một máy để đoán đáp án.',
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
        hint: 'Dùng `cout << fixed << setprecision(2) << (a + b) / 2.0 << "\\n";` và nhớ `#include <iomanip>`.',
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
    order: 0.2,
    chapterId: 'ch0',
    chapterTitle: 'Chặng 0: Khởi động, Đọc lỗi & Trace tay (V3)',
    chapterLabel: 'Chặng 0 · Tư duy Trace RAM',
    chapterAccent: 'teal',
    difficulty: 'Cơ bản',
    title: 'Bài 0.2: Kỹ năng Dry-Run — Trace tay từng dòng biến đổi RAM',
    summary:
      'Bí quyết hết sợ bug: lập bảng theo dõi từng biến qua từng dòng lệnh trước khi chạy máy, phát hiện lỗi logic chỉ trong 30 giây.',
    estimatedMinutes: 15,
    theoryMarkdown: `### 1. Dry-Run là gì?
Dry-Run là đóng vai CPU đọc code **từng dòng một** và ghi lại giá trị hiện tại của mỗi biến ra nháp (hoặc ngay trong **Khung Trace tương tác** bên dưới).

### 2. Quy tắc 3 bước tự debug
- **Bước 1:** Đoán kết quả trước khi bấm chạy. Nếu máy ra khác điều bạn đoán → bug nằm đúng ở dòng đầu tiên hai bên lệch nhau.
- **Bước 2:** Kiểm tra điều kiện biên (\`n = 0\`, \`n = 1\`, số âm, phần tử đầu/cuối).
- **Bước 3:** Tách biến trung gian hoặc in thử biến ở đầu mỗi vòng lặp khi nghi ngờ.`,
    exercises: [
      {
        id: 'cpp-0-02-q1',
        difficulty: 'easy',
        title: 'Quiz: Truy vết giá trị biến qua vòng lặp',
        prompt: 'Cho `int s = 1; for (int i = 1; i <= 4; ++i) s *= i;` — sau vòng lặp `s` bằng bao nhiêu?',
        hint: 'Nhân dồn: `1 * 1 -> 1 * 2 -> 2 * 3 -> 6 * 4`.',
        solutionMarkdown: 'Vòng lặp chạy `i = 1, 2, 3, 4` nên `s = 4! = 24`.',
        mcqExercise: {
          partLabel: 'Dry-Run Trace',
          options: ['10', '24', '6', '12'],
          correctIndex: 1,
          optionExplanations: [
            'Sai: 10 là phép cộng 1+2+3+4, còn đây là toán tử `*=`.',
            'Chính xác! `s` lần lượt là 1, 2, 6, 24.',
            'Sai: 6 là thiếu lượt `i = 4`.',
            'Sai: kiểm tra lại phép nhân ở lượt cuối.',
          ],
          takeaway: 'Luôn kẻ bảng cột `i | s` cho 3 lượt đầu + lượt cuối để kiểm chứng vòng lặp.',
        },
      },
    ],
  },
  {
    id: 'cpp-0-03-cli-mini-project',
    trackId: 'cpp',
    order: 0.3,
    chapterId: 'ch0',
    chapterTitle: 'Chặng 0: Khởi động, Đọc lỗi & Trace tay (V3)',
    chapterLabel: 'Mini-Project Chặng 0',
    chapterAccent: 'teal',
    difficulty: 'Cơ bản',
    title: 'Bài 0.3 (Mini-Project): Máy tính CLI kiểm tra đầu vào an toàn',
    summary:
      'Hoàn thành sản phẩm nhỏ đầu tiên: đọc biểu thức `a op b` (+, -, *, /), chặn phép chia cho 0 và báo lỗi lịch sự thay vì sập chương trình.',
    estimatedMinutes: 20,
    theoryMarkdown: `### Mục tiêu Mini-Project Chặng 0
Bạn chỉ cần đọc dữ liệu bằng \`cin\`, dùng \`if\` và \`else if\` để chọn phép tính, rồi in bằng \`cout\`. Khung có sẵn đã lo phần hiển thị hai chữ số sau dấu thập phân.

Thử lần lượt với \`7 + 2\` → \`9.00\`, \`7 / 2\` → \`3.50\` và \`9 / 0\` → \`ERROR_DIV_ZERO\`.
- Đầu vào: hai số thực \`a\`, \`b\` và ký tự phép toán \`op\` (\`+\`, \`-\`, \`*\`, \`/\`).
- Nếu \`op == '/'\` và \`b == 0\`: in ra \`ERROR_DIV_ZERO\` và bỏ qua phép chia.
- Nếu phép toán hợp lệ: in kết quả làm tròn 2 chữ số thập phân.`,
    exercises: [
      {
        id: 'cpp-0-03-e1',
        difficulty: 'easy',
        title: 'Mini-Project: Máy tính CLI an toàn chia 0',
        prompt: 'Đọc `double a`, `char op`, `double b`. Nếu `op == \'/\'` và `b == 0`, in `ERROR_DIV_ZERO`; với các trường hợp còn lại, in kết quả. Đề chỉ cho bốn phép toán +, -, *, /.',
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
    id: 'cpp-bridge-loop-array',
    trackId: 'cpp',
    order: 6.8,
    chapterId: 'ch4',
    chapterTitle: 'Chặng 4: Mảng 1D & 2D Toàn tập',
    chapterLabel: 'Bài đệm · Trước Mảng 1D',
    chapterAccent: 'amber',
    difficulty: 'Cơ bản',
    title: 'Bài đệm 1: Mô phỏng Index mảng 0-based & Chống Off-by-One',
    summary:
      'Cầu nối mượt giữa Vòng lặp và Mảng 1D: hiểu tại sao phần tử cuối là `n - 1`, vì sao `i <= n` gây lỗi UB, và cách duyệt mảng bằng `std::vector` an toàn.',
    estimatedMinutes: 12,
    theoryMarkdown: `### Tại sao bước Vòng lặp → Mảng hay bị gãy?
1. Mảng có \`n\` phần tử chỉ đánh số từ **\`0\` đến \`n - 1\`**.
2. Viết nhầm \`for (int i = 0; i <= n; ++i)\` là lỗi **Off-by-one** phổ biến nhất → truy cập \`a[n]\` ngoài bộ nhớ (Undefined Behavior).
3. Với bài tìm Min/Max, luôn khởi tạo \`best = a[0]\` rồi duyệt từ \`i = 1\` đến \`n - 1\`, không bao giờ khởi tạo \`max = 0\` nếu mảng có thể chứa số âm.`,
    exercises: [
      {
        id: 'cpp-bridge-la-q1',
        difficulty: 'easy',
        title: 'Quiz chống bẫy chỉ số mảng',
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
    ],
  },
  {
    id: 'cpp-bridge-func-ref',
    trackId: 'cpp',
    order: 6.5,
    chapterId: 'ch3',
    chapterTitle: 'Chặng 3: Hàm & Đệ quy',
    chapterLabel: 'Bài đệm · Hàm → Tham chiếu & Bộ nhớ',
    chapterAccent: 'violet',
    difficulty: 'Cơ bản',
    title: 'Bài đệm 2: Địa chỉ RAM, Bản sao vs Tham chiếu (&) trước khi học Con trỏ',
    summary:
      'Làm rõ sự khác biệt giữa truyền bản sao (`int x`) và truyền địa chỉ gốc (`int& x` / `const vector<int>&`) để chuẩn bị nhẹ nhàng trước bài Mảng lớn & Con trỏ.',
    estimatedMinutes: 12,
    theoryMarkdown: `### 3 quy tắc vàng về Tham số Hàm trong C++17
1. **\`int x\` (Tham trị):** Copy giá trị sang ô nhớ mới → sửa bên trong hàm **không ảnh hưởng** biến gốc.
2. **\`int& x\` (Tham chiếu):** Đặt tên bí danh cho đúng ô nhớ gốc → sửa \`x\` là sửa thẳng biến gốc (rất gọn cho \`swap(a, b)\`).
3. **\`const vector<int>& a\`:** Không tốn RAM/thời gian copy cả mảng $10^5$ phần tử, đồng thời khóa an toàn không cho hàm sửa nhầm dữ liệu gốc.`,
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
    ],
  },
];

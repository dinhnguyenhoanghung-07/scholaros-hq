// CS101 · Đồ thị liên kết sư phạm 22 bài C++17 (Bài 01 → Bài 22 · Chặng 0 → Chặng 6)
// Thiết kế theo mạch Tư duy: Vấn đề thực tế → Giới hạn cách cũ → Kiến thức mới → Nâng cấp sản phẩm.
// Quy tắc sư phạm: KHÔNG gắn bài tập vòng lặp/mảng cho Chặng 0–1; 100% ID Bridge (22) & Arena đều khớp trình độ bài học.

export interface CppLessonEdge {
  id: string;
  reason: string;
}

export interface CppLessonLinkMeta {
  lessonId: string;
  prerequisites: CppLessonEdge[];
  unlocks: CppLessonEdge[];
  relatedIds: string[];
  spineStep: {
    stage: string;
    title: string;
    evolution: string;
  };
  carryForwardTip: string;
  bridgeProblemIds: string[];
  arenaProblemIds: string[];
  commonLinkPitfall: string;
}

export interface CppSpineMilestone {
  stage: string;
  label: string;
  skill: string;
  output: string;
}

export const CPP_SCHOLAR_RANK_DATASET = `4
An   80 90 70
Binh 90 80 70
Chi  80 90 70
Dung 60 70 80`;

export const CPP_SCHOLAR_RANK_MILESTONES: readonly CppSpineMilestone[] = [
  {
    stage: 'ch0',
    label: 'Chặng 0 · Khởi động & Tư duy Debug',
    skill: 'Đọc lỗi, trace RAM & CLI an toàn',
    output: 'Chạy C++17, trace cộng điểm 80 → 170 → 240 và hoàn thiện Máy tính CLI chặn chia 0.',
  },
  {
    stage: 'ch1',
    label: 'Chặng 1 · Nền tảng C++17',
    skill: 'Fast I/O, kiểu dữ liệu & chống tràn',
    output: 'Đọc chuẩn 1 phiếu điểm, chống tràn 32-bit bằng 1LL * và tính chính xác tổng / trung bình.',
  },
  {
    stage: 'ch2',
    label: 'Chặng 2 · Điều khiển luồng',
    skill: 'Rẽ nhánh & vòng lặp xử lý hàng loạt',
    output: 'Kiểm tra điểm hợp lệ [0, 100] rồi lặp qua cả lớp 4 bạn cho tổng 930 mà không lệch luồng.',
  },
  {
    stage: 'ch3',
    label: 'Chặng 3 · Hàm, Tham chiếu & Đệ quy',
    skill: 'Mô-đun hóa & truyền biến không copy',
    output: 'Tách valid(), total() và dùng tham chiếu (&) cập nhật trực tiếp (tongLop = 930, hopLe = 4).',
  },
  {
    stage: 'ch4',
    label: 'Chặng 4 · Mảng 1D & Ma trận 2D',
    skill: 'Lưu trữ 0-based & thao tác trên bảng điểm',
    output: 'Lưu tổng từng bạn [240, 240, 240, 210] và bảng điểm 4×3 có tổng từng môn [310, 330, 290].',
  },
  {
    stage: 'ch5',
    label: 'Chặng 5 · Chuỗi, Big-O, STL & Struct',
    skill: 'Hồ sơ Student & xếp hạng O(N log N)',
    output: 'Đọc tên gọn sạch, xếp 3 tiêu chí (tổng ↓, C++ ↓, tên ↑): 1 An · 2 Chi · 3 Binh · 4 Dung.',
  },
  {
    stage: 'ch6',
    label: 'Chặng 6 · Hash Table, Quay lui & DP',
    skill: 'Ghép cặp O(N) & chọn nhóm tối ưu',
    output: 'Với K=160 tìm 2 cặp (An–Dung, Chi–Dung) bằng Hash; với K=240 đếm 2 nhóm bằng Quay lui / DP.',
  },
];

export const CPP_LESSON_GRAPH_ORDER: readonly string[] = [
  'cpp-0-01-setup-errors',
  'cpp-0-02-dry-run-trace',
  'cpp-0-03-cli-mini-project',
  'cpp-1',
  'cpp-2',
  'cpp-b1-02-overflow-long-long',
  'cpp-3',
  'cpp-4',
  'cpp-5',
  'cpp-6',
  'cpp-bridge-func-ref',
  'cpp-bridge-loop-array',
  'cpp-7',
  'cpp-8',
  'cpp-9',
  'cpp-b1-03-getline-eof-whitespace',
  'cpp-b1-01-big-o-practical',
  'cpp-10',
  'cpp-b1-04-struct-basics',
  'cpp-b1-05-struct-mini-project',
  'cpp-11',
  'cpp-12',
];

export const CPP_LESSON_GRAPH: Record<string, CppLessonLinkMeta> = {
  'cpp-0-01-setup-errors': {
    lessonId: 'cpp-0-01-setup-errors',
    prerequisites: [],
    unlocks: [
      {
        id: 'cpp-0-02-dry-run-trace',
        reason: 'Đã biết đọc lỗi biên dịch (CE) và chạy ra kết quả, giờ học cách tự soi lỗi logic (WA) bằng bảng trace tay.',
      },
    ],
    relatedIds: ['cpp-3'],
    spineStep: {
      stage: 'ch0',
      title: 'Chạy C++17 & né bẫy chia nguyên',
      evolution: 'Biên dịch chương trình đầu tiên và sửa phép chia điểm trung bình 241 / 3 thành static_cast<double>(241) / 3.',
    },
    carryForwardTip:
      'Mỗi khi máy báo lỗi đỏ, hãy sửa từ dòng lỗi ĐẦU TIÊN; khi cần chia ra số thập phân, ép kiểu thực TRƯỚC dấu chia.',
    bridgeProblemIds: [],
    arenaProblemIds: ['cpp-b1-p02'],
    commonLinkPitfall:
      'Gán `double avg = tong / 3;` rồi tưởng đã có số thực — thực chất `tong / 3` đã cắt cụt phần thập phân trước khi gán!',
  },
  'cpp-0-02-dry-run-trace': {
    lessonId: 'cpp-0-02-dry-run-trace',
    prerequisites: [
      {
        id: 'cpp-0-01-setup-errors',
        reason: 'Cần biết biên dịch và chạy code để đối chiếu với bảng dự đoán Dry-Run.',
      },
    ],
    unlocks: [
      {
        id: 'cpp-0-03-cli-mini-project',
        reason: 'Dùng kỹ năng trace từng nhánh để kiểm chứng Máy tính CLI ở cả nhánh chia hợp lệ lẫn chia cho 0.',
      },
    ],
    relatedIds: ['cpp-5', 'cpp-8'],
    spineStep: {
      stage: 'ch0',
      title: 'Trace tay biến đổi RAM',
      evolution: 'Kẻ bảng theo dõi biến sum cộng dồn 0 → 80 → 170 → 240 và trace phép hoán đổi dùng biến tạm.',
    },
    carryForwardTip:
      'Trước khi bấm Chạy thử, hãy tự đoán kết quả với bộ test siêu nhỏ — dòng đầu tiên máy ra khác dự đoán chính là vị trí bug.',
    bridgeProblemIds: [],
    arenaProblemIds: ['cpp-b1-p03'],
    commonLinkPitfall:
      'Khai báo biến cục bộ `int sum;` nhưng quên `= 0`, hoặc ghi đè giá trị gốc (`a = b; b = a;`) trước khi cất vào biến tạm.',
  },
  'cpp-0-03-cli-mini-project': {
    lessonId: 'cpp-0-03-cli-mini-project',
    prerequisites: [
      {
        id: 'cpp-0-02-dry-run-trace',
        reason: 'Áp dụng bảng trace và kiểm thử biên (chia 0, số âm) vào sản phẩm hoàn chỉnh đầu tiên.',
      },
    ],
    unlocks: [
      {
        id: 'cpp-1',
        reason: 'Từ khung nhập-xử lý-in vừa làm quen, bước sang Chặng 1 để nắm bài bản luồng cin/cout và Fast I/O.',
      },
    ],
    relatedIds: ['cpp-4'],
    spineStep: {
      stage: 'ch0',
      title: 'Mini-Project 1 · Máy tính CLI',
      evolution: 'Xây máy tính `a op b` (+, -, *, /) có chốt chặn `b == 0` in `ERROR_DIV_ZERO` và định dạng 2 chữ số thập phân.',
    },
    carryForwardTip:
      'Luôn đặt câu lệnh bảo vệ điều kiện biên (như `b == 0`) TRƯỚC khi tính phép chia để chương trình không bao giờ crash.',
    bridgeProblemIds: [],
    arenaProblemIds: ['cpp-s1-01'],
    commonLinkPitfall:
      'Tính trước `double kq = a / b;` ở đầu hàm rồi mới kiểm tra `if (b == 0)`, hoặc so sánh `char op` với ngoặc kép `"+"` thay vì `\'+\'`.',
  },
  'cpp-1': {
    lessonId: 'cpp-1',
    prerequisites: [
      {
        id: 'cpp-0-03-cli-mini-project',
        reason: 'Mở rộng khung chương trình CLI Chặng 0 thành chuẩn C++17 có định dạng `<iomanip>` và Fast I/O.',
      },
    ],
    unlocks: [
      {
        id: 'cpp-2',
        reason: 'Sau khi biết cách đọc/in bằng cin/cout, cần chọn đúng kiểu dữ liệu cho từng ô biến nhận vào.',
      },
      {
        id: 'cpp-b1-03-getline-eof-whitespace',
        reason: 'Hiểu quy tắc dừng ở khoảng trắng của `cin >>` là chìa khóa sửa lỗi trôi dòng `getline()` ở Bài 16.',
      },
    ],
    relatedIds: ['cpp-b1-03-getline-eof-whitespace'],
    spineStep: {
      stage: 'ch1',
      title: 'Nhập/Xuất chuẩn & Fast I/O',
      evolution: 'Tách riêng khung đọc phiếu điểm Toán–C++–Anh bằng `cin >>`, xuất nhanh bằng `"\\n"` và `fixed << setprecision(2)`.',
    },
    carryForwardTip:
      'Tập phản xạ viết `ios::sync_with_stdio(false); cin.tie(nullptr);` và dùng `"\\n"` thay `endl` ngay từ bây giờ.',
    bridgeProblemIds: [],
    arenaProblemIds: ['cpp-b1-p03'],
    commonLinkPitfall:
      'Dùng `endl` trong vòng lặp lớn làm xả bộ đệm hàng trăm nghìn lần gây TLE, hoặc quên `#include <iomanip>` khi dùng `setprecision`.',
  },
  'cpp-2': {
    lessonId: 'cpp-2',
    prerequisites: [
      {
        id: 'cpp-1',
        reason: 'Mỗi biến khai báo cần khớp chính xác kiểu dữ liệu với luồng nhập `cin >>`.',
      },
    ],
    unlocks: [
      {
        id: 'cpp-b1-02-overflow-long-long',
        reason: 'Biết phạm vi `int` ($\approx 2.14 \times 10^9$) rồi mới hiểu vì sao phép nhân hai biến `int` vẫn tràn ngầm.',
      },
    ],
    relatedIds: ['cpp-b1-04-struct-basics'],
    spineStep: {
      stage: 'ch1',
      title: 'Biến, Hằng & Kiểu dữ liệu',
      evolution: 'Định nghĩa `int math, cpp, eng;` và hằng `const int SO_MON = 3;` để mã nguồn rõ nghĩa và tránh lỗi gán nhầm.',
    },
    carryForwardTip:
      'Đọc đề bài xong hãy ước lượng ngay giá trị lớn nhất của biến: nhỏ hơn $2\times 10^9$ dùng `int`, lớn hơn chọn ngay `long long`.',
    bridgeProblemIds: [],
    arenaProblemIds: ['cpp-b1-p01'],
    commonLinkPitfall:
      'Khai báo điểm số bằng `char` (chỉ đọc đúng 1 ký tự!) hoặc dùng `float` thay `double` làm mất độ chính xác thập phân.',
  },
  'cpp-b1-02-overflow-long-long': {
    lessonId: 'cpp-b1-02-overflow-long-long',
    prerequisites: [
      {
        id: 'cpp-2',
        reason: 'Dựa trực tiếp vào miền 32-bit (`int`) và 64-bit (`long long`) vừa học ở Bài 05.',
      },
    ],
    unlocks: [
      {
        id: 'cpp-3',
        reason: 'Nắm quy tắc kiểu toán hạng quyết định kết quả trung gian trước khi viết biểu thức phức tạp ở Bài 07.',
      },
    ],
    relatedIds: ['cpp-11'],
    spineStep: {
      stage: 'ch1',
      title: 'Chống tràn số 64-bit & Chia làm tròn lên',
      evolution: 'Kiểm chứng cận tổng hàng triệu phiếu bằng `1LL * n * 300` và dùng `(a + b - 1) / b` cho chia nguyên dương làm tròn lên.',
    },
    carryForwardTip:
      'Kiểu biến bên TRÁI dấu `=` không cứu được phép nhân tràn ở bên PHẢI — luôn đặt `1LL *` ngay trước phép nhân 2 số `int` lớn.',
    bridgeProblemIds: [],
    arenaProblemIds: ['cpp-b1-p01', 'cpp-b1-p02'],
    commonLinkPitfall:
      'Viết `long long s = a * b;` với `int a, b` hoặc dùng `a / b + 1` để làm tròn lên (sai ngay khi `a` chia hết cho `b`).',
  },
  'cpp-3': {
    lessonId: 'cpp-3',
    prerequisites: [
      {
        id: 'cpp-b1-02-overflow-long-long',
        reason: 'Áp dụng kỷ luật ép kiểu an toàn vào toàn bộ toán tử số học, chia dư `%`, so sánh và logic.',
      },
    ],
    unlocks: [
      {
        id: 'cpp-4',
        reason: 'Biểu thức so sánh và logic (`&&`, `||`, `!`) chính là điều kiện đặt bên trong câu lệnh `if/else` ở Bài 08.',
      },
      {
        id: 'cpp-6',
        reason: 'Công thức tổng nguyên tách khỏi lệnh in sẽ trở thành hàm `total()` tái sử dụng ở Bài 10.',
      },
      {
        id: 'cpp-b1-05-struct-mini-project',
        reason: 'So sánh tổng nguyên `sum` thay vì trung bình `double` giúp xử lý hòa điểm chính xác tuyệt đối ở Bài 20.',
      },
    ],
    relatedIds: ['cpp-0-01-setup-errors', 'cpp-b1-05-struct-mini-project'],
    spineStep: {
      stage: 'ch1',
      title: 'Toán tử, Chia dư & Biểu thức logic',
      evolution: 'Tính tổng nguyên `sum = math + cpp + eng` để so hạng và hiển thị trung bình bằng `sum / 3.0`.',
    },
    carryForwardTip:
      'Trong C++, không bao giờ viết `0 <= x <= 100` — phải tách rõ hai vế bằng `&&`: `(x >= 0 && x <= 100)`.',
    bridgeProblemIds: [],
    arenaProblemIds: ['cpp-s1-05'],
    commonLinkPitfall:
      'Quên dấu ngoặc khi kết hợp `&&` với `||`, hoặc dùng điểm trung bình `double` đã làm tròn để so sánh bằng nhau.',
  },
  'cpp-4': {
    lessonId: 'cpp-4',
    prerequisites: [
      {
        id: 'cpp-3',
        reason: 'Đặt các biểu thức logic `bool` vừa học vào cấu trúc `if / else if / switch` để chương trình tự ra quyết định.',
      },
    ],
    unlocks: [
      {
        id: 'cpp-5',
        reason: 'Sau khi xử lý chuẩn 1 phiếu bằng rẽ nhánh, ta bọc khối kiểm tra đó vào vòng lặp để xử lý cả lớp $N$ phiếu.',
      },
    ],
    relatedIds: ['cpp-0-03-cli-mini-project'],
    spineStep: {
      stage: 'ch2',
      title: 'Rẽ nhánh & Kiểm tra phiếu hợp lệ',
      evolution: 'Kiểm tra cả 3 điểm đều thuộc `[0, 100]` rồi mới tính tổng và xếp loại học lực; nếu sai thì báo lỗi gọn sạch.',
    },
    carryForwardTip:
      'Luôn kiểm tra các điều kiện loại trừ / biên (điểm âm, >100, mẫu số 0) trước khi tính nhánh chính.',
    bridgeProblemIds: [],
    arenaProblemIds: ['cpp-s1-01', 'cpp-s1-02', 'cpp-s1-03', 'cpp-s1-04'],
    commonLinkPitfall:
      'Quên `break;` trong `switch-case` gây rơi nhánh (fall-through) hoặc viết `0 <= x <= 100` theo ký hiệu toán học.',
  },
  'cpp-5': {
    lessonId: 'cpp-5',
    prerequisites: [
      {
        id: 'cpp-4',
        reason: 'Kết hợp nhánh `if/else` bên trong vòng lặp để lọc, đếm và cộng dồn đúng các phần tử đạt điều kiện.',
      },
    ],
    unlocks: [
      {
        id: 'cpp-6',
        reason: 'Khi thân vòng lặp dài và lặp lại nhiều logic kiểm tra, ta tách nó ra thành các hàm gọn gàng ở Bài 10.',
      },
      {
        id: 'cpp-bridge-loop-array',
        reason: 'Phân biệt biến đếm lượt nhập `i` với biến đếm phiếu hợp lệ `count` chuẩn bị cho chỉ số mảng 0-based.',
      },
      {
        id: 'cpp-8',
        reason: 'Vòng lặp lồng nhau (hàng ngoài, cột trong) là bộ khung trực tiếp để duyệt Ma trận 2D ở Bài 14.',
      },
      {
        id: 'cpp-b1-01-big-o-practical',
        reason: 'Đếm số lượt chạy của 1 vòng lặp $O(N)$ vs 2 vòng lồng $O(N^2)$ là cốt lõi của phân tích Big-O ở Bài 17.',
      },
    ],
    relatedIds: ['cpp-0-02-dry-run-trace', 'cpp-bridge-loop-array'],
    spineStep: {
      stage: 'ch2',
      title: 'Vòng lặp xử lý cả lớp',
      evolution: 'Dùng `for` duyệt qua $N$ sinh viên, bỏ qua phiếu sai và tích lũy tổng lớp `930` cùng số phiếu hợp lệ `4`.',
    },
    carryForwardTip:
      'Khi dùng `continue` để bỏ qua dữ liệu sai, hãy chắc chắn bạn ĐÃ đọc hết các trường của dòng đó trước khi `continue`!',
    bridgeProblemIds: ['cpp-n01', 'cpp-n02', 'cpp-n03', 'cpp-n04', 'cpp-n05', 'cpp-n08'],
    arenaProblemIds: ['cpp-s2-01', 'cpp-s2-02', 'cpp-s2-03'],
    commonLinkPitfall:
      'Đặt `continue` trước khi đọc đủ 3 điểm khiến lượt lặp kế tiếp đọc lệch sang dữ liệu còn thừa của sinh viên trước!',
  },
  'cpp-6': {
    lessonId: 'cpp-6',
    prerequisites: [
      {
        id: 'cpp-5',
        reason: 'Tách các đoạn xử lý lặp đi lặp lại trong vòng `for` thành những hàm nhỏ độc lập, dễ đọc và dễ kiểm thử.',
      },
      {
        id: 'cpp-3',
        reason: 'Đóng gói công thức tính tổng nguyên và điều kiện hợp lệ thành hàm trả về giá trị sạch.',
      },
    ],
    unlocks: [
      {
        id: 'cpp-bridge-func-ref',
        reason: 'Hiểu sâu vì sao truyền thường không sửa được biến bên ngoài → cần tham chiếu `&` và `const T&` ở Bài 11.',
      },
      {
        id: 'cpp-7',
        reason: 'Tái sử dụng các hàm kiểm tra và tính tổng khi duyệt mảng 1 chiều ở Bài 13.',
      },
      {
        id: 'cpp-12',
        reason: 'Tư duy Base Case và lời gọi đệ quy ở Bài 10 là nền móng trực tiếp cho Quay lui & Memoization ở Bài 22.',
      },
    ],
    relatedIds: ['cpp-12'],
    spineStep: {
      stage: 'ch3',
      title: 'Đóng gói hàm & Đệ quy cơ bản',
      evolution: 'Tách `isValidScore(x)` và `calcTotal(m, c, e)` để `main()` đọc lên sáng rõ như một bản tóm tắt.',
    },
    carryForwardTip:
      'Mỗi hàm tốt chỉ nên làm tròn 1 việc rõ ràng; với đệ quy, luôn viết điều kiện dừng (Base Case) ở ngay dòng đầu hàm.',
    bridgeProblemIds: ['cpp-n06', 'cpp-n08'],
    arenaProblemIds: ['cpp-s2-04', 'cpp-s2-05', 'cpp-s5-04'],
    commonLinkPitfall:
      'Vừa sửa biến toàn cục vừa cộng thêm giá trị `return` của hàm, hoặc viết hàm đệ quy quên Base Case gây tràn Stack.',
  },
  'cpp-bridge-func-ref': {
    lessonId: 'cpp-bridge-func-ref',
    prerequisites: [
      {
        id: 'cpp-6',
        reason: 'Đào sâu cách hàm nhận tham số trong RAM ngay sau khi đã biết viết hàm cơ bản.',
      },
    ],
    unlocks: [
      {
        id: 'cpp-bridge-loop-array',
        reason: 'Khi biết dùng `const vector<int>&` và `int& count`, bạn sẵn sàng truyền và xử lý mảng lớn không sợ TLE.',
      },
    ],
    relatedIds: ['cpp-10'],
    spineStep: {
      stage: 'ch3',
      title: 'Tham chiếu (&) & const T& trên RAM',
      evolution: 'Viết hàm `accumulateScore(int s, long long& sumClass, int& count)` cập nhật trực tiếp 2 thống kê cho `main()`.',
    },
    carryForwardTip:
      'Hàm CẦN sửa biến gốc dùng `T&`; hàm CHỈ ĐỌC `vector`/`string` luôn dùng `const T&` để không copy tốn $O(N)$ RAM.',
    bridgeProblemIds: ['cpp-n07'],
    arenaProblemIds: ['cpp-s2-04'],
    commonLinkPitfall:
      'Quên dấu `&` trong `void mySwap(int a, int b)` — code vẫn chạy không báo lỗi nhưng 2 biến ở `main()` không hề đổi chỗ!',
  },
  'cpp-bridge-loop-array': {
    lessonId: 'cpp-bridge-loop-array',
    prerequisites: [
      {
        id: 'cpp-bridge-func-ref',
        reason: 'Kết hợp biến đếm `count` và truyền tham chiếu `const vector<int>&` khi thao tác trên dãy dữ liệu.',
      },
      {
        id: 'cpp-5',
        reason: 'Chuyển vòng lặp xử lý từng số rời rạc sang duyệt mảng theo chỉ số `0 .. n - 1`.',
      },
    ],
    unlocks: [
      {
        id: 'cpp-7',
        reason: 'Nắm chắc biên `0 .. n - 1`, tránh Off-by-One và khởi tạo `mx = a[0]` trước khi vào 7 thuật toán Mảng 1D.',
      },
    ],
    relatedIds: ['cpp-5'],
    spineStep: {
      stage: 'ch4',
      title: 'Chỉ số 0-based & Chống Off-by-One',
      evolution: 'Lưu toàn bộ điểm vào `vector<int>` để có thể duyệt lại lần 2 (đếm số bạn ≥ trung bình lớp) mà không vượt biên `a[n]`.',
    },
    carryForwardTip:
      'Mảng `n` phần tử kết thúc ở `n - 1`; khi so sánh cặp kề `a[i]` và `a[i + 1]`, điều kiện lặp phải là `i + 1 < n`.',
    bridgeProblemIds: ['cpp-n09', 'cpp-n10'],
    arenaProblemIds: ['cpp-b1-p08', 'cpp-s3-01'],
    commonLinkPitfall:
      'Khởi tạo `int mx = 0;` cho bài tìm Max (sai toàn tập với mảng toàn số âm) hoặc viết `i <= n` đọc vượt ngoài bộ nhớ!',
  },
  'cpp-7': {
    lessonId: 'cpp-7',
    prerequisites: [
      {
        id: 'cpp-bridge-loop-array',
        reason: 'Xây 7 thuật toán cốt lõi trên nền tảng chỉ số 0-based và khởi tạo biên an toàn của Bài 12.',
      },
      {
        id: 'cpp-6',
        reason: 'Đóng gói các thao tác tìm kiếm, kiểm tra nguyên tố, đảo mảng thành hàm tái sử dụng trên mảng.',
      },
    ],
    unlocks: [
      {
        id: 'cpp-8',
        reason: 'Khi mỗi sinh viên có 3 môn thay vì 1 con số tổng, mảng 1 chiều `scores[i]` mở rộng thành Ma trận 2D `grid[i][j]`.',
      },
      {
        id: 'cpp-10',
        reason: 'Tư duy duyệt, tìm kiếm nhị phân và sắp xếp mảng 1D mở thẳng sang `vector` & `std::sort` của STL ở Bài 18.',
      },
    ],
    relatedIds: ['cpp-b1-05-struct-mini-project'],
    spineStep: {
      stage: 'ch4',
      title: 'Mảng 1D & 7 Thuật toán nền tảng',
      evolution: 'Lưu mảng tổng điểm `[240, 240, 240, 210]`, tìm thủ khoa đầu tiên, lọc đạt chuẩn và truy vấn tổng đoạn bằng Prefix Sum.',
    },
    carryForwardTip:
      'Với nhiều truy vấn tính tổng đoạn `[L, R]`, dựng mảng cộng dồn `pref` 1 lần tốn $O(N)$ để trả lời mỗi câu hỏi trong $O(1)$!',
    bridgeProblemIds: ['cpp-n09', 'cpp-n10', 'cpp-n11', 'cpp-n12', 'cpp-n13', 'cpp-n14', 'cpp-p01'],
    arenaProblemIds: ['cpp-s3-01', 'cpp-s3-03', 'cpp-s3-04', 'cpp-s3-05'],
    commonLinkPitfall:
      'Truy cập `scores[0]` khi mảng rỗng (`count == 0`), hoặc khai báo mảng tĩnh quá lớn trong `main()` gây tràn Stack Overflow.',
  },
  'cpp-8': {
    lessonId: 'cpp-8',
    prerequisites: [
      {
        id: 'cpp-7',
        reason: 'Mở rộng mảng 1D thành lưới 2 chiều `a[row][col]` lưu trọn bảng điểm nhiều môn.',
      },
      {
        id: 'cpp-5',
        reason: 'Dùng hai vòng lặp lồng với đúng cận số hàng `m` và số cột `n` riêng biệt.',
      },
    ],
    unlocks: [
      {
        id: 'cpp-9',
        reason: 'Bảng điểm đã có đủ số liệu 3 môn, giờ cần lưu thêm **tên sinh viên** (dạng văn bản) ở Chặng 5.',
      },
      {
        id: 'cpp-b1-04-struct-basics',
        reason: 'Mỗi hàng 3 điểm trên ma trận sẽ được nâng cấp thành 1 bản ghi `struct Student` rõ nghĩa ở Bài 19.',
      },
    ],
    relatedIds: ['cpp-0-02-dry-run-trace'],
    spineStep: {
      stage: 'ch4',
      title: 'Bảng điểm 2D (Hàng × Cột)',
      evolution: 'Lưu lưới `count × 3`: cộng theo hàng ra tổng từng bạn `[240, 240, 240, 210]`, cộng theo cột ra tổng từng môn `[310, 330, 290]`.',
    },
    carryForwardTip:
      'Luôn đặt lại biến `rowSum = 0` BÊN TRONG vòng lặp hàng (không để ngoài), và nhớ đường chéo chính (`i == j`) vs phụ (`i + j == n - 1`).',
    bridgeProblemIds: ['cpp-n15', 'cpp-n16', 'cpp-n17', 'cpp-n18', 'cpp-n19'],
    arenaProblemIds: ['cpp-s4-01', 'cpp-s4-02', 'cpp-s9-01', 'cpp-s9-02'],
    commonLinkPitfall:
      'Nhầm chỉ số `m` (hàng) với `n` (cột) trên ma trận không vuông, hoặc tính tâm ma trận lẻ 2 lần khi cộng hai đường chéo!',
  },
  'cpp-9': {
    lessonId: 'cpp-9',
    prerequisites: [
      {
        id: 'cpp-8',
        reason: 'Bổ sung cột họ tên văn bản đi kèm với bảng điểm số của từng hàng sinh viên.',
      },
    ],
    unlocks: [
      {
        id: 'cpp-b1-03-getline-eof-whitespace',
        reason: 'Hiểu `std::string` rồi, ta xử lý dứt điểm bẫy `getline()` sau `cin >> n`, đọc EOF và khoảng trắng thừa ở Bài 16.',
      },
    ],
    relatedIds: ['cpp-b1-04-struct-basics'],
    spineStep: {
      stage: 'ch5',
      title: 'Chuỗi ký tự & Gắn tên sinh viên',
      evolution: 'Gắn `string name[i]` cho mỗi dòng điểm, xử lý chữ hoa/thường ASCII và chuẩn hóa tên gọn sạch.',
    },
    carryForwardTip:
      'Ưu tiên `std::string` (biết sẵn `.size()`, so sánh từ điển bằng `<`, `==`) và chỉ dùng `char[]` khi đề bài bắt buộc.',
    bridgeProblemIds: ['cpp-n20', 'cpp-p02'],
    arenaProblemIds: ['cpp-s4-03', 'cpp-s4-04', 'cpp-s7-01', 'cpp-s7-03'],
    commonLinkPitfall:
      'Gọi `strlen(s)` bên trong điều kiện `for` (gây $O(N^2)$) hoặc dùng `s.size()` (độ dài tên) nhầm với `n` (số sinh viên).',
  },
  'cpp-b1-03-getline-eof-whitespace': {
    lessonId: 'cpp-b1-03-getline-eof-whitespace',
    prerequisites: [
      {
        id: 'cpp-9',
        reason: 'Áp dụng `std::string` vào bài toán đọc cả dòng họ tên có dấu cách và văn bản nhiều dòng.',
      },
      {
        id: 'cpp-1',
        reason: 'Dựa vào cách `cin >>` bỏ lại ký tự `\\n` trong bộ đệm để hiểu vì sao `getline(cin >> ws, s)` trị dứt điểm lỗi trôi dòng.',
      },
    ],
    unlocks: [
      {
        id: 'cpp-b1-01-big-o-practical',
        reason: 'Khi đã đọc sạch lượng lớn hồ sơ tới EOF, ta cần đánh giá thuật toán xử lý có chạy kịp 1 giây không ở Bài 17.',
      },
    ],
    relatedIds: ['cpp-1'],
    spineStep: {
      stage: 'ch5',
      title: 'Đọc họ tên có khoảng trắng & EOF',
      evolution: 'Đọc mượt danh sách họ tên đầy đủ bằng `getline(cin >> ws, line)`, tách từ bằng `istringstream` và đọc luồng `while (cin >> x)`.',
    },
    carryForwardTip:
      'Gặp đề trộn `cin >> n` rồi đọc dòng văn bản: nhớ ngay câu thần chú `getline(cin >> ws, line);`!',
    bridgeProblemIds: ['cpp-n20', 'cpp-p02'],
    arenaProblemIds: ['cpp-b1-p04', 'cpp-b1-p05', 'cpp-b1-p06'],
    commonLinkPitfall:
      'Dùng `while (!cin.eof())` làm đọc lặp dòng cuối 2 lần, hoặc gọi `cin.ignore()` bừa bãi nuốt mất chữ cái đầu của tên!',
  },
  'cpp-b1-01-big-o-practical': {
    lessonId: 'cpp-b1-01-big-o-practical',
    prerequisites: [
      {
        id: 'cpp-b1-03-getline-eof-whitespace',
        reason: 'Biết kích thước dữ liệu đọc vào $N$ quyết định trực tiếp ngân sách thời gian 1 giây ($10^8$ bước).',
      },
      {
        id: 'cpp-5',
        reason: 'Phân tích số bước của 1 vòng lặp, 2 vòng lặp lồng và vòng chia đôi `x /= 2`.',
      },
    ],
    unlocks: [
      {
        id: 'cpp-10',
        reason: 'Hiểu vì sao sắp xếp $O(N^2)$ bị TLE ở $N = 10^5$ → sẵn sàng dùng `std::sort`, `set`, `map` ($O(N \log N)$) ở Bài 18.',
      },
    ],
    relatedIds: ['cpp-8'],
    spineStep: {
      stage: 'ch5',
      title: 'Ước lượng Big-O & Né TLE',
      evolution: 'So sánh cách xếp hạng bằng 2 vòng lặp $O(N^2)$ (chết ở $N = 10^5$) với `std::sort` $O(N \log N)$ chạy chưa tới 0.05s.',
    },
    carryForwardTip:
      'Trước khi code, nhìn ngay giới hạn $N$: $N \le 10^6 \Rightarrow$ nghĩ ngay $O(N)$ hoặc $O(N \log N)$; $N \ge 10^9 \Rightarrow$ công thức $O(1)$ hoặc $O(\log N)$.',
    bridgeProblemIds: ['cpp-n14'],
    arenaProblemIds: ['cpp-b1-p03', 'cpp-b1-p07', 'cpp-b1-p13', 'cpp-b1-p14'],
    commonLinkPitfall:
      'Viết code logic đúng nhưng dùng 2 vòng lặp lồng cho $N = 10^5$ ($10^{10}$ phép tính) dẫn tới TLE dù test nhỏ chạy vẫn qua.',
  },
  'cpp-10': {
    lessonId: 'cpp-10',
    prerequisites: [
      {
        id: 'cpp-b1-01-big-o-practical',
        reason: 'Chọn đúng container STL (`vector`, `set`, `map`, `sort`) đạt chuẩn $O(N \log N)$ theo giới hạn $N$.',
      },
      {
        id: 'cpp-7',
        reason: 'Nâng cấp từ mảng tĩnh 1D sang `std::vector` linh hoạt và bộ thuật toán `<algorithm>`.',
      },
    ],
    unlocks: [
      {
        id: 'cpp-b1-04-struct-basics',
        reason: 'Ghép `vector` + `std::sort` với `struct` để sắp xếp cả hồ sơ đa trường mà không bao giờ lệch tên – điểm.',
      },
      {
        id: 'cpp-11',
        reason: 'So sánh `std::map` ($O(\log N)$ có thứ tự) với `unordered_map` ($O(1)$ trung bình) ở Bài 21.',
      },
    ],
    relatedIds: ['cpp-bridge-func-ref', 'cpp-11'],
    spineStep: {
      stage: 'ch5',
      title: 'Con trỏ & Bộ tứ STL cốt lõi',
      evolution: 'Làm chủ `vector`, `std::sort`, `std::set` (lọc trùng) và `std::map` (đếm tần suất) chạy gọn ở $O(N \log N)$.',
    },
    carryForwardTip:
      'Khi tra cứu trên `map`, dùng `mp.find(k) != mp.end()` thay vì `mp[k]` nếu bạn không muốn tự động chèn thêm khóa rác có giá trị `0`!',
    bridgeProblemIds: ['cpp-n14'],
    arenaProblemIds: ['cpp-s8-02', 'cpp-s8-03', 'cpp-b1-p11'],
    commonLinkPitfall:
      'Giữ con trỏ hoặc iterator trỏ vào phần tử `vector` sau khi gọi `push_back()` (có thể gây cấp phát lại bộ nhớ và treo con trỏ!).',
  },
  'cpp-b1-04-struct-basics': {
    lessonId: 'cpp-b1-04-struct-basics',
    prerequisites: [
      {
        id: 'cpp-10',
        reason: 'Kết hợp `vector` và `std::sort` để sắp xếp danh sách bản ghi tùy biến.',
      },
      {
        id: 'cpp-8',
        reason: 'Thay thế ma trận điểm + mảng tên rời rạc bằng 1 `struct` gọn gàng cho mỗi sinh viên.',
      },
    ],
    unlocks: [
      {
        id: 'cpp-b1-05-struct-mini-project',
        reason: 'Áp dụng ngay `struct Student` và Lambda Comparator đa tiêu chí để dựng trọn vẹn Mini-Project 2 ở Bài 20.',
      },
    ],
    relatedIds: ['cpp-2', 'cpp-9'],
    spineStep: {
      stage: 'ch5',
      title: 'Struct & Lambda Comparator chuẩn',
      evolution: 'Gom `name, math, cpp, eng, sum` vào `struct Student` và viết comparator chuẩn Strict Weak Ordering (chỉ dùng `<` hoặc `>`).',
    },
    carryForwardTip:
      'Kiểm tra nhanh mọi comparator: nếu `a` và `b` y hệt nhau, hàm có trả về `false` không? Tuyệt đối không viết `<=` hay `>=`!',
    bridgeProblemIds: ['cpp-p01'],
    arenaProblemIds: ['cpp-b1-p09', 'cpp-b1-p10', 'cpp-b1-p15'],
    commonLinkPitfall:
      'Trả về `a.score >= b.score` trong `std::sort` (gây crash SIGSEGV khi nhiều phần tử bằng nhau) hoặc quên `const &` trong lambda.',
  },
  'cpp-b1-05-struct-mini-project': {
    lessonId: 'cpp-b1-05-struct-mini-project',
    prerequisites: [
      {
        id: 'cpp-b1-04-struct-basics',
        reason: 'Dùng `struct Student`, `vector<Student>` và mẫu thác nước `if (a.x != b.x) return ...` cho 3 tiêu chí.',
      },
      {
        id: 'cpp-3',
        reason: 'So sánh trực tiếp tổng nguyên `sum` thay vì trung bình `double` để không bị sai số dấu phẩy động khi hòa điểm.',
      },
    ],
    unlocks: [
      {
        id: 'cpp-11',
        reason: 'Từ bảng xếp hạng đã hoàn thiện, nâng cấp bài toán sang đếm cặp sinh viên mục tiêu trong $O(N)$ bằng Hash Table.',
      },
    ],
    relatedIds: ['cpp-3', 'cpp-b1-03-getline-eof-whitespace'],
    spineStep: {
      stage: 'ch5',
      title: 'Mini-Project 2 · Bảng xếp hạng ScholarRank',
      evolution: 'Chạy hoàn chỉnh bộ 4 sinh viên → xuất chuẩn `1 An 240`, `2 Chi 240`, `3 Binh 240`, `4 Dung 210` qua đủ 6 test chấm tự động.',
    },
    carryForwardTip:
      'Khi xếp hạng nhiều tiêu chí có chiều ngược nhau (điểm giảm `>`, tên tăng `<`), hãy ghi chú chiều ngay cạnh từng dòng `if`.',
    bridgeProblemIds: ['cpp-p01', 'cpp-p02'],
    arenaProblemIds: ['cpp-s8-01', 'cpp-b1-p10'],
    commonLinkPitfall:
      'Đảo nhầm `<` và `>` ở tiêu chí tên tăng dần, hoặc in thứ hạng bắt đầu từ `0` thay vì `i + 1`.',
  },
  'cpp-11': {
    lessonId: 'cpp-11',
    prerequisites: [
      {
        id: 'cpp-b1-05-struct-mini-project',
        reason: 'Khai thác dữ liệu điểm C++ từ bảng xếp hạng để giải bài toán đếm cặp tổng bằng $K$ trong $O(N)$.',
      },
      {
        id: 'cpp-10',
        reason: 'Đối chiếu trực tiếp hiệu năng & đánh đổi giữa `std::map` ($O(\log N)$) và `unordered_map` ($O(1)$ trung bình).',
      },
    ],
    unlocks: [
      {
        id: 'cpp-12',
        reason: 'Mở rộng từ bài toán ghép đúng **2 người** (tìm 1 điểm bù `K - cpp`) sang chọn **nhóm bất kỳ** có tổng bằng $K$ bằng Quay lui & DP.',
      },
    ],
    relatedIds: ['cpp-b1-01-big-o-practical'],
    spineStep: {
      stage: 'ch6',
      title: 'Hash Table O(N) & Custom Hash splitmix64',
      evolution: 'Đếm số cặp sinh viên có tổng điểm C++ bằng $K = 160$ trong $O(N)$ (ra 2 cặp An–Dung, Chi–Dung) và bọc giáp chống test anti-hash.',
    },
    carryForwardTip:
      'Khi đếm cặp `(i < j)` có `a[i] + a[j] == K`, LUÔN tra `cnt.find(K - x)` TRƯỚC rồi mới cộng `cnt[x]++` để tránh tự ghép với chính mình.',
    bridgeProblemIds: [],
    arenaProblemIds: ['cpp-s8b-01', 'cpp-s8b-02', 'cpp-s8b-03', 'cpp-s8b-04', 'cpp-b1-p12'],
    commonLinkPitfall:
      'Dùng `unordered_map<long long, int>` mặc định không có `CustomHash` + `reserve()` khiến gặp test hack bị sập từ $O(N)$ thành $O(N^2)$ TLE!',
  },
  'cpp-12': {
    lessonId: 'cpp-12',
    prerequisites: [
      {
        id: 'cpp-11',
        reason: 'Tổng quát hóa bài tìm cặp tổng $K$ thành bài chọn tập con / tối ưu tổng $K$ trên nhiều phần tử.',
      },
      {
        id: 'cpp-6',
        reason: 'Vận dụng tư duy đệ quy + Base Case từ Bài 10 để xây cây trạng thái Quay lui rồi tối ưu thành Memoization & Bottom-up DP.',
      },
    ],
    unlocks: [],
    relatedIds: ['cpp-b1-01-big-o-practical'],
    spineStep: {
      stage: 'ch6',
      title: 'Quay lui, Memoization & Quy hoạch động DP',
      evolution: 'Đếm số nhóm sinh viên có tổng điểm C++ bằng $K = 240$ (ra 2 nhóm 3 người) bằng Quay lui chọn/bỏ, ghi nhớ `(i, rem)` rồi đối chiếu DP 0/1 duyệt ngược.',
    },
    carryForwardTip:
      'Quay lui nhớ hoàn tác (`pop_back` / `used[i] = false`); Memoization khởi tạo `-1` (không dùng `0`); Balo 0/1 bản 1D luôn duyệt sức chứa NGƯỢC từ `W` về `w[i]`!',
    bridgeProblemIds: [],
    arenaProblemIds: ['cpp-s9a-01', 'cpp-s9a-02', 'cpp-s9a-03', 'cpp-s9b-01', 'cpp-s9b-02', 'cpp-s9b-03', 'cpp-s9-05'],
    commonLinkPitfall:
      'Duyệt xuôi trong mảng DP 1 chiều của Balo 0/1 khiến 1 sinh viên/món đồ bị chọn lặp lại nhiều lần!',
  },
};

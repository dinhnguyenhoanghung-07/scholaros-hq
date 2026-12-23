// CS101 · ScholarRank — Đồ thị liên kết chặt chẽ 22 bài C++17
// Thứ tự khớp hoàn toàn CPP_SEMESTER_REVIEW_ORDER (ch0 → ch6).
// Cạnh đầu tiên (prerequisites[0] / unlocks[0]) là bước liền kề trong mạch chính.
// Bridge N01–N20 / P01–P02 thuộc tab "Cầu nối Ôn học kỳ" riêng; Arena gồm 70 bài gốc (55 + 15 B1).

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
    label: 'Chặng 0 · Khởi động',
    skill: 'Kiểm chứng chương trình',
    output: 'Trace 80 → 170 → 240; khung CLI kiểm tra 240 / 3 = 80.00 và 240 / 0 báo lỗi.',
  },
  {
    stage: 'ch1',
    label: 'Chặng 1 · Nền tảng',
    skill: 'Dữ liệu có kiểu & chống tràn',
    output: 'Phiếu An: tổng 240, TB 80.0; chặn tràn số bằng long long khi nhân cận lớn.',
  },
  {
    stage: 'ch2',
    label: 'Chặng 2 · Điều khiển luồng',
    skill: 'Rẽ nhánh & vòng lặp',
    output: '4 phiếu hợp lệ cho tổng 930; phiếu có điểm 101 bị loại mà không lệch luồng đọc.',
  },
  {
    stage: 'ch3',
    label: 'Chặng 3 · Hàm & tham chiếu',
    skill: 'Đóng gói bằng hàm',
    output: 'valid(), total(), accumulateScore() cập nhật chuẩn (sumClass = 930, count = 4).',
  },
  {
    stage: 'ch4',
    label: 'Chặng 4 · Mảng 1D & 2D',
    skill: 'Lưu trữ theo chỉ số 0-based',
    output: 'Tổng từng bạn [240, 240, 240, 210]; tổng từng môn [310, 330, 290] (cùng = 930).',
  },
  {
    stage: 'ch5',
    label: 'Chặng 5 · Chuỗi, STL & Struct',
    skill: 'Xếp hạng hồ sơ 3 tiêu chí',
    output: '1 An 240 · 2 Chi 240 · 3 Binh 240 · 4 Dung 210 (tổng ↓, C++ ↓, tên ↑).',
  },
  {
    stage: 'ch6',
    label: 'Chặng 6 · Hash & DP',
    skill: 'Đếm tổ hợp theo điểm mục tiêu',
    output: 'K=160 → 2 cặp (An–Dung, Chi–Dung); K=240 → 2 nhóm 3 người.',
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
      { id: 'cpp-0-02-dry-run-trace', reason: 'Cần chạy chương trình để đối chiếu các giá trị dự đoán.' },
    ],
    relatedIds: ['cpp-3'],
    spineStep: {
      stage: 'ch0',
      title: 'Chạy phép tính đầu tiên',
      evolution: 'Biên dịch C++17 và in 7 / 2.0 để kiểm tra cách tính điểm trung bình.',
    },
    carryForwardTip: 'Bắt đầu bằng một kết quả có thể kiểm tra tay.',
    bridgeProblemIds: ['cpp-n01'],
    arenaProblemIds: ['cpp-s1-05'],
    commonLinkPitfall: '7 / 2 mất phần lẻ trước khi gán vào double.',
  },
  'cpp-0-02-dry-run-trace': {
    lessonId: 'cpp-0-02-dry-run-trace',
    prerequisites: [
      { id: 'cpp-0-01-setup-errors', reason: 'Cần chạy chương trình để đối chiếu các giá trị dự đoán.' },
    ],
    unlocks: [
      { id: 'cpp-0-03-cli-mini-project', reason: 'Trace hai nhánh chia hợp lệ và chia cho 0 trước khi chạy.' },
    ],
    relatedIds: ['cpp-5', 'cpp-8'],
    spineStep: {
      stage: 'ch0',
      title: 'Theo dấu tổng điểm',
      evolution: 'Ghi từng giá trị của sum khi cộng lần lượt 80, 90 và 70.',
    },
    carryForwardTip: 'Dùng kết quả chạy thật để kiểm tra bảng trace.',
    bridgeProblemIds: ['cpp-n02'],
    arenaProblemIds: ['cpp-s2-03'],
    commonLinkPitfall: 'Ghi giá trị trước phép cộng vào cột sau cập nhật.',
  },
  'cpp-0-03-cli-mini-project': {
    lessonId: 'cpp-0-03-cli-mini-project',
    prerequisites: [
      { id: 'cpp-0-02-dry-run-trace', reason: 'Trace hai nhánh chia hợp lệ và chia cho 0 trước khi chạy.' },
    ],
    unlocks: [
      { id: 'cpp-1', reason: 'Tái dùng khung đọc, xử lý và in của máy tính.' },
    ],
    relatedIds: ['cpp-4'],
    spineStep: {
      stage: 'ch0',
      title: 'Máy tính điểm CLI',
      evolution: 'Dùng khung a op b để thử 240 / 3 và 240 / 0 trước khi đọc cả phiếu.',
    },
    carryForwardTip: 'Đưa các ca đã trace vào máy tính mẫu.',
    bridgeProblemIds: ['cpp-n03'],
    arenaProblemIds: ['cpp-s1-01'],
    commonLinkPitfall: 'Kiểm tra mẫu số sau khi đã thực hiện phép chia.',
  },
  'cpp-1': {
    lessonId: 'cpp-1',
    prerequisites: [
      { id: 'cpp-0-03-cli-mini-project', reason: 'Tái dùng khung đọc, xử lý và in của máy tính.' },
    ],
    unlocks: [
      { id: 'cpp-2', reason: 'Mỗi biến phải khớp một trường trong thứ tự nhập.' },
      { id: 'cpp-b1-03-getline-eof-whitespace', reason: 'Biết cin >> dừng ở đâu trước khi chuyển sang getline.' },
    ],
    relatedIds: ['cpp-b1-03-getline-eof-whitespace'],
    spineStep: {
      stage: 'ch1',
      title: 'Nhập một phiếu điểm',
      evolution: 'Thay biểu thức thử bằng ba điểm Toán, C++ và Anh, rồi in lại đúng thứ tự.',
    },
    carryForwardTip: 'Giữ khung CLI và thay dữ liệu đầu vào.',
    bridgeProblemIds: ['cpp-n01'],
    arenaProblemIds: ['cpp-s1-05'],
    commonLinkPitfall: 'Giữ ký tự op làm lệch thứ tự đọc ba số.',
  },
  'cpp-2': {
    lessonId: 'cpp-2',
    prerequisites: [
      { id: 'cpp-1', reason: 'Mỗi biến phải khớp một trường trong thứ tự nhập.' },
    ],
    unlocks: [
      { id: 'cpp-b1-02-overflow-long-long', reason: 'Phân biệt miền của một điểm với miền của tổng cả lớp.' },
    ],
    relatedIds: ['cpp-b1-04-struct-basics'],
    spineStep: {
      stage: 'ch1',
      title: 'Đặt tên cho dữ liệu',
      evolution: 'Khai báo int math, cpp, english và hằng số môn bằng 3.',
    },
    carryForwardTip: 'Đặt tên cho từng ô vừa đọc từ cin.',
    bridgeProblemIds: ['cpp-n04'],
    arenaProblemIds: ['cpp-s1-03'],
    commonLinkPitfall: 'Lưu điểm bằng char khiến cin chỉ lấy một ký tự.',
  },
  'cpp-b1-02-overflow-long-long': {
    lessonId: 'cpp-b1-02-overflow-long-long',
    prerequisites: [
      { id: 'cpp-2', reason: 'Phân biệt miền của một điểm với miền của tổng cả lớp.' },
    ],
    unlocks: [
      { id: 'cpp-3', reason: 'Kiểu của toán hạng quyết định kết quả trung gian.' },
    ],
    relatedIds: ['cpp-11'],
    spineStep: {
      stage: 'ch1',
      title: 'Kiểm tra miền giá trị',
      evolution: 'Giữ tổng cá nhân trong int (0–300) và thử cận tổng cho 10 triệu phiếu bằng 1LL * n * 300.',
    },
    carryForwardTip: 'Dùng kiểu đã học để tính cận trước khi nhân.',
    bridgeProblemIds: ['cpp-n02'],
    arenaProblemIds: ['cpp-b1-p01', 'cpp-b1-p02'],
    commonLinkPitfall: 'Gán n * 300 vào long long sau khi phép nhân int đã tràn.',
  },
  'cpp-3': {
    lessonId: 'cpp-3',
    prerequisites: [
      { id: 'cpp-b1-02-overflow-long-long', reason: 'Kiểu của toán hạng quyết định kết quả trung gian.' },
    ],
    unlocks: [
      { id: 'cpp-4', reason: 'Kết hợp các biểu thức so sánh thành điều kiện nhận phiếu.' },
      { id: 'cpp-6', reason: 'Đóng gói công thức tổng nguyên, tách khỏi thao tác in.' },
      { id: 'cpp-b1-05-struct-mini-project', reason: 'So sánh tổng nguyên để xử lý hòa điểm chính xác.' },
    ],
    relatedIds: ['cpp-0-01-setup-errors', 'cpp-b1-05-struct-mini-project'],
    spineStep: {
      stage: 'ch1',
      title: 'Tính tổng và trung bình',
      evolution: 'Tính sum = math + cpp + english và hiển thị sum / 3.0, giữ sum để so hạng.',
    },
    carryForwardTip: 'Mở rộng kiểu trước phép chia như trước phép nhân.',
    bridgeProblemIds: ['cpp-n12'],
    arenaProblemIds: ['cpp-s1-05'],
    commonLinkPitfall: 'Dùng trung bình đã làm tròn làm khóa xếp hạng.',
  },
  'cpp-4': {
    lessonId: 'cpp-4',
    prerequisites: [
      { id: 'cpp-3', reason: 'Kết hợp các biểu thức so sánh thành điều kiện nhận phiếu.' },
    ],
    unlocks: [
      { id: 'cpp-5', reason: 'Nhánh kiểm tra quyết định phiếu nào được cộng vào thống kê.' },
    ],
    relatedIds: ['cpp-0-03-cli-mini-project'],
    spineStep: {
      stage: 'ch2',
      title: 'Kiểm tra phiếu hợp lệ',
      evolution: 'Chỉ tính tổng khi cả ba điểm đều thuộc [0, 100], nếu sai thì báo lỗi.',
    },
    carryForwardTip: 'Đặt điều kiện hợp lệ trước công thức tính tổng.',
    bridgeProblemIds: ['cpp-n01'],
    arenaProblemIds: ['cpp-s1-01', 'cpp-s1-03'],
    commonLinkPitfall: 'Viết 0 <= x <= 100 theo ký hiệu toán học.',
  },
  'cpp-5': {
    lessonId: 'cpp-5',
    prerequisites: [
      { id: 'cpp-4', reason: 'Nhánh kiểm tra quyết định phiếu nào được cộng vào thống kê.' },
    ],
    unlocks: [
      { id: 'cpp-6', reason: 'Thân vòng lặp cho biết phần nào cần tách thành hàm.' },
      { id: 'cpp-bridge-loop-array', reason: 'Phân biệt số lượt đọc với số phiếu đã nhận.' },
      { id: 'cpp-8', reason: 'Dùng hai vòng lặp với hai cận khác nhau.' },
      { id: 'cpp-b1-01-big-o-practical', reason: 'Phân tích số lượt chạy của hai vòng lặp lồng nhau.' },
    ],
    relatedIds: ['cpp-0-02-dry-run-trace', 'cpp-bridge-loop-array'],
    spineStep: {
      stage: 'ch2',
      title: 'Xử lý cả lớp',
      evolution: 'Lặp qua n phiếu, cộng tổng và đếm riêng số phiếu hợp lệ.',
    },
    carryForwardTip: 'Đặt khối kiểm tra một phiếu vào vòng for.',
    bridgeProblemIds: ['cpp-n01', 'cpp-n02', 'cpp-n03', 'cpp-n04', 'cpp-n05', 'cpp-n08'],
    arenaProblemIds: ['cpp-b1-p08', 'cpp-s2-01'],
    commonLinkPitfall: 'Dùng continue trước khi đọc đủ ba điểm làm lệch phiếu kế tiếp.',
  },
  'cpp-6': {
    lessonId: 'cpp-6',
    prerequisites: [
      { id: 'cpp-5', reason: 'Thân vòng lặp cho biết phần nào cần tách thành hàm.' },
      { id: 'cpp-3', reason: 'Đóng gói công thức tổng nguyên, tách khỏi thao tác in.' },
    ],
    unlocks: [
      { id: 'cpp-bridge-func-ref', reason: 'Cần phân biệt biến cục bộ với biến của hàm gọi.' },
      { id: 'cpp-7', reason: 'Dùng lại total để điền từng ô.' },
      { id: 'cpp-12', reason: 'Cần điều kiện dừng và lời gọi đệ quy cho hai nhánh chọn hoặc bỏ.' },
    ],
    relatedIds: ['cpp-12'],
    spineStep: {
      stage: 'ch3',
      title: 'Tách hàm tính điểm',
      evolution: 'Tách valid(x) và total(math, cpp, english) để dùng lại cho từng dòng.',
    },
    carryForwardTip: 'Đưa phần lặp lại trong for vào hàm có giá trị trả về.',
    bridgeProblemIds: ['cpp-n06', 'cpp-n08'],
    arenaProblemIds: ['cpp-s2-01', 'cpp-s2-04'],
    commonLinkPitfall: 'Cộng vào biến toàn cục và cộng thêm giá trị trả về lần nữa.',
  },
  'cpp-bridge-func-ref': {
    lessonId: 'cpp-bridge-func-ref',
    prerequisites: [
      { id: 'cpp-6', reason: 'Cần phân biệt biến cục bộ với biến của hàm gọi.' },
    ],
    unlocks: [
      { id: 'cpp-bridge-loop-array', reason: 'Phải biết lúc nào hàm thay đổi count của bên gọi.' },
    ],
    relatedIds: ['cpp-10'],
    spineStep: {
      stage: 'ch3',
      title: 'Cập nhật bộ đếm thật',
      evolution: 'Viết accumulateScore(int s, long long& sumClass, int& count) cho phiếu hợp lệ.',
    },
    carryForwardTip: 'Giữ điểm đầu vào theo giá trị và tham chiếu hai biến cần đổi.',
    bridgeProblemIds: ['cpp-n07'],
    arenaProblemIds: ['cpp-s2-04'],
    commonLinkPitfall: 'Truyền count theo giá trị nên hàm gọi vẫn thấy 0.',
  },
  'cpp-bridge-loop-array': {
    lessonId: 'cpp-bridge-loop-array',
    prerequisites: [
      { id: 'cpp-bridge-func-ref', reason: 'Phải biết lúc nào hàm thay đổi count của bên gọi.' },
      { id: 'cpp-5', reason: 'Phân biệt số lượt đọc với số phiếu đã nhận.' },
    ],
    unlocks: [
      { id: 'cpp-7', reason: 'Miền chỉ số hợp lệ quyết định giới hạn khi duyệt.' },
    ],
    relatedIds: ['cpp-5'],
    spineStep: {
      stage: 'ch4',
      title: 'Đánh số dòng hợp lệ',
      evolution: 'Trace vị trí ghi trước khi tăng count, thử phiếu đầu, phiếu bị loại và phiếu cuối.',
    },
    carryForwardTip: 'Dùng count trước khi tăng làm chỉ số ghi kế tiếp.',
    bridgeProblemIds: ['cpp-n10', 'cpp-n13'],
    arenaProblemIds: ['cpp-s3-01'],
    commonLinkPitfall: 'Tăng count qua tham chiếu trước khi ghi khiến ô 0 bị bỏ qua.',
  },
  'cpp-7': {
    lessonId: 'cpp-7',
    prerequisites: [
      { id: 'cpp-bridge-loop-array', reason: 'Miền chỉ số hợp lệ quyết định giới hạn khi duyệt.' },
      { id: 'cpp-6', reason: 'Dùng lại total để điền từng ô.' },
    ],
    unlocks: [
      { id: 'cpp-8', reason: 'Chỉ số i của mảng tổng trở thành chỉ số hàng.' },
      { id: 'cpp-10', reason: 'Chỉ số mảng cho phép sắp thứ tự mà vẫn giữ dữ liệu gốc.' },
    ],
    relatedIds: ['cpp-b1-05-struct-mini-project'],
    spineStep: {
      stage: 'ch4',
      title: 'Lưu tổng từng người',
      evolution: 'Ghi tổng vào scores[0..count-1] trong sức chứa và tìm vị trí cao nhất đầu tiên nếu có.',
    },
    carryForwardTip: 'Thay từng ô trên bảng trace bằng một phần tử mảng.',
    bridgeProblemIds: ['cpp-n09', 'cpp-n10', 'cpp-n11', 'cpp-n12', 'cpp-n13', 'cpp-n14', 'cpp-p01'],
    arenaProblemIds: ['cpp-s3-01', 'cpp-s3-03'],
    commonLinkPitfall: 'Đọc scores[0] khi mọi phiếu đều bị loại.',
  },
  'cpp-8': {
    lessonId: 'cpp-8',
    prerequisites: [
      { id: 'cpp-7', reason: 'Chỉ số i của mảng tổng trở thành chỉ số hàng.' },
      { id: 'cpp-5', reason: 'Dùng hai vòng lặp với hai cận khác nhau.' },
    ],
    unlocks: [
      { id: 'cpp-9', reason: 'Tên và điểm cần trỏ tới cùng một hàng.' },
      { id: 'cpp-b1-04-struct-basics', reason: 'Mỗi hàng ba môn tương ứng một bản ghi.' },
    ],
    relatedIds: ['cpp-0-02-dry-run-trace'],
    spineStep: {
      stage: 'ch4',
      title: 'Giữ điểm từng môn',
      evolution: 'Lưu bảng count × 3 và kiểm tra tổng từng hàng bằng scores[i], tổng cột bằng thống kê từng môn.',
    },
    carryForwardTip: 'Mở rộng một ô tổng thành một hàng ba điểm.',
    bridgeProblemIds: ['cpp-n15', 'cpp-n16', 'cpp-n17', 'cpp-n18', 'cpp-n19'],
    arenaProblemIds: ['cpp-s4-01', 'cpp-s4-02'],
    commonLinkPitfall: 'Không đặt lại tổng hàng khi chuyển sang sinh viên tiếp theo.',
  },
  'cpp-9': {
    lessonId: 'cpp-9',
    prerequisites: [
      { id: 'cpp-8', reason: 'Tên và điểm cần trỏ tới cùng một hàng.' },
    ],
    unlocks: [
      { id: 'cpp-b1-03-getline-eof-whitespace', reason: 'Cần hiểu chuỗi một từ khác cả dòng có khoảng trắng.' },
    ],
    relatedIds: ['cpp-b1-04-struct-basics'],
    spineStep: {
      stage: 'ch5',
      title: 'Gắn tên vào bảng điểm',
      evolution: 'Thêm name[i] một từ cho mỗi hàng và giữ nguyên thứ tự nhập.',
    },
    carryForwardTip: 'Dùng cùng chỉ số i cho tên và hàng điểm.',
    bridgeProblemIds: ['cpp-n20', 'cpp-p02'],
    arenaProblemIds: ['cpp-s4-03', 'cpp-s7-03'],
    commonLinkPitfall: 'Dùng độ dài tên thay cho số hàng khi duyệt lớp.',
  },
  'cpp-b1-03-getline-eof-whitespace': {
    lessonId: 'cpp-b1-03-getline-eof-whitespace',
    prerequisites: [
      { id: 'cpp-9', reason: 'Cần hiểu chuỗi một từ khác cả dòng có khoảng trắng.' },
      { id: 'cpp-1', reason: 'Biết cin >> dừng ở đâu trước khi chuyển sang getline.' },
    ],
    unlocks: [
      { id: 'cpp-b1-01-big-o-practical', reason: 'Số hồ sơ đọc đủ quyết định kích thước đầu vào.' },
    ],
    relatedIds: ['cpp-1'],
    spineStep: {
      stage: 'ch5',
      title: 'Đọc tên có khoảng trắng',
      evolution: 'Thử chế độ nhập mở rộng với họ tên trên dòng riêng sau n và dừng nếu thiếu điểm ở EOF.',
    },
    carryForwardTip: 'Đổi từ đọc một từ sang đọc trọn dòng tên.',
    bridgeProblemIds: ['cpp-n20', 'cpp-p02'],
    arenaProblemIds: ['cpp-b1-p05', 'cpp-b1-p04'],
    commonLinkPitfall: 'Gọi ignore vô điều kiện khiến mất tên khi không còn ký tự xuống dòng dư.',
  },
  'cpp-b1-01-big-o-practical': {
    lessonId: 'cpp-b1-01-big-o-practical',
    prerequisites: [
      { id: 'cpp-b1-03-getline-eof-whitespace', reason: 'Số hồ sơ đọc đủ quyết định kích thước đầu vào.' },
      { id: 'cpp-5', reason: 'Phân tích số lượt chạy của hai vòng lặp lồng nhau.' },
    ],
    unlocks: [
      { id: 'cpp-10', reason: 'Chọn cách sắp xếp phù hợp với số lần so sánh cho phép.' },
    ],
    relatedIds: ['cpp-8'],
    spineStep: {
      stage: 'ch5',
      title: 'Ước lượng chi phí xếp hạng',
      evolution: 'So sánh đếm số người đứng trước từng bạn bằng hai vòng lặp với sắp xếp một lần khi n = 100000.',
    },
    carryForwardTip: 'Từ số dòng đọc được, ước lượng số lần so sánh.',
    bridgeProblemIds: ['cpp-n14', 'cpp-n15'],
    arenaProblemIds: ['cpp-b1-p13', 'cpp-b1-p07'],
    commonLinkPitfall: 'Nhầm duyệt n × 3 ô với so sánh n × n cặp.',
  },
  'cpp-10': {
    lessonId: 'cpp-10',
    prerequisites: [
      { id: 'cpp-b1-01-big-o-practical', reason: 'Chọn cách sắp xếp phù hợp với số lần so sánh cho phép.' },
      { id: 'cpp-7', reason: 'Chỉ số mảng cho phép sắp thứ tự mà vẫn giữ dữ liệu gốc.' },
    ],
    unlocks: [
      { id: 'cpp-b1-04-struct-basics', reason: 'Cần biết cách duyệt vector và truyền comparator cho sort.' },
      { id: 'cpp-11', reason: 'Đối chiếu thao tác tra cứu trên map và unordered_map.' },
    ],
    relatedIds: ['cpp-bridge-func-ref', 'cpp-11'],
    spineStep: {
      stage: 'ch5',
      title: 'Sắp thứ tự bằng STL',
      evolution: 'Tạo vector chỉ số và sort theo tổng giảm dần để tên và điểm gốc vẫn đi cùng nhau.',
    },
    carryForwardTip: 'Thay hai vòng lặp xếp hạng bằng sort trên chỉ số.',
    bridgeProblemIds: ['cpp-n10', 'cpp-n14'],
    arenaProblemIds: ['cpp-s8-03', 'cpp-b1-p11'],
    commonLinkPitfall: 'Giữ con trỏ tới phần tử vector sau khi push_back gây cấp phát lại.',
  },
  'cpp-b1-04-struct-basics': {
    lessonId: 'cpp-b1-04-struct-basics',
    prerequisites: [
      { id: 'cpp-10', reason: 'Cần biết cách duyệt vector và truyền comparator cho sort.' },
      { id: 'cpp-8', reason: 'Mỗi hàng ba môn tương ứng một bản ghi.' },
    ],
    unlocks: [
      { id: 'cpp-b1-05-struct-mini-project', reason: 'Comparator cần truy cập các trường của cùng một Student.' },
    ],
    relatedIds: ['cpp-2', 'cpp-9'],
    spineStep: {
      stage: 'ch5',
      title: 'Gom hồ sơ Student',
      evolution: 'Gộp name, math, cpp, english vào Student và dùng vector<Student> thay các mảng song song.',
    },
    carryForwardTip: 'Đổi phần tử của vector từ chỉ số sang cả hồ sơ.',
    bridgeProblemIds: ['cpp-n07', 'cpp-n14'],
    arenaProblemIds: ['cpp-b1-p09', 'cpp-s8-01'],
    commonLinkPitfall: 'Chỉ đổi chỗ điểm mà để tên ở vị trí cũ.',
  },
  'cpp-b1-05-struct-mini-project': {
    lessonId: 'cpp-b1-05-struct-mini-project',
    prerequisites: [
      { id: 'cpp-b1-04-struct-basics', reason: 'Comparator cần truy cập các trường của cùng một Student.' },
      { id: 'cpp-3', reason: 'So sánh tổng nguyên để xử lý hòa điểm chính xác.' },
    ],
    unlocks: [
      { id: 'cpp-11', reason: 'Mỗi hồ sơ đã xếp hạng đóng góp đúng một điểm C++.' },
    ],
    relatedIds: ['cpp-3', 'cpp-b1-03-getline-eof-whitespace'],
    spineStep: {
      stage: 'ch5',
      title: 'Xuất bảng xếp hạng',
      evolution: 'Theo đề B1.5, đọc tên một từ, xếp tổng giảm, C++ giảm, tên tăng rồi in rank name sum từ hạng 1.',
    },
    carryForwardTip: 'Thêm hai khóa phụ vào comparator của Student.',
    bridgeProblemIds: ['cpp-n14', 'cpp-n17', 'cpp-p01'],
    arenaProblemIds: ['cpp-s8-01', 'cpp-b1-p10'],
    commonLinkPitfall: 'Dùng >= khi so tổng khiến hai hồ sơ bằng nhau vẫn đứng trước nhau.',
  },
  'cpp-11': {
    lessonId: 'cpp-11',
    prerequisites: [
      { id: 'cpp-b1-05-struct-mini-project', reason: 'Mỗi hồ sơ đã xếp hạng đóng góp đúng một điểm C++.' },
      { id: 'cpp-10', reason: 'Đối chiếu thao tác tra cứu trên map và unordered_map.' },
    ],
    unlocks: [
      { id: 'cpp-12', reason: 'Mục tiêu K − cpp trở thành phần tổng còn thiếu của nhóm.' },
    ],
    relatedIds: ['cpp-b1-01-big-o-practical'],
    spineStep: {
      stage: 'ch6',
      title: 'Ghép cặp học tập',
      evolution: 'Từ bảng hạng, đếm cặp sinh viên có tổng hai điểm C++ bằng K bằng bảng tần suất các điểm đã gặp.',
    },
    carryForwardTip: 'Giữ bảng hạng và tra điểm bù K − cpp của từng người.',
    bridgeProblemIds: ['cpp-n10', 'cpp-n11'],
    arenaProblemIds: ['cpp-s8b-01', 'cpp-b1-p12'],
    commonLinkPitfall: 'Tăng tần suất trước khi tra nên một người tự ghép cặp khi K = 2 * cpp.',
  },
  'cpp-12': {
    lessonId: 'cpp-12',
    prerequisites: [
      { id: 'cpp-11', reason: 'Mục tiêu K − cpp trở thành phần tổng còn thiếu của nhóm.' },
      { id: 'cpp-6', reason: 'Cần điều kiện dừng và lời gọi đệ quy cho hai nhánh chọn hoặc bỏ.' },
    ],
    unlocks: [],
    relatedIds: ['cpp-b1-01-big-o-practical'],
    spineStep: {
      stage: 'ch6',
      title: 'Chọn nhóm học tập',
      evolution: 'Với n ≤ 20 và K > 0, đếm nhóm bất kỳ có tổng điểm C++ bằng K bằng chọn/bỏ, ghi nhớ (i, còn thiếu) rồi đối chiếu DP 0/1.',
    },
    carryForwardTip: 'Mở rộng từ tìm một điểm bù sang tìm nhiều người bù đủ K.',
    bridgeProblemIds: ['cpp-n06', 'cpp-p01'],
    arenaProblemIds: ['cpp-s9a-01', 'cpp-s9-05'],
    commonLinkPitfall: 'Duyệt tổng tăng trong DP một chiều có thể dùng lại cùng sinh viên.',
  },
};

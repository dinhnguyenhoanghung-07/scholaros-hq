import type {
  CurriculumExercise,
  CurriculumLesson,
} from './curriculumData';

function mkCppMcq(
  id: string,
  difficulty: 'easy' | 'medium' | 'hard',
  partLabel: string,
  title: string,
  prompt: string,
  options: [string, string, string, string],
  correctIndex: number,
  optionExplanations: [string, string, string, string],
  hint: string,
  takeaway: string
): CurriculumExercise {
  return {
    id,
    difficulty,
    title,
    prompt,
    hint,
    solutionMarkdown: `**Giải thích đáp án chuẩn:** ${optionExplanations[correctIndex]}`,
    mcqExercise: {
      partLabel,
      options,
      correctIndex,
      optionExplanations,
      takeaway,
    },
  };
}

/**
 * 35 câu Quiz trắc nghiệm bẫy thực chiến (WA / TLE / RE / MLE) gắn vào 10 bài C++ cốt lõi (cpp-1 .. cpp-10).
 * Hiển thị song song ngay trong Khối 6A cùng Khối 6B (Bài tập Code g++ -O2).
 */
export const CPP_LESSON_QUIZ_SUPPLEMENTS: Record<string, CurriculumExercise[]> = {
  'cpp-1': [
    mkCppMcq(
      'cpp-1-q1',
      'easy',
      'Quiz · Fast I/O',
      'Bẫy endl gây TLE với dữ liệu lớn',
      'Vì sao dùng `cout << x << endl;` trong vòng lặp 200.000 lần thường bị TLE dù thuật toán là $O(N)$?',
      [
        '`endl` tự động ép kiểu dữ liệu sang `long long` gây chậm',
        '`endl` không tương thích với lệnh tắt `cin.tie(nullptr)`',
        '`endl` vừa xuống dòng vừa gọi `flush()` xả bộ đệm',
        '`endl` ngốn gấp mười lần bộ nhớ RAM so với ký tự `\\n`',
      ],
      2,
      [
        'Sai: `endl` là manipulator xả buffer, không đổi kiểu dữ liệu.',
        'Sai: Vẫn chạy được nhưng làm mất lợi ích của Fast I/O.',
        'Đúng: Mỗi lần xả buffer tốn lời gọi hệ thống (syscall), lặp $2\\cdot 10^5$ lần sẽ vượt giới hạn 1 giây.',
        'Sai: Vấn đề nằm ở chi phí I/O (thời gian), không phải RAM.',
      ],
      'Nhớ sự khác nhau giữa ký tự xuống dòng thuần `\'\\n\'` và hàm xả buffer.',
      'Trong C++ thi đấu/chấm máy, luôn dùng `"\\n"` thay vì `endl` trừ bài toán tương tác (interactive).'
    ),
    mkCppMcq(
      'cpp-1-q2',
      'easy',
      'Quiz · Định dạng',
      'In chính xác 2 chữ số thập phân',
      'Muốn in biến `double ans = 3.5;` thành đúng `3.50` trên chuẩn `cout`, cặp manipulator nào là đúng nhất?',
      [
        '`cout << fixed << setprecision(2) << ans;`',
        '`cout << setprecision(2) << ans << "\\n";`',
        '`cout << round(ans * 100.0) / 100.0;`',
        '`cout << setw(2) << setfill(\'0\') << ans;`',
      ],
      0,
      [
        'Đúng: `fixed` cố định số chữ số sau dấu phẩy, kết hợp `setprecision(2)` sẽ in đủ `3.50`.',
        'Sai: Thiếu `fixed` thì `setprecision(2)` chỉ lấy 2 chữ số có nghĩa (ra `3.5`).',
        'Sai: `round(3.5 * 100) / 100` vẫn là `3.5`, khi in sẽ mất số `0` cuối.',
        'Sai: `setw/setfill` căn lề độ rộng chuỗi, không làm tròn thập phân.',
      ],
      'Phân biệt chữ số có nghĩa với chữ số sau dấu phẩy thập phân.',
      'Luôn viết đi đôi `cout << fixed << setprecision(k) << val;`.'
    ),
    mkCppMcq(
      'cpp-1-q3',
      'medium',
      'Quiz · Luồng nhập',
      'Trộn scanf/printf khi bật sync_with_stdio(false)',
      'Điều gì xảy ra nếu bật `ios::sync_with_stdio(false);` nhưng lại dùng lẫn cả `scanf()` và `cin`?',
      [
        'Trình biên dịch báo lỗi cú pháp CE ngay khi gặp cả hai hàm',
        'Tốc độ nhập xuất nhanh gấp đôi nhờ dùng song song 2 bộ đệm',
        'Chỉ bị ảnh hưởng trên Linux, còn hệ Windows vẫn đồng bộ',
        'Hai luồng đệm tách rời khiến thứ tự đọc/in đảo lộn sai WA',
      ],
      3,
      [
        'Sai: Code vẫn biên dịch bình thường nhưng chạy sai logic I/O.',
        'Sai: Dẫn tới bug khó dò trên mọi hệ điều hành.',
        'Sai: Hành vi phụ thuộc vào chuẩn thư viện C++ trên mọi nền tảng.',
        'Đúng: `sync_with_stdio(false)` ngắt đồng bộ giữa `stdio` của C và `iostream` của C++, trộn 2 bộ này sẽ đọc sai thứ tự.',
      ],
      'Đã tắt đồng bộ với C stdio thì có nên gọi `scanf`/`printf` nữa không?',
      'Khi đã dùng Fast I/O (`sync_with_stdio(false)`), tuyệt đối chỉ dùng `cin/cout`.'
    ),
  ],
  'cpp-2': [
    mkCppMcq(
      'cpp-2-q1',
      'medium',
      'Quiz · Tràn số 64-bit',
      'Bẫy nhân int * int trước khi gán long long',
      'Với `int a = 100000, b = 100000;`, câu lệnh `long long s = a * b;` cho kết quả gì trong C++ 64-bit?',
      [
        '`10000000000` (vì biến đích `s` đã khai báo `long long`)',
        'Tràn 32-bit ở phép `a * b` trước khi gán `long long`',
        'Lỗi runtime RE do tràn ngăn xếp Stack lúc gán biến',
        'Luôn trả về `0` cố định trên mọi trình biên dịch C++',
      ],
      1,
      [
        'Sai: Phép `a * b` thực hiện với hai toán hạng `int` nên kết quả tạm bị tràn `int` (`> 2e9`) TRƯỚC khi ép sang `long long`.',
        'Đúng: Phải ép ít nhất 1 vế sang 64-bit ngay lúc nhân: `1LL * a * b` hoặc `static_cast<long long>(a) * b`.',
        'Sai: Không phải lỗi RE mà là lỗi WA ngầm do tràn số có dấu.',
        'Sai: Kết quả phụ thuộc tràn 32-bit, không cố định bằng 0.',
      ],
      'Thứ tự thực hiện của vế phải (`a * b`) diễn ra trước hay sau khi gán vào `s`?',
      'Luôn viết `1LL * a * b` khi tích hai `int` có thể vượt `2 * 10^9`.'
    ),
    mkCppMcq(
      'cpp-2-q2',
      'easy',
      'Quiz · Chia nguyên',
      'Tính trung bình cộng không mất phần thập phân',
      'Cho `int sum = 7, cnt = 2;`. Biểu thức nào sau đây trả về đúng `3.5`?',
      [
        '`double avg = static_cast<double>(sum) / cnt;`',
        '`double avg = static_cast<double>(sum / cnt);`',
        '`double avg = (double)(sum / cnt) + 0.0;`',
        '`int avg = static_cast<double>(sum) / 2.0;`',
      ],
      0,
      [
        'Đúng: Ép `sum` thành `double` trước khi chia khiến toàn phép chia thực hiện trên số thực -> `3.5`.',
        'Sai: `(sum / cnt)` nằm trong ngoặc nên chia nguyên thành `3` rồi mới ép thành `3.0`.',
        'Sai: vẫn thực hiện phép chia nguyên `7 / 2 = 3` trong ngoặc trước.',
        'Sai: Biến đích `int avg` tự cắt bỏ `.5` còn `3`.',
      ],
      'Ép kiểu phải xảy ra trên toán hạng TRƯỚC khi thực hiện dấu `/`.',
      'Muốn chia thực, ép 1 trong 2 số sang `double` (hoặc nhân `1.0 * sum / cnt`).'
    ),
    mkCppMcq(
      'cpp-2-q3',
      'easy',
      'Quiz · Mã ASCII',
      'Chuyển chữ thường sang chữ hoa an toàn',
      'Biết chữ `' + "'a'" + '` có mã ASCII `97` và `' + "'A'" + '` là `65`. Nếu `char c = \'g\';`, biểu thức nào đổi `c` thành `' + "'G'" + '`?',
      [
        '`static_cast<char>(c + 32)`',
        '`static_cast<char>(c - \'A\' + \'a\')`',
        '`static_cast<char>(c - \'a\' + \'A\')`',
        '`static_cast<char>(c + \'a\' - \'A\')`',
      ],
      2,
      [
        'Sai: `+ 32` biến chữ HOA thành chữ thường, còn từ thường `' + "'g'" + '` sẽ nhảy ra ngoài bảng chữ cái.',
        'Sai: Trừ `' + "'A'" + '` rồi cộng `' + "'a'" + '` đi sai chiều chuyển đổi.',
        'Đúng: `c - \'a\'` lấy vị trí (0..25), cộng `' + "'A'" + '` để sang chữ hoa tương ứng (`G`).',
        'Sai: Cộng thêm 32 sẽ ra mã ASCII 135 ngoài ký tự Latin.',
      ],
      'Tính độ lệch khoảng cách từ `' + "'a'" + '` tới `' + "'A'" + '`.',
      'Đổi thường -> HOA: `c - \'a\' + \'A\'` (hoặc `toupper(static_cast<unsigned char>(c))`).'
    ),
  ],
  'cpp-3': [
    mkCppMcq(
      'cpp-3-q1',
      'medium',
      'Quiz · Short-circuit',
      'Tránh lỗi RE chia 0 và tràn biên mảng',
      'Cho `vector<int> a(n);` và chỉ số `i`. Điều kiện nào viết AN TOÀN để không bao giờ bị RE truy cập ngoài biên?',
      [
        '`if (a[i] > 0 && i >= 0 && i < n)`',
        '`if (i < n || (i >= 0 && a[i] > 0))`',
        '`if (a[i] != 0 & i >= 0 & i < n)`',
        '`if (i >= 0 && i < n && a[i] > 0)`',
      ],
      3,
      [
        'Sai: Đọc `a[i]` trước khi kiểm tra `i < n`, nếu `i >= n` sẽ truy cập ngoài biên gây RE!',
        'Sai: Dùng `||` nếu `i < n` sai (tức `i >= n`) thì vế phải `a[i]` vẫn chạy và gây RE!',
        'Sai: Dùng bitwise `&` đơn không có short-circuit, cả hai vế luôn bị thực thi.',
        'Đúng: Phép `&&` đánh giá từ trái sang phải và dừng ngay (short-circuit) nếu `i < 0` hoặc `i >= n`.',
      ],
      'Quy tắc đoản mạch (short-circuit) của `&&` và thứ tự kiểm tra biên.',
      'Luôn đặt kiểm tra chỉ số `i >= 0 && i < n` ở BÊN TRÁI điều kiện đọc `a[i]`.'
    ),
    mkCppMcq(
      'cpp-3-q2',
      'medium',
      'Quiz · Ưu tiên toán tử',
      'Bẫy toán tử bitwise thấp hơn ==',
      'Đoạn lệnh `int mask = 5; if (mask & 1 == 1)` trong C++ thực chất tương đương với biểu thức nào?',
      [
        '`mask & (1 == 1)` (bẫy gộp `==` trước `&`)',
        '`(mask & 1) == 1` (gộp `&` trước `==`)',
        'Lỗi biên dịch vì không trộn bit với `==`',
        '`(mask == 1) & 1` (ép so sánh sang trái)',
      ],
      0,
      [
        'Đúng: C++ gộp `1 == 1` trước. Với `if (mask & 2 == 2)`, máy tính thành `mask & (2 == 2)` = `mask & 1`, sai hoàn toàn!',
        'Sai: Toán tử so sánh `==` có độ ưu tiên CAO HƠN toán tử bitwise `&`!',
        'Sai: Biên dịch vẫn qua nhưng chạy sai WA âm thầm.',
        'Sai: Kết hợp từ vế so sánh `1 == 1` bên phải.',
      ],
      'Nhớ thứ tự ưu tiên giữa toán tử quan hệ (`==`, `!=`) và bitwise (`&`, `|`, `^`).',
      'Bất cứ khi nào kết hợp bitwise với `==`/`!=`, LUÔN bọc ngoặc: `((mask & (1 << i)) != 0)`.'
    ),
    mkCppMcq(
      'cpp-3-q3',
      'easy',
      'Quiz · Chia dư số âm',
      'Phép % với số âm trong C++',
      'Trong C++17, kết quả của `(-7) % 3` là bao nhiêu và cách chuẩn hóa về dương `[0, 2]`?',
      [
        'Kết quả `2`; C++ chuẩn hóa sẵn vào `[0, MOD-1]`',
        'Kết quả `1`; toán tử `%` luôn lấy giá trị tuyệt đối',
        '`-1`; chuẩn hóa dương bằng `((x % MOD) + MOD) % MOD`',
        'Lỗi runtime RE vì `%` không áp dụng cho số âm',
      ],
      2,
      [
        'Sai: Python trả về `2`, còn C++ giữ dấu của số bị chia nên `(-7) % 3 == -1`.',
        'Sai: Phép `%` trong C++ lấy phần dư cùng dấu với số bị chia.',
        'Đúng: Cộng thêm `MOD` rồi `% MOD` lần nữa đảm bảo kết quả luôn thuộc `[0, MOD - 1]`.',
        'Sai: Hợp lệ hoàn toàn, chỉ là dễ gây WA nếu làm chỉ số mảng `cnt[-1]`.',
      ],
      'Điểm khác biệt kinh điển giữa C++ và Python khi lấy modulo số âm.',
      'Công thức vàng cho phép trừ đồng dư: `((a - b) % MOD + MOD) % MOD`.'
    ),
  ],
  'cpp-4': [
    mkCppMcq(
      'cpp-4-q1',
      'easy',
      'Quiz · switch-case',
      'Lỗi Fall-through quên lệnh break',
      'Khi `x = 1`, đoạn `switch(x) { case 1: cout << "A"; case 2: cout << "B"; default: cout << "C"; }` in ra gì?',
      [
        'Chỉ in `A` vì tự ngắt sau nhánh đầu tiên',
        'In `AC` vì nhảy cóc qua `case 2` xuống `default`',
        'Lỗi biên dịch vì mọi `case` bắt buộc có `break;`',
        '`ABC` do thiếu `break;` nên trôi qua các nhánh dưới',
      ],
      3,
      [
        'Sai: Không có `break;` nên sau khi in `A` máy không thoát khỏi `switch`.',
        'Sai: Nó đi qua cả `case 2` trước khi tới `default`.',
        'Sai: C++ cho phép thiếu `break;` (đôi khi dùng có chủ ý để gộp nhiều case giống nhau).',
        'Đúng: Từ `case 1` khớp, không gặp `break;` nên chạy xuyên qua `case 2` và `default`, in ra `ABC`.',
      ],
      'Theo dõi vết thực thi khi một `case` không kết thúc bằng `break;`.',
      'Luôn kiểm tra kỹ `break;` cuối mỗi nhánh `case` (trừ khi cố tình gộp nhánh).'
    ),
    mkCppMcq(
      'cpp-4-q2',
      'medium',
      'Quiz · Số thực & Epsilon',
      'So sánh 2 số double bằng ==',
      'Trong giải phương trình bậc 2 hay Binary Search trên số thực, vì sao tránh viết `if (delta == 0)` với `double delta`?',
      [
        'Kiểu `double` bị cấm dùng toán tử `==` trong chuẩn C++17',
        'Dễ sai số làm tròn dấu phẩy động; nên kiểm `fabs(delta) < 1e-9`',
        'Phép so sánh `delta == 0` chỉ hoạt động đúng với số âm',
        'Toán tử `==` trên `double` tốn CPU gấp trăm lần gây TLE',
      ],
      1,
      [
        'Sai: Vẫn biên dịch được nhưng hay sai với số lẻ vô hạn trong hệ nhị phân (như `0.1 + 0.2 != 0.3`).',
        'Đúng: Dùng ngưỡng sai số nhỏ `const double EPS = 1e-9;` giúp xử lý chuẩn các trường hợp nghiệm kép.',
        'Sai: Không liên quan đến dấu âm.',
        'Sai: Chi phí chỉ 1 phép CPU, vấn đề là sai lệch kết quả WA.',
      ],
      'Hiện tượng `0.1 + 0.2 == 0.3` cho `false` trong IEEE 754.',
      'So sánh `double a, b` bằng nhau hãy dùng `fabs(a - b) < 1e-9`.'
    ),
    mkCppMcq(
      'cpp-4-q3',
      'easy',
      'Quiz · Rẽ nhánh else if',
      'Thứ tự kiểm tra khoảng điểm bậc thang',
      'Nếu viết `if (s >= 5.0) rank = "TB"; else if (s >= 8.0) rank = "Gioi";`, đầu vào `s = 9.2` cho kết quả gì?',
      [
        '`TB` — vì nhánh `s >= 5.0` đúng trước nên bỏ qua dưới',
        '`Gioi` — vì chương trình chọn ngưỡng cao hơn trong chuỗi',
        'Gán cả hai giá trị rồi lấy chuỗi gán ở dòng sau',
        'Báo lỗi runtime do điều kiện hai nhánh chồng lấn',
      ],
      0,
      [
        'Đúng: Trong chuỗi `if - else if`, điều kiện chặt/lớn nhất (`>= 8.0`) PHẢI đặt lên trên đầu.',
        'Sai: Chương trình không bao giờ kiểm tra đến `else if (s >= 8.0)`.',
        'Sai: Chỉ nhánh đầu tiên thỏa mãn được chạy.',
        'Sai: Không có lỗi runtime nào được báo.',
      ],
      'Chạy tay (dry-run) giá trị `9.2` ngay từ dòng `if` đầu tiên.',
      'Xếp loại bậc thang: luôn kiểm tra từ ngưỡng cao nhất xuống thấp nhất (hoặc chia khoảng chặt `[l, r]`).'
    ),
  ],
  'cpp-5': [
    mkCppMcq(
      'cpp-5-q1',
      'medium',
      'Quiz · Độ phức tạp O(√n)',
      'Bẫy tràn số ở điều kiện i * i <= n',
      'Khi kiểm tra số nguyên tố cho `long long n = 3e9`, vòng `for (int i = 2; i * i <= n; ++i)` gặp nguy hiểm gì?',
      [
        'Không chạy được khi `n` là số nguyên dương chẵn',
        'Chạy chậm hơn rất nhiều so với duyệt tới `i <= n / 2`',
        '`i * i` tràn 32-bit quanh 46341 gây lặp vô hạn TLE',
        'Bỏ sót ước nguyên tố nhỏ nhất là `2` khi kiểm tra',
      ],
      2,
      [
        'Sai: Số chẵn vẫn chia hết cho `2` ở lượt đầu.',
        'Đúng: `46341^2 > 2^31 - 1` gây tràn `int` có dấu! Viết `1LL * i * i <= n` hoặc `i <= n / i` là an toàn tuyệt đối.',
        'Sai: $\\sqrt{n}$ nhanh hơn rất nhiều so với $n/2$.',
        'Sai: Khởi tạo `i = 2` không bỏ sót.',
      ],
      'Tính giá trị tối đa của `i * i` khi `i` là `int`.',
      'Trong vòng lặp căn bậc hai, luôn dùng `for (long long i = 2; i * i <= n; ++i)` hoặc `i <= n / i`.'
    ),
    mkCppMcq(
      'cpp-5-q2',
      'easy',
      'Quiz · Vòng lặp & Dấu chấm phẩy',
      'Bẫy thừa dấu ; ngay sau for(...)',
      'Đoạn `int cnt = 0; for (int i = 1; i <= 5; ++i); cnt++; cout << cnt;` in ra số mấy?',
      [
        '`5` vì `cnt++` chạy đủ 5 lượt trong vòng lặp `for`',
        '`6` vì cộng thêm lần khởi tạo và 5 lần lặp chính',
        'Lỗi biên dịch (CE) vì dấu `;` đặt sai cú pháp `for`',
        '`1` — dấu `;` làm `for` chạy rỗng rồi mới tăng `cnt`',
      ],
      3,
      [
        'Sai: `cnt++` không nằm trong thân vòng lặp `for` vì đã bị dấu `;` ngắt ngay ở dòng `for`.',
        'Sai: Tương tự lý do trên.',
        'Sai: Hoàn toàn hợp lệ theo cú pháp C++ (cảnh báo `-Wempty-body` nếu bật).',
        'Đúng: Thân của `for` chỉ là câu lệnh rỗng `;`, xong vòng lặp mới tăng `cnt` đúng 1 lần -> in `1`.',
      ],
      'Quan sát kỹ ký tự ngay sau dấu ngoặc đóng `)` của `for`.',
      'Không đặt `;` sau `for (...)` hay `if (...)`; luôn dùng ngoặc nhọn `{ ... }` rõ ràng.'
    ),
    mkCppMcq(
      'cpp-5-q3',
      'medium',
      'Quiz · continue trong while',
      'Vòng lặp vô hạn TLE vì quên cập nhật biến đếm',
      'Khi dùng `while (i < n)` mà bên trong có `if (a[i] < 0) continue;` đặt TRƯỚC dòng `i++;`, chuyện gì xảy ra khi gặp số âm?',
      [
        '`continue` nhảy về đầu `while` bỏ qua `i++` gây lặp vô hạn',
        'Chương trình bỏ qua phần tử âm và tự động tăng `i` bình thường',
        'Vòng lặp lập tức thoát hẳn ra ngoài giống như gặp lệnh `break`',
        'Chỉ lặp lại thêm đúng một lượt rồi tự đẩy chỉ số `i` tiến tiếp',
      ],
      0,
      [
        'Đúng: Giá trị `i` giữ nguyên vĩnh viễn tại phần tử âm -> TLE chắc chắn.',
        'Sai: Khác với `for`, vòng `while` không tự chạy bước cập nhật `i++` sau `continue`.',
        'Sai: `continue` chỉ qua lượt mới, không thoát vòng lặp.',
        'Sai: Lặp vô hạn cho tới khi quá thời gian.',
      ],
      'So sánh vị trí bước nhảy của `for` với `while` khi gặp `continue`.',
      'Dùng `for` khi cần nhảy bước đều đặn; nếu dùng `while`, phải cập nhật `i++` TRƯỚC `continue`.'
    ),
  ],
  'cpp-6': [
    mkCppMcq(
      'cpp-6-q1',
      'medium',
      'Quiz · Tham chiếu & Hiệu năng',
      'Bẫy TLE khi truyền vector lớn theo giá trị',
      'Hàm `long long sumVec(vector<int> v)` được gọi 50.000 lần với `v.size() = 10^4`. Vì sao code bị TLE?',
      [
        'Kiểu trả về `long long` chạy chậm hơn kiểu `int` nhiều lần',
        'Truyền giá trị copy $10^4$ phần tử mỗi lần gọi; cần `const &`',
        'Container `vector` không được phép truyền làm tham số ngoài `main`',
        'Thiếu từ khóa tối ưu `inline` đặt ở ngay trước định nghĩa hàm',
      ],
      1,
      [
        'Sai: Kiểu trả về 64-bit rất nhanh trên CPU hiện đại.',
        'Đúng: Thêm `const &` truyền bằng tham chiếu hằng giúp chi phí truyền tham số giảm từ $O(N)$ xuống $O(1)$.',
        'Sai: Hoàn toàn truyền qua hàm được, chỉ cần tránh sao chép thừa.',
        'Sai: `inline` không ngăn được việc copy đối tượng theo giá trị.',
      ],
      'Kiểm tra xem `vector` hay `string` được truyền bằng giá trị hay tham chiếu (`&`).',
      'Mọi `vector`, `string`, `map` truyền vào hàm để đọc hãy luôn viết `const Type& name`.'
    ),
    mkCppMcq(
      'cpp-6-q2',
      'easy',
      'Quiz · Tham trị vs Tham chiếu',
      'Dry-run biến gốc sau khi gọi hàm',
      'Cho `void inc(int x, int& y) { x += 5; y += 5; }`. Gọi `int a = 1, b = 1; inc(a, b);` thì `(a, b)` là bao nhiêu?',
      [
        '`(6, 6)` vì cả hai tham số đều đổi giá trị bên trong hàm',
        '`(6, 1)` vì tham số đầu tiên nằm ngoài được ưu tiên gán trước',
        '`(1, 6)` vì `x` truyền bản sao còn `y` là tham chiếu gốc',
        '`(1, 1)` vì biến truyền vào hàm không thể thay đổi ngoài `main`',
      ],
      2,
      [
        'Sai: `x` không có `&` nên `a` bên ngoài không đổi.',
        'Sai: Ngược vị trí có dấu `&`.',
        'Đúng: `x` là bản sao độc lập của `a` nên `a = 1`; `y` là bí danh tham chiếu tới `b` nên `b = 6`.',
        'Sai: `y` có `&` nên tác động trực tiếp vào `b`.',
      ],
      'Dấu `&` gắn ở tham số nào thì tham số đó mới sửa được biến gốc.',
      'Muốn hàm cập nhật biến truyền vào, dùng `&`; muốn chỉ đọc không copy mảng lớn, dùng `const &`.'
    ),
    mkCppMcq(
      'cpp-6-q3',
      'medium',
      'Quiz · Đệ quy & RE',
      'Base Case và bẫy Stack Overflow',
      'Nếu gọi đệ quy sâu $N = 10^6$ tầng trên hệ thống chấm mặc định stack size 8MB–64MB, rủi ro lớn nhất là gì?',
      [
        'Tự động được trình biên dịch đổi thành vòng lặp `for`',
        'Chỉ bị giảm độ chính xác nếu có tính toán số thực',
        'Mảng kết quả bị đảo ngược thứ tự trước khi trả về',
        'Tràn bộ nhớ Stack gây lỗi Runtime Error (SIGSEGV)',
      ],
      3,
      [
        'Sai: Compiler chỉ tối ưu một số trường hợp Tail Call nhất định khi bật tối ưu hóa, không đảm bảo cho đệ quy tổng quát.',
        'Sai: Gây crash tiến trình tức thì.',
        'Sai: Không làm đảo kết quả mà làm chương trình chết giữa chừng.',
        'Đúng: Mỗi lời gọi đệ quy chiếm một khung stack (call frame). Độ sâu $\\ge 10^5$ dễ vượt giới hạn stack và sập RE.',
      ],
      'Ước lượng độ sâu cây gọi hàm so với giới hạn Call Stack.',
      'Đệ quy chỉ an toàn khi độ sâu nhỏ ($\\le 10^4$) hoặc chia đôi ($\\log N$). Độ sâu $10^5$–$10^6$ nên chuyển sang vòng lặp bottom-up.'
    ),
  ],
  'cpp-7': [
    mkCppMcq(
      'cpp-7-q1',
      'hard',
      'Quiz · Bộ nhớ Stack vs Global',
      'Khai báo mảng lớn 10^7 phần tử trong main()',
      'Điều gì hay xảy ra ngay khi khởi chạy `int main() { int a[5000000]; return 0; }`?',
      [
        'Tràn Stack RE (~20MB > 8MB); đưa ra Global hoặc dùng `vector`',
        'Chạy hoàn toàn bình thường vì bộ nhớ giới hạn đề bài là 256MB',
        'Trình biên dịch chặn ngay lỗi CE nếu kích thước vượt $10^6$',
        'Hệ điều hành tự động nén mảng `int` xuống còn 5MB trên RAM',
      ],
      0,
      [
        'Đúng: Biến cục bộ trong hàm nằm ở Stack rất nhỏ. Đưa mảng lớn ra ngoài `main()` hoặc dùng `vector<int>` sẽ đặt trên Global/Heap an toàn.',
        'Sai: Giới hạn 256MB áp dụng cho tổng tiến trình (chủ yếu Heap/Global data segment), KHÔNG phải Stack cục bộ.',
        'Sai: Vẫn biên dịch qua, chỉ chết khi chạy.',
        'Sai: Không có cơ chế tự nén.',
      ],
      'Phân biệt bộ nhớ Stack (biến trong hàm) và Global/Heap (`vector` hoặc khai báo ngoài `main`).',
      'Mảng $> 10^5$ phần tử: luôn dùng `std::vector` hoặc khai báo toàn cục (global).'
    ),
    mkCppMcq(
      'cpp-7-q2',
      'medium',
      'Quiz · Prefix Sum',
      'Quên 1-based hoặc kiểm tra biên L = 0',
      'Với mảng cộng dồn chuẩn `pref[i] = pref[i-1] + a[i]` (`1`-based, `pref[0] = 0`), công thức đúng cho tổng đoạn `[L, R]` (`1 <= L <= R <= n`) là gì?',
      [
        '`pref[R] - pref[L]`',
        '`pref[R] - pref[L - 1]`',
        '`pref[R + 1] - pref[L]`',
        '`pref[R] + pref[L - 1]`',
      ],
      1,
      [
        'Sai: Sẽ bị trừ mất luôn phần tử `a[L]` (lỗi off-by-one).',
        'Đúng: Trừ đi tổng phần trước `L` (từ `1` tới `L - 1`) nên giữ nguyên trọn đoạn `[L..R]` với chi phí $O(1)$.',
        'Sai: Bị lệch sang phần tử `R + 1` và dễ vượt biên mảng.',
        'Sai: Đếm lặp phần trước `L`.',
      ],
      'Thử kiểm tra với `L = 1, R = 1`: công thức nào cho đúng `a[1]`?',
      'Dùng mảng 1-based (`pref[0] = 0`) và công thức `pref[R] - pref[L - 1]` giúp không bao giờ cần `if (L == 0)`.'
    ),
    mkCppMcq(
      'cpp-7-q3',
      'medium',
      'Quiz · Big-O thực chiến',
      'Ước lượng thời gian theo quy tắc 10^8 phép tính/s',
      'Đề bài cho `N = 100.000`, Time Limit `1.0s`. Thuật toán độ phức tạp nào chắc chắn bị **TLE**?',
      [
        '$O(N)$ tuyến tính một vòng lặp',
        '$O(N \\log N)$ sắp xếp chuẩn',
        '$O(N^2)$ (khoảng $10^{10}$ phép tính)',
        '$O(N \\log \\log N)$ sàng nguyên tố',
      ],
      2,
      [
        'Sai: $10^5$ phép tính chạy chưa tới 5ms.',
        'Sai: $10^5 \\times 17 \\approx 1.7 \\cdot 10^6$ phép tính, cực nhanh.',
        'Đúng: $(10^5)^2 = 10^{10}$ phép tính, mất ~100 giây nên chắc chắn quá giới hạn 1 giây.',
        'Sai: Gần như tuyến tính ($\\approx 4\\cdot 10^5$ phép tính), rất nhanh.',
      ],
      'C++ chạy trung bình tối đa khoảng $10^8$ phép tính đơn giản trong 1 giây.',
      'Đọc giới hạn $N$ trước khi nghĩ thuật toán: $N \\le 10^5 \\Rightarrow$ buộc phải tối ưu xuống $O(N)$ hoặc $O(N \\log N)$.'
    ),
  ],
  'cpp-8': [
    mkCppMcq(
      'cpp-8-q1',
      'medium',
      'Quiz · Biên ma trận 2D',
      'Kiểm tra hợp lệ bằng mảng hướng dx, dy',
      'Khi duyệt 4 ô kề của `(r, c)` trong ma trận `m` hàng (`0..m-1`) và `n` cột (`0..n-1`), điều kiện hợp lệ chuẩn là gì?',
      [
        '`nr >= 0 && nr <= m && nc >= 0 && nc <= n`',
        '`nr > 0 && nr < m && nc > 0 && nc < n`',
        '`nr >= 0 && nr < n && nc >= 0 && nc < m`',
        '`nr >= 0 && nr < m && nc >= 0 && nc < n`',
      ],
      3,
      [
        'Sai: Chỉ số 0-based tối đa là `m - 1` và `n - 1`; dấu `<=` sẽ truy cập ngoài biên gây RE/WA!',
        'Sai: Bỏ sót hàng 0 và cột 0.',
        'Sai: Đảo nhầm số hàng `m` và số cột `n` khi ma trận không vuông.',
        'Đúng: Nằm chặt trong `[0, m - 1]` cho hàng và `[0, n - 1]` cho cột.',
      ],
      'Ma trận 0-based `m x n`: chỉ số hàng chạy từ mấy tới mấy?',
      'Luôn check `nr >= 0 && nr < m && nc >= 0 && nc < n` TRƯỚC khi đọc `a[nr][nc]`.'
    ),
    mkCppMcq(
      'cpp-8-q2',
      'medium',
      'Quiz · Đường chéo ma trận vuông',
      'Điều kiện đường chéo phụ & tránh đếm đúp tâm',
      'Trên ma trận vuông `n × n` đánh số `0..n-1`, ô `(i, j)` nằm trên đường chéo phụ khi nào, và khi nào cần trừ phần tử tâm khỏi tổng 2 đường chéo?',
      [
        '`i + j == n - 1`; trừ tâm `(n/2, n/2)` khi `n` lẻ',
        '`i + j == n`; luôn trừ tâm bất kể `n` chẵn lẻ',
        '`i == j`; trừ tâm mỗi khi kích thước `n` chẵn',
        '`i - j == n - 1`; hai đường không bao giờ cắt nhau',
      ],
      0,
      [
        'Đúng: Đường chéo chính (`i == j`) và phụ (`i + j == n - 1`) chỉ cắt nhau đúng tại `(n/2, n/2)` khi `n` lẻ.',
        'Sai: Với `n = 3`, đường chéo phụ gồm `(0,2), (1,1), (2,0)` đều có tổng `i + j = 2 = n - 1`.',
        'Sai: `i == j` là đường chéo chính.',
        'Sai: Khi `n` lẻ có chung 1 ô giữa.',
      ],
      'Thử chạy tay với ma trận $3\\times 3$ (`0..2`) ở các góc `(0,2)`, `(1,1)`, `(2,0)`.',
      'Chéo chính: `i == j`; Chéo phụ: `i + j == n - 1`. Cộng cả hai cần kiểm tra `if (n % 2 == 1) sum -= a[n/2][n/2];`.'
    ),
    mkCppMcq(
      'cpp-8-q3',
      'medium',
      'Quiz · Binary Search',
      'Vòng lặp vô hạn khi viết l = mid',
      'Trong Binary Search trên đoạn `[l, r]`, nếu nhánh đúng viết `l = mid;` kết hợp `int mid = (l + r) / 2;`, khi `r == l + 1` chuyện gì sẽ xảy ra?',
      [
        '`mid` luôn tiến tới bằng `r` và thoát ngay lập tức',
        '`mid` làm tròn xuống `l` nên `l = mid` gây lặp vô hạn TLE',
        'Giá trị `l` tự động nhảy vượt sang `r + 1` để dừng',
        'Phép cộng `(l + r)` bị tràn phạm vi biến `long long`',
      ],
      1,
      [
        'Sai: Phép chia nguyên `(l + (l + 1)) / 2` cho ra đúng `l`!',
        'Đúng: Phải thu hẹp chuẩn bằng `l = mid + 1` / `r = mid - 1` (lưu `ans = mid`), hoặc dùng `mid = (l + r + 1) / 2` khi giữ `l = mid`.',
        'Sai: Không tự tăng.',
        'Sai: Đây là lỗi off-by-one gây TLE.',
      ],
      'Thử `l = 4, r = 5` vào `mid = (l + r) / 2` xem `l = mid` cho kết quả gì.',
      'Cách viết BS an toàn nhất cho người mới: dùng biến `ans`, luôn `l = mid + 1` hoặc `r = mid - 1`.'
    ),
  ],
  'cpp-9': [
    mkCppMcq(
      'cpp-9-q1',
      'medium',
      'Quiz · Trộn cin >> và getline',
      'Nuốt mất dòng đầu vì ký tự \\n thừa',
      'Đọc số nguyên `int n; cin >> n;` rồi dùng ngay `getline(cin, name);`, vì sao `name` bị rỗng?',
      [
        'Hàm `getline` mặc định chỉ đọc được chuỗi tối đa một từ',
        'Biến chuỗi `name` chưa được cấp phát dung lượng bộ nhớ',
        '`cin >> n` để lại `\\n` làm `getline` dừng ngay; thêm `ws`',
        'Bắt buộc phải đổi sang gọi hàm `gets()` trong thư viện C',
      ],
      2,
      [
        'Sai: `getline` sinh ra để đọc cả dòng có khoảng trắng.',
        'Sai: `std::string` tự cấp phát.',
        'Đúng: Dùng `cin.ignore();` (hoặc `getline(cin >> ws, s);` cho nhiều khoảng trắng/dòng trống/ký tự `\\r`).',
        'Sai: `gets()` đã bị xóa khỏi C++ chuẩn vì mất an toàn bộ nhớ.',
      ],
      'Thử xem sau khi `cin >> n` đọc xong chữ số cuối cùng thì con trỏ bộ đệm đang đứng ngay trước ký tự gì?',
      'Dùng `getline(cin >> ws, line)` giúp vừa bỏ dấu xuống dòng cũ vừa tránh cả dòng trống vô tình.'
    ),
    mkCppMcq(
      'cpp-9-q2',
      'medium',
      'Quiz · Chuỗi file test \\r\\n',
      'Bẫy ký tự \\r (CR) ở cuối dòng file Windows',
      'Khi chấm test sinh trên Windows (`CRLF`), dòng đọc từ `getline(cin, s)` đôi khi dư ký tự ẩn nào ở cuối gây WA khi so sánh `s == "YES"`?',
      [
        'Ký tự kết thúc chuỗi `\\0` làm cắt ngang chiều dài',
        'Ký tự `\'\\t\'` tự động chèn thêm vào cuối mỗi dòng đọc',
        'Khoảng trắng thừa xuất hiện tự động ở đầu mỗi dòng',
        'Ký tự `\'\\r\'` (CR, ASCII 13) sót ở cuối chuỗi `s`',
      ],
      3,
      [
        'Sai: `\\0` không nằm trong `s.size()` của `std::string`.',
        'Sai: Tab không tự sinh.',
        'Sai: Thường dư ở cuối dòng, không phải đầu.',
        'Đúng: Nếu file test dùng CRLF trên hệ thống Linux (`cin`/`getline`), ký tự `\'\\r\'` có thể sót lại cuối `s`. Nên trim `if (!s.empty() && s.back() == \'\\r\') s.pop_back();`.',
      ],
      'Nhớ sự khác nhau giữa xuống dòng Windows (`\\r\\n`) và Linux (`\\n`).',
      'Với bài đọc cả dòng bằng `getline`, thói quen xóa `\\r` cuối chuỗi giúp tránh nhiều ca WA oan.'
    ),
    mkCppMcq(
      'cpp-9-q3',
      'easy',
      'Quiz · Cộng chuỗi O(N)',
      'Tránh lỗi TLE khi nối chuỗi s = s + ch',
      'Đoạn lệnh `s = s + c;` lặp 100.000 lần trong C++ có thể chậm tới mức TLE ở chuẩn nào/vì sao, và cách viết chuẩn $O(N)$ là gì?',
      [
        'Sao chép lại `s` tốn $O(N^2)$; cần `s += c` hoặc `push_back`',
        'Đổi sang `s = c + s` để nối nhanh hơn `s.push_back(c)` nhiều',
        'Chuỗi `std::string` mặc định chỉ chứa tối đa đúng 1000 ký tự',
        'Phải chuyển hoàn toàn sang mảng `char[]` mới đạt tốc độ $O(N)$',
      ],
      0,
      [
        'Đúng: `s = s + c` cấp phát bản sao mới mỗi vòng lặp; `s.push_back(c)` / `s += c` chèn tại chỗ hết $O(1)$ amortized.',
        'Sai: Chèn vào đầu `s = c + s` tốn $O(|s|)$ mỗi lần nên càng chậm $O(N^2)$!',
        'Sai: `std::string` chứa hàng trăm MB bình thường.',
        'Sai: `std::string` với `+=` / `push_back` nhanh tương đương và an toàn hơn hẳn.',
      ],
      'Phân biệt gán bằng toán tử `+` (tạo chuỗi mới) và sửa trực tiếp tại chỗ (`+=`, `push_back`).',
      'Trong vòng lặp xây chuỗi: luôn dùng `s.push_back(c)` hoặc `s += c`, tránh `s = s + c`.'
    ),
  ],
  'cpp-10': [
    mkCppMcq(
      'cpp-10-q1',
      'hard',
      'Quiz · Comparator STL',
      'Strict Weak Ordering gây lỗi RE trong std::sort',
      'Vì sao comparator `bool cmp(const Item& a, const Item& b) { return a.score >= b.score; }` trong `std::sort` có thể làm chương trình **crash RE (Segmentation Fault)**?',
      [
        'Hàm `std::sort` mặc định chỉ sắp xếp được số nguyên `int`',
        'Lỗi Strict Weak Ordering: `cmp(x, x)` phải `false`, dùng `>`',
        'Quy chuẩn STL cấm dùng tham chiếu hằng `const Item&` ở đây',
        'Thuật toán sắp xếp giảm dần bị cấm trong hàm `std::sort`',
      ],
      1,
      [
        'Sai: `std::sort` sort được mọi `struct` miễn có comparator chuẩn.',
        'Đúng: Nguyên tắc sống còn của STL (`sort`, `set`, `map`, `priority_queue`): hai phần tử bằng nhau BẮT BUỘC `cmp(x, x) == false`!',
        'Sai: Dùng `const Item&` là chuẩn tối ưu để tránh copy.',
        'Sai: Sắp giảm hoàn toàn hợp lệ miễn dùng dấu `>` nghiêm ngặt.',
      ],
      'Kiểm tra giá trị của `cmp(x, x)` khi dùng `>=` hay `<=`.',
      'Quy tắc bất biến trong comparator STL: LUÔN trả về `false` nếu hai phần tử bằng nhau (chỉ dùng `<` hoặc `>`, cấm `<=`, `>=`).'
    ),
    mkCppMcq(
      'cpp-10-q2',
      'medium',
      'Quiz · std::map vs vector',
      'Truy cập mp[key] làm phình bộ nhớ ngầm',
      'Cho `map<int, int> mp;` đang chỉ có 3 khóa. Nếu viết `if (mp[999] > 0)` lặp với $10^5$ khóa khác nhau chưa từng tồn tại, điều gì xảy ra?',
      [
        'Kích thước `mp` vẫn giữ nguyên đúng 3 phần tử ban đầu',
        'Lệnh `mp[999]` lập tức ném ngoại lệ `out_of_range` gây RE',
        '`mp[key]` tự chèn `{key, 0}` vào cây; hãy dùng `count`/`find`',
        'Lệnh trả về một giá trị rác ngẫu nhiên chưa được khởi tạo',
      ],
      2,
      [
        'Sai: `operator[]` trên `map` là hàm có quyền ghi/chèn mặc định nếu chưa thấy khóa.',
        'Sai: `mp.at(k)` mới ném ngoại lệ `out_of_range`; `mp[k]` lặng lẽ tạo mới.',
        'Đúng: Khi chỉ kiểm tra tồn tại hay đọc giá trị, hãy dùng `if (mp.find(k) != mp.end())` (hoặc `mp.count(k)`) để không tự đẻ thêm phần tử `0`.',
        'Sai: Giá trị được khởi tạo bằng `0`, nhưng kích thước `mp.size()` tăng vọt.',
      ],
      'Phân biệt hành vi của `mp[k]` khi chỉ muốn kiểm tra khóa có tồn tại hay không.',
      'Chỉ kiểm tra xem khóa có trong `map` hay không -> dùng `mp.count(k)` hoặc `auto it = mp.find(k)`, tránh `mp[k]`.'
    ),
    mkCppMcq(
      'cpp-10-q3',
      'medium',
      'Quiz · Độ phức tạp STL',
      'Bẫy priority_queue / stack khi rỗng',
      'Gọi `st.top()` hoặc `st.pop()` khi `st.empty() == true` (hay dùng `it = mp.erase(it)` sai cách) gây hậu quả gì?',
      [
        'Hàm tự động trả về giá trị mặc định `-1` rất an toàn',
        'Chương trình chờ tới khi có phần tử mới được thêm vào',
        'Hệ thống chỉ ghi một cảnh báo nhẹ rồi bỏ qua câu lệnh đó',
        'Undefined Behavior gây RE; luôn kiểm `if (!st.empty())`',
      ],
      3,
      [
        'Sai: C++ STL không trả về `-1` hay `null` khi rỗng.',
        'Sai: Không có cơ chế chờ đồng bộ.',
        'Sai: Truy cập vùng nhớ không hợp lệ gây crash.',
        'Đúng: Đây là nguyên nhân RE hàng đầu ở bài Stack/BFS/Dijkstra.',
      ],
      'Trước mỗi thao tác lấy phần tử đầu của `stack`, `queue`, `priority_queue`, `vector`, cần check điều kiện gì?',
      'Nguyên tắc 1 giây tránh RE: luôn đặt `!container.empty()` ở ngay trước `.top()`, `.front()`, `.back()`, `.pop()`.'
    ),
  ],
};

/**
 * 2 bài học mở rộng mới nhất theo Master Curriculum Spec V2 (`CS101`):
 * - Bài 11 (Chặng 8b): Hash Table, bẫy unordered_map & Custom Hash splitmix64
 * - Bài 12 (Chặng 9a/9b): Quay lui (Backtracking), Đệ quy có nhớ (Memoization), Bottom-up DP & Stress-Test
 * (OOP được tách riêng sang CS102 theo đồng thuận Gemini ↔ Grok Pro V2)
 */
export const CPP_V2_EXTRA_LESSONS: CurriculumLesson[] = [
  {
    id: 'cpp-11',
    trackId: 'cpp',
    order: 21,
    title: 'Bài 21: Hash Table, Bẫy unordered_map & Custom Hash splitmix64',
    summary:
      'Hiểu bản chất bảng băm (Bucket + Rehash), phân biệt std::map O(log N) với std::unordered_map O(1) trung bình, khắc phục bẫy Hash Collision O(N²) bằng Custom Hash splitmix64 + reserve().',
    estimatedMinutes: 30,
    chapterId: 'ch6',
    chapterTitle: 'Chặng 6: Hash Table, Quay lui & Quy hoạch động',
    chapterLabel: 'Chặng 6 · Bảng băm & Custom Hash',
    chapterAccent: 'rose',
    difficulty: 'Trung bình',
    quickSummary:
      '• unordered_map trung bình O(1) nhưng có thể TLE O(N²) nếu gặp bộ test anti-hash (nhiều khóa cùng rơi vào 1 bucket).\n' +
      '• Luôn dùng reserve(N) + max_load_factor(0.25) để chống rehash lặp.\n' +
      '• Dùng struct custom_hash (splitmix64 trộn chrono::steady_clock) trên Codeforces / VNOJ để miễn nhiễm hoàn toàn với test hack.',
    commonPitfalls: [
      'Dùng `unordered_map<long long, int>` mặc định khi N = 2e5 -> test sinh bội số nguyên tố của bucket khiến lookup biến thành O(N²) -> TLE oan.',
      'Quên `reserve()` khi insert nhiều khiến bảng băm rehash liên tục mất gấp 3–4 lần thời gian và RAM.',
      'Dùng `unordered_map<pair<int,int>, int>` không biên dịch được vì chuẩn C++ không có `std::hash` mặc định cho `std::pair` -> phải tự viết hash hoặc nén sang `long long`.',
      'Nhầm `unordered_map` giữ được thứ tự khóa tăng dần như `std::map` (hoặc gọi `lower_bound` không tồn tại).',
    ],
    theoryMarkdown: `# 1. Bảng băm (\`unordered_map\`) nhanh nhưng "mong manh" thế nào?

> **Mạch kiến thức:** Ở **Bài 18** bạn đã dùng \`std::map\` ($O(\\log N)$), còn ở **Bài 20** bạn đã có bảng xếp hạng sinh viên hoàn chỉnh. Nếu cần đếm nhanh **số cặp sinh viên có tổng điểm C++ bằng $K$** trên $2 \\cdot 10^5$ hồ sơ trong thời gian trung bình $O(1)$ mỗi truy vấn, ta bước sang **Hash Table (\`unordered_map\`)** và cách bọc giáp chống bẫy anti-hash!

\`unordered_map\` / \`unordered_set\` là con dao hai lưỡi kinh điển trong lập trình C++:

- **Trường hợp lý tưởng:** Chi phí tìm/chèn là $O(1)$ trung bình — nhanh hơn \`std::map\` ($O(\\log N)$) từ 2 đến 5 lần.
- **Thảm họa Hash Collision:** Phép băm mặc định của \`g++\` cho \`int\` / \`long long\` thực chất chỉ là chính số đó (\`h(x) = x\`). Kẻ ra đề chỉ cần sinh dãy số là **bội của kích thước bucket** (ví dụ $126271, 252542, \\dots$) để mọi phần tử **chui hết vào đúng 1 bucket** $\\Rightarrow$ thao tác từ $O(1)$ sập xuống $O(N)$, tổng thuật toán từ $O(N)$ thành $O(N^2)$ gây **TLE tức thì**!

---

## 2. Công thức 3 bước bọc giáp cho \`unordered_map\`

\`\`\`cpp
struct CustomHash {
    static uint64_t splitmix64(uint64_t x) {
        x += 0x9e3779b97f4a7c15ULL;
        x = (x ^ (x >> 30)) * 0xbf58476d1ce4e5b9ULL;
        x = (x ^ (x >> 27)) * 0x94d049bb133111ebULL;
        return x ^ (x >> 31);
    }
    size_t operator()(uint64_t x) const {
        static const uint64_t FIXED_RANDOM =
            chrono::steady_clock::now().time_since_epoch().count();
        return splitmix64(x + FIXED_RANDOM);
    }
};

unordered_map<long long, int, CustomHash> freq;
freq.reserve(1 << 18); // Cấp trước bucket cho ~2e5 phần tử
\`\`\`

- **\`FIXED_RANDOM\`**: Muối ngẫu nhiên lấy theo thời gian chạy thật -> người ra đề **không bao giờ đoán trước** được bucket.
- **\`reserve()\`**: Tránh việc bảng đầy 100% rồi tự nhân đôi và băm lại toàn bộ phần tử đang có (rehash).

---

## 3. Khi nào chọn \`std::map\` thay vì \`unordered_map\`?

- Khi **cần duyệt khóa theo thứ tự tăng/giảm**, hoặc cần tìm phần tử gần nhất (\`lower_bound\`, \`upper_bound\`).
- Khi khóa là \`vector\`, \`tuple\`, hoặc kiểu cấu trúc phức tạp (vì \`map\` chỉ cần \`operator<\`, còn \`unordered_map\` cần viết cả hàm băm + \`operator==\`).
- Với $N \\le 2 \\cdot 10^5$, đôi khi \`sort\` mảng các \`pair\` rồi duyệt thẳng hoặc nén số (coordinate compression) còn **nhanh hơn và ít tốn RAM hơn cả 2 loại map**!`,
    workedExamples: [
      {
        title: 'Ví dụ 1: Đếm cặp tổng bằng K (Two Sum tần suất) với CustomHash chống TLE',
        scenario: 'Cho $N \\le 2\\cdot 10^5$ số nguyên $|a_i| \\le 10^9$ và tổng $K$. Đếm số cặp $(i < j)$ có $a_i + a_j = K$.',
        code: `#include <iostream>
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
    ios::sync_with_stdio(false); cin.tie(nullptr);
    int n; long long k; cin >> n >> k;
    unordered_map<long long, long long, CustomHash> cnt;
    cnt.reserve(n * 2);
    long long ans = 0;
    for (int i = 0; i < n; ++i) {
        long long x; cin >> x;
        auto it = cnt.find(k - x);
        if (it != cnt.end()) ans += it->second;
        cnt[x]++;
    }
    cout << ans << "\\n";
}`,
        input: '5 6\n1 5 7 -1 5',
        output: '3',
        explanation: 'Dùng `cnt.find(k - x)` để tránh tự chèn khóa rác vào map, đồng thời CustomHash ngăn test hack collision.',
      },
      {
        title: 'Ví dụ 2: Băm tọa độ (x, y) thành uint64_t mà không cần pair hash',
        scenario: 'Lưu tập các điểm lưới 2D $|x|, |y| \\le 10^9$ vào `unordered_set` cực nhanh.',
        code: `#include <iostream>
#include <cstdint>
#include <unordered_set>
using namespace std;

uint64_t packPoint(int x, int y) {
    return (static_cast<uint64_t>(static_cast<uint32_t>(x)) << 32) |
            static_cast<uint32_t>(y);
}

int main() {
    unordered_set<uint64_t> vis;
    vis.insert(packPoint(-3, 5));
    cout << vis.count(packPoint(-3, 5)) << "\\n";
}`,
        output: '1',
        explanation: 'Ép về `uint32_t` trước khi ghép 64-bit đảm bảo không bị dấu âm làm hỏng bit cao của `y`.',
      },
    ],
    comparisonTable: {
      title: 'So sánh std::map, unordered_map mặc định và unordered_map + CustomHash',
      headers: ['Container', 'Trung bình', 'Tệ nhất (Worst-case)', 'Giữ thứ tự', 'Khi nào nên dùng?'],
      rows: [
        ['`std::map`', '$O(\\log N)$', '$O(\\log N)$ ổn định', 'Có (tăng dần)', 'Cần `lower_bound`, khóa `pair/struct`, an toàn tuyệt đối'],
        ['`unordered_map` mặc định', '$O(1)$', '$O(N)$ (bị hack collision)', 'Không', 'Chỉ dùng cho bài nhỏ hoặc khóa là `string`'],
        ['`unordered_map` + CustomHash', '$O(1)$ rất nhanh', '$O(1)$ thực tế (khó hack)', 'Không', 'Bài cần đếm tần suất $N \\ge 2\\cdot 10^5$ không cần thứ tự'],
      ],
    },
    mindmapNodes: [
      { label: 'Bản chất Hash', children: ['Bucket + Load Factor', 'Rehash khi vượt tải -> dùng reserve()'] },
      { label: 'Bẫy thực chiến', children: ['Hash collision g++ O(N²)', 'mp[k] tự chèn 0 -> dùng find/count'] },
      { label: 'Giáp bảo vệ', children: ['splitmix64 + steady_clock', 'Nén pair (x,y) -> uint64_t'] },
    ],
    exercises: [
      mkCppMcq(
        'cpp-11-q1',
        'medium',
        'Quiz · Hash Collision',
        'Tại sao unordered_map<int, int> bị TLE?',
        'Vì sao trong các bài tập $N = 2\\cdot 10^5$, đôi lúc `std::map` ($O(N\\log N)$) chạy AC dễ dàng trong 0.2s còn `unordered_map` mặc định lại bị TLE (>1s)?',
        [
          'Test gài trùng bucket khiến `unordered_map` thoái hóa $O(N)$',
          'Vì `std::map` dùng bộ nhớ Stack còn `unordered_map` dùng ổ cứng',
          'Vì `unordered_map` luôn sắp xếp lại toàn bộ bảng sau mỗi bước',
          'Vì `std::map` không cần cấp phát động bộ nhớ khi thêm nút',
        ],
        0,
        [
          'Đúng: Hàm băm số nguyên của libstdc++ là hàm đồng nhất (`x % prime_bucket`), rất dễ bị sinh test gài đụng độ toàn bộ vào 1 bucket.',
          'Sai: Cả 2 đều cấp phát nút động trên Heap.',
          'Sai: Không sắp xếp lại toàn bộ, chỉ rehash khi vượt `max_load_factor`.',
          'Sai: `std::map` dùng cấp phát từng node trên cây Đỏ-Đen.',
        ],
        'Nhớ hàm băm số nguyên mặc định của GCC rất đơn giản.',
        'Khi dùng `unordered_map` cho bài $N > 10^5$, luôn gắn `CustomHash` (`splitmix64`) hoặc chuyển sang `sort` / `std::map`.'
      ),
      mkCppMcq(
        'cpp-11-q2',
        'easy',
        'Quiz · Hiệu năng & Rehash',
        'Tác dụng của hàm freq.reserve(n)',
        'Gọi `freq.reserve(n);` ngay sau khi khai báo `unordered_map` giải quyết vấn đề gì?',
        [
          'Tự động điền sẵn giá trị `0` cho `n` khóa đầu tiên',
          'Sắp xếp các phần tử tăng dần theo giá trị của khóa',
          'Xin trước bucket để tránh rehash và tăng tốc đáng kể',
          'Khóa cứng bảng băm không cho phép chèn thêm phần tử nữa',
        ],
        2,
        [
          'Sai: `reserve()` chỉ cấp phát không gian bucket trống, không tạo phần tử.',
          'Sai: Hash table không lưu thứ tự.',
          'Đúng: Tránh chi phí phân bổ lại bộ nhớ và băm lại tất cả phần tử cũ.',
          'Sai: Vẫn chèn bình thường.',
        ],
        'Giống `vector::reserve(n)` nhưng dành cho bảng băm.',
        '`reserve(N)` + `max_load_factor(0.25f)` giảm va chạm bucket đáng kể.'
      ),
      mkCppMcq(
        'cpp-11-q3',
        'medium',
        'Quiz · Khóa ghép pair',
        'Khai báo unordered_map cho cặp (u, v)',
        'Muốn đánh dấu cặp tọa độ `(int x, int y)` vào `unordered_set` mà không viết hash phức tạp, cách nào an toàn & nhanh nhất?',
        [
          'Khai báo trực tiếp `unordered_set<pair<int,int>> s;` không cần hash',
          'Chuyển cặp số thành chuỗi ghép bằng lệnh `to_string(x + y)`',
          'Nhân `1000000LL * x + y` bất kể số âm hay độ lớn của `y`',
          'Nén 64-bit `(uint64_t(uint32_t(x)) << 32) | uint32_t(y)`',
        ],
        3,
        [
          'Sai: C++ chuẩn không cài sẵn `std::hash<pair<int, int>>`, sẽ báo lỗi biên dịch CE.',
          'Sai: `(12, 3)` và `(1, 23)` hoặc `x+y` bằng nhau sẽ đụng hàng loạt.',
          'Sai: Nếu `y < 0` hoặc `y >= 10^6` sẽ bị lệch công thức.',
          'Đúng: Giữ trọn 32 bit của `x` và 32 bit của `y` không bị trùng khi `y < 0` hay `|y| > 10^6`.',
        ],
        'Mỗi biến `int` chiếm đúng 32 bit; kiểu `uint64_t` có vừa khít 64 bit.',
        'Ép sang `uint32_t` trước khi dịch bit (`<< 32`) để tránh lỗi mở rộng dấu số âm (sign extension).'
      ),
      mkCppMcq(
        'cpp-11-q4',
        'medium',
        'Quiz · Chọn cấu trúc',
        'Khi nào KHÔNG nên dùng unordered_map?',
        'Trong bài toán nào dưới đây ta BẮT BUỘC phải chuyển từ `unordered_map` sang `std::map` (hoặc `std::set`)?',
        [
          'Đếm xem mỗi mã định danh ID xuất hiện bao nhiêu lần',
          'Kiểm tra nhanh xem `x` đã từng xuất hiện trước đó chưa',
          'Tìm phần tử nhỏ nhất $\\ge x$ (`lower_bound`) xen kẽ thêm/xóa',
          'Đếm số giá trị phân biệt trong mảng gồm $10^5$ số nguyên',
        ],
        2,
        [
          'Sai: `unordered_map` đếm rất tốt.',
          'Sai: `unordered_set` kiểm tra rất nhanh.',
          'Đúng: `unordered_map`/`unordered_set` không có thứ tự nên KHÔNG hỗ trợ `lower_bound` / `upper_bound`.',
          'Sai: Dùng `unordered_set` (hoặc `sort`) đều tốt.',
        ],
        'Bảng băm có lưu các khóa theo trật tự lớn bé để tìm kiếm nhị phân không?',
        'Hễ có tìm kiếm theo khoảng / nhỏ nhất >= x (`lower_bound`, `prev`, `next`) $\\Rightarrow$ chọn `std::set` / `std::map`.'
      ),
      {
        id: 'cpp-11-e1',
        difficulty: 'easy',
        title: 'Đếm cặp tổng bằng K (Two Sum tần suất $O(N)$)',
        prompt:
          'Cho mảng gồm $n$ số nguyên ($1 \\le n \\le 10^5$, $|a_i| \\le 10^9$) và số nguyên $K$. Hãy đếm **số cặp chỉ số $(i, j)$** sao cho $i < j$ và $a_i + a_j = K$.\n\n*Lưu ý:* Kết quả có thể vượt phạm vi `int`, hãy dùng `long long`.',
        hint: 'Dùng `unordered_map<long long, long long>` (hoặc kèm `CustomHash`), duyệt từng phần tử `x`, cộng `cnt[K - x]` vào đáp án trước rồi mới tăng `cnt[x]++`.',
        solutionMarkdown:
          '```cpp\nunordered_map<long long, long long> cnt;\ncnt.reserve(n * 2);\nlong long ans = 0;\nfor (long long x : a) {\n    auto it = cnt.find(k - x);\n    if (it != cnt.end()) ans += it->second;\n    cnt[x]++;\n}\n```',
        codeExercise: {
          language: 'cpp',
          starterCode: `#include <iostream>
#include <unordered_map>
#include <chrono>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    long long k;
    if (!(cin >> n >> k)) return 0;

    // TODO: Đếm số cặp (i < j) có a[i] + a[j] == k bằng Hash Table (chú ý kiểu long long)

    return 0;
}
`,
          sampleSolution: `#include <iostream>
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

    int n;
    long long k;
    if (!(cin >> n >> k)) return 0;

    unordered_map<long long, long long, CustomHash> cnt;
    cnt.reserve(static_cast<size_t>(n) * 2 + 1);
    long long ans = 0;
    for (int i = 0; i < n; ++i) {
        long long x;
        cin >> x;
        auto it = cnt.find(k - x);
        if (it != cnt.end()) ans += it->second;
        cnt[x]++;
    }
    cout << ans << "\\n";
    return 0;
}
`,
          testCases: [
            { label: 'Mẫu cơ bản', input: '5 6\n1 5 7 -1 5', expectedOutput: '3' },
            { label: 'Tất cả phần tử giống nhau K = 2*x (C(4,2) = 6)', input: '4 10\n5 5 5 5', expectedOutput: '6' },
            { label: 'Số âm và K = 0', input: '6 0\n-3 3 -3 0 0 3', expectedOutput: '5' },
          ],
        },
      },
      {
        id: 'cpp-11-e2',
        difficulty: 'medium',
        title: 'Đoạn con dài nhất có tổng bằng K (Prefix Sum + Hash)',
        prompt:
          'Cho mảng $n$ số nguyên ($1 \\le n \\le 10^5$, có thể chứa số âm và $0$) và số nguyên $K$. Tìm **độ dài lớn nhất** của một đoạn con liên tiếp có tổng đúng bằng $K$. Nếu không có đoạn nào thỏa, in `0`.',
        hint: 'Lưu `firstPos[prefixSum] = i` (chỉ lưu lần ĐẦU TIÊN gặp tổng cộng dồn đó để khoảng cách `i - firstPos[cur - K]` dài nhất). Khởi tạo `firstPos[0] = -1` (nếu 0-based).',
        solutionMarkdown:
          '```cpp\nunordered_map<long long, int> firstPos;\nfirstPos[0] = -1;\nlong long pref = 0; int best = 0;\nfor (int i = 0; i < n; ++i) {\n    pref += a[i];\n    auto it = firstPos.find(pref - k);\n    if (it != firstPos.end()) best = max(best, i - it->second);\n    if (!firstPos.count(pref)) firstPos[pref] = i;\n}\n```',
        codeExercise: {
          language: 'cpp',
          starterCode: `#include <iostream>
#include <unordered_map>
#include <algorithm>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    long long k;
    if (!(cin >> n >> k)) return 0;

    // TODO: Prefix Sum + unordered_map lưu vị trí xuất hiện ĐẦU TIÊN

    return 0;
}
`,
          sampleSolution: `#include <iostream>
#include <unordered_map>
#include <algorithm>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    long long k;
    if (!(cin >> n >> k)) return 0;

    unordered_map<long long, int> firstPos;
    firstPos.reserve(static_cast<size_t>(n) * 2 + 1);
    firstPos[0] = -1;

    long long pref = 0;
    int best = 0;
    for (int i = 0; i < n; ++i) {
        long long x;
        cin >> x;
        pref += x;
        auto it = firstPos.find(pref - k);
        if (it != firstPos.end()) {
            best = max(best, i - it->second);
        }
        if (firstPos.find(pref) == firstPos.end()) {
            firstPos[pref] = i;
        }
    }
    cout << best << "\\n";
    return 0;
}
`,
          testCases: [
            { label: 'Có số âm bù trừ', input: '6 15\n10 5 2 7 1 9', expectedOutput: '4' },
            { label: 'Đoạn có số âm + 0 ở giữa', input: '7 3\n1 -1 5 -2 3 0 0', expectedOutput: '4' },
            { label: 'Không có đoạn thỏa', input: '3 10\n1 2 3', expectedOutput: '0' },
          ],
        },
      },
      {
        id: 'cpp-11-e3',
        difficulty: 'hard',
        title: 'Đoạn liên tiếp dài nhất không trùng phần tử (Hash + Two Pointers)',
        prompt:
          'Cho mảng $n$ số nguyên ($1 \\le n \\le 10^5$, $|a_i| \\le 10^9$). Hãy tìm độ dài lớn nhất của một đoạn con liên tiếp mà **tất cả các phần tử trong đoạn đều đôi một khác nhau**.',
        hint: 'Dùng `unordered_map<long long, int> lastPos` lưu chỉ số cuối cùng xuất hiện của `x`. Khi thấy `x` đã xuất hiện ở vị trí `>= left`, nhảy thẳng `left = lastPos[x] + 1`!',
        solutionMarkdown:
          'Cập nhật cửa sổ trượt `[left..right]` kết hợp bảng băm `lastPos` giúp đạt đúng $O(N)$ thời gian ngay cả khi $|a_i| \\le 10^9$.',
        codeExercise: {
          language: 'cpp',
          starterCode: `#include <iostream>
#include <unordered_map>
#include <algorithm>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    if (!(cin >> n)) return 0;

    // TODO: Kết hợp Sliding Window và Hash Table lastPos

    return 0;
}
`,
          sampleSolution: `#include <iostream>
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
        long long x;
        cin >> x;
        auto it = lastPos.find(x);
        if (it != lastPos.end() && it->second >= left) {
            left = it->second + 1;
        }
        lastPos[x] = right;
        best = max(best, right - left + 1);
    }
    cout << best << "\\n";
    return 0;
}
`,
          testCases: [
            { label: 'Mẫu chuẩn', input: '8\n1 2 1 3 2 7 4 2', expectedOutput: '5' },
            { label: 'Toàn bộ giống nhau', input: '5\n9 9 9 9 9', expectedOutput: '1' },
            { label: 'Giá trị âm lớn 10^9', input: '6\n-1000000000 5 1000000000 5 -1000000000 7', expectedOutput: '4' },
          ],
        },
      },
    ],
  },
  {
    id: 'cpp-12',
    trackId: 'cpp',
    order: 22,
    title: 'Bài 22: Quay lui (Backtracking), Đệ quy có nhớ & Quy hoạch động (DP)',
    summary:
      'Làm chủ tư duy thiết kế trạng thái: từ Quay lui (nhớ unmark visited), chuyển sang Đệ quy có nhớ (memo = -1), tối ưu Bottom-up DP (LIS, Balo 0/1 duyệt ngược) và kỹ thuật Stress-testing tìm test sai.',
    estimatedMinutes: 35,
    chapterId: 'ch6',
    chapterTitle: 'Chặng 6: Hash Table, Quay lui & Quy hoạch động',
    chapterLabel: 'Chặng 6 · Quay lui & Quy hoạch động',
    chapterAccent: 'rose',
    difficulty: 'Nâng cao',
    quickSummary:
      '• Quay lui: Chọn -> Gọi đệ quy -> BỎ CHỌN (Unmark/Pop) để hoàn tác trạng thái.\n' +
      '• Top-down Memoization: Khởi tạo mảng memo = -1 (tránh trùng đáp án hợp lệ 0).\n' +
      '• Bottom-up DP (Balo 0/1 1D): Duyệt sức chứa NGƯỢC từ W về w[i] để mỗi vật chỉ chọn 1 lần.\n' +
      '• Stress-test: Viết 1 hàm "trâu" Quay lui O(2^N) để đối chiếu với DP trên 1000 test ngẫu nhiên nhỏ.',
    commonPitfalls: [
      'Quay lui quên hoàn tác `used[i] = false;` / `cur.pop_back();` sau lời gọi đệ quy -> mất sạch nhánh tổ hợp/hoán vị.',
      'Khởi tạo bảng nhớ DP `memo` bằng `0` trong bài đếm số cách hoặc chi phí nhỏ nhất (vì `0` có thể là kết quả đã tính hợp lệ -> khiến vẫn chạy lặp thành TLE $O(2^N)$!). Phải điền `-1`.',
      'Balo 0/1 bản 1 chiều `dp[cap]` nhưng viết vòng `for (cap = w[i]; cap <= W; ++cap)` duyệt XUÔI -> biến thành bài Balo vô hạn (chọn 1 món nhiều lần)!',
      'Đệ quy Top-down $N = 10^5$ tầng trên bảng lớn gây tràn Stack Overflow (RE) -> cần viết Bottom-up bằng vòng lặp `for`.',
    ],
    theoryMarkdown: `# 1. Quay lui (Backtracking) & Đệ quy có nhớ (Memoization)

> **Mạch kiến thức:** Đây là **bài tổng kết đỉnh cao** của toàn bộ lộ trình 22 bài! Kết hợp **Đệ quy (Bài 10)**, **Phân tích Big-O (Bài 17)** và bài toán ghép cặp 2 người (**Bài 21**), bạn sẽ mở rộng sang bài toán tổng quát: **chọn một nhóm nhiều người tối ưu** bằng bộ ba kỹ thuật **Quay lui → Đệ quy có nhớ (Memoization) → Quy hoạch động Bottom-up (DP)**.

Khi gặp bài toán liệt kê hết mọi cấu hình ($N \\le 12$ hoặc $N \\le 20$), ta dùng mẫu khung 3 bước bất biến của **Quay lui**:

\`\`\`cpp
void backtrack(int step) {
    if (step == n) { /* ghi nhận nghiệm */ return; }
    for (int choice : candidates) {
        if (!valid(choice)) continue;
        apply(choice);        // 1. Ghi nhận trạng thái
        backtrack(step + 1);  // 2. Đi sâu
        undo(choice);         // 3. Hoàn tác trạng thái (QUAN TRỌNG NHẤT!)
    }
}
\`\`\`

### Cầu nối sang Đệ quy có nhớ (Top-down DP)
Nếu cùng một trạng thái \`(i, rem)\` bị gọi lại hàng tỷ lần, ta **lưu kết quả ngay khi tính xong**:
- Luôn điền bảng \`memo\` bằng **\`-1\`** (\`memset(memo, -1, sizeof(memo))\` hoặc \`fill\`), **tuyệt đối không điền \`0\`** vì bản thân số \`0\` cũng có thể là đáp án đã tính xong!

---

## 2. Chặng 9b · Bottom-up DP & 3 Câu hỏi thiết kế

Trước khi gõ một dòng code DP nào, hãy trả lời thành tiếng:
1. **Trạng thái (\`dp[...]\`) đại diện cho cái gì?** (Ví dụ: \`dp[w]\` = tổng giá trị lớn nhất khi sức chứa tối đa là \`w\`).
2. **Trường hợp cơ sở (\`Base case\`)?** (\`dp[0] = 0\`).
3. **Công thức chuyển trạng thái & thứ tự duyệt vòng lặp?**
   - **Balo 0/1 (Mỗi vật chọn tối đa 1 lần):** \`for (int w = W; w >= weight[i]; --w)\` (duyệt **NGƯỢC**).
   - **Balo vô hạn / Đổi tiền không giới hạn (Chọn 1 vật nhiều lần):** \`for (int w = coin[i]; w <= S; ++w)\` (duyệt **XUÔI**).

---

## 3. Stress-Testing (Cách tự tìm ra test sai khi bị WA!)

Khi code DP dài bị **WA** trên hệ thống chấm mà không thấy test ẩn:
1. Giữ nguyên code \`solveFast(test)\` và viết thêm 1 hàm \`solveBrute(test)\` dùng Quay lui đơn giản ($N \\le 8$).
2. Cho chạy vòng lặp 1.000 test nhỏ ngẫu nhiên ($N \\in [1, 7]$) để so \`solveFast != solveBrute\`.
3. Chỉ sau vài mili-giây, bạn tự in ra được ngay test case nhỏ nhất làm code mình sai!`,
    workedExamples: [
      {
        title: 'Ví dụ 1: Quay lui sinh Tập con có tổng đúng bằng S ($N \\le 20$)',
        scenario: 'Kiểm tra và đếm số tập con (không rỗng hoặc tổng bằng $S$) bằng Quay lui + cắt tỉa.',
        code: `#include <iostream>
#include <vector>
using namespace std;

int n; long long S, ways = 0;
vector<long long> a;

void dfs(int i, long long cur) {
    if (i == n) {
        if (cur == S) ways++;
        return;
    }
    dfs(i + 1, cur);          // Không chọn a[i]
    dfs(i + 1, cur + a[i]);   // Chọn a[i]
}

int main() {
    if (!(cin >> n >> S)) return 0;
    a.resize(n);
    for (int i = 0; i < n; ++i) cin >> a[i];
    dfs(0, 0);
    cout << ways << "\\n";
    return 0;
}`,
        input: '4 5\n1 2 3 2',
        output: '3',
        explanation: '3 cách: `{2(vị trí 2), 3}`, `{3, 2(vị trí 4)}` và `{1, 2, 2}`.',
      },
      {
        title: 'Ví dụ 2: Dãy con tăng dài nhất (LIS) bản Bottom-up DP $O(N^2)$',
        scenario: 'Tìm độ dài dãy con tăng nghiêm ngặt dài nhất trong mảng $n$ số nguyên.',
        code: `#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

int main() {
    int n;
    if (!(cin >> n) || n <= 0) return 0;
    vector<int> a(n);
    for (int i = 0; i < n; ++i) cin >> a[i];
    vector<int> dp(n, 1);
    int ans = 1;
    for (int i = 0; i < n; ++i) {
        for (int j = 0; j < i; ++j) {
            if (a[j] < a[i]) {
                dp[i] = max(dp[i], dp[j] + 1);
            }
        }
        ans = max(ans, dp[i]);
    }
    cout << ans << "\\n";
    return 0;
}`,
        input: '6\n10 9 2 5 3 7',
        output: '3',
        explanation: 'Dãy con `[2, 5, 7]` hoặc `[2, 3, 7]` đều có độ dài 3.',
      },
    ],
    comparisonTable: {
      title: 'Chọn kỹ thuật giữa Quay lui, Top-down Memoization và Bottom-up DP',
      headers: ['Kỹ thuật', 'Khi nào dùng?', 'Điểm mạnh', 'Điểm yếu / Bẫy cần tránh'],
      rows: [
        ['Quay lui (Backtracking)', 'Liệt kê cấu hình, $N \\le 20$', 'Dễ viết, tự nhiên, dùng viết hàm trâu Stress-test', 'Dễ TLE $O(2^N)$ nếu quên nhánh cận hoặc $N > 20$'],
        ['Đệ quy có nhớ (Top-down)', 'Trạng thái thưa, dễ nghĩ từ lớn -> nhỏ', 'Chỉ tính các trạng thái thực sự chạm tới', 'Quên khởi tạo `memo = -1`; dễ RE Stack Overflow nếu sâu $> 10^5$'],
        ['Bottom-up DP (Bảng lặp)', 'Bài tối ưu chuẩn ($N \\cdot W \\le 10^7$)', 'Không tốn Call Stack, chạy nhanh nhất, dễ nén bộ nhớ 1D', 'Dễ nhầm thứ tự vòng lặp (duyệt xuôi vs duyệt ngược)'],
      ],
    },
    mindmapNodes: [
      { label: 'Chặng 9a · Quay lui & Memo', children: ['Chọn -> Đệ quy -> Hoàn tác (undo)', 'Khởi tạo memo = -1 (tránh trùng 0)'] },
      { label: 'Chặng 9b · Bottom-up DP', children: ['Định nghĩa dp[], Base case, Transition', 'Balo 0/1 duyệt NGƯỢC · Đổi tiền duyệt XUÔI'] },
      { label: 'Stress-Testing', children: ['So DP với Quay lui trâu trên N <= 7'] },
    ],
    exercises: [
      mkCppMcq(
        'cpp-12-q1',
        'medium',
        'Quiz · Balo 0/1 1D',
        'Bẫy duyệt xuôi biến 0/1 Knapsack thành Unbounded',
        'Trong bài Balo 0/1 (mỗi món chỉ được chọn tối đa 1 lần), điều gì xảy ra nếu ta viết `for (int w = weight[i]; w <= W; ++w) dp[w] = max(dp[w], dp[w - weight[i]] + val[i]);`?',
        [
          'Mỗi món có thể bị lấy lặp nhiều lần; phải duyệt ngược `W .. w[i]`',
          'Thuật toán vẫn chạy đúng kết quả nhưng nhanh gấp đôi bình thường',
          'Chắc chắn lỗi truy cập mảng chỉ số âm tại `w - weight[i]`',
          'Kết quả quy hoạch động `dp[W]` luôn luôn trả về bằng `0`',
        ],
        0,
        [
          'Đúng: Duyệt ngược `for (int w = W; w >= weight[i]; --w)` giúp vế phải `dp[w - weight[i]]` hoàn toàn là giá trị của thế hệ món `i - 1` trước đó.',
          'Sai: Sẽ bị WA nặng ở hầu hết mọi test.',
          'Sai: Vì điều kiện bắt đầu từ `weight[i]` nên hiệu không âm.',
          'Sai: Giá trị thậm chí bị phình to hơn đáp án thật.',
        ],
        'Thử chạy tay với đúng 1 món nặng `2`, giá trị `10`, sức chứa `W = 4` khi duyệt xuôi từ `2 -> 4`.',
        'Balo 0/1 (chọn tối đa 1 lần) $\\Rightarrow$ duyệt **NGƯỢC** `W .. weight[i]`. Balo vô hạn / Đổi xu (chọn vô hạn lần) $\\Rightarrow$ duyệt **XUÔI**.'
      ),
      mkCppMcq(
        'cpp-12-q2',
        'medium',
        'Quiz · Top-down Memoization',
        'Khởi tạo bảng memo bằng 0 vs -1',
        'Khi làm bài đếm số cách đạt tổng `S` bằng Top-down DP (`memo[i][s]`), tại sao khởi tạo bảng `memo` bằng `0` lại có thể làm code chạy chậm kinh hoàng tới TLE $O(2^N)$?',
        [
          'Vì giá trị `0` chiếm dụng gấp đôi RAM so với số `-1`',
          'Vì nhánh vô nghiệm trả `0` bị tưởng nhầm là chưa tính; cần `-1`',
          'Vì hàm `memset(memo, -1, sizeof(memo))` không hợp lệ trong C++',
          'Vì hàm đệ quy Top-down bị cấm trả về giá trị nguyên `0`',
        ],
        1,
        [
          'Sai: Cùng là `int`/`long long` chiếm kích thước như nhau.',
          'Đúng: Trạng thái vô nghiệm trả về `0`, nếu `if (memo[i][s] != 0) return ...` thì mỗi lần quay lại nhánh vô nghiệm nó vẫn chạy lại toàn bộ cây con!',
          'Sai: `memset(..., -1, ...)` gán chuẩn mọi byte thành `0xFF` tức số nguyên `-1` trong hệ bù 2.',
          'Sai: Đệ quy vẫn trả `0` bình thường.',
        ],
        'Chuyện gì xảy ra nếu một nhánh không có nghiệm trả về `0` và ta lại kiểm tra `if (memo[...] != 0)`?',
        'Bảng `memo` của bài đếm/tối ưu luôn khởi tạo bằng **giá trị lính canh ngoài miền nghiệm** (`-1`).'
      ),
      mkCppMcq(
        'cpp-12-q3',
        'easy',
        'Quiz · Quay lui',
        'Hậu quả của việc quên pop_back / unmark',
        'Trong hàm quay lui sinh mọi hoán vị dùng mảng đánh dấu `used[]` và `cur.push_back(x)`, nếu quên `used[x] = false; cur.pop_back();` sau lời gọi đệ quy thì sao?',
        [
          'Vẫn sinh đủ mọi hoán vị nhưng bị đảo ngược thứ tự từ điển',
          'Chỉ bị sai kết quả ở những test có kích thước `n` là số chẵn',
          'Trình biên dịch tự động khôi phục mảng `used` khi thoát hàm',
          'Chỉ ra 1 hoán vị đầu rồi mất các nhánh sau / dư kích thước `cur`',
        ],
        3,
        [
          'Sai: Thiếu gần như toàn bộ hoán vị hợp lệ.',
          'Sai: Sai ở mọi $n \\ge 2$.',
          'Sai: Chỉ biến cục bộ truyền tham trị mới tự khôi phục; biến chia sẻ (`used`, `cur`) bắt buộc hoàn tác bằng tay.',
          'Đúng: Biến `used` và `vector cur` được chia sẻ toàn cục hoặc truyền tham chiếu nên trạng thái bẩn dính sang mọi anh em khác.',
        ],
        'Mảng `used[]` là biến dùng chung xuyên suốt cả cây đệ quy.',
        'Quy tắc sắt của Backtracking: mỗi dòng thay đổi trạng thái trước lời gọi đệ quy phải có đúng 1 dòng hoàn tác đối xứng ngay bên dưới.'
      ),
      mkCppMcq(
        'cpp-12-q4',
        'medium',
        'Quiz · Stress-test',
        'Cách dùng Stress-testing dò lỗi WA nhanh nhất',
        'Bạn code một thuật toán Quy hoạch động tối ưu nhưng bị **WA** trên hệ thống chấm mà không xem được test ẩn. Bước xử lý thực chiến hiệu quả nhất là gì?',
        [
          'Đoán mò rồi sửa ngẫu nhiên 3–4 chỗ nộp lại liên tục trên máy chấm',
          'Tăng giới hạn cấp phát mảng lên $10^8$ phần tử để tránh thiếu chỗ',
          'Viết hàm Quay lui trâu đối chiếu 1000 test nhỏ tìm ra test sai',
          'Đổi toàn bộ kiểu số nguyên `int` sang kiểu số thực `float` 32-bit',
        ],
        2,
        [
          'Sai: Nộp mò rất tốn thời gian và dễ tạo thêm lỗi mới.',
          'Sai: Tăng mảng chỉ tốn RAM / dễ MLE.',
          'Đúng: Đây là kỹ năng chuẩn của lập trình viên thi đấu (Stress-test): test nhỏ `N <= 7` cực dễ tìm ra chính xác chỗ công thức DP bị lệch.',
          'Sai: Đổi sang `float` còn gây sai số.',
        ],
        'Làm sao tự tạo ra một test case nhỏ nhìn bằng mắt thường thấy ngay chỗ code DP tính sai?',
        'Luôn tự viết `brute` đơn giản đối chiếu với `fast` trên test nhỏ sinh ngẫu nhiên khi gặp WA bí ẩn.'
      ),
      {
        id: 'cpp-12-e1',
        difficulty: 'easy',
        title: 'Quay lui: Đếm số tập con có tổng đúng bằng S',
        prompt:
          'Cho $n$ số nguyên dương ($1 \\le n \\le 20$) và tổng mục tiêu $S$. Hãy đếm **số lượng tập con** (mỗi phần tử chọn tối đa 1 lần) sao cho tổng các phần tử trong tập con đó đúng bằng $S$.\n\n*Lưu ý:* Với $S = 0$, tập rỗng cũng được tính là 1 cách.',
        hint: 'Dùng Quay lui `dfs(idx, curSum)`: ở mỗi vị trí `idx`, thử nhánh không chọn `a[idx]` và nhánh chọn `a[idx]` (có thể cắt tỉa nếu `curSum > S` vì các số đều dương).',
        solutionMarkdown:
          '```cpp\nvoid dfs(int i, long long sum) {\n    if (sum > S) return; // Nhánh cận do a[i] > 0\n    if (i == n) { if (sum == S) ans++; return; }\n    dfs(i + 1, sum);\n    dfs(i + 1, sum + a[i]);\n}\n```',
        codeExercise: {
          language: 'cpp',
          starterCode: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    long long S;
    if (!(cin >> n >> S)) return 0;
    vector<long long> a(n);
    for (int i = 0; i < n; ++i) cin >> a[i];

    // TODO: Quay lui đếm số tập con có tổng == S

    return 0;
}
`,
          sampleSolution: `#include <iostream>
#include <vector>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    long long S;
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
          testCases: [
            { label: 'Mẫu cơ bản', input: '4 5\n1 2 3 2', expectedOutput: '3' },
            { label: 'Tổng S = 0 (tập rỗng)', input: '3 0\n2 4 6', expectedOutput: '1' },
            { label: 'Không chọn được tập nào', input: '3 7\n2 4 6', expectedOutput: '0' },
          ],
        },
      },
      {
        id: 'cpp-12-e2',
        difficulty: 'medium',
        title: 'Đổi xu tối thiểu (Coin Change DP)',
        prompt:
          'Cho $n$ mệnh giá tiền xu ($1 \\le n \\le 100$) và số tiền mục tiêu $S$ ($1 \\le S \\le 10^4$). Mỗi loại xu có thể dùng **vô hạn lần**. Hãy tìm **số đồng xu ít nhất** để tạo đúng số tiền $S$. Nếu không thể đổi được, in `-1`.',
        hint: 'Đặt `dp[x]` là số xu tối thiểu để tạo ra tổng `x`. Khởi tạo `dp` bằng `INF = 1e9`, `dp[0] = 0`. Vì mỗi xu được dùng nhiều lần, duyệt `x` XUÔI từ `coin` đến `S`.',
        solutionMarkdown:
          '```cpp\nconst int INF = 1e9;\nvector<int> dp(S + 1, INF);\ndp[0] = 0;\nfor (int c : coins)\n    for (int x = c; x <= S; ++x)\n        dp[x] = min(dp[x], dp[x - c] + 1);\n```',
        codeExercise: {
          language: 'cpp',
          starterCode: `#include <iostream>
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

    // TODO: Bottom-up DP tìm số đồng xu tối thiểu (in -1 nếu không đổi được)

    return 0;
}
`,
          sampleSolution: `#include <iostream>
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
            if (dp[x - c] + 1 < dp[x]) {
                dp[x] = dp[x - c] + 1;
            }
        }
    }
    cout << (dp[S] >= INF ? -1 : dp[S]) << "\\n";
    return 0;
}
`,
          testCases: [
            { label: 'Bẫy tham lam (1, 3, 4 đổi 6 = 3+3)', input: '3 6\n1 3 4', expectedOutput: '2' },
            { label: 'Không đổi được', input: '2 7\n2 4', expectedOutput: '-1' },
            { label: 'Đủ mệnh giá chuẩn', input: '3 11\n1 2 5', expectedOutput: '3' },
          ],
        },
      },
      {
        id: 'cpp-12-e3',
        difficulty: 'hard',
        title: 'Dãy con tăng dài nhất (LIS) — Bottom-up DP',
        prompt:
          'Cho mảng $n$ số nguyên ($1 \\le n \\le 2000$, $|a_i| \\le 10^9$). Hãy tìm độ dài của **dãy con tăng nghiêm ngặt** dài nhất (không bắt buộc liên tiếp).',
        hint: 'Đặt `dp[i]` là độ dài LIS kết thúc tại chỉ số `i` (khởi tạo mọi `dp[i] = 1`). Với mỗi `j < i`, nếu `a[j] < a[i]` thì cập nhật `dp[i] = max(dp[i], dp[j] + 1)`.',
        solutionMarkdown:
          'Độ phức tạp $O(N^2)$ dễ hiểu, không tràn stack với $N \\le 2000$. Đáp án là `max(dp[i])`.',
        codeExercise: {
          language: 'cpp',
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

    // TODO: Tính độ dài dãy con tăng nghiêm ngặt dài nhất

    return 0;
}
`,
          sampleSolution: `#include <iostream>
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
            if (a[j] < a[i]) {
                dp[i] = max(dp[i], dp[j] + 1);
            }
        }
        ans = max(ans, dp[i]);
    }
    cout << ans << "\\n";
    return 0;
}
`,
          testCases: [
            { label: 'Mẫu chuẩn', input: '6\n10 9 2 5 3 7', expectedOutput: '3' },
            { label: 'Mảng giảm dần (không có cặp tăng)', input: '5\n9 7 5 3 1', expectedOutput: '1' },
            { label: 'Bẫy phần tử bằng nhau (phải tăng nghiêm ngặt)', input: '5\n2 2 2 2 2', expectedOutput: '1' },
          ],
        },
      },
    ],
  },
];

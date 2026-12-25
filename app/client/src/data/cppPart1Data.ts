import { CurriculumLesson } from './curriculumData';

export const CPP_PART1_LESSONS: CurriculumLesson[] = [
  // ==================== BÀI 1 ====================
  {
    id: 'cpp-1',
    trackId: 'cpp',
    order: 4,
    title: 'Bài 04: Cấu trúc chương trình C++, Nhập/Xuất (cin/cout) & Fast I/O',
    summary:
      'Nắm vững khung chương trình C++17 chuẩn, cách đọc/ghi dữ liệu bằng cin/cout, ký tự thoát, định dạng số thực với iomanip và kỹ thuật Fast I/O chống TLE.',
    estimatedMinutes: 15,
    chapterId: 'ch1',
    chapterTitle: 'Chặng 1: Nền tảng C++17',
    chapterAccent: 'indigo',
    difficulty: 'Cơ bản',
    diagramId: 'cpp-io-flow',
    visualCaption:
      'Luồng dữ liệu chuẩn trong C++: bàn phím đi qua bộ đệm vào biến nhờ cin >>, kết quả từ biến qua cout << ra màn hình; Fast I/O ngắt đồng bộ C/C++ để tăng tốc gấp nhiều lần.',
    illustrationPrompt:
      'Clean flat educational diagram of C++ standard input output stream: Keyboard arrow into cin >> variables inside CPU main() box, arrow out via cout << buffer to Console screen, with a lightning icon showing Fast I/O sync_with_stdio(false), modern indigo and slate palette, minimalist vector style.',
    quickSummary:
      'Mọi chương trình C++ bắt đầu từ int main(). Dùng cin >> để nhập, cout << để xuất, "\\n" thay cho endl để không làm chậm I/O, fixed << setprecision(k) để làm tròn k chữ số thập phân, và thêm ios::sync_with_stdio(false); cin.tie(nullptr); khi dữ liệu lớn.',
    theoryMarkdown: `# Cấu trúc chương trình C++, Nhập/Xuất & Fast I/O

> **Mạch kiến thức:** Ở Chặng 0 (Bài 01–03), bạn đã quen đọc lỗi biên dịch, trace tay và hoàn thành Máy tính CLI đầu tay bằng \`cin/cout\`. Từ **Bài 04**, ta chính thức mổ xẻ bài bản luồng nhập/xuất C++17, định dạng số thực và kỹ thuật **Fast I/O** để dùng xuyên suốt toàn khóa.

Một chương trình C++ chuẩn luôn gồm 3 phần rõ ràng: **khai báo thư viện tiền xử lý**, **không gian tên** và **hàm chính \`int main()\`** — nơi hệ điều hành bắt đầu chạy từng dòng lệnh của bạn.

## 1. Khung chương trình C++17 chuẩn

\`\`\`cpp
#include <iostream>   // Cung cấp cin, cout
#include <iomanip>    // Cung cấp fixed, setprecision, setw, setfill
using namespace std;  // Giúp viết cin, cout ngắn gọn thay vì std::cin, std::cout

int main() {
    cout << "Xin chao C++17!\\n";
    return 0;         // Báo hệ điều hành chương trình kết thúc thành công
}
\`\`\`

- \`#include <iostream>\`: nạp thư viện nhập/xuất luồng chuẩn (**Input/Output Stream**).
- \`#include <iomanip>\`: nạp bộ công cụ định dạng hiển thị (**I/O Manipulators**) như làm tròn chữ số thập phân hay chèn số \`0\` ở đầu.
- \`using namespace std;\`: cho phép gọi trực tiếp \`cin\`, \`cout\`, \`fixed\` thuộc không gian tên chuẩn \`std\`.
- \`int main()\`: điểm khởi chạy duy nhất của chương trình; \`return 0;\` báo mã thoát \`0\` (không có lỗi).

## 2. Luồng nhập \`cin >>\` và luồng xuất \`cout <<\`

Hãy nhớ mẹo nhìn chiều mũi tên — **dữ liệu luôn chảy theo chiều mũi tên**:

- **Nhập (\`cin >>\`)**: dữ liệu chảy **từ bàn phím vào biến**. Có thể nhập liên tiếp nhiều biến: \`cin >> a >> b;\`. Toán tử \`>>\` tự động bỏ qua khoảng trắng, dấu tab và ký tự xuống dòng.
- **Xuất (\`cout <<\`)**: dữ liệu chảy **từ biến/chuỗi ra màn hình**. Có thể ghép nối liên tiếp: \`cout << "Tong = " << a + b << "\\n";\`.
- Thời gian đọc/ghi mỗi giá trị cơ bản là $O(1)$; đọc/ghi $n$ phần tử tốn $O(n)$.

## 3. Ký tự thoát (Escape Sequences)

| Ký tự thoát | Ý nghĩa | Ví dụ trong \`cout\` | Kết quả hiển thị |
| --- | --- | --- | --- |
| \`\\n\` | Xuống dòng mới (newline) | \`cout << "A\\nB";\` | Dòng 1: \`A\`, Dòng 2: \`B\` |
| \`\\t\` | Khoảng cách Tab ngang (căn cột) | \`cout << "Ten\\tDiem";\` | \`Ten     Diem\` |
| \`\\"\` | In dấu ngoặc kép \`"\` bên trong chuỗi | \`cout << "\\"C++\\"";\` | \`"C++"\` |
| \`\\\\\` | In một dấu gạch chéo ngược \`\\\` | \`cout << "C:\\\\cpp";\` | \`C:\\cpp\` |

## 4. Vì sao nên dùng \`"\\n"\` thay vì \`endl\`?

Cả \`"\\n"\` và \`endl\` đều xuống dòng, nhưng \`endl\` còn **ép xả bộ đệm (\`flush\`)** ngay lập tức xuống màn hình hoặc tệp đầu ra.
- Với $n = 10^5$ dòng in ra, gọi \`endl\` sẽ kích hoạt $10^5$ lần xả bộ đệm hệ thống, dễ gây **TLE (Time Limit Exceeded)**.
- Dùng \`"\\n"\` gom dữ liệu vào bộ đệm rồi ghi theo lô, nhanh hơn nhiều lần trong lập trình thi đấu và bài tập lớn.

## 5. Định dạng số thực với \`<iomanip>\`

Để in đúng $k$ chữ số sau dấu phẩy thập phân (ví dụ $k = 2$ cho tiền tệ hoặc điểm số), luôn đi kèm cặp \`fixed\` và \`setprecision(k)\`:

\`\`\`cpp
double avg = 8.66667;
cout << fixed << setprecision(2) << avg << "\\n"; // In ra: 8.67
\`\`\`

> **Lưu ý:** Một khi đã đặt \`cout << fixed << setprecision(2)\`, thiết lập này có hiệu lực cho mọi số thực in sau đó cho đến khi bạn thay đổi \`setprecision(...)\`.

## 6. Kỹ thuật Fast I/O (Tăng tốc nhập/xuất)

Mặc định, C++ đồng bộ \`cin\`/\`cout\` với \`scanf\`/\`printf\` của ngôn ngữ C và buộc \`cout\` tự xả bộ đệm mỗi lần bạn gọi \`cin\`. Để đạt tốc độ tối đa khi xử lý $n \\approx 10^5 \\dots 10^6$ phần tử, đặt 2 dòng sau ở đầu \`main()\`:

\`\`\`cpp
ios::sync_with_stdio(false);
cin.tie(nullptr);
\`\`\`

- \`ios::sync_with_stdio(false);\`: ngắt đồng bộ với thư viện I/O của C (\`stdio\`).
- \`cin.tie(nullptr);\`: tháo ràng buộc xả \`cout\` trước mỗi lệnh \`cin\`.
`,
    workedExamples: [
      {
        title: 'Ví dụ 1: In phiếu thông tin sinh viên ngay ngắn bằng \\t, \\n và \\"',
        scenario:
          'In ra một thẻ thông tin sinh viên gồm tiêu đề có ngoặc kép, các cột căn thẳng hàng bằng \\t và đường dẫn thư mục chứa dấu \\\\.',
        code: `#include <iostream>
using namespace std;

int main() {
    cout << "=== THE \\"SINH VIEN\\" ===\\n";
    cout << "Ho ten\\t\\tMSSV\\t\\tLop\\n";
    cout << "Nguyen An\\t2401001\\t\\tCNTT-01\\n";
    cout << "Thu muc bai tap: C:\\\\Study\\\\CPP\\n";
    return 0;
}`,
        output: `=== THE "SINH VIEN" ===
Ho ten\t\tMSSV\t\tLop
Nguyen An\t2401001\t\tCNTT-01
Thu muc bai tap: C:\\Study\\CPP`,
        explanation:
          'Bước 1: Chuỗi \\" giúp in dấu ngoặc kép quanh chữ SINH VIEN mà không làm kết thúc chuỗi sớm.\nBước 2: Mỗi ký tự \\t đẩy con trỏ tới điểm dừng tab kế tiếp để thẳng cột.\nBước 3: Hai dấu \\\\ trong code sẽ được trình biên dịch hiểu là một dấu \\ khi in đường dẫn Windows.\nBước 4: Kết thúc mỗi dòng bằng \\n giúp xuống dòng nhanh và gọn.',
      },
      {
        title: 'Ví dụ 2: Tính hóa đơn quán cà phê làm tròn 2 chữ số thập phân',
        scenario:
          'Nhập đơn giá 1 ly cà phê P (nghìn đồng) và số lượng Q. Tính tạm tính, thuế VAT 10% và tổng thanh toán, tất cả hiển thị đúng 2 chữ số thập phân.',
        code: `#include <iostream>
#include <iomanip>
using namespace std;

int main() {
    double price;
    int qty;
    cin >> price >> qty;

    double subtotal = price * qty;
    double vat = subtotal * 0.10;
    double total = subtotal + vat;

    cout << fixed << setprecision(2);
    cout << "Tam tinh: " << subtotal << "\\n";
    cout << "VAT 10% : " << vat << "\\n";
    cout << "Tong    : " << total << "\\n";
    return 0;
}`,
        input: '29.5 3',
        output: `Tam tinh: 88.50
VAT 10% : 8.85
Tong    : 97.35`,
        explanation:
          'Bước 1: cin >> price >> qty đọc lần lượt 29.5 vào biến double price và 3 vào biến int qty.\nBước 2: Tính subtotal = 29.5 × 3 = 88.5, vat = 88.5 × 0.10 = 8.85, và total = 88.5 + 8.85 = 97.35.\nBước 3: Gọi cout << fixed << setprecision(2) một lần duy nhất để mọi số thực sau đó đều giữ đúng 2 chữ số thập phân (88.5 trở thành 88.50).',
      },
      {
        title: 'Ví dụ 3: Đổi tổng số giây S sang định dạng Giờ:Phút:Giây có Fast I/O',
        scenario:
          'Cho tổng số giây S (0 <= S <= 86399). Quy đổi sang H = floor(S/3600), M = floor((S mod 3600)/60), s = S mod 60 và in dạng HH:MM:SS kèm Fast I/O.',
        code: `#include <iostream>
#include <iomanip>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int S;
    cin >> S;

    int H = S / 3600;
    int rem = S % 3600;
    int M = rem / 60;
    int sec = rem % 60;

    cout << setfill('0')
         << setw(2) << H << ":"
         << setw(2) << M << ":"
         << setw(2) << sec << "\\n";
    return 0;
}`,
        input: '3665',
        output: '01:01:05',
        explanation:
          'Bước 1: Kích hoạt Fast I/O ở đầu main() bằng ios::sync_with_stdio(false); cin.tie(nullptr);.\nBước 2: Với S = 3665, số giờ H = floor(3665 / 3600) = 1, phần dư rem = 3665 mod 3600 = 65 giây.\nBước 3: Số phút M = floor(65 / 60) = 1, số giây lẻ sec = 65 mod 60 = 5.\nBước 4: setfill(\'0\') kết hợp setw(2) trước mỗi số giúp đệm thêm chữ số 0 phía trước các số nhỏ hơn 10 để in chuẩn 01:01:05.',
      },
    ],
    comparisonTable: {
      title: 'So sánh các kỹ thuật Nhập/Xuất & Định dạng trong C++',
      headers: ['Kỹ thuật', 'Cú pháp', 'Tốc độ / Hiệu ứng', 'Khi nào nên dùng'],
      rows: [
        [
          'Xuống dòng nhanh',
          '`cout << x << "\\n";`',
          'Nhanh ($O(1)$, không ép flush)',
          'Mặc định dùng cho mọi bài tập và lập trình thi đấu',
        ],
        [
          'Xuống dòng + xả đệm',
          '`cout << x << endl;`',
          'Chậm khi in $10^5$ dòng do flush liên tục',
          'Chỉ dùng khi cần xem log thời gian thực (interactive)',
        ],
        [
          'Làm tròn cố định',
          '`cout << fixed << setprecision(2)`',
          'Giữ chính xác $2$ chữ số sau dấu phẩy',
          'In điểm trung bình, tiền tệ, diện tích, khoảng cách',
        ],
        [
          'Fast I/O',
          '`ios::sync_with_stdio(false); cin.tie(nullptr);`',
          'Tăng tốc `cin`/`cout` ngang `scanf`/`printf`',
          'Mọi bài có dữ liệu lớn ($n \\ge 10^5$)',
        ],
      ],
    },
    commonPitfalls: [
      'Lạm dụng endl bên trong vòng lặp lớn (10^5–10^6 dòng) gây xả bộ đệm liên tục và dẫn đến TLE dù thuật toán đúng $O(n)$.',
      'Viết ngược mũi tên luồng (cin << x hoặc cout >> x): hãy nhớ dữ liệu đi từ cin vào biến (>>) và từ biến ra cout (<<).',
      'Quên từ khóa fixed trước setprecision(2) khiến C++ chỉ in 2 chữ số có nghĩa (VD: 123.45 bị in thành 1.2e+02) thay vì 2 chữ số thập phân.',
      'Đã tắt đồng bộ ios::sync_with_stdio(false) nhưng vẫn trộn lẫn scanf/printf chung với cin/cout làm thứ tự xuất ra màn hình bị đảo lộn.',
    ],
    exercises: [
      {
        id: 'cpp-1-e1',
        difficulty: 'easy',
        title: 'In lời chào kèm ký tự thoát',
        prompt:
          'Nhập vào một tên `name` (không chứa khoảng trắng) và năm sinh `year` (số nguyên). Hãy in ra đúng 2 dòng:\n- Dòng 1: `Xin chao "<name>"!`\n- Dòng 2: `Nam sinh: <year>`',
        hint: 'Dùng `string name; int year; cin >> name >> year;` và ký tự thoát `\\"` để in dấu ngoặc kép.',
        solutionMarkdown: `Đọc chuỗi không dấu cách bằng \`string\` và số nguyên bằng \`int\`, sau đó dùng ký tự thoát \`\\"\` và \`\\n\` để in đúng định dạng.\n\n\`\`\`cpp\n#include <iostream>\n#include <string>\nusing namespace std;\n\nint main() {\n    string name;\n    int year;\n    if (cin >> name >> year) {\n        cout << "Xin chao \\"" << name << "\\"!\\n";\n        cout << "Nam sinh: " << year << "\\n";\n    }\n    return 0;\n}\n\`\`\``,
        codeExercise: {
          language: 'cpp',
          starterCode: `#include <iostream>
#include <string>
using namespace std;

int main() {
    string name;
    int year;
    if (cin >> name >> year) {
        // In ra 2 dong theo dung mau de bai
        
    }
    return 0;
}`,
          sampleSolution: `#include <iostream>
#include <string>
using namespace std;

int main() {
    string name;
    int year;
    if (cin >> name >> year) {
        cout << "Xin chao \\"" << name << "\\"!\\n";
        cout << "Nam sinh: " << year << "\\n";
    }
    return 0;
}`,
          testCases: [
            { label: 'Sinh viên An', input: 'An 2006', expectedOutput: 'Xin chao "An"!\nNam sinh: 2006' },
            { label: 'Sinh viên Minh', input: 'Minh 2005', expectedOutput: 'Xin chao "Minh"!\nNam sinh: 2005' },
            { label: 'Tên Coder', input: 'Coder 2000', expectedOutput: 'Xin chao "Coder"!\nNam sinh: 2000' },
          ],
        },
      },
      {
        id: 'cpp-1-e2',
        difficulty: 'medium',
        title: 'Chu vi và diện tích hình tròn',
        prompt:
          'Nhập bán kính thực $R$ ($0 < R \\le 10^4$). Với $\\pi = 3.141592653589793$, hãy tính chu vi $C = 2\\pi R$ và diện tích $S = \\pi R^2$. In $C$ và $S$ trên cùng 1 dòng cách nhau bởi 1 dấu cách, làm tròn đúng 2 chữ số thập phân.',
        hint: 'Khai báo `const double PI = 3.141592653589793;` và dùng `cout << fixed << setprecision(2) << C << " " << S << "\\n";`.',
        solutionMarkdown: `Dùng hằng số \`PI\` với kiểu \`double\` để đảm bảo độ chính xác $O(1)$, kết hợp \`fixed << setprecision(2)\` từ thư viện \`<iomanip>\`.\n\n\`\`\`cpp\n#include <iostream>\n#include <iomanip>\nusing namespace std;\n\nint main() {\n    const double PI = 3.141592653589793;\n    double r;\n    if (cin >> r) {\n        double c = 2.0 * PI * r;\n        double s = PI * r * r;\n        cout << fixed << setprecision(2) << c << " " << s << "\\n";\n    }\n    return 0;\n}\n\`\`\``,
        codeExercise: {
          language: 'cpp',
          starterCode: `#include <iostream>
#include <iomanip>
using namespace std;

int main() {
    const double PI = 3.141592653589793;
    double r;
    if (cin >> r) {
        // Tinh chu vi C va dien tich S, in lam tron 2 chu so thap phan
        
    }
    return 0;
}`,
          sampleSolution: `#include <iostream>
#include <iomanip>
using namespace std;

int main() {
    const double PI = 3.141592653589793;
    double r;
    if (cin >> r) {
        double c = 2.0 * PI * r;
        double s = PI * r * r;
        cout << fixed << setprecision(2) << c << " " << s << "\\n";
    }
    return 0;
}`,
          testCases: [
            { label: 'Bán kính R = 1', input: '1', expectedOutput: '6.28 3.14' },
            { label: 'Bán kính R = 2.5', input: '2.5', expectedOutput: '15.71 19.63' },
            { label: 'Bán kính R = 10', input: '10', expectedOutput: '62.83 314.16' },
          ],
        },
      },
      {
        id: 'cpp-1-e3',
        difficulty: 'hard',
        title: 'Đổi tổng số giây sang định dạng HH:MM:SS',
        prompt:
          'Nhập tổng số giây nguyên không âm $S$ ($0 \\le S \\le 86399$). Hãy quy đổi sang giờ $H = \\lfloor S/3600 \\rfloor$, phút $M = \\lfloor (S \\bmod 3600)/60 \\rfloor$, giây $s = S \\bmod 60$ và in ra đúng định dạng `HH:MM:SS` (luôn đủ 2 chữ số cho mỗi thành phần, có số `0` đệm ở đầu nếu nhỏ hơn 10). Sử dụng Fast I/O.',
        hint: 'Dùng `setfill(\'0\')` cùng `setw(2)` ngay trước từng biến `h`, `m`, `s` (chú ý `setw(2)` chỉ có tác dụng cho 1 giá trị đứng ngay sau nó).',
        solutionMarkdown: `Sử dụng phép chia nguyên \`/\` và chia lấy dư \`%\` trong $O(1)$, kết hợp \`setw(2)\` và \`setfill('0')\` của \`<iomanip>\`.\n\n\`\`\`cpp\n#include <iostream>\n#include <iomanip>\nusing namespace std;\n\nint main() {\n    ios::sync_with_stdio(false);\n    cin.tie(nullptr);\n    int s;\n    if (cin >> s) {\n        int h = s / 3600;\n        int m = (s % 3600) / 60;\n        int sec = s % 60;\n        cout << setfill('0') << setw(2) << h << ":"\n             << setw(2) << m << ":" << setw(2) << sec << "\\n";\n    }\n    return 0;\n}\n\`\`\``,
        codeExercise: {
          language: 'cpp',
          starterCode: `#include <iostream>
#include <iomanip>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int s;
    if (cin >> s) {
        // Quy doi s sang HH:MM:SS va in ra
        
    }
    return 0;
}`,
          sampleSolution: `#include <iostream>
#include <iomanip>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int s;
    if (cin >> s) {
        int h = s / 3600;
        int m = (s % 3600) / 60;
        int sec = s % 60;
        cout << setfill('0')
             << setw(2) << h << ":"
             << setw(2) << m << ":"
             << setw(2) << sec << "\\n";
    }
    return 0;
}`,
          testCases: [
            { label: '3665 giây', input: '3665', expectedOutput: '01:01:05' },
            { label: '59 giây', input: '59', expectedOutput: '00:00:59' },
            { label: 'Giây cuối ngày', input: '86399', expectedOutput: '23:59:59' },
          ],
        },
      },
    ],
  },

  // ==================== BÀI 2 ====================
  {
    id: 'cpp-2',
    trackId: 'cpp',
    order: 5,
    title: 'Bài 05: Biến, Hằng số (const) & Hệ thống Kiểu dữ liệu C++',
    summary:
      'Làm chủ quy tắc đặt tên biến, hằng số const/constexpr, bảng mã ASCII của char, miền giá trị int vs long long, ép kiểu static_cast và cách chống tràn số 1LL * a * b.',
    estimatedMinutes: 20,
    chapterId: 'ch1',
    chapterTitle: 'Chặng 1: Nền tảng C++17',
    chapterAccent: 'indigo',
    difficulty: 'Cơ bản',
    diagramId: 'data-types-bits',
    visualCaption:
      'Mỗi kiểu dữ liệu chiếm số byte cố định trong bộ nhớ RAM: char/bool 1 byte (8 bit), int/float 4 bytes (32 bit), long long/double 8 bytes (64 bit).',
    illustrationPrompt:
      'Clean technical infographic showing C++ memory byte blocks for bool 1B, char 1B with ASCII chart snippet, int 4B 32-bit range, long long 8B 64-bit range, and double 8B, crisp indigo and cyan accents on light slate background.',
    quickSummary:
      'Chọn int cho số trong khoảng ±2.1×10^9, long long cho số đến ±9.2×10^18, double cho số thực chính xác cao, char lưu mã ASCII (\'0\'=48, \'A\'=65, \'a\'=97). Luôn ép kiểu 1LL * a * b khi nhân hai int lớn và static_cast<double> khi cần chia lấy phần thập phân.',
    theoryMarkdown: `# Biến, Hằng số & Toàn bộ Kiểu dữ liệu C++

> **Mạch kiến thức:** Sau khi nắm vững cách đưa dữ liệu vào/ra qua \`cin/cout\` ở **Bài 04**, câu hỏi tiếp theo là: *lưu dữ liệu đó vào loại "hộp nhớ" nào để không bị mất chữ số hay tràn RAM?* **Bài 05** hệ thống hóa toàn bộ kiểu dữ liệu và mở đường thẳng sang **Bài 06** (chống tràn số nguyên & chia làm tròn lên).

Chọn đúng kiểu dữ liệu ngay từ lúc khai báo biến là kỹ năng sống còn trong C++: nó quyết định bộ nhớ tiêu thụ và giúp bạn tránh hoàn toàn lỗi **tràn số nguyên (Integer Overflow)** cũng như **mất phần thập phân**.

## 1. Quy tắc đặt tên biến & Hằng số (\`const\` / \`constexpr\`)

- **Tên biến hợp lệ**: chỉ gồm chữ cái (\`a-z\`, \`A-Z\`), chữ số (\`0-9\`) và gạch dưới \`_\`; **không** bắt đầu bằng chữ số và **không** trùng từ khóa C++ (\`int\`, \`return\`, \`if\`...). C++ phân biệt hoa/thường (\`age\` khác \`Age\`).
- **Luôn khởi tạo biến cục bộ**: viết \`int sum = 0;\` thay vì \`int sum;\`, vì biến cục bộ chưa khởi tạo mang giá trị rác ngẫu nhiên trong RAM.
- **\`const\`**: đánh dấu giá trị không thể thay đổi sau khi khởi tạo (ví dụ \`const double PI = 3.141592653589793;\`).
- **\`constexpr\`**: mạnh hơn \`const\`, đảm bảo hằng số được tính ngay tại **thời điểm biên dịch (compile-time)** (ví dụ \`constexpr long long MOD = 1000000007;\`).

## 2. Các kiểu dữ liệu cơ bản & Miền giá trị

- **\`bool\`** ($1$ byte): chỉ nhận \`true\` ($1$) hoặc \`false\` ($0$). Mọi số khác $0$ khi ép sang \`bool\` đều thành \`true\`.
- **\`char\`** ($1$ byte): lưu 1 ký tự đơn dưới dạng số nguyên theo **bảng mã ASCII**:
  - Ký tự chữ số: \`'0' = 48\`, \`'1' = 49\`, ..., \`'9' = 57\` $\\Rightarrow$ đổi ký tự số sang số nguyên: \`c - '0'\`.
  - Chữ cái in HOA: \`'A' = 65\`, ..., \`'Z' = 90\`.
  - Chữ cái in thường: \`'a' = 97\`, ..., \`'z' = 122\`.
  - Khoảng cách giữa chữ thường và chữ HOA là đúng $97 - 65 = 32$.
- **\`int\`** ($4$ bytes = $32$ bit có dấu): miền giá trị $[-2^{31}, 2^{31} - 1] = [-2\\,147\\,483\\,648, 2\\,147\\,483\\,647] \\approx \\pm 2.1 \\times 10^9$.
- **\`long long\`** ($8$ bytes = $64$ bit có dấu): miền giá trị $[-2^{63}, 2^{63} - 1] \\approx [-9.2 \\times 10^{18}, 9.2 \\times 10^{18}]$.
- **\`float\`** ($4$ bytes): số thực chính xác đơn, chỉ giữ được khoảng $6\\text{--}7$ chữ số có nghĩa.
- **\`double\`** ($8$ bytes): số thực chính xác kép, giữ được khoảng $15\\text{--}17$ chữ số có nghĩa — **luôn ưu tiên dùng \`double\` thay vì \`float\`**.

## 3. Từ khóa \`auto\` và toán tử \`sizeof()\`

- \`auto\`: trình biên dịch tự suy luận kiểu từ giá trị khởi tạo (\`auto x = 10LL;\` $\\to$ \`long long\`, \`auto pi = 3.14;\` $\\to$ \`double\`).
- \`sizeof(type)\` hoặc \`sizeof(var)\`: trả về kích thước bộ nhớ tính bằng **byte** trong $O(1)$ ngay lúc biên dịch (ví dụ \`sizeof(int) == 4\`, \`sizeof(long long) == 8\`).

## 4. Ép kiểu \`static_cast\` & Bẫy tràn số \`1LL * a * b\`

1. **Ép kiểu chia thực an toàn**: trong C++, \`int / int\` luôn cho ra \`int\` (bỏ phần thập phân). Để chia thực, ép ít nhất một toán hạng bằng \`static_cast<double>\`:
   \`\`\`cpp
   int tong = 26, soMon = 3;
   double tb = static_cast<double>(tong) / soMon; // 8.666666...
   \`\`\`
2. **Chống tràn số khi nhân hai \`int\`**: giả sử \`int a = 100000, b = 100000;\`. Tích đúng là $10^{10} > 2^{31} - 1$. Nếu viết \`long long p = a * b;\`, máy tính vẫn nhân \`int * int\` bị tràn trước rồi mới lưu sang \`long long\`! Cách sửa chuẩn là nhân với hằng số 64-bit \`1LL\`:
   \`\`\`cpp
   long long p = 1LL * a * b; // Ép a sang long long trước khi nhân với b
   \`\`\`
`,
    workedExamples: [
      {
        title: 'Ví dụ 1: Đổi chữ thường sang chữ HOA bằng mã ASCII',
        scenario:
          'Nhập một chữ cái in thường c (từ \'a\' đến \'z\'). Dựa vào khoảng cách 32 trong bảng mã ASCII (\'a\'=97, \'A\'=65), đổi sang chữ in HOA và in mã ASCII của cả hai.',
        code: `#include <iostream>
using namespace std;

int main() {
    char c;
    cin >> c;

    char upper = static_cast<char>(c - 32);
    cout << "Ky tu ban dau: " << c << " (ASCII = " << static_cast<int>(c) << ")\\n";
    cout << "Chu in HOA   : " << upper << " (ASCII = " << static_cast<int>(upper) << ")\\n";
    return 0;
}`,
        input: 'g',
        output: `Ky tu ban dau: g (ASCII = 103)
Chu in HOA   : G (ASCII = 71)`,
        explanation:
          'Bước 1: Ký tự \'g\' có mã ASCII là 103 (vì \'a\'=97, cộng thêm 6 bước là 103).\nBước 2: Biểu thức c - 32 thực hiện phép trừ số nguyên 103 - 32 = 71 (chính là mã ASCII của \'G\').\nBước 3: Dùng static_cast<char>(c - 32) chuyển mã 71 về lại kiểu char để cout in ra chữ \'G\' thay vì số 71.\nBước 4: Dùng static_cast<int>(...) khi muốn in trực tiếp mã số ASCII.',
      },
      {
        title: 'Ví dụ 2: Bẫy tràn số int * int và cách sửa bằng 1LL * a * b',
        scenario:
          'Cho a = 100000 và b = 100000 (đều vừa vặn trong int vì 10^5 < 2.1×10^9). So sánh tích bị tràn nếu nhân bằng int với tích an toàn khi dùng 1LL * a * b.',
        code: `#include <iostream>
using namespace std;

int main() {
    int a, b;
    cin >> a >> b;

    // Sai: int * int tran 32-bit truoc khi gan vao long long
    // long long wrongProd = a * b;

    // Dung: 1LL ep bieu thuc sang 64-bit ngay tu phep nhan dau tien
    long long safeProd = 1LL * a * b;
    cout << "sizeof(int) = " << sizeof(int) << " bytes\\n";
    cout << "sizeof(long long) = " << sizeof(long long) << " bytes\\n";
    cout << "Tich an toan = " << safeProd << "\\n";
    return 0;
}`,
        input: '100000 100000',
        output: `sizeof(int) = 4 bytes
sizeof(long long) = 8 bytes
Tich an toan = 10000000000`,
        explanation:
          'Bước 1: Tích thực tế là 10^5 × 10^5 = 10^10, vượt xa giới hạn dương lớn nhất của kiểu int là 2^31 - 1 = 2,147,483,647.\nBước 2: Nếu chỉ viết a * b, phép nhân diễn ra ở miền 32-bit gây tràn số (Undefined Behavior) trước khi gán sang biến long long.\nBước 3: Viết 1LL * a * b (tính từ trái sang phải) nâng 1LL * a thành kiểu long long (64-bit, chứa được tới ~9.2 × 10^18), sau đó nhân tiếp với b hoàn toàn an toàn và cho ra đúng 10000000000.',
      },
      {
        title: 'Ví dụ 3: Chia nguyên vs chia thực static_cast<double> khi tính điểm trung bình',
        scenario:
          'Nhập tổng điểm nguyên tong và số môn học soMon. Quan sát sự khác biệt giữa phép chia nguyên tong / soMon và phép chia thực dùng static_cast<double>.',
        code: `#include <iostream>
#include <iomanip>
using namespace std;

int main() {
    int tong, soMon;
    cin >> tong >> soMon;

    int chiaNguyen = tong / soMon;
    double chiaThuc = static_cast<double>(tong) / soMon;

    cout << "Chia nguyen: " << chiaNguyen << "\\n";
    cout << fixed << setprecision(2);
    cout << "Chia thuc  : " << chiaThuc << "\\n";
    return 0;
}`,
        input: '26 3',
        output: `Chia nguyen: 8
Chia thuc  : 8.67`,
        explanation:
          'Bước 1: tong = 26 và soMon = 3 đều là kiểu int nên tong / soMon là phép chia lấy thương nguyên, cắt bỏ hoàn toàn phần lẻ .666... và trả về 8.\nBước 2: Khi bọc static_cast<double>(tong), tử số trở thành 26.0 (kiểu double), kéo theo phép chia trở thành phép chia số thực 26.0 / 3 = 8.666666...\nBước 3: Kết hợp fixed << setprecision(2) làm tròn đẹp thành 8.67.',
      },
    ],
    comparisonTable: {
      title: 'Bảng toàn bộ Kiểu dữ liệu cơ bản trong C++ (64-bit GCC)',
      headers: ['Kiểu dữ liệu', 'Kích thước', 'Miền giá trị / Độ chính xác', 'Ứng dụng điển hình'],
      rows: [
        ['`bool`', '$1$ byte', '`false` ($0$) hoặc `true` ($1$)', 'Biến cờ kiểm tra điều kiện, đánh dấu trạng thái'],
        ['`char`', '$1$ byte', '$[-128, 127]$ (ASCII: `\'0\'`=48, `\'A\'`=65, `\'a\'`=97)', 'Lưu 1 ký tự, xử lý chữ cái và chữ số'],
        ['`int`', '$4$ bytes', '$[-2^{31}, 2^{31}-1] \\approx \\pm 2.1 \\times 10^9$', 'Biến đếm, chỉ số mảng, số nguyên $\\le 10^9$'],
        ['`unsigned int`', '$4$ bytes', '$[0, 2^{32}-1] \\approx 4.29 \\times 10^9$', 'Thao tác bit không dấu (cẩn thận khi trừ về âm)'],
        ['`long long`', '$8$ bytes', '$[-2^{63}, 2^{63}-1] \\approx \\pm 9.2 \\times 10^{18}$', 'Tổng lớn, tích hai `int`, toán học modulo'],
        ['`float`', '$4$ bytes', 'Khoảng $6\\text{--}7$ chữ số có nghĩa', 'Đồ họa nhẹ cần tiết kiệm RAM (ít dùng trong thi đấu)'],
        ['`double`', '$8$ bytes', 'Khoảng $15\\text{--}17$ chữ số có nghĩa', 'Hình học, trung bình cộng, vật lý, tài chính'],
      ],
    },
    commonPitfalls: [
      'Viết long long ans = a * b; khi a, b là kiểu int: phép nhân bị tràn 32-bit trước khi kịp chuyển sang long long. Phải viết 1LL * a * b.',
      'Viết double avg = tong / n; khi cả tong và n đều là int: kết quả bị cắt cụt phần thập phân trước khi gán sang double.',
      'Quên khởi tạo biến cục bộ (VD: int sum; sum += x;) khiến biến nhận giá trị rác trong bộ nhớ và ra kết quả sai ngẫu nhiên.',
      'Dùng kiểu unsigned int cho biến đếm chạy lùi (for (unsigned int i = n; i >= 0; --i)) gây tràn ngược từ 0 thành 2^32 - 1 và lặp vô hạn.',
    ],
    exercises: [
      {
        id: 'cpp-2-e1',
        difficulty: 'easy',
        title: 'Chuyển chữ thường sang chữ HOA & mã ASCII',
        prompt:
          'Nhập vào một chữ cái in thường `c` (`\'a\'` đến `\'z\'`). Hãy in ra trên 1 dòng cách nhau bởi 1 dấu cách: chữ cái in HOA tương ứng và mã ASCII (số nguyên) của chữ cái in HOA đó.',
        hint: 'Trong bảng mã ASCII, chữ in HOA nhỏ hơn chữ thường đúng `32` đơn vị (`\'a\' - \'A\' = 32`). Dùng `static_cast<char>(c - 32)` và `static_cast<int>(upper)`.',
        solutionMarkdown: `Trừ đi \`32\` (hoặc \`'a' - 'A'\`) để đổi chữ thường sang chữ HOA trong $O(1)$.\n\n\`\`\`cpp\n#include <iostream>\nusing namespace std;\n\nint main() {\n    char c;\n    if (cin >> c) {\n        char upper = static_cast<char>(c - ('a' - 'A'));\n        cout << upper << " " << static_cast<int>(upper) << "\\n";\n    }\n    return 0;\n}\n\`\`\``,
        codeExercise: {
          language: 'cpp',
          starterCode: `#include <iostream>
using namespace std;

int main() {
    char c;
    if (cin >> c) {
        // Doi c sang chu in HOA va in ky tu kem ma ASCII
        
    }
    return 0;
}`,
          sampleSolution: `#include <iostream>
using namespace std;

int main() {
    char c;
    if (cin >> c) {
        char upper = static_cast<char>(c - ('a' - 'A'));
        cout << upper << " " << static_cast<int>(upper) << "\\n";
    }
    return 0;
}`,
          testCases: [
            { label: 'Ký tự a', input: 'a', expectedOutput: 'A 65' },
            { label: 'Ký tự m', input: 'm', expectedOutput: 'M 77' },
            { label: 'Ký tự z', input: 'z', expectedOutput: 'Z 90' },
          ],
        },
      },
      {
        id: 'cpp-2-e2',
        difficulty: 'medium',
        title: 'Tổng điểm và điểm trung bình 3 môn',
        prompt:
          'Nhập 3 số nguyên $a, b, c$ ($0 \\le a, b, c \\le 100$) là điểm của 3 môn học. In ra:\n- Dòng 1: Tổng điểm (số nguyên)\n- Dòng 2: Điểm trung bình làm tròn đúng 2 chữ số thập phân (dùng `static_cast<double>`).',
        hint: 'Tính `int tong = a + b + c;`, sau đó tính `double tb = static_cast<double>(tong) / 3;` rồi in với `fixed << setprecision(2)`.',
        solutionMarkdown: `Ép kiểu \`tong\` sang \`double\` trước khi chia cho \`3\` để tránh chia nguyên làm mất phần thập phân.\n\n\`\`\`cpp\n#include <iostream>\n#include <iomanip>\nusing namespace std;\n\nint main() {\n    int a, b, c;\n    if (cin >> a >> b >> c) {\n        int tong = a + b + c;\n        double tb = static_cast<double>(tong) / 3;\n        cout << tong << "\\n";\n        cout << fixed << setprecision(2) << tb << "\\n";\n    }\n    return 0;\n}\n\`\`\``,
        codeExercise: {
          language: 'cpp',
          starterCode: `#include <iostream>
#include <iomanip>
using namespace std;

int main() {
    int a, b, c;
    if (cin >> a >> b >> c) {
        // Tinh tong va diem trung binh (2 chu so thap phan)
        
    }
    return 0;
}`,
          sampleSolution: `#include <iostream>
#include <iomanip>
using namespace std;

int main() {
    int a, b, c;
    if (cin >> a >> b >> c) {
        int tong = a + b + c;
        double tb = static_cast<double>(tong) / 3;
        cout << tong << "\\n";
        cout << fixed << setprecision(2) << tb << "\\n";
    }
    return 0;
}`,
          testCases: [
            { label: 'Chia hết', input: '8 9 10', expectedOutput: '27\n9.00' },
            { label: 'Chia lẻ làm tròn lên', input: '8 9 9', expectedOutput: '26\n8.67' },
            { label: 'Điểm thang 100', input: '75 82 91', expectedOutput: '248\n82.67' },
          ],
        },
      },
      {
        id: 'cpp-2-e3',
        difficulty: 'hard',
        title: 'Tổng 1 + 2 + ... + n chống tràn số 64-bit',
        prompt:
          'Cho số nguyên dương $n$ ($1 \\le n \\le 10^9$). Tính tổng $S = 1 + 2 + \\dots + n = \\frac{n(n+1)}{2}$ trong $O(1)$ sao cho không bị tràn số nguyên 32-bit.',
        hint: 'Với $n = 10^9$, $n(n+1) \\approx 10^{18} < 9.2 \\times 10^{18}$ nằm gọn trong `long long`. Dùng `1LL * n * (n + 1) / 2`.',
        solutionMarkdown: `Dùng công thức Gauss $S = \\frac{n(n+1)}{2}$ với kiểu 64-bit \`long long\`, độ phức tạp $O(1)$ và không bao giờ tràn số với $n \\le 10^9$.\n\n\`\`\`cpp\n#include <iostream>\nusing namespace std;\n\nint main() {\n    long long n;\n    if (cin >> n) {\n        long long sum = n * (n + 1) / 2;\n        cout << sum << "\\n";\n    }\n    return 0;\n}\n\`\`\``,
        codeExercise: {
          language: 'cpp',
          starterCode: `#include <iostream>
using namespace std;

int main() {
    long long n;
    if (cin >> n) {
        // Tinh tong 1 + 2 + ... + n khong bi tran so
        
    }
    return 0;
}`,
          sampleSolution: `#include <iostream>
using namespace std;

int main() {
    long long n;
    if (cin >> n) {
        long long sum = n * (n + 1) / 2;
        cout << sum << "\\n";
    }
    return 0;
}`,
          testCases: [
            { label: 'n = 10', input: '10', expectedOutput: '55' },
            { label: 'n = 100000 (tràn int)', input: '100000', expectedOutput: '5000050000' },
            { label: 'n = 10^9 (giới hạn lớn)', input: '1000000000', expectedOutput: '500000000500000000' },
          ],
        },
      },
    ],
  },

  // ==================== BÀI 3 ====================
  {
    id: 'cpp-3',
    trackId: 'cpp',
    order: 7,
    title: 'Bài 07: Toán tử, Biểu thức & Độ ưu tiên trong C++',
    summary:
      'Hiểu bản chất toán tử số học, tiền tố ++i vs hậu tố i++, đánh giá ngắn mạch logic (Short-circuit), thứ tự ưu tiên, thư viện <cmath> và toán tử Bitwise cơ bản.',
    estimatedMinutes: 20,
    chapterId: 'ch1',
    chapterTitle: 'Chặng 1: Nền tảng C++17',
    chapterAccent: 'indigo',
    difficulty: 'Cơ bản',
    diagramId: 'operator-precedence',
    visualCaption:
      'Tháp thứ tự ưu tiên toán tử từ cao đến thấp: ngoặc tròn () luôn đứng đầu, tiếp đến toán tử một ngôi, nhân/chia/dư, cộng/trừ, so sánh, logic và cuối cùng là phép gán.',
    illustrationPrompt:
      'Clean layered pyramid diagram of C++ operator precedence from top to bottom: (), ++ -- !, * / %, + -, comparisons, bitwise, && ||, assignment =, with a callout box for short-circuit evaluation, indigo and emerald educational design.',
    quickSummary:
      'Phép / trên hai int lấy thương nguyên, % lấy số dư. ++i tăng trước rồi trả giá trị mới, i++ trả giá trị cũ rồi mới tăng. Short-circuit giúp bảo vệ phép chia 0 (b != 0 && a % b == 0). Luôn bọc ngoặc khi dùng Bitwise cùng so sánh: ((n & 1) == 1).',
    theoryMarkdown: `# Toán tử & Biểu thức trong C++

> **Mạch kiến thức:** Kết nối trực tiếp với **Bài 06 (Tràn số & Chia nguyên)**, **Bài 07** hoàn thiện mảnh ghép cuối của Chặng 1: toàn bộ toán tử số học, chia dư \`%\`, so sánh và logic \`&& / ||\` — đây chính là các **biểu thức điều kiện** để bạn viết nhánh \`if/else\` ở **Bài 08** và bước nhảy vòng lặp ở **Bài 09**.

Toán tử là các "động cơ" biến dữ liệu thành kết quả. Hiểu đúng **thứ tự ưu tiên**, **ngắn mạch logic** và **toán tử bit** giúp bạn viết biểu thức ngắn gọn, nhanh $O(1)$ và không mắc lỗi ngầm.

## 1. Toán tử số học & gán kết hợp

- **5 toán tử số học**: \`+\`, \`-\`, \`*\`, \`/\`, \`%\` (chia lấy dư — chỉ áp dụng cho số nguyên).
- **Chia nguyên vs Chia thực**: \`7 / 2 == 3\` (cắt phần thập phân hướng về $0$), còn \`7.0 / 2 == 3.5\`.
- **Số dư với số âm**: trong C++17, \`(-7) % 3 == -1\`. Để luôn lấy phần dư không âm thuộc $[0, m-1]$, dùng công thức chuẩn:
  $$r = ((a \\bmod m) + m) \\bmod m$$
- **Gán kết hợp**: \`a += b\` tương đương \`a = a + b\`; tương tự có \`-=\`, \`*=\`, \`/=\`, \`%=\`.

## 2. Tiền tố \`++i\` vs Hậu tố \`i++\`

- **\`++i\` (Pre-increment)**: tăng \`i\` lên $1$ **trước**, rồi trả về **giá trị mới** của \`i\`.
- **\`i++\` (Post-increment)**: giữ lại **giá trị cũ** để dùng trong biểu thức, sau đó mới tăng \`i\` lên $1$.
- Tương tự với \`--i\` và \`i--\`. Trong vòng lặp độc lập, \`++i\` luôn gọn và tối ưu hơn.

## 3. So sánh, Logic & Đánh giá ngắn mạch (Short-circuit)

- **So sánh**: \`==\` (bằng), \`!=\` (khác), \`<\`, \`<=\`, \`>\`, \`>=\` — trả về \`bool\` (\`true\`/\`false\`).
- **Logic**: \`&&\` (VÀ — đúng khi cả hai đúng), \`||\` (HOẶC — đúng khi ít nhất một đúng), \`!\` (PHỦ ĐỊNH).
- **Ngắn mạch (Short-circuit evaluation)**:
  - Với \`A && B\`: nếu \`A\` là \`false\`, C++ **không đánh giá \`B\`** (vì cả biểu thức chắc chắn \`false\`).
  - Với \`A || B\`: nếu \`A\` là \`true\`, C++ **không đánh giá \`B\`** (vì cả biểu thức chắc chắn \`true\`).
  - **Ứng dụng vàng**: kiểm tra chia hết an toàn \`b != 0 && a % b == 0\` — nếu \`b == 0\`, vế phải không chạy nên không bị crash chia cho $0$!

## 4. Thư viện \`<cmath>\` và \`<algorithm>\`

- \`sqrt(x)\`: căn bậc hai $\\sqrt{x}$ (trả về \`double\`).
- \`pow(a, b)\`: lũy thừa $a^b$ (trả về \`double\`, tránh dùng cho số nguyên lớn vì có thể sai số).
- \`abs(x)\` (số nguyên) / \`fabs(x)\` (số thực): giá trị tuyệt đối $|x|$.
- \`max(a, b)\`, \`min(a, b)\` (từ \`<algorithm>\`): tìm lớn nhất, nhỏ nhất giữa hai giá trị cùng kiểu.

## 5. Toán tử Bitwise cơ bản (Thao tác từng bit trong $O(1)$)

| Toán tử | Tên gọi | Ý nghĩa | Công thức / Mẹo hay dùng |
| --- | --- | --- | --- |
| \`&\` | Bitwise AND | Bit kết quả bằng $1$ khi cả hai bit đều bằng $1$ | \`(n & 1)\` bằng $1$ nếu $n$ lẻ, bằng $0$ nếu $n$ chẵn |
| \`\\|\` | Bitwise OR | Bit kết quả bằng $1$ khi ít nhất một bit bằng $1$ | Bật bit thứ $k$: \`n \\| (1 << k)\` |
| \`^\` | Bitwise XOR | Bit kết quả bằng $1$ khi hai bit khác nhau | $x \\oplus x = 0$, $x \\oplus 0 = x$ |
| \`<<\` | Dịch trái | Đẩy bit sang trái $k$ vị trí | $x \\ll k = x \\times 2^k$ (dùng \`1LL << k\` nếu $k \\ge 31$) |
| \`>>\` | Dịch phải | Đẩy bit sang phải $k$ vị trí | $x \\gg k = \\lfloor x / 2^k \\rfloor$ (với $x \\ge 0$) |
`,
    workedExamples: [
      {
        title: 'Ví dụ 1: Tách chữ số hàng trăm, chục, đơn vị bằng / và %',
        scenario:
          'Nhập số nguyên dương N có đúng 3 chữ số (100 <= N <= 999). Tách từng chữ số và tính tổng các chữ số của N.',
        code: `#include <iostream>
using namespace std;

int main() {
    int n;
    cin >> n;

    int tram = n / 100;         // Chia nguyên cho 100 lấy hàng trăm
    int chuc = (n / 10) % 10;   // Bỏ hàng đơn vị rồi lấy dư cho 10
    int donVi = n % 10;         // Lấy dư cho 10 ra hàng đơn vị
    int tong = tram + chuc + donVi;

    cout << tram << " " << chuc << " " << donVi << "\\n";
    cout << "Tong = " << tong << "\\n";
    return 0;
}`,
        input: '472',
        output: `4 7 2
Tong = 13`,
        explanation:
          'Bước 1: Với n = 472, phép chia nguyên 472 / 100 = 4 (hàng trăm).\nBước 2: 472 / 10 = 47 (bỏ chữ số cuối), sau đó 47 % 10 = 7 (hàng chục).\nBước 3: 472 % 10 = 2 (hàng đơn vị).\nBước 4: Cộng 3 chữ số 4 + 7 + 2 = 13. Toàn bộ thực hiện trong O(1).',
      },
      {
        title: 'Ví dụ 2: So sánh trực quan tiền tố ++i và hậu tố i++',
        scenario:
          'Theo dõi từng dòng giá trị của i, a và b khi thực hiện gán kết hợp ++i (tăng trước) và i++ (dùng trước rồi mới tăng).',
        code: `#include <iostream>
using namespace std;

int main() {
    int i = 5;
    int a = ++i; // Tang i len 6 TRUOC, roi gan a = 6
    cout << "Sau a = ++i -> i = " << i << ", a = " << a << "\\n";

    int j = 5;
    int b = j++; // Gan b = 5 TRUOC, roi moi tang j len 6
    cout << "Sau b = j++ -> j = " << j << ", b = " << b << "\\n";
    return 0;
}`,
        output: `Sau a = ++i -> i = 6, a = 6
Sau b = j++ -> j = 6, b = 5`,
        explanation:
          'Dòng 1: Ban đầu i = 5. Biểu thức ++i tăng i từ 5 lên 6 ngay lập tức, rồi trả về giá trị mới 6 để gán cho a → kết quả i = 6, a = 6.\nDòng 2: Ban đầu j = 5. Biểu thức j++ lưu tạm giá trị cũ 5 để gán cho b trước, sau đó mới tăng j lên 6 → kết quả j = 6, b = 5.\nMẹo nhớ: Dấu ++ đứng TRƯỚC thì tăng TRƯỚC; đứng SAU thì tăng SAU.',
      },
      {
        title: 'Ví dụ 3: Kiểm tra năm nhuận, chẵn lẻ (n & 1) và ngắn mạch tránh chia 0',
        scenario:
          'Nhập năm y và hai số nguyên a, b. Kiểm tra y có phải năm nhuận không, a lẻ hay chẵn bằng bitwise (a & 1), và a có chia hết cho b không mà không crash khi b = 0.',
        code: `#include <iostream>
using namespace std;

int main() {
    int y, a, b;
    cin >> y >> a >> b;

    bool isLeap = (y % 400 == 0) || (y % 4 == 0 && y % 100 != 0);
    bool isOdd = ((a & 1) == 1);
    bool divisible = (b != 0 && a % b == 0); // Ngan mach: b == 0 thi bo qua a % b

    cout << "Nam nhuan: " << (isLeap ? "CO" : "KHONG") << "\\n";
    cout << "a la so  : " << (isOdd ? "LE" : "CHAN") << "\\n";
    cout << "Chia het : " << (divisible ? "CO" : "KHONG") << "\\n";
    return 0;
}`,
        input: '2024 7 0',
        output: `Nam nhuan: CO
a la so  : LE
Chia het : KHONG`,
        explanation:
          'Bước 1: 2024 chia hết cho 4 (2024 % 4 == 0) và không chia hết cho 100 (2024 % 100 != 0) nên isLeap = true.\nBước 2: Số 7 ở hệ nhị phân là 111_2, bit cuối là 1 nên (7 & 1) == 1 → a là số lẻ (cách này đúng cho cả số âm!).\nBước 3: Trong (b != 0 && a % b == 0), vì b = 0 nên vế trái b != 0 là false; cơ chế ngắn mạch dừng ngay mà KHÔNG tính 7 % 0, giúp chương trình không bị lỗi chia cho 0.',
      },
    ],
    comparisonTable: {
      title: 'Bảng thứ tự ưu tiên toán tử quan trọng trong C++ (từ cao xuống thấp)',
      headers: ['Mức ưu tiên', 'Nhóm toán tử', 'Ký hiệu tiêu biểu', 'Lưu ý dễ nhầm'],
      rows: [
        ['1 (Cao nhất)', 'Ngoặc nhóm', '`(...)`', 'Khi phân vân thứ tự, cứ bọc ngoặc tròn cho rõ ràng'],
        ['2', 'Một ngôi', '`++i`, `--i`, `!`, `-x`', 'Đảo dấu, phủ định logic được tính trước nhân/chia'],
        ['3', 'Nhân / Chia / Dư', '`*`, `/`, `%`', 'Tính từ trái sang phải; `a * b / c` khác `a * (b / c)`'],
        ['4', 'Cộng / Trừ', '`+`, `-`', 'Tính sau nhân/chia/dư'],
        ['5', 'Dịch bit', '`<<`, `>>`', 'Ưu tiên thấp hơn `+`, `-` nên viết `(1 << k) - 1`'],
        ['6', 'So sánh', '`<`, `<=`, `>`, `>=`, `==`, `!=`', 'Cao hơn `&`, `^`, `|` — **cực kỳ dễ dính bẫy**'],
        ['7', 'Bitwise', '`&`, `^`, `|`', 'Luôn bọc ngoặc `((n & 1) == 0)` khi so sánh'],
        ['8', 'Logic', '`&&` rồi đến `||`', '`&&` ưu tiên cao hơn `||`, đều hỗ trợ ngắn mạch'],
        ['9 (Thấp nhất)', 'Gán', '`=`, `+=`, `-=`, `*=`, `/=`', 'Tính từ phải sang trái (`a = b = 0`)'],
      ],
    },
    commonPitfalls: [
      'Nhầm dấu gán (=) với dấu so sánh bằng (==): viết if (x = 5) sẽ gán 5 vào x và điều kiện luôn đúng!',
      'Viết if (n & 1 == 0) thiếu ngoặc: do == ưu tiên cao hơn &, trình biên dịch hiểu thành n & (1 == 0) tức n & 0 (luôn sai). Phải viết ((n & 1) == 0).',
      'Đặt sai thứ tự ngắn mạch: viết (a % b == 0 && b != 0) sẽ bị crash chia cho 0 trước khi kịp kiểm tra b != 0.',
      'Dùng pow(10, 2) cho số nguyên: hàm pow thuộc <cmath> tính trên số thực double, đôi lúc cho ra 99.9999999 và khi ép sang int bị hụt thành 99.',
    ],
    exercises: [
      {
        id: 'cpp-3-e1',
        difficulty: 'easy',
        title: 'Tách 3 chữ số và tính tổng',
        prompt:
          'Nhập số nguyên dương $N$ có đúng 3 chữ số ($100 \\le N \\le 999$). In ra 2 dòng:\n- Dòng 1: lần lượt chữ số hàng trăm, hàng chục, hàng đơn vị cách nhau bởi 1 dấu cách.\n- Dòng 2: tổng của 3 chữ số đó.',
        hint: 'Hàng trăm là `n / 100`, hàng chục là `(n / 10) % 10`, hàng đơn vị là `n % 10`.',
        solutionMarkdown: `Dùng phép chia nguyên \`/\` và chia lấy dư \`%\` trong $O(1)$ để tách từng hàng.\n\n\`\`\`cpp\n#include <iostream>\nusing namespace std;\n\nint main() {\n    int n;\n    if (cin >> n) {\n        int a = n / 100;\n        int b = (n / 10) % 10;\n        int c = n % 10;\n        cout << a << " " << b << " " << c << "\\n";\n        cout << (a + b + c) << "\\n";\n    }\n    return 0;\n}\n\`\`\``,
        codeExercise: {
          language: 'cpp',
          starterCode: `#include <iostream>
using namespace std;

int main() {
    int n;
    if (cin >> n) {
        // Tach 3 chu so va in ra theo yeu cau
        
    }
    return 0;
}`,
          sampleSolution: `#include <iostream>
using namespace std;

int main() {
    int n;
    if (cin >> n) {
        int a = n / 100;
        int b = (n / 10) % 10;
        int c = n % 10;
        cout << a << " " << b << " " << c << "\\n";
        cout << (a + b + c) << "\\n";
    }
    return 0;
}`,
          testCases: [
            { label: 'Số 472', input: '472', expectedOutput: '4 7 2\n13' },
            { label: 'Có chữ số 0 ở giữa', input: '905', expectedOutput: '9 0 5\n14' },
            { label: 'Số nhỏ nhất 3 chữ số', input: '100', expectedOutput: '1 0 0\n1' },
          ],
        },
      },
      {
        id: 'cpp-3-e2',
        difficulty: 'medium',
        title: 'Khoảng cách Euclid giữa hai điểm',
        prompt:
          'Nhập tọa độ thực của hai điểm $A(x_1, y_1)$ và $B(x_2, y_2)$ trên một dòng. Hãy tính khoảng cách Euclid $d = \\sqrt{(x_2 - x_1)^2 + (y_2 - y_1)^2}$ bằng `<cmath>` và in ra đúng 2 chữ số thập phân.',
        hint: 'Tính `double dx = x2 - x1, dy = y2 - y1;` rồi dùng `sqrt(dx * dx + dy * dy)` (nhanh và chính xác hơn `pow(dx, 2)`).',
        solutionMarkdown: `Dùng \`dx * dx + dy * dy\` kết hợp \`sqrt(...)\` trong \`<cmath>\` và \`fixed << setprecision(2)\`.\n\n\`\`\`cpp\n#include <iostream>\n#include <iomanip>\n#include <cmath>\nusing namespace std;\n\nint main() {\n    double x1, y1, x2, y2;\n    if (cin >> x1 >> y1 >> x2 >> y2) {\n        double dx = x2 - x1;\n        double dy = y2 - y1;\n        double d = sqrt(dx * dx + dy * dy);\n        cout << fixed << setprecision(2) << d << "\\n";\n    }\n    return 0;\n}\n\`\`\``,
        codeExercise: {
          language: 'cpp',
          starterCode: `#include <iostream>
#include <iomanip>
#include <cmath>
using namespace std;

int main() {
    double x1, y1, x2, y2;
    if (cin >> x1 >> y1 >> x2 >> y2) {
        // Tinh khoang cach Euclid va in lam tron 2 chu so thap phan
        
    }
    return 0;
}`,
          sampleSolution: `#include <iostream>
#include <iomanip>
#include <cmath>
using namespace std;

int main() {
    double x1, y1, x2, y2;
    if (cin >> x1 >> y1 >> x2 >> y2) {
        double dx = x2 - x1;
        double dy = y2 - y1;
        double d = sqrt(dx * dx + dy * dy);
        cout << fixed << setprecision(2) << d << "\\n";
    }
    return 0;
}`,
          testCases: [
            { label: 'Tam giác 3-4-5', input: '0 0 3 4', expectedOutput: '5.00' },
            { label: 'Căn bậc hai của 2', input: '0 0 1 1', expectedOutput: '1.41' },
            { label: 'Tọa độ âm', input: '-2 1 3 -1', expectedOutput: '5.39' },
          ],
        },
      },
      {
        id: 'cpp-3-e3',
        difficulty: 'hard',
        title: 'Chẵn/lẻ Bitwise & chia hết an toàn bằng Short-circuit',
        prompt:
          'Nhập hai số nguyên $a, b$ ($-10^9 \\le a, b \\le 10^9$). Hãy in ra 2 dòng:\n- Dòng 1: in `LE` nếu bit cuối `(a & 1)` khác $0$, ngược lại in `CHAN`.\n- Dòng 2: in `CHIA_HET` nếu $b \\neq 0$ và $a \\bmod b = 0$, ngược lại in `KHONG` (không được crash khi $b = 0$).',
        hint: 'Trong biểu diễn bù 2 của C++, `(a & 1) != 0` đúng cho cả số nguyên âm lẻ (ví dụ `-15 & 1 == 1`). Nhớ đặt `b != 0` trước `a % b == 0`.',
        solutionMarkdown: `Kết hợp kiểm tra bit cuối \`(a & 1)\` và đánh giá ngắn mạch \`b != 0 && a % b == 0\` trong $O(1)$.\n\n\`\`\`cpp\n#include <iostream>\nusing namespace std;\n\nint main() {\n    long long a, b;\n    if (cin >> a >> b) {\n        cout << ((a & 1) ? "LE" : "CHAN") << "\\n";\n        cout << ((b != 0 && a % b == 0) ? "CHIA_HET" : "KHONG") << "\\n";\n    }\n    return 0;\n}\n\`\`\``,
        codeExercise: {
          language: 'cpp',
          starterCode: `#include <iostream>
using namespace std;

int main() {
    long long a, b;
    if (cin >> a >> b) {
        // Dong 1: CHAN hoac LE dung (a & 1)
        // Dong 2: CHIA_HET hoac KHONG dung short-circuit
        
    }
    return 0;
}`,
          sampleSolution: `#include <iostream>
using namespace std;

int main() {
    long long a, b;
    if (cin >> a >> b) {
        cout << ((a & 1) ? "LE" : "CHAN") << "\\n";
        cout << ((b != 0 && a % b == 0) ? "CHIA_HET" : "KHONG") << "\\n";
    }
    return 0;
}`,
          testCases: [
            { label: 'Chẵn và chia hết', input: '12 4', expectedOutput: 'CHAN\nCHIA_HET' },
            { label: 'Tránh chia cho 0', input: '7 0', expectedOutput: 'LE\nKHONG' },
            { label: 'Số âm lẻ chia hết', input: '-15 5', expectedOutput: 'LE\nCHIA_HET' },
          ],
        },
      },
    ],
  },

  // ==================== BÀI 4 ====================
  {
    id: 'cpp-4',
    trackId: 'cpp',
    order: 8,
    title: 'Bài 08: Cấu trúc rẽ nhánh (if/else, switch-case, Toán tử 3 ngôi ?:)',
    summary:
      'Điều khiển luồng thực thi bằng if / else if / else, if lồng nhau, switch-case kèm break/default, toán tử 3 ngôi ?: và kỹ thuật so sánh số thực an toàn bằng epsilon 1e-9.',
    estimatedMinutes: 20,
    chapterId: 'ch2',
    chapterTitle: 'Chặng 2: Điều khiển luồng',
    chapterAccent: 'teal',
    difficulty: 'Cơ bản',
    diagramId: 'branch-flow',
    visualCaption:
      'Sơ đồ rẽ nhánh: điều kiện đúng đi vào khối lệnh True, sai rẽ sang nhánh False hoặc chuỗi else if / switch-case; chỉ duy nhất một nhánh phù hợp được thực thi.',
    illustrationPrompt:
      'Clean flowchart diagram illustrating C++ branching logic: diamond condition node splitting into True and False paths, plus a compact switch-case multi-branch selector with break stoppers, modern teal and slate vector palette.',
    quickSummary:
      'Dùng if / else if / else cho điều kiện khoảng giá trị (sắp theo thứ tự chặt chẽ từ cao xuống thấp hoặc ngược lại), switch-case khi so sánh bằng với các hằng số nguyên/char (nhớ break!), toán tử 3 ngôi ?: cho lựa chọn ngắn gọn 1 dòng, và fabs(a - b) < 1e-9 khi so sánh số thực.',
    theoryMarkdown: `# Cấu trúc rẽ nhánh trong C++

> **Mạch kiến thức:** Từ các biểu thức đúng/sai \`bool\` vừa học ở **Bài 07**, **Bài 08** giúp chương trình biết **tự ra quyết định** (kiểm tra điểm hợp lệ \`[0, 100]\`, phân loại học lực, chặn chia 0). Sau khi xử lý chuẩn 1 bản ghi, **Bài 09 (Vòng lặp)** sẽ nhân rộng logic đó để xử lý hàng nghìn bản ghi tự động!

Mọi thuật toán thông minh đều bắt đầu từ khả năng **ra quyết định**. Mỗi khối rẽ nhánh đơn thực hiện kiểm tra điều kiện và chọn đường đi trong thời gian $O(1)$.

## 1. \`if\`, \`if-else\` và chuỗi \`if - else if - else\`

\`\`\`cpp
if (diem >= 8.5) {
    cout << "Gioi\\n";
} else if (diem >= 7.0) {
    cout << "Kha\\n";
} else if (diem >= 5.0) {
    cout << "Trung binh\\n";
} else {
    cout << "Yeu\\n";
}
\`\`\`

- Khi chuỗi \`if - else if - else\` chạy từ trên xuống dưới, **nhánh đúng đầu tiên** sẽ được thực thi rồi toàn bộ các nhánh còn lại bị bỏ qua.
- **\`if\` lồng nhau (Nested \`if\`)**: đặt \`if\` bên trong một \`if\` khác để kiểm tra điều kiện phụ. Tuy nhiên, tránh lồng quá 3 tầng để code luôn dễ đọc.

## 2. Cấu trúc \`switch-case\`, \`break\` và \`default\`

Khi cần so sánh một biến kiểu **số nguyên** hoặc **\`char\`** với nhiều giá trị hằng số rời rạc (ví dụ chọn phép toán \`+\`, \`-\`, \`*\`, \`/\` hoặc số ngày của 12 tháng), \`switch-case\` rõ ràng và mạch lạc hơn nhiều tầng \`else if\`:

\`\`\`cpp
switch (op) {
    case '+': cout << a + b; break;
    case '-': cout << a - b; break;
    default : cout << "Phep toan khong hop le";
}
\`\`\`

- **Bẫy rơi xuyên (Fall-through)**: nếu quên \`break;\` ở cuối một \`case\`, C++ sẽ tiếp tục chạy tuột xuống các \`case\` bên dưới!
- Có thể **cố ý** gộp nhiều \`case\` chung một kết quả (ví dụ các tháng \`4\`, \`6\`, \`9\`, \`11\` đều có 30 ngày).
- Nhánh \`default:\` xử lý mọi trường hợp không khớp với bất kỳ \`case\` nào phía trên.

## 3. Toán tử 3 ngôi \`?:\` (Ternary Operator)

Cú pháp rút gọn một phép gán \`if-else\` đơn giản thành đúng 1 dòng:

\`\`\`cpp
kieu_du_lieu ketQua = (dieu_kien) ? gia_tri_neu_dung : gia_tri_neu_sai;
\`\`\`

Ví dụ tìm số lớn hơn giữa \`a\` và \`b\`: \`int mx = (a > b) ? a : b;\`. Không nên lồng nhiều dấu \`?:\` liên tiếp vì rất khó bảo trì.

## 4. So sánh số thực an toàn với sai số $\\varepsilon = 10^{-9}$

Trong chuẩn dấu phẩy động IEEE-754, số \`0.1\` và \`0.2\` không biểu diễn chính xác tuyệt đối ở hệ nhị phân, dẫn đến \`0.1 + 0.2\` thực chất là \`0.30000000000000004\`. Vì thế biểu thức \`0.1 + 0.2 == 0.3\` trả về **\`false\`**!

Để kiểm tra hai số thực $a, b$ bằng nhau, ta kiểm tra khoảng cách giữa chúng nhỏ hơn ngưỡng sai số $\\varepsilon = 10^{-9}$:

$$|a - b| < 10^{-9} \\iff \\texttt{fabs(a - b) < 1e-9}$$

(Cần khai báo \`#include <cmath>\` để sử dụng \`fabs\`.)
`,
    workedExamples: [
      {
        title: 'Ví dụ 1: Xếp loại học lực thang điểm 10 theo thứ tự else if',
        scenario:
          'Nhập điểm trung bình d (0 <= d <= 10). Phân loại: >= 8.5 là Gioi, >= 7.0 là Kha, >= 5.0 là Trung binh, dưới 5.0 là Yeu.',
        code: `#include <iostream>
using namespace std;

int main() {
    double d;
    cin >> d;

    if (d >= 8.5) {
        cout << "Gioi\\n";
    } else if (d >= 7.0) {
        cout << "Kha\\n";
    } else if (d >= 5.0) {
        cout << "Trung binh\\n";
    } else {
        cout << "Yeu\\n";
    }
    return 0;
}`,
        input: '7.8',
        output: 'Kha',
        explanation:
          'Bước 1: Kiểm tra điều kiện cao nhất d >= 8.5 -> 7.8 >= 8.5 là sai.\nBước 2: Chuyển xuống nhánh else if (d >= 7.0) -> 7.8 >= 7.0 là đúng, in ra "Kha" rồi thoát ngay khỏi chuỗi if-else.\nBước 3: Nếu bạn đặt nhầm if (d >= 5.0) lên đầu tiên thì điểm 9.0 cũng bị xếp nhầm thành Trung binh — do đó thứ tự ngưỡng từ cao xuống thấp cực kỳ quan trọng.',
      },
      {
        title: 'Ví dụ 2: Máy tính 4 phép + - * / bằng switch-case',
        scenario:
          'Nhập biểu thức gồm 2 số thực a, b và ký tự phép toán op (+, -, *, /). Dùng switch-case xử lý từng phép tính và chặn lỗi chia cho 0 bằng ngưỡng 1e-9.',
        code: `#include <iostream>
#include <iomanip>
#include <cmath>
using namespace std;

int main() {
    double a, b;
    char op;
    cin >> a >> op >> b;

    cout << fixed << setprecision(2);
    switch (op) {
        case '+':
            cout << a + b << "\\n";
            break;
        case '-':
            cout << a - b << "\\n";
            break;
        case '*':
            cout << a * b << "\\n";
            break;
        case '/':
            if (fabs(b) < 1e-9) {
                cout << "Loi chia cho 0\\n";
            } else {
                cout << a / b << "\\n";
            }
            break;
        default:
            cout << "Phep toan khong hop le\\n";
    }
    return 0;
}`,
        input: '15 / 4',
        output: '3.75',
        explanation:
          'Bước 1: cin đọc a = 15, op = \'/\', b = 4.\nBước 2: switch(op) nhảy thẳng đến case \'/\'.\nBước 3: Kiểm tra an toàn mẫu số bằng fabs(b) < 1e-9 (vì b là double). Do |4| không nhỏ hơn 10^-9, chương trình tính 15 / 4 = 3.75.\nBước 4: Lệnh break kết thúc switch để không rơi xuống nhánh default.',
      },
      {
        title: 'Ví dụ 3: Tính giá vé giảm giá sinh viên gọn 1 dòng bằng toán tử 3 ngôi ?:',
        scenario:
          'Giá vé xem phim gốc là 100000đ. Nhập cờ isStudent (1 nếu là sinh viên được giảm 30%, 0 nếu là khách thường). Dùng toán tử 3 ngôi tính giá vé cuối cùng.',
        code: `#include <iostream>
using namespace std;

int main() {
    const int BASE_PRICE = 100000;
    int isStudent;
    cin >> isStudent;

    int finalPrice = (isStudent == 1) ? (BASE_PRICE * 70 / 100) : BASE_PRICE;
    cout << "Gia ve phai tra: " << finalPrice << " VND\\n";
    return 0;
}`,
        input: '1',
        output: 'Gia ve phai tra: 70000 VND',
        explanation:
          'Bước 1: Biểu thức điều kiện (isStudent == 1) được kiểm tra trước.\nBước 2: Với input = 1, điều kiện đúng nên toán tử ?: trả về nhánh trước dấu hai chấm: 100000 * 70 / 100 = 70000.\nBước 3: Nếu input = 0, điều kiện sai nên trả về nhánh sau dấu hai chấm là BASE_PRICE = 100000. Toàn bộ gọn trong một biểu thức khởi tạo biến.',
      },
    ],
    comparisonTable: {
      title: 'So sánh if / else if, switch-case và Toán tử 3 ngôi ?:',
      headers: ['Cấu trúc', 'Kiểu điều kiện hỗ trợ', 'Ưu điểm chính', 'Khi nào nên chọn'],
      rows: [
        [
          '`if / else if / else`',
          'Mọi biểu thức `bool`, khoảng giá trị, số thực, chuỗi',
          'Linh hoạt nhất, diễn đạt được mọi điều kiện phức tạp',
          'So sánh khoảng điểm, điều kiện kết hợp `&&` / `||`',
        ],
        [
          '`switch-case`',
          'Chỉ so sánh bằng với hằng số nguyên, `char`, `enum`',
          'Đọc rất gọn khi nhiều nhánh rời rạc, dễ gộp nhiều `case`',
          'Menu chức năng, máy tính 4 phép, số ngày theo tháng',
        ],
        [
          'Toán tử 3 ngôi `?:`',
          'Một điều kiện `bool` trả về 1 trong 2 giá trị cùng kiểu',
          'Siêu gọn 1 dòng, dùng được ngay khi khởi tạo biến `const`',
          'Chọn `min`/`max`, gán nhãn `"CHAN"/"LE"`, giảm giá đơn giản',
        ],
      ],
    },
    commonPitfalls: [
      'Đặt nhầm dấu chấm phẩy ngay sau điều kiện (if (x > 0);) khiến thân if trở thành lệnh rỗng và khối lệnh bên dưới lúc nào cũng chạy.',
      'Quên lệnh break; ở cuối nhánh case trong switch-case làm chương trình rơi xuyên (fall-through) chạy tiếp các nhánh bên dưới.',
      'So sánh bằng hai số thực double bằng a == b (ví dụ 0.1 + 0.2 == 0.3 cho false) thay vì dùng fabs(a - b) < 1e-9.',
      'Bỏ qua cặp ngoặc nhọn { } khi nhánh if hoặc else có từ 2 dòng lệnh trở lên, khiến dòng lệnh thứ 2 không còn nằm trong nhánh điều kiện.',
    ],
    exercises: [
      {
        id: 'cpp-4-e1',
        difficulty: 'easy',
        title: 'Xếp loại học lực theo thang điểm 10',
        prompt:
          'Nhập điểm trung bình $d$ ($0 \\le d \\le 10$, số thực). Hãy in ra xếp loại:\n- `GIOI` nếu $d \\ge 8.5$\n- `KHA` nếu $7.0 \\le d < 8.5$\n- `TRUNG_BINH` nếu $5.0 \\le d < 7.0$\n- `YEU` nếu $d < 5.0$',
        hint: 'Dùng chuỗi `if - else if - else` kiểm tra từ ngưỡng cao nhất (`8.5`) xuống thấp dần (`7.0`, `5.0`).',
        solutionMarkdown: `Kiểm tra điều kiện theo thứ tự giảm dần giúp mỗi nhánh không cần lặp lại chặn trên.\n\n\`\`\`cpp\n#include <iostream>\nusing namespace std;\n\nint main() {\n    double d;\n    if (cin >> d) {\n        if (d >= 8.5) cout << "GIOI\\n";\n        else if (d >= 7.0) cout << "KHA\\n";\n        else if (d >= 5.0) cout << "TRUNG_BINH\\n";\n        else cout << "YEU\\n";\n    }\n    return 0;\n}\n\`\`\``,
        codeExercise: {
          language: 'cpp',
          starterCode: `#include <iostream>
using namespace std;

int main() {
    double d;
    if (cin >> d) {
        // Xep loai diem d theo 4 muc: GIOI, KHA, TRUNG_BINH, YEU
        
    }
    return 0;
}`,
          sampleSolution: `#include <iostream>
using namespace std;

int main() {
    double d;
    if (cin >> d) {
        if (d >= 8.5) cout << "GIOI\\n";
        else if (d >= 7.0) cout << "KHA\\n";
        else if (d >= 5.0) cout << "TRUNG_BINH\\n";
        else cout << "YEU\\n";
    }
    return 0;
}`,
          testCases: [
            { label: 'Điểm Giỏi', input: '9.0', expectedOutput: 'GIOI' },
            { label: 'Điểm Khá', input: '7.25', expectedOutput: 'KHA' },
            { label: 'Điểm Yếu', input: '4.9', expectedOutput: 'YEU' },
          ],
        },
      },
      {
        id: 'cpp-4-e2',
        difficulty: 'medium',
        title: 'Số ngày trong tháng (switch-case & năm nhuận)',
        prompt:
          'Nhập hai số nguyên là tháng $m$ ($1 \\le m \\le 12$) và năm $y$ ($1 \\le y \\le 10^5$). In ra số ngày của tháng $m$ trong năm $y$. Nhắc lại: năm nhuận thỏa mãn $(y \\bmod 400 = 0) \\lor (y \\bmod 4 = 0 \\land y \\bmod 100 \\neq 0)$.',
        hint: 'Gộp các `case` cùng số ngày trong `switch (m)`: nhóm 30 ngày (`4, 6, 9, 11`), tháng `2` dùng toán tử 3 ngôi kiểm tra năm nhuận, còn lại là `31`.',
        solutionMarkdown: `Sử dụng \`switch-case\` gộp nhóm kết hợp toán tử 3 ngôi cho tháng 2, chạy trong $O(1)$.\n\n\`\`\`cpp\n#include <iostream>\nusing namespace std;\n\nint main() {\n    int m, y;\n    if (cin >> m >> y) {\n        bool isLeap = (y % 400 == 0) || (y % 4 == 0 && y % 100 != 0);\n        switch (m) {\n            case 4: case 6: case 9: case 11:\n                cout << 30 << "\\n";\n                break;\n            case 2:\n                cout << (isLeap ? 29 : 28) << "\\n";\n                break;\n            default:\n                cout << 31 << "\\n";\n        }\n    }\n    return 0;\n}\n\`\`\``,
        codeExercise: {
          language: 'cpp',
          starterCode: `#include <iostream>
using namespace std;

int main() {
    int m, y;
    if (cin >> m >> y) {
        // Dung switch-case in ra so ngay cua thang m nam y
        
    }
    return 0;
}`,
          sampleSolution: `#include <iostream>
using namespace std;

int main() {
    int m, y;
    if (cin >> m >> y) {
        bool isLeap = (y % 400 == 0) || (y % 4 == 0 && y % 100 != 0);
        switch (m) {
            case 4: case 6: case 9: case 11:
                cout << 30 << "\\n";
                break;
            case 2:
                cout << (isLeap ? 29 : 28) << "\\n";
                break;
            default:
                cout << 31 << "\\n";
        }
    }
    return 0;
}`,
          testCases: [
            { label: 'Tháng 2 năm nhuận', input: '2 2024', expectedOutput: '29' },
            { label: 'Năm tròn thế kỷ không nhuận', input: '2 1900', expectedOutput: '28' },
            { label: 'Tháng 30 ngày', input: '4 2025', expectedOutput: '30' },
          ],
        },
      },
      {
        id: 'cpp-4-e3',
        difficulty: 'hard',
        title: 'Giải phương trình bậc 2 an toàn sai số thực',
        prompt:
          'Cho phương trình bậc 2 $ax^2 + bx + c = 0$ với $a, b, c$ là các số thực ($a \\neq 0$). Tính biệt thức $\\Delta = b^2 - 4ac$ với ngưỡng sai số $\\varepsilon = 10^{-9}$:\n- Nếu $\\Delta < -10^{-9}$: in `VO_NGHIEM`.\n- Nếu $|\\Delta| \\le 10^{-9}$: in nghiệm kép làm tròn 2 chữ số thập phân.\n- Nếu $\\Delta > 10^{-9}$: in 2 nghiệm phân biệt $x_1 < x_2$ trên 1 dòng cách nhau bởi dấu cách, làm tròn 2 chữ số thập phân.',
        hint: 'Dùng `fabs(delta) <= 1e-9` để bắt trường hợp nghiệm kép. Nếu $a < 0$, chú ý hoán đổi để luôn in $x_1 < x_2$ (và nếu `fabs(x) < 1e-9` thì đặt `x = 0` để tránh in `-0.00`).',
        solutionMarkdown: `So sánh $\\Delta$ với $\\pm 10^{-9}$ tránh sai số dấu phẩy động, đồng thời sắp xếp $x_1 < x_2$ trong mọi dấu của $a$.\n\n\`\`\`cpp\n#include <iostream>\n#include <iomanip>\n#include <cmath>\n#include <algorithm>\nusing namespace std;\n\nint main() {\n    const double EPS = 1e-9;\n    double a, b, c;\n    if (cin >> a >> b >> c) {\n        double delta = b * b - 4.0 * a * c;\n        cout << fixed << setprecision(2);\n        if (delta < -EPS) {\n            cout << "VO_NGHIEM\\n";\n        } else if (fabs(delta) <= EPS) {\n            double x = -b / (2.0 * a);\n            if (fabs(x) < EPS) x = 0.0;\n            cout << x << "\\n";\n        } else {\n            double s = sqrt(delta);\n            double x1 = (-b - s) / (2.0 * a);\n            double x2 = (-b + s) / (2.0 * a);\n            if (x1 > x2) swap(x1, x2);\n            if (fabs(x1) < EPS) x1 = 0.0;\n            if (fabs(x2) < EPS) x2 = 0.0;\n            cout << x1 << " " << x2 << "\\n";\n        }\n    }\n    return 0;\n}\n\`\`\``,
        codeExercise: {
          language: 'cpp',
          starterCode: `#include <iostream>
#include <iomanip>
#include <cmath>
#include <algorithm>
using namespace std;

int main() {
    const double EPS = 1e-9;
    double a, b, c;
    if (cin >> a >> b >> c) {
        // Giai phuong trinh ax^2 + bx + c = 0 voi nguong EPS = 1e-9
        
    }
    return 0;
}`,
          sampleSolution: `#include <iostream>
#include <iomanip>
#include <cmath>
#include <algorithm>
using namespace std;

int main() {
    const double EPS = 1e-9;
    double a, b, c;
    if (cin >> a >> b >> c) {
        double delta = b * b - 4.0 * a * c;
        cout << fixed << setprecision(2);
        if (delta < -EPS) {
            cout << "VO_NGHIEM\\n";
        } else if (fabs(delta) <= EPS) {
            double x = -b / (2.0 * a);
            if (fabs(x) < EPS) x = 0.0;
            cout << x << "\\n";
        } else {
            double s = sqrt(delta);
            double x1 = (-b - s) / (2.0 * a);
            double x2 = (-b + s) / (2.0 * a);
            if (x1 > x2) swap(x1, x2);
            if (fabs(x1) < EPS) x1 = 0.0;
            if (fabs(x2) < EPS) x2 = 0.0;
            cout << x1 << " " << x2 << "\\n";
        }
    }
    return 0;
}`,
          testCases: [
            { label: '2 nghiệm phân biệt', input: '1 -3 2', expectedOutput: '1.00 2.00' },
            { label: 'Nghiệm kép', input: '1 -2 1', expectedOutput: '1.00' },
            { label: 'Vô nghiệm', input: '1 2 5', expectedOutput: 'VO_NGHIEM' },
          ],
        },
      },
    ],
  },

  // ==================== BÀI 5 ====================
  {
    id: 'cpp-5',
    trackId: 'cpp',
    order: 9,
    title: 'Bài 09: Vòng lặp (for, while, do-while), break/continue & Vòng lặp lồng',
    summary:
      'Thành thạo for, while, do-while, break/continue, vòng lặp lồng nhau, đánh giá độ phức tạp O(n), O(√n), O(n²) cùng 3 khuôn mẫu kinh điển: tách chữ số, số nguyên tố và thuật toán Euclid.',
    estimatedMinutes: 25,
    chapterId: 'ch2',
    chapterTitle: 'Chặng 2: Điều khiển luồng',
    chapterAccent: 'teal',
    difficulty: 'Trung bình',
    diagramId: 'loop-flow',
    visualCaption:
      'Chu trình vòng lặp: khởi tạo → kiểm tra điều kiện → chạy thân vòng lặp (continue nhảy về bước cập nhật, break thoát ngay) → cập nhật biến đếm.',
    illustrationPrompt:
      'Clean educational cycle diagram of C++ loops showing initialization, condition check diamond, loop body with continue jump-back arrow and break exit arrow, plus side comparison of O(n) vs O(sqrt(n)) vs O(n^2) growth curves, teal and indigo style.',
    quickSummary:
      'Dùng for khi biết số lần lặp, while khi lặp theo điều kiện dừng (như n > 0), do-while khi cần chạy ít nhất 1 lần. Kiểm tra nguyên tố chỉ cần duyệt đến i * i <= n trong O(√n), và tìm GCD cực nhanh bằng thuật toán Euclid gcd(a, b) = gcd(b, a mod b).',
    theoryMarkdown: `# Vòng lặp, \`break\`/\`continue\` & Vòng lặp lồng nhau

> **Mạch kiến thức:** Ở **Bài 08**, bạn đã biết rẽ nhánh xử lý 1 phiếu dữ liệu. **Bài 09** bọc khối logic đó vào \`for\` / \`while\` để xử lý cả lớp $N$ sinh viên. Khi thân vòng lặp bắt đầu dài và lặp lại nhiều chỗ, bạn sẽ thấy ngay lý do cần **đóng gói thành Hàm** ở **Bài 10**!

Vòng lặp cho phép máy tính thực hiện hàng triệu bước tính lặp đi lặp lại trong tích tắc. Nắm chắc vòng lặp và **độ phức tạp thời gian** là bước đệm trực tiếp sang giải thuật.

## 1. Ba cấu trúc vòng lặp cốt lõi

- **Vòng lặp \`for\`**: gom gọn 3 thành phần *(khởi tạo; điều kiện tiếp tục; bước cập nhật)* trên 1 dòng — lý tưởng khi biết trước phạm vi duyệt:
  \`\`\`cpp
  for (int i = 1; i <= n; ++i) { /* chạy n lần */ }
  \`\`\`
- **Vòng lặp \`while\`**: kiểm tra điều kiện **trước** mỗi lượt — lý tưởng khi chưa biết trước số lần lặp (ví dụ tách chữ số \`while (n > 0)\` hoặc thuật toán Euclid \`while (b != 0)\`).
- **Vòng lặp \`do-while\`**: thực thi thân vòng lặp **ít nhất 1 lần** rồi mới kiểm tra điều kiện ở cuối (nhớ dấu \`;\` sau \`while (...);\`).

## 2. \`break\` vs \`continue\`

- **\`break\`**: thoát **ngay lập tức** khỏi vòng lặp gần nhất chứa nó (ví dụ vừa tìm thấy một ước số của $n$ là kết luận hợp số và dừng luôn).
- **\`continue\`**: bỏ qua các câu lệnh còn lại ở lượt lặp hiện tại và chuyển sang lượt tiếp theo.

## 3. Vòng lặp lồng nhau & Độ phức tạp $O(n)$ vs $O(\\sqrt{n})$ vs $O(n^2)$

Khi đặt một vòng lặp bên trong vòng lặp khác (ví dụ duyệt mọi cặp $(i, j)$ với $1 \\le i \\le n, 1 \\le j \\le n$ hoặc in hình tam giác sao), tổng số phép toán tăng theo bậc hai:

- **1 vòng lặp đơn**: chạy $n$ bước $\\to$ độ phức tạp $O(n)$. Với $n = 10^6$, C++ chạy chưa tới $0.05$ giây.
- **Vòng lặp tới $\\sqrt{n}$**: chạy tối đa $\\sqrt{n}$ bước $\\to$ $O(\\sqrt{n})$. Với $n = 10^{12}$, chỉ mất tối đa $10^6$ bước!
- **2 vòng lặp lồng nhau**: chạy $n \\times n$ bước $\\to$ $O(n^2)$. Với $n = 10^3$ ($10^6$ phép toán) chạy rất nhanh, nhưng với $n = 10^5$ ($10^{10}$ phép toán) chắc chắn bị **TLE**!

## 4. Ba khuôn mẫu thuật toán kinh điển dùng vòng lặp

1. **Tách từng chữ số** trong $O(\\log_{10} n)$:
   \`\`\`cpp
   while (n > 0) {
       int digit = n % 10; // Lấy chữ số cuối
       // Xử lý digit...
       n /= 10;            // Bỏ chữ số cuối
   }
   \`\`\`
2. **Kiểm tra số nguyên tố trong $O(\\sqrt{n})$**: Nếu $n \\ge 2$ là hợp số thì $n = a \\times b$ phải có ít nhất một ước $\\le \\sqrt{n}$. Vì vậy chỉ cần duyệt \`for (long long i = 2; i * i <= n; ++i)\` (dùng \`long long\` để tránh tràn khi tính \`i * i\`).
3. **Thuật toán Euclid tìm ước chung lớn nhất** trong $O(\\log(\\min(a, b)))$:
   $$\\gcd(a, b) = \\gcd(b, a \\bmod b), \\quad \\gcd(a, 0) = a$$
   \`\`\`cpp
   while (b != 0) {
       long long r = a % b;
       a = b;
       b = r;
   }
   // Kết quả là a
   \`\`\`
`,
    workedExamples: [
      {
        title: 'Ví dụ 1: Tính tổng chữ số & đảo ngược số 1234 -> 4321 bằng while',
        scenario:
          'Nhập số nguyên dương n. Dùng vòng lặp while (n > 0) để vừa cộng dồn tổng chữ số, vừa ghép ra số đảo ngược rev = rev * 10 + digit.',
        code: `#include <iostream>
using namespace std;

int main() {
    long long n;
    cin >> n;

    long long sum = 0, rev = 0;
    while (n > 0) {
        int d = n % 10;
        sum += d;
        rev = rev * 10 + d;
        n /= 10;
    }

    cout << "Tong chu so: " << sum << "\\n";
    cout << "So dao nguoc: " << rev << "\\n";
    return 0;
}`,
        input: '1234',
        output: `Tong chu so: 10
So dao nguoc: 4321`,
        explanation:
          'Trace từng vòng lặp với n = 1234 (ban đầu sum = 0, rev = 0):\n- Lượt 1: d = 4 → sum = 4, rev = 0×10 + 4 = 4, n = 123.\n- Lượt 2: d = 3 → sum = 7, rev = 4×10 + 3 = 43, n = 12.\n- Lượt 3: d = 2 → sum = 9, rev = 43×10 + 2 = 432, n = 1.\n- Lượt 4: d = 1 → sum = 10, rev = 432×10 + 1 = 4321, n = 0 → kết thúc vòng lặp.',
      },
      {
        title: 'Ví dụ 2: Kiểm tra số nguyên tố trong O(√n)',
        scenario:
          'Nhập số nguyên n (0 <= n <= 10^12). Kiểm tra n có phải số nguyên tố không bằng vòng lặp i * i <= n kết hợp break sớm.',
        code: `#include <iostream>
using namespace std;

int main() {
    long long n;
    cin >> n;

    bool isPrime = (n >= 2);
    for (long long i = 2; i * i <= n; ++i) {
        if (n % i == 0) {
            isPrime = false;
            break; // Tim thay 1 uoc la dung ngay
        }
    }

    cout << (isPrime ? "SO NGUYEN TO" : "KHONG PHAI") << "\\n";
    return 0;
}`,
        input: '29',
        output: 'SO NGUYEN TO',
        explanation:
          'Bước 1: Gán isPrime = (n >= 2) để tự động loại các trường hợp biên n = 0 và n = 1.\nBước 2: Với n = 29, vòng lặp thử i = 2 (2^2=4 <= 29), i = 3 (9 <= 29), i = 4 (16 <= 29), i = 5 (25 <= 29), tới i = 6 thì 36 > 29 nên dừng.\nBước 3: Không có số nào chia hết 29 nên isPrime giữ nguyên true. Nhờ chỉ duyệt đến √n, thuật toán kiểm tra được cả số cỡ 10^12 trong vài mili-giây.',
      },
      {
        title: 'Ví dụ 3: Vòng lặp lồng nhau in tam giác sao & tìm gcd(a, b) theo Euclid',
        scenario:
          'Nhập chiều cao h để in tam giác vuông sao bằng 2 vòng for lồng nhau, sau đó nhập hai số a, b để tính gcd(a, b) bằng thuật toán Euclid.',
        code: `#include <iostream>
using namespace std;

int main() {
    int h;
    long long a, b;
    cin >> h >> a >> b;

    // 1. Vong lap long nhau in tam giac sao cao h - O(h^2)
    for (int i = 1; i <= h; ++i) {
        for (int j = 1; j <= i; ++j) {
            cout << "*";
        }
        cout << "\\n";
    }

    // 2. Thuat toan Euclid tim gcd(a, b) - O(log(min(a, b)))
    while (b != 0) {
        long long r = a % b;
        a = b;
        b = r;
    }
    cout << "GCD = " << a << "\\n";
    return 0;
}`,
        input: '3 48 18',
        output: `*
**
***
GCD = 6`,
        explanation:
          'Phần 1 (Tam giác sao): Vòng ngoài chạy dòng i từ 1 đến 3; ở mỗi dòng i, vòng trong in đúng i dấu * rồi xuống dòng.\nPhần 2 (Euclid cho 48 và 18):\n- Bước 1: r = 48 % 18 = 12 → (a, b) = (18, 12).\n- Bước 2: r = 18 % 12 = 6 → (a, b) = (12, 6).\n- Bước 3: r = 12 % 6 = 0 → (a, b) = (6, 0) → dừng và in GCD = 6.',
      },
    ],
    comparisonTable: {
      title: 'So sánh các loại vòng lặp & lệnh điều khiển trong C++',
      headers: ['Cấu trúc / Lệnh', 'Kiểm tra điều kiện', 'Số lần chạy tối thiểu', 'Tình huống sử dụng chuẩn'],
      rows: [
        ['`for`', 'Đầu mỗi lượt lặp', '$0$ lần', 'Biết trước số bước, duyệt mảng $1 \\dots n$, vòng lặp lồng nhau'],
        ['`while`', 'Đầu mỗi lượt lặp', '$0$ lần', 'Tách chữ số `while (n > 0)`, Euclid `while (b != 0)`, đọc tới EOF'],
        ['`do-while`', 'Cuối mỗi lượt lặp', '$1$ lần', 'Hiển thị menu, ép nhập lại dữ liệu hợp lệ ít nhất 1 lần'],
        ['`break`', 'Lập tức thoát', '—', 'Dừng sớm vòng lặp gần nhất ngay khi tìm thấy kết quả'],
        ['`continue`', 'Bỏ qua cuối thân vòng', '—', 'Bỏ qua phần tử không thỏa điều kiện để sang lượt kế tiếp'],
      ],
    },
    commonPitfalls: [
      'Vòng lặp vô hạn (Infinite Loop): quên cập nhật biến điều khiển trong while (ví dụ quên n /= 10) khiến chương trình chạy mãi không dừng.',
      'Tràn số trong điều kiện i * i <= n khi dùng int i cho n lớn gần 2 × 10^9: phải khai báo long long i hoặc viết i <= n / i.',
      'Tưởng lệnh break trong vòng lặp lồng nhau sẽ thoát cả 2 vòng: thực tế break chỉ thoát khỏi vòng lặp trong cùng chứa nó.',
      'Kiểm tra số nguyên tố quên loại bỏ n < 2: số 0 và số 1 KHÔNG phải là số nguyên tố.',
    ],
    exercises: [
      {
        id: 'cpp-5-e1',
        difficulty: 'easy',
        title: 'Tổng các chữ số và số đảo ngược',
        prompt:
          'Nhập số nguyên dương $n$ ($1 \\le n \\le 10^{12}$). Hãy in ra trên 1 dòng cách nhau bởi 1 dấu cách: tổng các chữ số của $n$ và số đảo ngược của $n$ (bỏ các chữ số `0` ở đầu nếu có sau khi đảo).',
        hint: 'Dùng `long long` để lưu `n` và `rev`. Trong `while (n > 0)`, lấy `d = n % 10`, cộng `sum += d`, cập nhật `rev = rev * 10 + d`, rồi `n /= 10`.',
        solutionMarkdown: `Dùng vòng lặp \`while (n > 0)\` xử lý từng chữ số từ phải sang trái trong $O(\\log_{10} n)$.\n\n\`\`\`cpp\n#include <iostream>\nusing namespace std;\n\nint main() {\n    long long n;\n    if (cin >> n) {\n        long long sum = 0, rev = 0;\n        while (n > 0) {\n            int d = n % 10;\n            sum += d;\n            rev = rev * 10 + d;\n            n /= 10;\n        }\n        cout << sum << " " << rev << "\\n";\n    }\n    return 0;\n}\n\`\`\``,
        codeExercise: {
          language: 'cpp',
          starterCode: `#include <iostream>
using namespace std;

int main() {
    long long n;
    if (cin >> n) {
        // Tinh tong chu so va so dao nguoc bang while
        
    }
    return 0;
}`,
          sampleSolution: `#include <iostream>
using namespace std;

int main() {
    long long n;
    if (cin >> n) {
        long long sum = 0, rev = 0;
        while (n > 0) {
            int d = n % 10;
            sum += d;
            rev = rev * 10 + d;
            n /= 10;
        }
        cout << sum << " " << rev << "\\n";
    }
    return 0;
}`,
          testCases: [
            { label: 'Số 1234', input: '1234', expectedOutput: '10 4321' },
            { label: 'Có chữ số 0 ở cuối', input: '1050', expectedOutput: '6 501' },
            { label: 'Số có 1 chữ số', input: '9', expectedOutput: '9 9' },
          ],
        },
      },
      {
        id: 'cpp-5-e2',
        difficulty: 'medium',
        title: 'Kiểm tra số nguyên tố trong O(√n)',
        prompt:
          'Nhập số nguyên không âm $n$ ($0 \\le n \\le 10^{12}$). Hãy kiểm tra xem $n$ có phải là số nguyên tố hay không trong độ phức tạp $O(\\sqrt{n})$. In ra `YES` nếu đúng, ngược lại in `NO`.',
        hint: 'Nếu $n < 2$ in `NO`. Ngược lại duyệt `for (long long i = 2; i * i <= n; ++i)`, nếu `n % i == 0` thì đánh dấu `false` và `break`.',
        solutionMarkdown: `Sử dụng biến đếm \`long long i\` với điều kiện \`i * i <= n\` để vừa đạt độ phức tạp $O(\\sqrt{n})$ vừa không bị tràn số.\n\n\`\`\`cpp\n#include <iostream>\nusing namespace std;\n\nint main() {\n    long long n;\n    if (cin >> n) {\n        bool ok = (n >= 2);\n        for (long long i = 2; i * i <= n; ++i) {\n            if (n % i == 0) {\n                ok = false;\n                break;\n            }\n        }\n        cout << (ok ? "YES" : "NO") << "\\n";\n    }\n    return 0;\n}\n\`\`\``,
        codeExercise: {
          language: 'cpp',
          starterCode: `#include <iostream>
using namespace std;

int main() {
    long long n;
    if (cin >> n) {
        // Kiem tra so nguyen to trong O(sqrt(n)), in YES hoac NO
        
    }
    return 0;
}`,
          sampleSolution: `#include <iostream>
using namespace std;

int main() {
    long long n;
    if (cin >> n) {
        bool ok = (n >= 2);
        for (long long i = 2; i * i <= n; ++i) {
            if (n % i == 0) {
                ok = false;
                break;
            }
        }
        cout << (ok ? "YES" : "NO") << "\\n";
    }
    return 0;
}`,
          testCases: [
            { label: 'Trường hợp biên n = 1', input: '1', expectedOutput: 'NO' },
            { label: 'Số chính phương 49 = 7×7', input: '49', expectedOutput: 'NO' },
            { label: 'Số nguyên tố lớn 10^9 + 7', input: '1000000007', expectedOutput: 'YES' },
          ],
        },
      },
      {
        id: 'cpp-5-e3',
        difficulty: 'hard',
        title: 'Ước chung lớn nhất (Euclid) & Bội chung nhỏ nhất',
        prompt:
          'Nhập hai số nguyên dương $a, b$ ($1 \\le a, b \\le 10^9$). Sử dụng thuật toán Euclid tính $g = \\gcd(a, b)$ và bội chung nhỏ nhất $\\operatorname{lcm}(a, b) = \\frac{a}{g} \\times b$ (chia trước nhân sau để tránh tràn số). In ra `g` và `lcm` trên cùng 1 dòng cách nhau bởi 1 dấu cách.',
        hint: 'Lưu bản sao `x = a, y = b;` trước khi chạy vòng lặp Euclid `while (y != 0)`, sau đó tính `long long lcm = (a / g) * b;`.',
        solutionMarkdown: `Thuật toán Euclid chạy trong $O(\\log(\\min(a, b)))$ và phép chia trước \`(a / g) * b\` trên kiểu \`long long\` giúp tránh tràn số hoàn toàn với $a, b \\le 10^9$.\n\n\`\`\`cpp\n#include <iostream>\nusing namespace std;\n\nint main() {\n    long long a, b;\n    if (cin >> a >> b) {\n        long long x = a, y = b;\n        while (y != 0) {\n            long long r = x % y;\n            x = y;\n            y = r;\n        }\n        long long g = x;\n        long long lcm = (a / g) * b;\n        cout << g << " " << lcm << "\\n";\n    }\n    return 0;\n}\n\`\`\``,
        codeExercise: {
          language: 'cpp',
          starterCode: `#include <iostream>
using namespace std;

int main() {
    long long a, b;
    if (cin >> a >> b) {
        // Tinh gcd bang thuat toan Euclid va lcm = (a / g) * b
        
    }
    return 0;
}`,
          sampleSolution: `#include <iostream>
using namespace std;

int main() {
    long long a, b;
    if (cin >> a >> b) {
        long long x = a, y = b;
        while (y != 0) {
            long long r = x % y;
            x = y;
            y = r;
        }
        long long g = x;
        long long lcm = (a / g) * b;
        cout << g << " " << lcm << "\\n";
    }
    return 0;
}`,
          testCases: [
            { label: '12 và 18', input: '12 18', expectedOutput: '6 36' },
            { label: 'Hai số nguyên tố cùng nhau', input: '17 13', expectedOutput: '1 221' },
            { label: 'Số lớn (chống tràn 32-bit)', input: '1000000000 750000000', expectedOutput: '250000000 3000000000' },
          ],
        },
      },
    ],
  },
];

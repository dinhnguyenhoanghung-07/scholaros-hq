import { CurriculumLesson } from './curriculumData';

export const CPP_PART2_LESSONS: CurriculumLesson[] = [
  // ==================== BÀI 6 ====================
  {
    id: 'cpp-6',
    trackId: 'cpp',
    order: 10,
    title: 'Bài 10: Hàm (Function), Phạm vi biến & Đệ quy cơ bản',
    summary:
      'Chia nhỏ chương trình bằng hàm, phân biệt chính xác tham trị và tham chiếu (&), hiểu phạm vi biến Local/Global/static, nạp chồng hàm và tư duy đệ quy với Base Case.',
    estimatedMinutes: 25,
    chapterId: 'ch3',
    chapterTitle: 'Chặng 3: Hàm, Tham chiếu & Đệ quy',
    chapterAccent: 'violet',
    difficulty: 'Trung bình',
    diagramId: 'value-vs-ref',
    visualCaption:
      'So sánh trực quan trong RAM: Tham trị (int x) sao chép ra một ô nhớ mới độc lập, còn Tham chiếu (int &x) tạo bí danh trỏ thẳng vào đúng ô nhớ gốc của biến truyền vào.',
    illustrationPrompt:
      'Clean flat educational diagram contrasting Pass-by-Value vs Pass-by-Reference in C++: Left side shows main() variable a=5 copied into separate box x=10 inside function (a stays 5); right side shows alias &x pointing directly to the exact same memory cell of a so modifying x changes a to 10; violet and slate modern vector style.',
    quickSummary:
      'Dùng hàm để tái sử dụng mã nguồn và giữ main() gọn gàng. Truyền tham trị (T x) để bảo vệ bản gốc, tham chiếu (T &x) khi cần sửa biến gốc, và const T &x để vừa không tốn chi phí copy O(n) vừa đảm bảo an toàn. Mọi hàm đệ quy bắt buộc có điều kiện dừng (Base Case).',
    theoryMarkdown: `# Hàm (Function), Tham trị vs Tham chiếu & Đệ quy cơ bản

> **Mạch kiến thức:** Khi viết vòng lặp dài ở **Bài 09**, nếu nhét tất cả vào \`main()\` code sẽ rất rối và khó sửa. **Bài 10** dạy bạn chia nhỏ thành các hàm độc lập (như \`isPrime(n)\`, \`calcTotal(...)\`) và đặt nền móng đệ quy (dùng lại ở **Bài 22**). Ngay sau đó, **Bài 11** sẽ đào sâu cơ chế ô nhớ RAM của tham chiếu \`&\` và \`const T&\` trước khi bước vào Mảng!

Khi bài toán dài hơn vài chục dòng, nhồi mọi thứ vào \`main()\` sẽ khiến code rối và rất khó sửa lỗi. **Hàm (Function)** giúp tách chương trình thành các khối độc lập, đặt tên rõ nghĩa và tái sử dụng nhiều lần.

## 1. Cấu trúc hàm, Nguyên mẫu hàm (Prototype) & Kiểu trả về

Một hàm trong C++ gồm 4 phần: **kiểu trả về**, **tên hàm**, **danh sách tham số** và **thân hàm**.

\`\`\`cpp
#include <iostream>
#include <string>
using namespace std;

// Nguyên mẫu hàm (Function Prototype) khai báo trước main()
int congHaiSo(int a, int b);
void inChao(string ten);

int main() {
    inChao("An");
    int s = congHaiSo(7, 5); // s = 12
    return 0;
}

// Định nghĩa hàm (Function Definition)
int congHaiSo(int a, int b) {
    return a + b; // Trả về giá trị kiểu int
}

void inChao(string ten) {
    cout << "Xin chao " << ten << "\\n";
    // Hàm void không trả về giá trị (có thể dùng return; để thoát sớm)
}
\`\`\`

- **Nguyên mẫu hàm (Prototype)**: thông báo trước chữ ký hàm cho trình biên dịch khi bạn muốn viết phần định nghĩa ở bên dưới \`main()\`.
- **Hàm \`void\`**: chỉ thực hiện hành động (in kết quả, cập nhật mảng/tham chiếu) mà không trả về giá trị.
- **Hàm có kiểu trả về** (\`int\`, \`long long\`, \`double\`, \`bool\`, ...): bắt buộc trả về giá trị phù hợp qua lệnh \`return\`.

## 2. Tham trị (\`int x\`) vs Tham chiếu (\`int &x\`) vs Tham chiếu hằng (\`const T&\`)

Đây là khái niệm quan trọng nhất khi viết hàm trong C++:

- **Truyền tham trị (Pass by Value — \`int x\`)**: C++ **photocopy** giá trị của đối số vào một ô nhớ mới. Mọi thay đổi trên \`x\` bên trong hàm **không ảnh hưởng** đến biến gốc ở \`main()\`. Chi phí sao chép với kiểu lớn (như \`string\`, \`vector\` kích thước $n$) là $O(n)$.
- **Truyền tham chiếu (Pass by Reference — \`int &x\`)**: ký hiệu \`&\` tạo ra một **bí danh (alias)** trỏ trực tiếp tới **đúng ô nhớ gốc**. Sửa \`x\` chính là sửa biến gốc! Chi phí truyền chỉ là $O(1)$.
- **Truyền tham chiếu hằng (\`const T &x\`)**: chỉ **đọc**, không cho phép sửa, đồng thời tránh hoàn toàn việc copy dữ liệu lớn ($O(1)$). Rất được ưa chuộng khi truyền \`const string &s\` hay \`const vector<int> &v\`.

## 3. Phạm vi biến (Scope): Local, Global & \`static\`

- **Biến cục bộ (Local)**: khai báo trong một hàm hoặc cặp ngoặc \`{ ... }\`. Chỉ sống bên trong khối đó và bị hủy ngay khi thoát khối. Biến cục bộ chưa khởi tạo chứa **giá trị rác**!
- **Biến toàn cục (Global)**: khai báo ngoài mọi hàm. Mọi hàm đều truy cập được và mặc định được khởi tạo bằng $0$. Hạn chế lạm dụng biến toàn cục cho biến tạm để tránh lỗi khó dò, nhưng rất hữu ích cho hằng số và mảng kích thước lớn.
- **Biến tĩnh (\`static\`) trong hàm**: chỉ khởi tạo **đúng 1 lần duy nhất** và **giữ nguyên giá trị** qua các lần gọi hàm tiếp theo (ví dụ đếm số lần hàm được gọi).

\`\`\`cpp
void demLuotGoi() {
    static int cnt = 0; // Chỉ khởi tạo 1 lần duy nhất
    cnt++;
    cout << "Lan goi thu " << cnt << "\\n";
}
\`\`\`

## 4. Nạp chồng hàm (Function Overloading)

C++ cho phép nhiều hàm **trùng tên** miễn là **khác số lượng hoặc kiểu dữ liệu tham số** (chỉ khác kiểu trả về là không đủ):

\`\`\`cpp
int maxVal(int a, int b) { return (a > b) ? a : b; }
double maxVal(double a, double b) { return (a > b) ? a : b; }
int maxVal(int a, int b, int c) { return maxVal(maxVal(a, b), c); }
\`\`\`

## 5. Đệ quy (Recursion) & Điều kiện dừng (Base Case)

**Đệ quy** là kỹ thuật một hàm tự gọi lại chính nó trên một bài toán con có kích thước nhỏ hơn. Mọi hàm đệ quy hợp lệ phải có đủ 2 phần:
1. **Điều kiện dừng (Base Case)**: bài toán nhỏ nhất trả về kết quả trực tiếp để dừng chuỗi gọi hàm.
2. **Công thức truy hồi (Recursive Step)**: quy bài toán kích thước $n$ về kích thước nhỏ hơn.

### Ba bài toán đệ quy kinh điển:
- **Giai thừa**:
  $$n! = \\begin{cases} 1 & \\text{nếu } n = 0 \\\\ n \\times (n - 1)! & \\text{nếu } n \\ge 1 \\end{cases}$$
  Độ phức tạp thời gian: $O(n)$, độ sâu ngăn xếp (Call Stack): $O(n)$.
- **Dãy Fibonacci**:
  $$F(0) = 0, \\quad F(1) = 1, \\quad F(n) = F(n-1) + F(n-2) \\; (n \\ge 2)$$
  Lưu ý: viết đệ quy thuần tính $F(n)$ sẽ lặp lại vô số bài toán con, tốn $O(2^n)$ rất chậm; cần dùng vòng lặp $O(n)$ hoặc quy hoạch động có nhớ (Memoization).
- **Lũy thừa nhị phân (Binary Exponentiation)**:
  $$a^n = \\begin{cases} 1 & \\text{nếu } n = 0 \\\\ (a^{n/2})^2 & \\text{nếu } n \\text{ chẵn} \\\\ (a^{\\lfloor n/2 \\rfloor})^2 \\times a & \\text{nếu } n \\text{ lẻ} \\end{cases}$$
  Mỗi bước chia đôi số mũ $n$ nên chỉ tốn $O(\\log n)$ phép nhân thay vì $O(n)$!
`,
    workedExamples: [
      {
        title: 'Ví dụ 1: Hoán đổi 2 số — swapVal (Tham trị) vs swapRef (Tham chiếu &)',
        scenario:
          'So sánh trực tiếp kết quả khi gọi hai hàm hoán đổi trên cùng cặp số $a = 10, b = 25$: một hàm dùng tham trị và một hàm dùng tham chiếu `&`.',
        code: `#include <iostream>
using namespace std;

// Tham trị: chỉ hoán đổi trên bản sao x, y
void swapVal(int x, int y) {
    int tmp = x;
    x = y;
    y = tmp;
}

// Tham chiếu (&): x, y là bí danh của biến gốc
void swapRef(int &x, int &y) {
    int tmp = x;
    x = y;
    y = tmp;
}

int main() {
    int a = 10, b = 25;
    swapVal(a, b);
    cout << "Sau swapVal: a = " << a << ", b = " << b << "\\n";

    swapRef(a, b);
    cout << "Sau swapRef: a = " << a << ", b = " << b << "\\n";
    return 0;
}`,
        output: `Sau swapVal: a = 10, b = 25
Sau swapRef: a = 25, b = 10`,
        explanation:
          'Bước 1: Khi gọi swapVal(a, b), C++ tạo hai bản sao độc lập x = 10 và y = 25. Trong hàm, x và y đổi chỗ cho nhau nhưng bị hủy ngay khi hàm kết thúc nên a = 10, b = 25 ở main() vẫn giữ nguyên.\nBước 2: Khi gọi swapRef(a, b), dấu & gắn x trực tiếp vào ô nhớ của a và y trực tiếp vào ô nhớ của b.\nBước 3: Mọi phép gán trên x và y đều ghi thẳng vào a và b, vì vậy sau swapRef ta thu được a = 25, b = 10.',
      },
      {
        title: 'Ví dụ 2: Tách hàm isPrime(n) đếm số nguyên tố trong đoạn [L, R]',
        scenario:
          'Viết hàm bool isPrime(int n) kiểm tra số nguyên tố trong $O(\\sqrt{n})$, sau đó gọi tái sử dụng để liệt kê và đếm các số nguyên tố thuộc đoạn $[L, R]$.',
        code: `#include <iostream>
using namespace std;

bool isPrime(int n) {
    if (n < 2) return false;
    for (int i = 2; 1LL * i * i <= n; i++) {
        if (n % i == 0) return false;
    }
    return true;
}

int main() {
    int L, R;
    cin >> L >> R;

    int cnt = 0;
    for (int x = L; x <= R; x++) {
        if (isPrime(x)) {
            cout << x << " ";
            cnt++;
        }
    }
    cout << "\\nTong cong: " << cnt << " so nguyen to\\n";
    return 0;
}`,
        input: '10 25',
        output: `11 13 17 19 23 
Tong cong: 5 so nguyen to`,
        explanation:
          'Bước 1: Tách logic kiểm tra số nguyên tố vào hàm isPrime(n). Dùng điều kiện 1LL * i * i <= n để tránh tràn số khi n lớn và chỉ cần kiểm tra đến $\\sqrt{n}$.\nBước 2: Trong main(), vòng lặp duyệt $x$ từ $L = 10$ đến $R = 25$ và chỉ cần gọi gọn gàng if (isPrime(x)).\nBước 3: Các số thỏa mãn là 11, 13, 17, 19, 23 (tổng cộng 5 số). Tổng độ phức tạp là $O((R - L + 1)\\sqrt{R})$.',
      },
      {
        title: 'Ví dụ 3: Đệ quy tính giai thừa n! kèm dấu vết cây gọi hàm (Call Stack)',
        scenario:
          'Tính $n! = n \\times (n-1)!$ bằng hàm đệ quy và in ra quá trình đi xuống đến Base Case $0! = 1$ rồi trả ngược kết quả lên.',
        code: `#include <iostream>
using namespace std;

long long factorial(int n) {
    if (n == 0) {
        cout << "Base case: factorial(0) = 1\\n";
        return 1;
    }
    cout << "Goi factorial(" << n << ") -> can factorial(" << n - 1 << ")\\n";
    long long sub = factorial(n - 1);
    long long res = 1LL * n * sub;
    cout << "Tra ve factorial(" << n << ") = " << res << "\\n";
    return res;
}

int main() {
    int n;
    cin >> n;
    long long ans = factorial(n);
    cout << "Ket qua: " << ans << "\\n";
    return 0;
}`,
        input: '4',
        output: `Goi factorial(4) -> can factorial(3)
Goi factorial(3) -> can factorial(2)
Goi factorial(2) -> can factorial(1)
Goi factorial(1) -> can factorial(0)
Base case: factorial(0) = 1
Tra ve factorial(1) = 1
Tra ve factorial(2) = 2
Tra ve factorial(3) = 6
Tra ve factorial(4) = 24
Ket qua: 24`,
        explanation:
          'Bước 1: Chuỗi gọi hàm xếp chồng lên Call Stack: factorial(4) -> factorial(3) -> factorial(2) -> factorial(1) -> factorial(0).\nBước 2: Khi chạm Base Case n == 0, hàm không gọi tiếp nữa mà trả ngay về 1.\nBước 3: Các tầng trên lần lượt nhận kết quả và nhân ngược lên: $1 \\times 1 = 1$, $2 \\times 1 = 2$, $3 \\times 2 = 6$, $4 \\times 6 = 24$. Tổng độ phức tạp là $O(n)$ thời gian và $O(n)$ bộ nhớ Stack.',
      },
    ],
    comparisonTable: {
      title: 'So sánh 3 cách truyền tham số vào hàm trong C++',
      headers: ['Kiểu truyền', 'Cú pháp', 'Sửa được biến gốc?', 'Chi phí truyền', 'Khi nào nên dùng'],
      rows: [
        [
          'Tham trị (Pass by Value)',
          '`void f(int x)`',
          'Không (chỉ sửa bản sao)',
          '$O(1)$ với kiểu cơ bản; $O(n)$ với `string`/`vector`',
          'Kiểu nhỏ (`int`, `double`, `char`) và muốn giữ nguyên biến gốc',
        ],
        [
          'Tham chiếu (Pass by Reference)',
          '`void f(int &x)`',
          'Có (sửa trực tiếp ô nhớ gốc)',
          '$O(1)$ (không copy)',
          'Cần hàm thay đổi biến gốc (`swap`, trả nhiều kết quả, cập nhật `vector`)',
        ],
        [
          'Tham chiếu hằng (Const Reference)',
          '`void f(const string &s)`',
          'Không (trình biên dịch cấm sửa)',
          '$O(1)$ (không copy)',
          'Truyền dữ liệu lớn (`string`, `vector`, `struct`) chỉ để đọc an toàn',
        ],
      ],
    },
    commonPitfalls: [
      'Quên dấu `&` khi viết hàm cần thay đổi biến gốc (như `swap` hay rút gọn phân số) khiến biến ở `main()` không hề thay đổi sau khi gọi hàm.',
      'Viết hàm đệ quy thiếu Base Case hoặc gọi đệ quy không tiến gần về Base Case (VD: `f(n)` gọi lại `f(n)`) gây tràn ngăn xếp (Stack Overflow / Segmentation Fault).',
      'Dùng đệ quy thuần `fib(n - 1) + fib(n - 2)` cho $n \\ge 45$ tốn $O(2^n)$ phép tính dẫn đến TLE; hãy thay bằng vòng lặp $O(n)$ hoặc lưu kết quả trung gian.',
      'Khai báo biến cục bộ trùng tên với biến toàn cục (Variable Shadowing) làm hàm vô tình sửa biến cục bộ thay vì biến toàn cục.',
    ],
    exercises: [
      {
        id: 'cpp-6-e1',
        difficulty: 'easy',
        title: 'Đếm số nguyên tố trong đoạn [L, R] bằng hàm isPrime',
        prompt:
          'Nhập hai số nguyên dương $L, R$ ($1 \\le L \\le R \\le 10^5$). Hãy viết hàm `bool isPrime(int n)` kiểm tra số nguyên tố trong $O(\\sqrt{n})$ và in ra số lượng số nguyên tố nằm trong đoạn $[L, R]$.',
        hint: 'Trong `isPrime(n)`, nếu $n < 2$ trả về `false`; duyệt $i$ từ $2$ khi $i \\times i \\le n$, nếu $n \\bmod i == 0$ trả về `false`.',
        solutionMarkdown: `Tách riêng hàm \`isPrime(int n)\` giúp code sạch và dễ kiểm chứng. Độ phức tạp là $O((R - L + 1)\\sqrt{R})$, chạy rất nhanh với $R \\le 10^5$.\n\n\`\`\`cpp\n#include <iostream>\nusing namespace std;\n\nbool isPrime(int n) {\n    if (n < 2) return false;\n    for (int i = 2; 1LL * i * i <= n; i++) {\n        if (n % i == 0) return false;\n    }\n    return true;\n}\n\nint main() {\n    int L, R;\n    if (cin >> L >> R) {\n        int cnt = 0;\n        for (int x = L; x <= R; x++) {\n            if (isPrime(x)) cnt++;\n        }\n        cout << cnt << "\\n";\n    }\n    return 0;\n}\n\`\`\``,
        codeExercise: {
          language: 'cpp',
          starterCode: `#include <iostream>
using namespace std;

bool isPrime(int n) {
    // Hoan thien ham kiem tra so nguyen to
    return false;
}

int main() {
    int L, R;
    if (cin >> L >> R) {
        int cnt = 0;
        for (int x = L; x <= R; x++) {
            if (isPrime(x)) cnt++;
        }
        cout << cnt << "\\n";
    }
    return 0;
}`,
          sampleSolution: `#include <iostream>
using namespace std;

bool isPrime(int n) {
    if (n < 2) return false;
    for (int i = 2; 1LL * i * i <= n; i++) {
        if (n % i == 0) return false;
    }
    return true;
}

int main() {
    int L, R;
    if (cin >> L >> R) {
        int cnt = 0;
        for (int x = L; x <= R; x++) {
            if (isPrime(x)) cnt++;
        }
        cout << cnt << "\\n";
    }
    return 0;
}`,
          testCases: [
            { label: 'Đoạn [1, 10]', input: '1 10', expectedOutput: '4' },
            { label: 'Đoạn [10, 20]', input: '10 20', expectedOutput: '4' },
            { label: 'Một số nguyên tố', input: '2 2', expectedOutput: '1' },
          ],
        },
      },
      {
        id: 'cpp-6-e2',
        difficulty: 'medium',
        title: 'Rút gọn phân số bằng hàm truyền tham chiếu (&)',
        prompt:
          'Nhập tử số $a$ và mẫu số $b$ ($0 \\le a \\le 10^{12}, 1 \\le b \\le 10^{12}$). Hãy viết hàm `void rutGon(long long &a, long long &b)` sử dụng tham chiếu `&` để chia cả $a$ và $b$ cho $\\gcd(a, b)$, sau đó in phân số tối giản ở dạng `a/b` (nếu $a = 0$ thì kết quả là `0/1`).',
        hint: 'Viết hàm đệ quy Euclid `long long gcd(long long a, long long b) { return b == 0 ? a : gcd(b, a % b); }`, rồi trong `rutGon(long long &a, long long &b)` chia cả hai cho `g = gcd(a, b)`.',
        solutionMarkdown: `Thuật toán Euclid tìm $\\gcd(a, b)$ chạy trong $O(\\log(\\min(a, b)))$. Khi truyền \`&a\` và \`&b\` theo tham chiếu, hàm \`rutGon\` cập nhật trực tiếp hai biến gốc của \`main()\`.\n\n\`\`\`cpp\n#include <iostream>\nusing namespace std;\n\nlong long gcdVal(long long a, long long b) {\n    return (b == 0) ? a : gcdVal(b, a % b);\n}\n\nvoid rutGon(long long &a, long long &b) {\n    long long g = gcdVal(a, b);\n    a /= g;\n    b /= g;\n}\n\nint main() {\n    long long a, b;\n    if (cin >> a >> b) {\n        rutGon(a, b);\n        cout << a << "/" << b << "\\n";\n    }\n    return 0;\n}\n\`\`\``,
        codeExercise: {
          language: 'cpp',
          starterCode: `#include <iostream>
using namespace std;

long long gcdVal(long long a, long long b) {
    return (b == 0) ? a : gcdVal(b, a % b);
}

void rutGon(long long &a, long long &b) {
    // Chia ca a va b cho uoc chung lon nhat cua chung
    
}

int main() {
    long long a, b;
    if (cin >> a >> b) {
        rutGon(a, b);
        cout << a << "/" << b << "\\n";
    }
    return 0;
}`,
          sampleSolution: `#include <iostream>
using namespace std;

long long gcdVal(long long a, long long b) {
    return (b == 0) ? a : gcdVal(b, a % b);
}

void rutGon(long long &a, long long &b) {
    long long g = gcdVal(a, b);
    a /= g;
    b /= g;
}

int main() {
    long long a, b;
    if (cin >> a >> b) {
        rutGon(a, b);
        cout << a << "/" << b << "\\n";
    }
    return 0;
}`,
          testCases: [
            { label: 'Phân số 6/8', input: '6 8', expectedOutput: '3/4' },
            { label: 'Phân số lớn', input: '120 45', expectedOutput: '8/3' },
            { label: 'Tử số bằng 0', input: '0 9', expectedOutput: '0/1' },
          ],
        },
      },
      {
        id: 'cpp-6-e3',
        difficulty: 'hard',
        title: 'Lũy thừa nhị phân đệ quy modulo 10^9 + 7',
        prompt:
          'Cho hai số nguyên không âm $a, n$ ($0 \\le a, n \\le 10^9$). Hãy viết hàm đệ quy `long long modPow(long long a, long long n)` tính $a^n \\bmod (10^9 + 7)$ trong độ phức tạp $O(\\log n)$ (quy ước $0^0 = 1$).',
        hint: 'Base Case: nếu $n == 0$ trả về $1$. Gọi `half = modPow(a, n / 2)`, tính `res = (half * half) % MOD`, và nếu $n$ lẻ thì nhân thêm `a % MOD` rồi lấy dư cho `MOD`.',
        solutionMarkdown: `Mỗi lần gọi đệ quy giảm số mũ $n$ đi một nửa ($n \\to \\lfloor n/2 \\rfloor$), nên với $n = 10^9$ chỉ cần tối đa $\\approx 30$ tầng đệ quy — độ phức tạp $O(\\log n)$ thời gian và $O(\\log n)$ bộ nhớ Stack.\n\n\`\`\`cpp\n#include <iostream>\nusing namespace std;\n\nconst long long MOD = 1000000007LL;\n\nlong long modPow(long long a, long long n) {\n    if (n == 0) return 1;\n    long long half = modPow(a, n / 2);\n    long long res = (half * half) % MOD;\n    if (n % 2 == 1) res = (res * (a % MOD)) % MOD;\n    return res;\n}\n\nint main() {\n    long long a, n;\n    if (cin >> a >> n) {\n        cout << modPow(a, n) << "\\n";\n    }\n    return 0;\n}\n\`\`\``,
        codeExercise: {
          language: 'cpp',
          starterCode: `#include <iostream>
using namespace std;

const long long MOD = 1000000007LL;

long long modPow(long long a, long long n) {
    // Hoan thien luy thua nhi phan de quy O(log n)
    return 1;
}

int main() {
    long long a, n;
    if (cin >> a >> n) {
        cout << modPow(a, n) << "\\n";
    }
    return 0;
}`,
          sampleSolution: `#include <iostream>
using namespace std;

const long long MOD = 1000000007LL;

long long modPow(long long a, long long n) {
    if (n == 0) return 1;
    long long half = modPow(a, n / 2);
    long long res = (half * half) % MOD;
    if (n % 2 == 1) res = (res * (a % MOD)) % MOD;
    return res;
}

int main() {
    long long a, n;
    if (cin >> a >> n) {
        cout << modPow(a, n) << "\\n";
    }
    return 0;
}`,
          testCases: [
            { label: '2^10', input: '2 10', expectedOutput: '1024' },
            { label: '2^30 mod (10^9+7)', input: '2 30', expectedOutput: '73741817' },
            { label: 'Mũ 0', input: '999999999 0', expectedOutput: '1' },
          ],
        },
      },
    ],
  },

  // ==================== BÀI 7 ====================
  {
    id: 'cpp-7',
    trackId: 'cpp',
    order: 13,
    title: 'Bài 13: Mảng 1 chiều (1D Array) Toàn tập & 7 Thuật toán nền tảng',
    summary:
      'Làm chủ hoàn toàn mảng 1 chiều từ cơ chế cấp phát liên tiếp trong RAM, tránh Stack Overflow đến 7 thuật toán xương sống: Min/Max, Nhị phân, 2 con trỏ, Chèn/Xóa, Đếm tần suất, Prefix Sum và Sắp xếp.',
    estimatedMinutes: 35,
    chapterId: 'ch4',
    chapterTitle: 'Chặng 4: Mảng 1D & Ma trận 2D',
    chapterAccent: 'amber',
    difficulty: 'Trung bình',
    diagramId: 'array-1d-memory',
    visualCaption:
      'Mảng 1 chiều lưu các phần tử nằm sát nhau liên tiếp trên RAM. Nhờ công thức địa chỉ addr(a[i]) = base + i × sizeof(T), CPU nhảy thẳng tới bất kỳ phần tử a[i] nào chỉ trong O(1).',
    illustrationPrompt:
      'Clean flat technical diagram of a 1D C++ int array in contiguous RAM cells: boxes a[0], a[1], a[2], a[3], a[4] at addresses 0x1000, 0x1004, 0x1008, 0x100C, 0x1010 with formula addr(a[i]) = base + i * 4 and O(1) direct arrow, warm amber and slate minimalist vector diagram.',
    quickSummary:
      'Mảng 1 chiều lưu $n$ phần tử cùng kiểu liên tiếp trong RAM với chỉ số `0 .. n-1` và truy cập $O(1)$. Khai báo mảng lớn toàn cục (`const int MAXN = 1e6 + 5;`) để tránh tràn Stack. Nắm vững 7 kỹ thuật lõi: Min/Max, Tìm kiếm nhị phân $O(\\log n)$, Đảo ngược 2 con trỏ, Chèn/Xóa, Đếm tần suất `cnt[]`, Prefix Sum $O(1)$ và `std::sort` $O(n \\log n)$.',
    theoryMarkdown: `# Mảng 1 chiều (1D Array) Toàn tập

> **Mạch kiến thức:** Từ nền tảng chỉ số \`0..n-1\` và chống Off-by-One ở **Bài 12**, **Bài 13** trang bị trọn bộ **7 thuật toán kinh điển trên Mảng 1 chiều** (Min/Max, tìm kiếm nhị phân, hai con trỏ, chèn/xóa, tần suất, Prefix Sum & sắp xếp). Khi mỗi phần tử cần lưu cả một bảng nhiều môn (hàng × cột), ta nâng cấp thẳng lên **Bài 14: Ma trận 2D**!

Nếu cần lưu điểm của $100\\,000$ sinh viên, ta không thể tạo $100\\,000$ biến rời rạc. **Mảng 1 chiều** cho phép gom hàng loạt phần tử cùng kiểu dữ liệu dưới **một tên duy nhất** và truy cập qua chỉ số nguyên.

## 1. Bản chất lưu trữ liên tiếp trong RAM

Khi khai báo \`int a[5];\`, hệ điều hành cấp phát một dải bộ nhớ **liên tiếp** gồm $5 \\times 4 = 20$ bytes. Địa chỉ ô nhớ của phần tử thứ $i$ được tính trực tiếp bằng công thức:

$$\\text{addr}(a[i]) = \\text{base} + i \\times \\text{sizeof}(T)$$

Ví dụ với mảng \`int\` ($\\text{sizeof}(\\text{int}) = 4$ bytes) có địa chỉ đầu $\\text{base} = 1000$, thì $\\text{addr}(a[3]) = 1000 + 3 \\times 4 = 1012$. Chính nhờ công thức cộng nhân đơn giản này mà **truy cập ngẫu nhiên \`a[i]\` luôn đạt độ phức tạp $O(1)$**.

## 2. Khai báo, Khởi tạo & Quy tắc tránh Stack Overflow

\`\`\`cpp
const int MAXN = 1000005; // 1e6 + 5
int a[MAXN];              // Khai báo TOÀN CỤC: lưu ở vùng tĩnh, tự khởi tạo = 0

int main() {
    int b[5] = {10, 20, 30, 40, 50}; // Khởi tạo đầy đủ
    int c[100] = {0};                // Toàn bộ 100 phần tử đều bằng 0
    // Chỉ số hợp lệ của mảng n phần tử là từ 0 đến n - 1
    return 0;
}
\`\`\`

- **Chỉ số (Index)**: luôn đánh số từ \`0\` đến \`n - 1\`. Truy cập \`a[n]\` hoặc \`a[-1]\` là lỗi **Out of Bounds** cực kỳ nguy hiểm!
- **Tránh Stack Overflow**: bộ nhớ Stack của hàm \`main()\` thường chỉ khoảng $1\\text{--}8\\text{ MB}$. Nếu khai báo \`int a[1000000];\` ($\\approx 4\\text{ MB}$) hay \`long long a[1000000];\` ($\\approx 8\\text{ MB}$) bên trong \`main()\`, chương trình rất dễ sập ngay lúc chạy. Hãy luôn khai báo mảng kích thước lớn ở **ngoài \`main()\` (toàn cục)** hoặc dùng \`std::vector\`.

## 3. Truyền mảng 1 chiều vào hàm

Khi truyền mảng vào hàm, C++ tự động truyền **địa chỉ phần tử đầu tiên** (chi phí $O(1)$, không sao chép cả mảng). Vì vậy mọi thay đổi trên \`a[i]\` bên trong hàm đều làm thay đổi mảng gốc:

\`\`\`cpp
void nhapMang(int a[], int n) {
    for (int i = 0; i < n; i++) cin >> a[i];
}
\`\`\`

## 4. Bảy thuật toán nền tảng trên Mảng 1 chiều

### (1) Tính Tổng, Trung bình, Min, Max & Vị trí — $O(n)$
Luôn dùng \`long long\` cho biến tổng để chống tràn 32-bit, và khởi tạo \`maxVal = a[0]\`, \`minVal = a[0]\` (tránh khởi tạo \`0\` khi mảng có toàn số âm!).

### (2) Tìm kiếm tuyến tính $O(n)$ & Tìm kiếm nhị phân $O(\\log n)$
- **Tuyến tính**: duyệt lần lượt $i = 0 \\dots n - 1$, dùng cho mọi mảng bất kỳ.
- **Nhị phân (Binary Search)**: yêu cầu mảng **đã sắp xếp tăng dần**. Mỗi bước so sánh với phần tử giữa $\\text{mid} = l + (r - l) / 2$ và loại bỏ một nửa mảng:
  \`\`\`cpp
  int binarySearch(int a[], int n, int target) {
      int l = 0, r = n - 1;
      while (l <= r) {
          int mid = l + (r - l) / 2;
          if (a[mid] == target) return mid;
          else if (a[mid] < target) l = mid + 1;
          else r = mid - 1;
      }
      return -1;
  }
  \`\`\`

### (3) Đảo ngược mảng tại chỗ bằng 2 con trỏ — $O(n)$, bộ nhớ phụ $O(1)$
Đặt \`l = 0, r = n - 1\`, lặp khi \`l < r\`: hoán đổi \`swap(a[l], a[r])\`, rồi tăng \`l++\`, giảm \`r--\`.

### (4) Chèn / Xóa phần tử tại vị trí $k$ — $O(n)$
- **Chèn \`val\` vào vị trí $k$**: dịch phải các phần tử từ cuối về $k$ (\`for (int i = n; i > k; i--) a[i] = a[i - 1];\`), gán \`a[k] = val; n++;\`.
- **Xóa phần tử tại vị trí $k$**: dịch trái từ $k$ về cuối (\`for (int i = k; i < n - 1; i++) a[i] = a[i + 1];\`), rồi \`n--;\`.

### (5) Mảng đánh dấu / Đếm tần suất (\`cnt[x]\`) — $O(n + V)$
Khi các giá trị phần tử là số nguyên không âm nhỏ ($0 \\le a_i \\le 10^6$), ta dùng chính giá trị $x$ làm chỉ số mảng đếm:
\`\`\`cpp
int cnt[1005] = {0};
for (int i = 0; i < n; i++) cnt[a[i]]++; // Đếm tần suất mỗi giá trị trong O(1)
\`\`\`

### (6) Mảng cộng dồn (Prefix Sum 1D) — Tiền xử lý $O(n)$, Truy vấn $O(1)$
Để trả lời nhanh $Q$ câu hỏi tính tổng đoạn $[L, R]$ (đánh chỉ số từ $1$ đến $n$), ta xây dựng mảng cộng dồn $P$ với $P[0] = 0$:

$$P[i] = P[i - 1] + a[i] = \\sum_{k=1}^{i} a[k]$$

Khi đó, tổng bất kỳ đoạn $[L, R]$ nào được tính tức thì trong $O(1)$:

$$\\sum_{k=L}^{R} a[k] = P[R] - P[L - 1]$$

Nhờ kỹ thuật này, tổng độ phức tạp cho $Q$ truy vấn giảm mạnh từ $O(Q \\cdot n)$ xuống còn $O(n + Q)$!

### (7) Sắp xếp chuẩn với \`std::sort\` — $O(n \\log n)$
Thư viện \`<algorithm>\` cung cấp hàm sắp xếp cực nhanh:
- Tăng dần: \`sort(a, a + n);\`
- Giảm dần: \`sort(a, a + n, greater<int>());\`
`,
    workedExamples: [
      {
        title: 'Ví dụ 1: Tìm giá trị lớn nhất, lớn nhì và đếm số lần đạt điểm cao nhất',
        scenario:
          'Cho mảng điểm nguyên của $n$ học sinh. Hãy tìm điểm cao nhất `max1`, điểm cao nhì phân biệt `max2` (nhỏ hơn hẳn `max1`) và đếm xem có bao nhiêu học sinh đạt `max1`.',
        code: `#include <iostream>
using namespace std;

int main() {
    int n;
    cin >> n;
    int a[1005];
    for (int i = 0; i < n; i++) cin >> a[i];

    int max1 = a[0];
    for (int i = 1; i < n; i++) {
        if (a[i] > max1) max1 = a[i];
    }

    int cntMax1 = 0;
    bool foundMax2 = false;
    int max2 = 0;
    for (int i = 0; i < n; i++) {
        if (a[i] == max1) {
            cntMax1++;
        } else if (!foundMax2 || a[i] > max2) {
            max2 = a[i];
            foundMax2 = true;
        }
    }

    cout << "Max1 = " << max1 << " (xuat hien " << cntMax1 << " lan)\\n";
    if (foundMax2) cout << "Max2 = " << max2 << "\\n";
    else cout << "Khong co gia tri lon nhi\\n";
    return 0;
}`,
        input: `6
7 10 8 10 9 6`,
        output: `Max1 = 10 (xuat hien 2 lan)
Max2 = 9`,
        explanation:
          'Bước 1: Duyệt lượt 1 với khởi tạo an toàn max1 = a[0] = 7 để tìm ra max1 = 10.\nBước 2: Duyệt lượt 2: mỗi khi gặp a[i] == 10 thì tăng cntMax1 (được 2 lần); với các phần tử nhỏ hơn hẳn 10, cập nhật max2 lớn nhất là 9.\nBước 3: Cờ boolean foundMax2 giúp xử lý sạch cả trường hợp mọi phần tử đều âm hoặc tất cả bằng nhau. Tổng độ phức tạp là $O(n)$.',
      },
      {
        title: 'Ví dụ 2: Đếm tần suất xuất hiện bằng mảng đánh dấu cnt[]',
        scenario:
          'Nhập $n$ số nguyên trong đoạn $[0, 1000]$. Liệt kê các giá trị xuất hiện theo thứ tự tăng dần kèm số lần xuất hiện của chúng bằng mảng đánh dấu.',
        code: `#include <iostream>
using namespace std;

int main() {
    int n;
    cin >> n;

    int cnt[1005] = {0}; // Khởi tạo tất cả bộ đếm bằng 0
    for (int i = 0; i < n; i++) {
        int x;
        cin >> x;
        cnt[x]++; // Dùng chính giá trị x làm chỉ số mảng
    }

    for (int v = 0; v <= 1000; v++) {
        if (cnt[v] > 0) {
            cout << v << ": " << cnt[v] << " lan\\n";
        }
    }
    return 0;
}`,
        input: `7
5 2 5 0 2 5 9`,
        output: `0: 1 lan
2: 2 lan
5: 3 lan
9: 1 lan`,
        explanation:
          'Bước 1: Tạo mảng cnt[1005] = {0} đại diện cho tần suất của mọi giá trị $v \\in [0, 1000]$.\nBước 2: Khi đọc từng số x, ta tăng cnt[x]++ trong $O(1)$: kết quả cnt[0] = 1, cnt[2] = 2, cnt[5] = 3, cnt[9] = 1.\nBước 3: Duyệt v từ 0 đến 1000 và chỉ in những giá trị có cnt[v] > 0, tự động nhận được thứ tự tăng dần mà không cần sắp xếp!',
      },
      {
        title: 'Ví dụ 3: Mảng cộng dồn Prefix Sum trả lời Q truy vấn tổng đoạn [L, R]',
        scenario:
          'Cho mảng $a_1, a_2, \\dots, a_n$ và $Q$ truy vấn. Mỗi truy vấn hỏi tổng các phần tử từ vị trí $L$ đến $R$ (chỉ số từ $1$). Dùng Prefix Sum để trả lời mỗi truy vấn trong $O(1)$.',
        code: `#include <iostream>
using namespace std;

const int MAXN = 100005;
long long a[MAXN], P[MAXN];

int main() {
    int n, Q;
    cin >> n >> Q;

    P[0] = 0;
    for (int i = 1; i <= n; i++) {
        cin >> a[i];
        P[i] = P[i - 1] + a[i];
    }

    while (Q--) {
        int L, R;
        cin >> L >> R;
        cout << (P[R] - P[L - 1]) << "\\n";
    }
    return 0;
}`,
        input: `5 3
2 4 6 8 10
1 3
2 5
4 4`,
        output: `12
28
8`,
        explanation:
          'Bước 1: Xây dựng mảng cộng dồn $P$ trong $O(n)$: $P = [0, 2, 6, 12, 20, 30]$.\nBước 2: Truy vấn [1, 3]: $P[3] - P[0] = 12 - 0 = 12$ ($2 + 4 + 6$).\nBước 3: Truy vấn [2, 5]: $P[5] - P[1] = 30 - 2 = 28$ ($4 + 6 + 8 + 10$).\nBước 4: Truy vấn [4, 4]: $P[4] - P[3] = 20 - 12 = 8$. Tổng độ phức tạp là $O(n + Q)$ thay vì $O(n \\cdot Q)$.',
      },
    ],
    comparisonTable: {
      title: 'Bảng độ phức tạp các thao tác kinh điển trên Mảng 1 chiều',
      headers: ['Thao tác / Thuật toán', 'Độ phức tạp thời gian', 'Điều kiện / Lưu ý'],
      rows: [
        [
          'Truy cập hoặc gán `a[i]`',
          '$O(1)$',
          'Nhờ địa chỉ liên tiếp $\\text{base} + i \\times \\text{sizeof}(T)$',
        ],
        [
          'Tính tổng đoạn $[L, R]$ bằng Prefix Sum',
          '$O(1)$ mỗi truy vấn',
          'Cần $O(n)$ dựng mảng $P[i] = P[i-1] + a[i]$ trước',
        ],
        [
          'Tìm kiếm nhị phân (Binary Search)',
          '$O(\\log n)$',
          'Bắt buộc mảng đã sắp xếp tăng/giảm dần',
        ],
        [
          'Tìm Min/Max, Tuyến tính, Đảo ngược, Chèn/Xóa',
          '$O(n)$',
          'Chèn/xóa tại giữa mảng phải dịch chuyển phần tử',
        ],
        [
          'Sắp xếp với `std::sort(a, a + n)`',
          '$O(n \\log n)$',
          'Đủ nhanh cho $n \\le 10^6$ trong $1$ giây',
        ],
      ],
    },
    commonPitfalls: [
      'Lỗi truy cập ngoài biên (Out of Bounds): viết `for (int i = 0; i <= n; i++)` đụng vào `a[n]` hoặc truy cập `a[-1]` gây đọc rác bộ nhớ hoặc crash chương trình.',
      'Khai báo mảng lớn (VD: `int a[1000000];`) bên trong hàm `main()` gây tràn bộ nhớ Stack (Stack Overflow); hãy đặt mảng lớn ra ngoài `main()` (toàn cục).',
      'Quên reset mảng đếm `cnt[]` về `0` khi giải bài có nhiều bộ test, làm tần suất của test trước cộng dồn sang test sau.',
      'Khởi tạo `maxVal = 0` thay vì `maxVal = a[0]`: nếu mảng chứa toàn số âm (VD: `-5, -2, -9`), kết quả sẽ sai thành `0`.',
    ],
    exercises: [
      {
        id: 'cpp-7-e1',
        difficulty: 'easy',
        title: 'Tính tổng, tìm giá trị lớn nhất và vị trí đầu tiên',
        prompt:
          'Nhập số nguyên dương $n$ ($1 \\le n \\le 10^5$) và mảng $n$ số nguyên $a_0, a_1, \\dots, a_{n-1}$ ($|a_i| \\le 10^9$). Hãy in ra 2 dòng:\n- Dòng 1: Tổng tất cả phần tử của mảng.\n- Dòng 2: Giá trị lớn nhất và chỉ số đầu tiên (tính từ $0$) đạt giá trị đó, cách nhau bởi 1 dấu cách.',
        hint: 'Dùng `long long sum = 0;` để tránh tràn số khi cộng tối đa $10^5 \\times 10^9 = 10^{14}$. Khởi tạo `maxVal = a[0], maxIdx = 0` và chỉ cập nhật khi `a[i] > maxVal` (dấu `>` nghiêm ngặt để giữ vị trí đầu tiên).',
        solutionMarkdown: `Duyệt một vòng lặp $O(n)$ duy nhất để cộng dồn tổng bằng \`long long\` và theo dõi giá trị lớn nhất kèm vị trí đầu tiên.\n\n\`\`\`cpp\n#include <iostream>\nusing namespace std;\n\nconst int MAXN = 100005;\nlong long a[MAXN];\n\nint main() {\n    ios::sync_with_stdio(false);\n    cin.tie(nullptr);\n    int n;\n    if (cin >> n) {\n        long long sum = 0;\n        for (int i = 0; i < n; i++) {\n            cin >> a[i];\n            sum += a[i];\n        }\n        long long maxVal = a[0];\n        int maxIdx = 0;\n        for (int i = 1; i < n; i++) {\n            if (a[i] > maxVal) {\n                maxVal = a[i];\n                maxIdx = i;\n            }\n        }\n        cout << sum << "\\n" << maxVal << " " << maxIdx << "\\n";\n    }\n    return 0;\n}\n\`\`\``,
        codeExercise: {
          language: 'cpp',
          starterCode: `#include <iostream>
using namespace std;

const int MAXN = 100005;
long long a[MAXN];

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    if (cin >> n) {
        for (int i = 0; i < n; i++) cin >> a[i];
        // Tinh tong mang va tim maxVal, maxIdx dau tien
        
    }
    return 0;
}`,
          sampleSolution: `#include <iostream>
using namespace std;

const int MAXN = 100005;
long long a[MAXN];

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    if (cin >> n) {
        long long sum = 0;
        for (int i = 0; i < n; i++) {
            cin >> a[i];
            sum += a[i];
        }
        long long maxVal = a[0];
        int maxIdx = 0;
        for (int i = 1; i < n; i++) {
            if (a[i] > maxVal) {
                maxVal = a[i];
                maxIdx = i;
            }
        }
        cout << sum << "\\n" << maxVal << " " << maxIdx << "\\n";
    }
    return 0;
}`,
          testCases: [
            { label: 'Mảng cơ bản có trùng max', input: '5\n3 9 2 9 4', expectedOutput: '27\n9 1' },
            { label: 'Toàn số âm', input: '4\n-10 -3 -7 -3', expectedOutput: '-23\n-3 1' },
            { label: 'Số lớn chống tràn', input: '3\n1000000000 1000000000 1000000000', expectedOutput: '3000000000\n1000000000 0' },
          ],
        },
      },
      {
        id: 'cpp-7-e2',
        difficulty: 'medium',
        title: 'Tìm phần tử xuất hiện nhiều nhất bằng mảng đánh dấu cnt[]',
        prompt:
          'Nhập số nguyên dương $n$ ($1 \\le n \\le 10^5$) và $n$ số nguyên không âm $a_i$ ($0 \\le a_i \\le 1000$). Hãy dùng mảng đánh dấu `cnt[]` tìm giá trị xuất hiện nhiều lần nhất và số lần xuất hiện của nó (nếu có nhiều giá trị cùng tần suất lớn nhất, chọn **giá trị nhỏ nhất**). In ra trên 1 dòng: `giaTri soLan`.',
        hint: 'Đếm tần suất vào `int cnt[1005] = {0};`, sau đó duyệt $v$ tăng dần từ $0$ đến $1000$ và chỉ cập nhật đáp án khi `cnt[v] > bestFreq` (dấu `>` để tự động giữ giá trị nhỏ nhất khi hòa).',
        solutionMarkdown: `Dùng mảng đánh dấu \`cnt[1005]\` cho độ phức tạp $O(n + 1000)$. Duyệt $v$ từ $0 \\to 1000$ với điều kiện \`cnt[v] > bestFreq\` đảm bảo khi hòa tần suất luôn giữ giá trị $v$ nhỏ nhất.\n\n\`\`\`cpp\n#include <iostream>\nusing namespace std;\n\nint main() {\n    ios::sync_with_stdio(false);\n    cin.tie(nullptr);\n    int n;\n    if (cin >> n) {\n        int cnt[1005] = {0};\n        for (int i = 0; i < n; i++) {\n            int x;\n            cin >> x;\n            cnt[x]++;\n        }\n        int bestVal = 0, bestFreq = 0;\n        for (int v = 0; v <= 1000; v++) {\n            if (cnt[v] > bestFreq) {\n                bestFreq = cnt[v];\n                bestVal = v;\n            }\n        }\n        cout << bestVal << " " << bestFreq << "\\n";\n    }\n    return 0;\n}\n\`\`\``,
        codeExercise: {
          language: 'cpp',
          starterCode: `#include <iostream>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    if (cin >> n) {
        int cnt[1005] = {0};
        // Doc n phan tu, dem tan suat va tim (bestVal, bestFreq)
        
    }
    return 0;
}`,
          sampleSolution: `#include <iostream>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    if (cin >> n) {
        int cnt[1005] = {0};
        for (int i = 0; i < n; i++) {
            int x;
            cin >> x;
            cnt[x]++;
        }
        int bestVal = 0, bestFreq = 0;
        for (int v = 0; v <= 1000; v++) {
            if (cnt[v] > bestFreq) {
                bestFreq = cnt[v];
                bestVal = v;
            }
        }
        cout << bestVal << " " << bestFreq << "\\n";
    }
    return 0;
}`,
          testCases: [
            { label: 'Một giá trị nổi trội', input: '6\n4 2 4 1 4 2', expectedOutput: '4 3' },
            { label: 'Hòa tần suất lấy nhỏ nhất', input: '6\n8 3 8 3 5 1', expectedOutput: '3 2' },
            { label: 'Có giá trị 0', input: '4\n0 0 1000 0', expectedOutput: '0 3' },
          ],
        },
      },
      {
        id: 'cpp-7-e3',
        difficulty: 'hard',
        title: 'Truy vấn tổng đoạn [L, R] tốc độ O(1) với Prefix Sum 1D',
        prompt:
          'Cho mảng $n$ số nguyên $a_1, a_2, \\dots, a_n$ ($1 \\le n \\le 10^5, |a_i| \\le 10^9$) và $Q$ truy vấn ($1 \\le Q \\le 10^5$). Dòng 1 nhập `n Q`; dòng 2 nhập $n$ số; $Q$ dòng tiếp theo mỗi dòng nhập `L R` ($1 \\le L \\le R \\le n$). Với mỗi truy vấn, in ra tổng $\\sum_{i=L}^{R} a_i$ trên 1 dòng.',
        hint: 'Xây dựng mảng toàn cục `long long P[100005]` với `P[0] = 0` và `P[i] = P[i - 1] + a[i]`. Mỗi truy vấn trả lời trực tiếp `P[R] - P[L - 1]` trong $O(1)$.',
        solutionMarkdown: `Dùng Mảng cộng dồn (Prefix Sum) để giảm tổng độ phức tạp từ $O(n \\cdot Q)$ xuống $O(n + Q)$, kết hợp Fast I/O và kiểu \`long long\` chống tràn.\n\n\`\`\`cpp\n#include <iostream>\nusing namespace std;\n\nconst int MAXN = 100005;\nlong long P[MAXN];\n\nint main() {\n    ios::sync_with_stdio(false);\n    cin.tie(nullptr);\n    int n, Q;\n    if (cin >> n >> Q) {\n        P[0] = 0;\n        for (int i = 1; i <= n; i++) {\n            long long x;\n            cin >> x;\n            P[i] = P[i - 1] + x;\n        }\n        while (Q--) {\n            int L, R;\n            cin >> L >> R;\n            cout << (P[R] - P[L - 1]) << "\\n";\n        }\n    }\n    return 0;\n}\n\`\`\``,
        codeExercise: {
          language: 'cpp',
          starterCode: `#include <iostream>
using namespace std;

const int MAXN = 100005;
long long P[MAXN];

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n, Q;
    if (cin >> n >> Q) {
        P[0] = 0;
        // Xay dung mang cong don P[1..n] va tra loi Q truy van [L, R]
        
    }
    return 0;
}`,
          sampleSolution: `#include <iostream>
using namespace std;

const int MAXN = 100005;
long long P[MAXN];

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n, Q;
    if (cin >> n >> Q) {
        P[0] = 0;
        for (int i = 1; i <= n; i++) {
            long long x;
            cin >> x;
            P[i] = P[i - 1] + x;
        }
        while (Q--) {
            int L, R;
            cin >> L >> R;
            cout << (P[R] - P[L - 1]) << "\\n";
        }
    }
    return 0;
}`,
          testCases: [
            { label: 'Mảng dương cơ bản', input: '5 3\n1 2 3 4 5\n1 5\n2 4\n3 3', expectedOutput: '15\n9\n3' },
            { label: 'Mảng có số âm', input: '4 2\n-5 10 -3 7\n1 2\n2 4', expectedOutput: '5\n14' },
            { label: 'Tổng lớn 64-bit', input: '3 1\n1000000000 1000000000 1000000000\n1 3', expectedOutput: '3000000000' },
          ],
        },
      },
    ],
  },

  // ==================== BÀI 8 ====================
  {
    id: 'cpp-8',
    trackId: 'cpp',
    order: 14,
    title: 'Bài 14: Mảng 2 chiều (2D Array / Ma trận) Toàn tập',
    summary:
      'Làm chủ hoàn toàn mảng 2 chiều (Ma trận): cơ chế lưu Row-Major Order, duyệt hàng/cột, đường chéo chính/phụ, phép toán chuyển vị & nhân ma trận và kỹ thuật mảng hướng dx[], dy[].',
    estimatedMinutes: 35,
    chapterId: 'ch4',
    chapterTitle: 'Chặng 4: Mảng 1D & Ma trận 2D',
    chapterAccent: 'amber',
    difficulty: 'Trung bình',
    diagramId: 'array-2d-matrix',
    visualCaption:
      'Ma trận m × n được hình dung như bảng hàng-cột với tọa độ a[i][j], nhưng trong RAM vẫn được trải phẳng theo từng hàng (Row-Major Order) giúp truy cập bất kỳ ô nào trong O(1).',
    illustrationPrompt:
      'Clean flat educational diagram of a 2D C++ Matrix a[3][3] showing rows i and columns j, highlighting main diagonal (i==j) in amber and secondary diagonal (i+j==n-1) in teal, alongside a flattened Row-Major RAM strip formula addr(a[i][j]) = base + (i*n + j)*sizeof(T), minimalist vector style.',
    quickSummary:
      'Mảng 2 chiều $m \\times n$ truy cập theo thứ tự `a[hàng][cột]` và lưu Row-Major trong RAM. Khi truyền vào hàm bắt buộc ghi số cột (`int a[][105]`). Với ma trận vuông $n \\times n$: chéo chính là $i = j$, chéo phụ là $i + j = n - 1$. Khi duyệt ô kề trên lưới, luôn dùng mảng hướng `dx[], dy[]` kèm kiểm tra biên.',
    theoryMarkdown: `# Mảng 2 chiều (2D Array / Ma trận) Toàn tập

> **Mạch kiến thức:** Kết hợp vòng lặp lồng (**Bài 09**) với mảng 1D (**Bài 13**), **Bài 14** mở rộng mỗi ô thành một **hàng nhiều cột** (bảng điểm $M$ sinh viên × $N$ môn, lưới tọa độ). Hoàn thành Chặng 4, ta bước sang **Chặng 5 (Bài 15)**: lưu văn bản và họ tên bằng **Chuỗi ký tự**!

**Mảng 2 chiều** mô phỏng một bảng dữ liệu gồm $m$ hàng và $n$ cột (như bảng điểm, bàn cờ, bản đồ lưới hay ảnh số). Mỗi ô được xác định bởi cặp chỉ số \`a[i][j]\` — **chỉ số thứ nhất là hàng $i$ ($0 \\le i < m$), chỉ số thứ hai là cột $j$ ($0 \\le j < n$)**.

## 1. Bản chất Row-Major Order trong RAM

Dù ta nhìn ma trận dưới dạng bảng 2 chiều, bộ nhớ RAM thực tế là một dải 1 chiều. C++ lưu mảng 2 chiều theo **thứ tự từng hàng nối tiếp nhau (Row-Major Order)** — hết hàng $0$ đến hàng $1$, rồi hàng $2$, ...

$$\\text{addr}(a[i][j]) = \\text{base} + (i \\cdot n + j) \\times \\text{sizeof}(T)$$

Nhờ công thức này, truy cập ô \`a[i][j]\` vẫn đạt **$O(1)$**, và việc duyệt **theo từng hàng** (vòng \`i\` ngoài, vòng \`j\` trong) thân thiện với bộ nhớ đệm CPU (Cache) hơn duyệt theo cột.

## 2. Khai báo, Nhập/Xuất & Truyền mảng 2D vào hàm

\`\`\`cpp
const int MAX = 105;
int a[MAX][MAX]; // Mảng 2 chiều tĩnh tối đa 105 hàng x 105 cột

// BẮT BUỘC ghi rõ kích thước số cột khi truyền mảng 2D vào hàm!
void inMaTran(int a[][MAX], int m, int n) {
    for (int i = 0; i < m; i++) {
        for (int j = 0; j < n; j++) {
            cout << a[i][j] << (j + 1 == n ? "\\n" : " ");
        }
    }
}
\`\`\`

> **Vì sao phải ghi rõ số cột \`[][MAX]\`?** Vì trình biên dịch cần biết hằng số $n = \\text{MAX}$ để áp dụng công thức địa chỉ $(i \\cdot \\text{MAX} + j)$ lúc dịch mã!

## 3. Duyệt theo hàng và duyệt theo cột — $O(m \\cdot n)$

- **Tổng từng hàng $i$**: cố định hàng $i$ ở vòng ngoài, chạy cột $j$ từ $0 \\to n - 1$ ở vòng trong.
- **Tổng từng cột $j$**: cố định cột $j$ ở vòng ngoài, chạy hàng $i$ từ $0 \\to m - 1$ ở vòng trong.

## 4. Các vùng đặc biệt trên Ma trận vuông $n \\times n$

Với ma trận vuông kích thước $n \\times n$ (chỉ số $0 \\le i, j \\le n - 1$):

| Vùng đặc biệt | Điều kiện chỉ số $(i, j)$ | Số phần tử |
| --- | --- | --- |
| **Đường chéo chính** | $i = j$ | $n$ |
| **Đường chéo phụ** | $i + j = n - 1$ | $n$ |
| **Tam giác trên** (không tính chéo chính) | $i < j$ | $\\frac{n(n-1)}{2}$ |
| **Tam giác dưới** (không tính chéo chính) | $i > j$ | $\\frac{n(n-1)}{2}$ |

> **Chú ý khi $n$ lẻ:** Phần tử tâm $a[\\lfloor n/2 \\rfloor][\\lfloor n/2 \\rfloor]$ nằm trên **cả hai đường chéo**. Nếu tính tổng hợp 2 đường chéo không đếm trùng, nhớ trừ đi phần tử tâm 1 lần!

## 5. Ba phép toán ma trận kinh điển

1. **Ma trận chuyển vị (Transpose)** — $O(m \\cdot n)$: đổi hàng thành cột, ma trận $A_{m \\times n}$ trở thành $B_{n \\times m}$ với:
   $$B[j][i] = A[i][j]$$
2. **Cộng hai ma trận cùng kích thước $m \\times n$** — $O(m \\cdot n)$:
   $$C[i][j] = A[i][j] + B[i][j]$$
3. **Nhân hai ma trận $A_{m \\times n}$ và $B_{n \\times p}$** — $O(m \\cdot n \\cdot p)$: kết quả là ma trận $C_{m \\times p}$ với:
   $$C[i][j] = \\sum_{k=0}^{n-1} A[i][k] \\cdot B[k][j]$$

## 6. Kỹ thuật mảng hướng (\`dx[], dy[]\`) duyệt lưới

Khi bài toán yêu cầu xét các ô lân cận của ô $(i, j)$ (đếm cực đại, tìm đường đi, loang DFS/BFS trên lưới), thay vì viết 4 hoặc 8 câu lệnh \`if\` dài dòng dễ sai sót, hãy định nghĩa cặp mảng độ dịch chuyển:

\`\`\`cpp
// 4 hướng: Lên, Xuống, Trái, Phải
const int dx4[4] = {-1, 1, 0, 0};
const int dy4[4] = {0, 0, -1, 1};

// 8 hướng (thêm 4 hướng chéo)
const int dx8[8] = {-1, -1, -1, 0, 0, 1, 1, 1};
const int dy8[8] = {-1, 0, 1, -1, 1, -1, 0, 1};

for (int dir = 0; dir < 4; dir++) {
    int ni = i + dx4[dir];
    int nj = j + dy4[dir];
    if (ni >= 0 && ni < m && nj >= 0 && nj < n) {
        // Ô (ni, nj) hợp lệ nằm trong biên ma trận!
    }
}
\`\`\`
`,
    workedExamples: [
      {
        title: 'Ví dụ 1: Tính tổng từng hàng và tìm hàng có tổng lớn nhất',
        scenario:
          'Cho bảng điểm $m$ lớp $\\times n$ môn học. Tính tổng điểm của mỗi hàng và xác định hàng có tổng điểm cao nhất.',
        code: `#include <iostream>
using namespace std;

int main() {
    int m, n;
    cin >> m >> n;
    int a[105][105];
    for (int i = 0; i < m; i++)
        for (int j = 0; j < n; j++)
            cin >> a[i][j];

    long long bestSum = 0;
    int bestRow = 0;

    for (int i = 0; i < m; i++) {
        long long rowSum = 0;
        for (int j = 0; j < n; j++) rowSum += a[i][j];
        cout << "Hang " << i << ": " << rowSum << "\\n";
        if (i == 0 || rowSum > bestSum) {
            bestSum = rowSum;
            bestRow = i;
        }
    }
    cout << "Hang lon nhat: " << bestRow << " (tong = " << bestSum << ")\\n";
    return 0;
}`,
        input: `3 4
7 8 9 6
10 9 8 10
5 7 6 8`,
        output: `Hang 0: 30
Hang 1: 37
Hang 2: 26
Hang lon nhat: 1 (tong = 37)`,
        explanation:
          'Bước 1: Đọc ma trận $3 \\times 4$ vào mảng `a[105][105]` theo đúng thứ tự hàng `i` ngoài, cột `j` trong.\nBước 2: Với mỗi hàng `i`, khởi tạo lại `rowSum = 0` rồi cộng dồn tất cả `a[i][j]` ($j = 0 \\dots n-1$): hàng 0 = 30, hàng 1 = 37, hàng 2 = 26.\nBước 3: Điều kiện `i == 0 || rowSum > bestSum` giúp khởi tạo `bestSum` an toàn ngay cả khi bảng có số âm. Kết quả hàng 1 lớn nhất (37).',
      },
      {
        title: 'Ví dụ 2: Tổng đường chéo chính, đường chéo phụ & xử lý phần tử tâm khi n lẻ',
        scenario:
          'Cho ma trận vuông $n \\times n$. Tính tổng đường chéo chính ($i = j$), đường chéo phụ ($i + j = n - 1$) và tổng hợp cả hai đường chéo sao cho phần tử tâm không bị cộng hai lần.',
        code: `#include <iostream>
using namespace std;

int main() {
    int n;
    cin >> n;
    int a[105][105];
    for (int i = 0; i < n; i++)
        for (int j = 0; j < n; j++)
            cin >> a[i][j];

    long long mainDiag = 0, secDiag = 0;
    for (int i = 0; i < n; i++) {
        mainDiag += a[i][i];             // Đường chéo chính: j = i
        secDiag += a[i][n - 1 - i];      // Đường chéo phụ: j = n - 1 - i
    }

    long long combined = mainDiag + secDiag;
    if (n % 2 == 1) combined -= a[n / 2][n / 2]; // Trừ tâm bị đếm trùng

    cout << "Cheo chinh: " << mainDiag << "\\n";
    cout << "Cheo phu  : " << secDiag << "\\n";
    cout << "Tong hop  : " << combined << "\\n";
    return 0;
}`,
        input: `3
1 2 3
4 5 6
7 8 9`,
        output: `Cheo chinh: 15
Cheo phu  : 15
Tong hop  : 25`,
        explanation:
          'Bước 1: Thay vì duyệt $O(n^2)$ toàn bảng, ta chỉ cần 1 vòng lặp $O(n)$ vì trên mỗi hàng $i$, ô chéo chính là $a[i][i]$ và ô chéo phụ là $a[i][n - 1 - i]$.\nBước 2: Chéo chính = $1 + 5 + 9 = 15$; chéo phụ = $3 + 5 + 7 = 15$.\nBước 3: Vì $n = 3$ lẻ nên phần tử tâm $a[1][1] = 5$ xuất hiện ở cả hai đường chéo. Tổng hợp không trùng là $15 + 15 - 5 = 25$.',
      },
      {
        title: 'Ví dụ 3: Đếm số "ô cực đại" 4 hướng bằng mảng hướng dx[], dy[]',
        scenario:
          'Một ô $(i, j)$ trong bản đồ độ cao $m \\times n$ là "đỉnh cực đại" nếu giá trị của nó lớn hơn hẳn ($>$) tất cả các ô kề hợp lệ ở 4 hướng trên, dưới, trái, phải.',
        code: `#include <iostream>
using namespace std;

const int dx[4] = {-1, 1, 0, 0};
const int dy[4] = {0, 0, -1, 1};

int main() {
    int m, n;
    cin >> m >> n;
    int a[105][105];
    for (int i = 0; i < m; i++)
        for (int j = 0; j < n; j++)
            cin >> a[i][j];

    int peaks = 0;
    for (int i = 0; i < m; i++) {
        for (int j = 0; j < n; j++) {
            bool isPeak = true;
            for (int d = 0; d < 4; d++) {
                int ni = i + dx[d];
                int nj = j + dy[d];
                if (ni >= 0 && ni < m && nj >= 0 && nj < n) {
                    if (a[ni][nj] >= a[i][j]) {
                        isPeak = false;
                        break;
                    }
                }
            }
            if (isPeak) peaks++;
        }
    }
    cout << "So o cuc dai: " << peaks << "\\n";
    return 0;
}`,
        input: `3 3
9 2 4
3 8 1
2 5 7`,
        output: `So o cuc dai: 4`,
        explanation:
          'Bước 1: Với mỗi ô $(i, j)$, giả sử `isPeak = true` và duyệt 4 hướng lân cận qua cặp `dx[4], dy[4]`.\nBước 2: Luôn kiểm tra biên `ni >= 0 && ni < m && nj >= 0 && nj < n` trước khi đọc `a[ni][nj]` để tránh tràn mảng ở các ô góc và cạnh.\nBước 3: Các ô cực đại trong ma trận mẫu là: `a[0][0]=9` (> 2, 3), `a[0][2]=4` (> 2, 1), `a[1][1]=8` (> 2, 5, 3, 1) và `a[2][2]=7` (> 1, 5) -> tổng cộng 4 ô. Độ phức tạp là $O(m \\cdot n)$.',
      },
    ],
    comparisonTable: {
      title: 'So sánh Mảng 1 chiều (1D) vs Mảng 2 chiều (2D)',
      headers: ['Tiêu chí', 'Mảng 1 chiều (1D)', 'Mảng 2 chiều (2D / Ma trận)'],
      rows: [
        [
          'Khai báo tĩnh',
          '`int a[1005];`',
          '`int a[105][105];`',
        ],
        [
          'Công thức địa chỉ RAM',
          '$\\text{base} + i \\times \\text{sizeof}(T)$',
          '$\\text{base} + (i \\cdot n + j) \\times \\text{sizeof}(T)$ (Row-Major)',
        ],
        [
          'Truy cập 1 phần tử',
          '$O(1)$ qua `a[i]`',
          '$O(1)$ qua `a[i][j]`',
        ],
        [
          'Duyệt toàn bộ dữ liệu',
          '1 vòng `for` — $O(n)$',
          '2 vòng `for` lồng nhau — $O(m \\cdot n)$',
        ],
        [
          'Truyền vào hàm',
          '`void f(int a[], int n)`',
          '`void f(int a[][MAXC], int m, int n)` (bắt buộc ghi số cột)',
        ],
      ],
    },
    commonPitfalls: [
      'Nhầm thứ tự chỉ số `[cột][hàng]` thay vì `[hàng][cột]`, đặc biệt dễ gây lỗi tràn biên hoặc sai kết quả khi ma trận không vuông ($m \\ne n$).',
      'Quên kiểm tra biên `0 <= ni && ni < m && 0 <= nj && nj < n` trước khi truy cập `a[ni][nj]` khi dùng mảng hướng `dx[], dy[]`.',
      'Quên ghi hằng số kích thước cột khi truyền mảng 2D vào hàm (viết `int a[][]` sẽ báo lỗi biên dịch ngay lập tức).',
      'Cộng tổng 2 đường chéo ma trận vuông khi $n$ lẻ mà quên trừ phần tử tâm $a[\\lfloor n/2 \\rfloor][\\lfloor n/2 \\rfloor]$ bị tính hai lần.',
    ],
    exercises: [
      {
        id: 'cpp-8-e1',
        difficulty: 'easy',
        title: 'Tính tổng từng hàng của ma trận m × n',
        prompt:
          'Nhập kích thước ma trận $m, n$ ($1 \\le m, n \\le 100$) và $m \\times n$ số nguyên ($|a_{ij}| \\le 10^9$). Hãy in ra $m$ dòng, dòng thứ $i$ là tổng tất cả các phần tử trên hàng thứ $i$.',
        hint: 'Đặt biến `long long rowSum = 0;` bên trong vòng lặp hàng `i`, sau đó cộng dồn `a[i][j]` trong vòng lặp cột `j` và in ra ngay.',
        solutionMarkdown: `Duyệt lần lượt từng hàng từ $0$ đến $m - 1$, reset \`rowSum = 0\` ở đầu mỗi hàng để tính tổng chính xác trong $O(m \\cdot n)$.\n\n\`\`\`cpp\n#include <iostream>\nusing namespace std;\n\nint main() {\n    ios::sync_with_stdio(false);\n    cin.tie(nullptr);\n    int m, n;\n    if (cin >> m >> n) {\n        for (int i = 0; i < m; i++) {\n            long long rowSum = 0;\n            for (int j = 0; j < n; j++) {\n                long long x;\n                cin >> x;\n                rowSum += x;\n            }\n            cout << rowSum << "\\n";\n        }\n    }\n    return 0;\n}\n\`\`\``,
        codeExercise: {
          language: 'cpp',
          starterCode: `#include <iostream>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int m, n;
    if (cin >> m >> n) {
        // Doc ma tran m x n va in tong tung hang
        
    }
    return 0;
}`,
          sampleSolution: `#include <iostream>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int m, n;
    if (cin >> m >> n) {
        for (int i = 0; i < m; i++) {
            long long rowSum = 0;
            for (int j = 0; j < n; j++) {
                long long x;
                cin >> x;
                rowSum += x;
            }
            cout << rowSum << "\\n";
        }
    }
    return 0;
}`,
          testCases: [
            { label: 'Ma trận 2x3', input: '2 3\n1 2 3\n4 5 6', expectedOutput: '6\n15' },
            { label: 'Ma trận có số âm', input: '3 2\n-1 5\n-4 -6\n0 10', expectedOutput: '4\n-10\n10' },
            { label: 'Ma trận 1x1', input: '1 1\n42', expectedOutput: '42' },
          ],
        },
      },
      {
        id: 'cpp-8-e2',
        difficulty: 'medium',
        title: 'Tổng đường chéo chính, đường chéo phụ & tổng hợp không trùng',
        prompt:
          'Nhập số nguyên dương $n$ ($1 \\le n \\le 100$) và ma trận vuông $n \\times n$ gồm các số nguyên ($|a_{ij}| \\le 10^9$). Hãy in ra 3 số trên cùng 1 dòng cách nhau bởi 1 dấu cách: tổng đường chéo chính ($i = j$), tổng đường chéo phụ ($i + j = n - 1$), và tổng hợp các phần tử nằm trên ít nhất một trong hai đường chéo (không đếm trùng phần tử tâm khi $n$ lẻ).',
        hint: 'Trên mỗi hàng `i`, phần tử chéo chính là `a[i][i]` và chéo phụ là `a[i][n - 1 - i]`. Tổng hợp bằng `mainDiag + secDiag - (n % 2 == 1 ? a[n / 2][n / 2] : 0)`.',
        solutionMarkdown: `Đọc ma trận vào \`a[105][105]\` trong $O(n^2)$ rồi dùng 1 vòng lặp $O(n)$ tính đồng thời hai đường chéo và xử lý phần tử tâm khi $n$ lẻ.\n\n\`\`\`cpp\n#include <iostream>\nusing namespace std;\n\nlong long a[105][105];\n\nint main() {\n    ios::sync_with_stdio(false);\n    cin.tie(nullptr);\n    int n;\n    if (cin >> n) {\n        for (int i = 0; i < n; i++)\n            for (int j = 0; j < n; j++)\n                cin >> a[i][j];\n        long long mainD = 0, secD = 0;\n        for (int i = 0; i < n; i++) {\n            mainD += a[i][i];\n            secD += a[i][n - 1 - i];\n        }\n        long long total = mainD + secD;\n        if (n % 2 == 1) total -= a[n / 2][n / 2];\n        cout << mainD << " " << secD << " " << total << "\\n";\n    }\n    return 0;\n}\n\`\`\``,
        codeExercise: {
          language: 'cpp',
          starterCode: `#include <iostream>
using namespace std;

long long a[105][105];

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    if (cin >> n) {
        for (int i = 0; i < n; i++)
            for (int j = 0; j < n; j++)
                cin >> a[i][j];
        // Tinh tong cheo chinh, cheo phu va tong hop khong trung
        
    }
    return 0;
}`,
          sampleSolution: `#include <iostream>
using namespace std;

long long a[105][105];

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    if (cin >> n) {
        for (int i = 0; i < n; i++)
            for (int j = 0; j < n; j++)
                cin >> a[i][j];
        long long mainD = 0, secD = 0;
        for (int i = 0; i < n; i++) {
            mainD += a[i][i];
            secD += a[i][n - 1 - i];
        }
        long long total = mainD + secD;
        if (n % 2 == 1) total -= a[n / 2][n / 2];
        cout << mainD << " " << secD << " " << total << "\\n";
    }
    return 0;
}`,
          testCases: [
            { label: 'Ma trận 3x3 (n lẻ)', input: '3\n1 2 3\n4 5 6\n7 8 9', expectedOutput: '15 15 25' },
            { label: 'Ma trận 2x2 (n chẵn)', input: '2\n10 20\n30 40', expectedOutput: '50 50 100' },
            { label: 'Ma trận 1x1', input: '1\n7', expectedOutput: '7 7 7' },
          ],
        },
      },
      {
        id: 'cpp-8-e3',
        difficulty: 'hard',
        title: 'Đếm số ô cực đại 4 hướng bằng mảng hướng dx[], dy[]',
        prompt:
          'Cho ma trận kích thước $m \\times n$ ($1 \\le m, n \\le 100$) gồm các số nguyên. Một ô $(i, j)$ được gọi là **ô cực đại** nếu giá trị của nó **lớn hơn hẳn** ($>$) tất cả các ô kề tồn tại trong biên theo 4 hướng (trên, dưới, trái, phải). Hãy đếm và in ra số lượng ô cực đại.',
        hint: 'Dùng `const int dx[4] = {-1, 1, 0, 0}; const int dy[4] = {0, 0, -1, 1};`. Với mỗi ô `(i, j)`, kiểm tra tất cả hướng `(ni, nj)` nằm trong biên `0 <= ni < m && 0 <= nj < n`; nếu có bất kỳ ô kề nào `>= a[i][j]` thì không phải cực đại.',
        solutionMarkdown: `Dùng mảng hướng 4 chiều giúp mã ngắn gọn, không bỏ sót góc/biên và chạy trong đúng $O(m \\cdot n)$.\n\n\`\`\`cpp\n#include <iostream>\nusing namespace std;\n\nint a[105][105];\nconst int dx[4] = {-1, 1, 0, 0};\nconst int dy[4] = {0, 0, -1, 1};\n\nint main() {\n    ios::sync_with_stdio(false);\n    cin.tie(nullptr);\n    int m, n;\n    if (cin >> m >> n) {\n        for (int i = 0; i < m; i++)\n            for (int j = 0; j < n; j++)\n                cin >> a[i][j];\n        int ans = 0;\n        for (int i = 0; i < m; i++) {\n            for (int j = 0; j < n; j++) {\n                bool ok = true;\n                for (int d = 0; d < 4; d++) {\n                    int ni = i + dx[d], nj = j + dy[d];\n                    if (ni >= 0 && ni < m && nj >= 0 && nj < n) {\n                        if (a[ni][nj] >= a[i][j]) {\n                            ok = false;\n                            break;\n                        }\n                    }\n                }\n                if (ok) ans++;\n            }\n        }\n        cout << ans << "\\n";\n    }\n    return 0;\n}\n\`\`\``,
        codeExercise: {
          language: 'cpp',
          starterCode: `#include <iostream>
using namespace std;

int a[105][105];
const int dx[4] = {-1, 1, 0, 0};
const int dy[4] = {0, 0, -1, 1};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int m, n;
    if (cin >> m >> n) {
        for (int i = 0; i < m; i++)
            for (int j = 0; j < n; j++)
                cin >> a[i][j];
        // Dem so o cuc dai theo 4 huong
        
    }
    return 0;
}`,
          sampleSolution: `#include <iostream>
using namespace std;

int a[105][105];
const int dx[4] = {-1, 1, 0, 0};
const int dy[4] = {0, 0, -1, 1};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int m, n;
    if (cin >> m >> n) {
        for (int i = 0; i < m; i++)
            for (int j = 0; j < n; j++)
                cin >> a[i][j];
        int ans = 0;
        for (int i = 0; i < m; i++) {
            for (int j = 0; j < n; j++) {
                bool ok = true;
                for (int d = 0; d < 4; d++) {
                    int ni = i + dx[d], nj = j + dy[d];
                    if (ni >= 0 && ni < m && nj >= 0 && nj < n) {
                        if (a[ni][nj] >= a[i][j]) {
                            ok = false;
                            break;
                        }
                    }
                }
                if (ok) ans++;
            }
        }
        cout << ans << "\\n";
    }
    return 0;
}`,
          testCases: [
            { label: 'Ma trận 3x3 mẫu', input: '3 3\n9 2 4\n3 8 1\n2 5 7', expectedOutput: '4' },
            { label: 'Mọi phần tử bằng nhau', input: '2 2\n5 5\n5 5', expectedOutput: '0' },
            { label: 'Ma trận 1x1 (không có ô kề)', input: '1 1\n-3', expectedOutput: '1' },
          ],
        },
      },
    ],
  },

  // ==================== BÀI 9 ====================
  {
    id: 'cpp-9',
    trackId: 'cpp',
    order: 15,
    title: 'Bài 15: Chuỗi ký tự (std::string & char[]) & Xử lý văn bản',
    summary:
      'Làm chủ std::string trong C++: xử lý bẫy getline & cin.ignore(), cắt/tìm kiếm với substr/find, tách từ bằng stringstream và kiểm tra chuỗi đối xứng Palindrome.',
    estimatedMinutes: 25,
    chapterId: 'ch5',
    chapterTitle: 'Chặng 5: Chuỗi, Big-O, STL & Struct',
    chapterAccent: 'rose',
    difficulty: 'Trung bình',
    diagramId: 'string-memory',
    visualCaption:
      'Chuỗi std::string lưu dãy ký tự liên tiếp kèm thuộc tính length() lấy độ dài trong O(1), tự quản lý bộ nhớ động và có sẵn ký tự kết thúc null để tương thích với C-string.',
    illustrationPrompt:
      'Clean flat educational diagram of C++ std::string object: header block with ptr, size=5, capacity=15 pointing to contiguous heap character cells H, e, l, l, o, \\0 with indices 0..4 and two-pointer arrows l and r checking palindrome, rose and slate minimalist vector style.',
    quickSummary:
      'Ưu tiên dùng `std::string` thay vì `char[]` để thao tác an toàn và tự giãn kích thước. Khi đọc dòng có khoảng trắng sau `cin >>`, luôn xóa ký tự xuống dòng còn sót bằng `cin.ignore()` hoặc `cin >> ws`. Kết hợp `stringstream` để tách từ trong $O(|s|)$ và kỹ thuật 2 con trỏ để kiểm tra đối xứng.',
    theoryMarkdown: `# Chuỗi ký tự (\`std::string\` & \`char[]\`)

> **Mạch kiến thức:** Bạn có thể xem chuỗi chính là một **mảng 1 chiều đặc biệt gồm các ký tự \`char\`** (kế thừa toàn bộ tư duy chỉ số \`0..len-1\` từ Chặng 4!). Sau khi thành thạo \`std::string\` và bảng mã ASCII ở bài này, **Bài 16** sẽ xử lý triệt để các bẫy đọc dòng \`getline()\` sau \`cin >>\` và EOF.

Xử lý văn bản là kỹ năng thiết yếu trong mọi ứng dụng thực tế lẫn bài thi thuật toán. C++ hỗ trợ hai dạng chuỗi: **chuỗi kiểu C (\`char[]\`)** và **chuỗi chuẩn C++ (\`std::string\`)**.

## 1. \`char[]\` vs \`std::string\`

- **\`char s[100]\` (C-string)**: mảng ký tự kết thúc bằng ký tự rỗng \`'\\0'\` (null terminator). Kích thước cố định, phải dùng \`strlen(s)\` ($O(|s|)$), \`strcmp\`, \`strcpy\` dễ gây tràn bộ đệm.
- **\`std::string\` (\`#include <string>\`)**: tự động cấp phát và mở rộng bộ nhớ, lấy độ dài \`s.size()\` trong **$O(1)$**, so sánh trực tiếp bằng \`==\`, \`<\`, \`>\` theo thứ tự từ điển, và nối chuỗi tiện lợi bằng \`+=\` hay \`push_back()\`.

## 2. Nhập chuỗi có dấu cách & Bẫy \`cin.ignore()\`

- \`cin >> s;\` chỉ đọc **1 từ** (dừng ngay khi gặp dấu cách hoặc xuống dòng).
- \`getline(cin, s);\` đọc **cả một dòng** bao gồm cả khoảng trắng cho tới khi gặp ký tự \`'\\n'\`.

> **Bẫy kinh điển:** Khi bạn vừa nhập một số bằng \`cin >> n;\`, ký tự xuống dòng \`'\\n'\` vẫn nằm lại trong bộ đệm bàn phím. Nếu gọi ngay \`getline(cin, s);\`, nó sẽ đọc trúng dấu \`'\\n'\` thừa đó và cho ra **chuỗi rỗng**!
> **Cách khắc phục:** Gọi \`cin.ignore();\` (hoặc \`getline(cin >> ws, s);\` để bỏ toàn bộ khoảng trắng/xuống dòng đầu dòng) ngay trước \`getline\`.

## 3. Các phương thức thiết yếu của \`std::string\`

| Thao tác | Cú pháp | Độ phức tạp | Ý nghĩa |
| --- | --- | --- | --- |
| Độ dài chuỗi | \`s.size()\` / \`s.length()\` | $O(1)$ | Số lượng ký tự hiện có |
| Thêm/xóa cuối | \`s.push_back(c)\` / \`s.pop_back()\` | $O(1)$ trung bình | Thêm hoặc bớt 1 ký tự ở cuối |
| Cắt chuỗi con | \`s.substr(pos, len)\` | $O(\\text{len})$ | Lấy tối đa \`len\` ký tự bắt đầu từ vị trí \`pos\` |
| Tìm chuỗi con | \`s.find(sub)\` | $O(|s| \\cdot |\\text{sub}|)$ | Trả về vị trí đầu tiên, hoặc \`string::npos\` nếu không thấy |
| Kiểm tra ký tự | \`isalpha(c)\`, \`isdigit(c)\`, \`tolower(c)\` | $O(1)$ | Thư viện \`<cctype>\` phân loại & đổi hoa/thường |

## 4. Tách từ cực gọn với \`std::stringstream\`

Thư viện \`<sstream>\` biến một \`std::string\` thành một luồng nhập giống hệt \`cin\`, tự động bỏ qua mọi dấu cách thừa ở đầu, cuối và giữa các từ trong $O(|s|)$:

\`\`\`cpp
#include <sstream>
string line = "   Lap   trinh   C++  ";
stringstream ss(line);
string word;
while (ss >> word) {
    // Lần lượt nhận: "Lap", "trinh", "C++"
}
\`\`\`

## 5. Kiểm tra chuỗi đối xứng (Palindrome)

Chuỗi $s$ độ dài $n$ là đối xứng nếu $s[i] = s[n - 1 - i]$ với mọi $0 \\le i < \\lfloor n / 2 \\rfloor$. Dùng kỹ thuật **2 con trỏ** \`l = 0, r = n - 1\` chạy vào giữa cho độ phức tạp thời gian **$O(n)$** và bộ nhớ phụ **$O(1)$** (không cần tạo chuỗi đảo ngược mới).
`,
    workedExamples: [
      {
        title: 'Ví dụ 1: Đọc danh sách n họ tên có khoảng trắng (Xử lý bẫy cin.ignore)',
        scenario:
          'Nhập số nguyên $n$, sau đó nhập đúng $n$ dòng họ tên có chứa dấu cách và in ra độ dài từng họ tên.',
        code: `#include <iostream>
#include <string>
using namespace std;

int main() {
    int n;
    cin >> n;
    cin.ignore(); // Xóa ký tự '\\n' còn sót sau cin >> n

    for (int i = 1; i <= n; i++) {
        string fullName;
        getline(cin, fullName);
        cout << i << ". " << fullName << " (" << fullName.size() << " ky tu)\\n";
    }
    return 0;
}`,
        input: `2
Nguyen Van An
Tran Thi Bich`,
        output: `1. Nguyen Van An (13 ky tu)
2. Tran Thi Bich (13 ky tu)`,
        explanation:
          'Bước 1: `cin >> n` đọc số `2` nhưng để lại ký tự `\\n` trong bộ đệm.\nBước 2: Lệnh `cin.ignore()` tiêu thụ đúng ký tự `\\n` thừa đó.\nBước 3: Hai lần gọi `getline(cin, fullName)` đọc trọn vẹn cả dòng họ tên kể cả khoảng trắng, và `fullName.size()` trả về độ dài trong $O(1)$.',
      },
      {
        title: 'Ví dụ 2: Tách từ bằng stringstream, đếm số từ và tìm từ dài nhất',
        scenario:
          'Cho một câu văn có thể chứa nhiều khoảng trắng thừa. Tách các từ bằng `stringstream`, đếm tổng số từ và tìm từ dài nhất đầu tiên.',
        code: `#include <iostream>
#include <sstream>
#include <string>
using namespace std;

int main() {
    string line;
    getline(cin, line);

    stringstream ss(line);
    string word, longest = "";
    int countWords = 0;

    while (ss >> word) {
        countWords++;
        if (word.size() > longest.size()) {
            longest = word;
        }
    }

    cout << "So tu: " << countWords << "\\n";
    cout << "Tu dai nhat: " << longest << "\\n";
    return 0;
}`,
        input: `   Hoc   lap trinh   C++  rat thu vi   `,
        output: `So tu: 7
Tu dai nhat: trinh`,
        explanation:
          'Bước 1: `getline(cin, line)` lấy toàn bộ dòng kể cả các dấu cách dư ở đầu/cuối.\nBước 2: Đưa `line` vào `stringstream ss(line)`; vòng lặp `while (ss >> word)` tự động cắt bỏ mọi khoảng trắng liên tiếp để trích ra lần lượt 7 từ.\nBước 3: So sánh `word.size() > longest.size()` (dấu `>` nghiêm ngặt giữ từ dài nhất đầu tiên) thu được `"trinh"` dài 5 ký tự trong tổng thời gian $O(|s|)$.',
      },
      {
        title: 'Ví dụ 3: Kiểm tra chuỗi đối xứng (Palindrome) bằng 2 con trỏ',
        scenario:
          'Kiểm tra một từ có đối xứng hay không (không phân biệt chữ hoa/thường) trong thời gian $O(|s|)$ và bộ nhớ phụ $O(1)$.',
        code: `#include <iostream>
#include <string>
#include <cctype>
using namespace std;

bool isPalindrome(const string &s) {
    int l = 0, r = (int)s.size() - 1;
    while (l < r) {
        if (tolower((unsigned char)s[l]) != tolower((unsigned char)s[r])) {
            return false;
        }
        l++;
        r--;
    }
    return true;
}

int main() {
    string s;
    cin >> s;
    cout << (isPalindrome(s) ? "YES" : "NO") << "\\n";
    return 0;
}`,
        input: 'Level',
        output: 'YES',
        explanation:
          'Bước 1: Truyền `const string &s` để không sao chép chuỗi ($O(1)$ chi phí truyền).\nBước 2: Đặt hai chỉ số `l = 0` (`\'L\'`) và `r = 4` (`\'l\'`). Đưa cả hai về chữ thường bằng `tolower` đều ra `\'l\'` -> khớp, tiến vào `l = 1, r = 3` (`\'e\' == \'e\'`).\nBước 3: Khi `l == r == 2`, vòng lặp dừng và trả về `true` (`YES`). Tổng độ phức tạp là $O(|s|)$.',
      },
    ],
    comparisonTable: {
      title: 'So sánh chuỗi C (char[]) và chuỗi C++ (std::string)',
      headers: ['Tiêu chí', 'C-string (`char s[N]`)', 'C++ `std::string`'],
      rows: [
        [
          'Kích thước',
          'Cố định từ lúc khai báo, dễ tràn bộ đệm',
          'Tự động mở rộng linh hoạt theo dữ liệu',
        ],
        [
          'Lấy độ dài',
          '`strlen(s)` tốn $O(|s|)$ mỗi lần gọi',
          '`s.size()` tốn đúng $O(1)$',
        ],
        [
          'So sánh & Nối chuỗi',
          'Phải dùng `strcmp`, `strcat` cồng kềnh',
          'Dùng trực tiếp `==`, `<`, `>`, `+=`, `+`',
        ],
        [
          'Ký tự kết thúc',
          'Bắt buộc tự giữ `\'\\0\'` ở cuối',
          'Thư viện tự quản lý hoàn toàn an toàn',
        ],
      ],
    },
    commonPitfalls: [
      'Quên gọi `cin.ignore()` (hoặc `cin >> ws`) sau `cin >> n` khiến `getline(cin, s)` đọc nhầm ký tự xuống dòng thừa và ra chuỗi rỗng.',
      'Hiểu nhầm `s.substr(pos, len)`: tham số thứ 2 là **độ dài cần cắt**, KHÔNG phải vị trí kết thúc!',
      'Viết `s = s + c;` bên trong vòng lặp $n$ lần làm C++ tạo bản sao mới mỗi bước tốn $O(n^2)$; hãy dùng `s += c;` hoặc `s.push_back(c);` để đạt $O(1)$ trung bình.',
      'Quên kiểm tra `pos != string::npos` sau khi gọi `s.find(sub)`, dẫn đến dùng chỉ số rác cắt chuỗi gây lỗi `out_of_range`.',
    ],
    exercises: [
      {
        id: 'cpp-9-e1',
        difficulty: 'easy',
        title: 'Đếm nguyên âm, phụ âm và chữ số trong một dòng văn bản',
        prompt:
          'Nhập một dòng chuỗi $s$ ($1 \\le |s| \\le 10^5$, có thể chứa khoảng trắng và dấu câu). Hãy đếm số lượng:\n1. **Nguyên âm**: `a, e, i, o, u` (không phân biệt hoa/thường)\n2. **Phụ âm**: các chữ cái Latin còn lại (`a..z`, `A..Z`)\n3. **Chữ số**: `0..9`\n\nIn 3 số nguyên trên cùng 1 dòng cách nhau bởi 1 dấu cách.',
        hint: 'Đọc cả dòng bằng `getline(cin, s)`. Với mỗi ký tự `c`, dùng `isdigit` để kiểm tra chữ số; dùng `isalpha` kết hợp `tolower` để phân biệt nguyên âm và phụ âm.',
        solutionMarkdown: `Duyệt qua từng ký tự của chuỗi đúng 1 lần trong $O(|s|)$, dùng bộ hàm \`<cctype>\` giúp phân loại sạch sẽ và chính xác.\n\n\`\`\`cpp\n#include <iostream>\n#include <string>\n#include <cctype>\nusing namespace std;\n\nint main() {\n    string s;\n    if (getline(cin, s)) {\n        int vowels = 0, consonants = 0, digits = 0;\n        for (char c : s) {\n            unsigned char uc = (unsigned char)c;\n            if (isdigit(uc)) {\n                digits++;\n            } else if (isalpha(uc)) {\n                char lo = (char)tolower(uc);\n                if (lo == 'a' || lo == 'e' || lo == 'i' || lo == 'o' || lo == 'u') vowels++;\n                else consonants++;\n            }\n        }\n        cout << vowels << " " << consonants << " " << digits << "\\n";\n    }\n    return 0;\n}\n\`\`\``,
        codeExercise: {
          language: 'cpp',
          starterCode: `#include <iostream>
#include <string>
#include <cctype>
using namespace std;

int main() {
    string s;
    if (getline(cin, s)) {
        int vowels = 0, consonants = 0, digits = 0;
        // Dem nguyen am, phu am va chu so trong s
        
        cout << vowels << " " << consonants << " " << digits << "\\n";
    }
    return 0;
}`,
          sampleSolution: `#include <iostream>
#include <string>
#include <cctype>
using namespace std;

int main() {
    string s;
    if (getline(cin, s)) {
        int vowels = 0, consonants = 0, digits = 0;
        for (char c : s) {
            unsigned char uc = (unsigned char)c;
            if (isdigit(uc)) {
                digits++;
            } else if (isalpha(uc)) {
                char lo = (char)tolower(uc);
                if (lo == 'a' || lo == 'e' || lo == 'i' || lo == 'o' || lo == 'u') vowels++;
                else consonants++;
            }
        }
        cout << vowels << " " << consonants << " " << digits << "\\n";
    }
    return 0;
}`,
          testCases: [
            { label: 'Văn bản hỗn hợp', input: 'Hello C++ 2026!', expectedOutput: '2 4 4' },
            { label: 'Chữ hoa và thường', input: 'AEIOU bcdfg 09', expectedOutput: '5 5 2' },
            { label: 'Chỉ có ký tự đặc biệt', input: '--- !!! @@@', expectedOutput: '0 0 0' },
          ],
        },
      },
      {
        id: 'cpp-9-e2',
        difficulty: 'medium',
        title: 'Kiểm tra câu đối xứng (Palindrome) bỏ qua dấu cách & hoa thường',
        prompt:
          'Nhập một dòng văn bản $s$ ($1 \\le |s| \\le 10^5$). Sau khi **chỉ giữ lại các ký tự chữ cái và chữ số** (`isalnum`) và đưa tất cả về chữ thường, hãy kiểm tra xem chuỗi thu được có phải chuỗi đối xứng hay không. In `YES` hoặc `NO`.',
        hint: 'Tạo chuỗi sạch `string clean = "";`, duyệt `s` và nếu `isalnum` thì `clean.push_back(tolower(c))`. Sau đó dùng 2 con trỏ `l, r` kiểm tra đối xứng trong $O(|s|)$.',
        solutionMarkdown: `Lọc chuỗi sạch trong $O(|s|)$ bằng \`push_back\`, sau đó dùng 2 con trỏ kiểm tra đối xứng trong $O(|s|)$.\n\n\`\`\`cpp\n#include <iostream>\n#include <string>\n#include <cctype>\nusing namespace std;\n\nint main() {\n    string s;\n    if (getline(cin, s)) {\n        string clean;\n        for (char c : s) {\n            unsigned char uc = (unsigned char)c;\n            if (isalnum(uc)) clean.push_back((char)tolower(uc));\n        }\n        int l = 0, r = (int)clean.size() - 1;\n        bool ok = true;\n        while (l < r) {\n            if (clean[l] != clean[r]) {\n                ok = false;\n                break;\n            }\n            l++;\n            r--;\n        }\n        cout << (ok ? "YES" : "NO") << "\\n";\n    }\n    return 0;\n}\n\`\`\``,
        codeExercise: {
          language: 'cpp',
          starterCode: `#include <iostream>
#include <string>
#include <cctype>
using namespace std;

int main() {
    string s;
    if (getline(cin, s)) {
        // Loc ky tu chu/so ve chu thuong va kiem tra doi xung
        
    }
    return 0;
}`,
          sampleSolution: `#include <iostream>
#include <string>
#include <cctype>
using namespace std;

int main() {
    string s;
    if (getline(cin, s)) {
        string clean;
        for (char c : s) {
            unsigned char uc = (unsigned char)c;
            if (isalnum(uc)) clean.push_back((char)tolower(uc));
        }
        int l = 0, r = (int)clean.size() - 1;
        bool ok = true;
        while (l < r) {
            if (clean[l] != clean[r]) {
                ok = false;
                break;
            }
            l++;
            r--;
        }
        cout << (ok ? "YES" : "NO") << "\\n";
    }
    return 0;
}`,
          testCases: [
            { label: 'Câu đối xứng kinh điển', input: 'A man, a plan, a canal: Panama', expectedOutput: 'YES' },
            { label: 'Không đối xứng', input: 'Lap trinh C++', expectedOutput: 'NO' },
            { label: 'Chuỗi số và chữ đối xứng', input: '123 a 321', expectedOutput: 'YES' },
          ],
        },
      },
      {
        id: 'cpp-9-e3',
        difficulty: 'hard',
        title: 'Chuẩn hóa họ tên & đếm từ với stringstream',
        prompt:
          'Nhập một dòng chứa họ tên bị thừa nhiều khoảng trắng và lẫn lộn chữ hoa/thường. Hãy chuẩn hóa lại theo quy tắc:\n- Xóa hết khoảng trắng thừa ở đầu, cuối và giữa các từ (mỗi từ cách nhau đúng 1 dấu cách).\n- Chữ cái đầu tiên của mỗi từ viết **HOA**, tất cả các chữ cái còn lại của từ đó viết **thường**.\n\nIn ra 2 dòng: Dòng 1 là số lượng từ; Dòng 2 là họ tên sau khi chuẩn hóa.',
        hint: 'Dùng `stringstream ss(line);` và vòng lặp `while (ss >> word)` để tách từng từ. Với mỗi `word`, viết hoa `word[0] = toupper(word[0])` và viết thường từ chỉ số `1` đến hết.',
        solutionMarkdown: `\`stringstream\` tự động loại bỏ mọi dấu cách thừa, giúp ta chỉ cần xử lý hoa/thường trên từng từ và ghép lại trong $O(|s|)$.\n\n\`\`\`cpp\n#include <iostream>\n#include <sstream>\n#include <string>\n#include <cctype>\nusing namespace std;\n\nint main() {\n    string line;\n    if (getline(cin, line)) {\n        stringstream ss(line);\n        string word, result;\n        int cnt = 0;\n        while (ss >> word) {\n            word[0] = (char)toupper((unsigned char)word[0]);\n            for (size_t i = 1; i < word.size(); i++) {\n                word[i] = (char)tolower((unsigned char)word[i]);\n            }\n            if (cnt > 0) result += " ";\n            result += word;\n            cnt++;\n        }\n        cout << cnt << "\\n" << result << "\\n";\n    }\n    return 0;\n}\n\`\`\``,
        codeExercise: {
          language: 'cpp',
          starterCode: `#include <iostream>
#include <sstream>
#include <string>
#include <cctype>
using namespace std;

int main() {
    string line;
    if (getline(cin, line)) {
        // Tach tu bang stringstream, chuan hoa va in so tu + ket qua
        
    }
    return 0;
}`,
          sampleSolution: `#include <iostream>
#include <sstream>
#include <string>
#include <cctype>
using namespace std;

int main() {
    string line;
    if (getline(cin, line)) {
        stringstream ss(line);
        string word, result;
        int cnt = 0;
        while (ss >> word) {
            word[0] = (char)toupper((unsigned char)word[0]);
            for (size_t i = 1; i < word.size(); i++) {
                word[i] = (char)tolower((unsigned char)word[i]);
            }
            if (cnt > 0) result += " ";
            result += word;
            cnt++;
        }
        cout << cnt << "\\n" << result << "\\n";
    }
    return 0;
}`,
          testCases: [
            { label: 'Nhiều khoảng trắng và hoa/thường lộn xộn', input: '   nGUYen   vAn    aN  ', expectedOutput: '3\nNguyen Van An' },
            { label: 'Tên 4 từ', input: 'tRAN   thi  MINH   thu', expectedOutput: '4\nTran Thi Minh Thu' },
            { label: 'Một từ duy nhất', input: '   cOdEr   ', expectedOutput: '1\nCoder' },
          ],
        },
      },
    ],
  },

  // ==================== BÀI 10 ====================
  {
    id: 'cpp-10',
    trackId: 'cpp',
    order: 18,
    title: 'Bài 18: Con trỏ & Thư viện STL cốt lõi (vector, set, map, sort)',
    summary:
      'Hiểu bản chất con trỏ (*, &, nullptr) trên bộ nhớ RAM và làm chủ bộ tứ STL quyền năng nhất C++: vector, set, map cùng std::sort với Custom Comparator.',
    estimatedMinutes: 30,
    chapterId: 'ch5',
    chapterTitle: 'Chặng 5: Chuỗi, Big-O, STL & Struct',
    chapterAccent: 'rose',
    difficulty: 'Nâng cao',
    diagramId: 'pointer-ram',
    visualCaption:
      'Con trỏ int *p là biến đặc biệt lưu địa chỉ RAM của biến khác (&x). Giải tham chiếu *p cho phép đọc/ghi trực tiếp vào ô nhớ đích; STL đóng gói sức mạnh con trỏ thành các cấu trúc an toàn như vector, set, map.',
    illustrationPrompt:
      'Clean flat educational diagram of C++ Pointer and STL containers: Left shows variable x=42 at address 0x7FF0 and pointer box p holding 0x7FF0 with curved arrow to x (*p dereference); Right shows icons for vector dynamic array, set balanced tree, and map key-value table, rose and slate modern vector design.',
    quickSummary:
      'Con trỏ lưu địa chỉ ô nhớ (`&x` lấy địa chỉ, `*p` truy cập giá trị, luôn khởi tạo `nullptr`). Trong thực chiến C++, tận dụng tối đa STL: `vector` thay mảng tĩnh ($O(1)$ truy cập/thêm cuối), `set` lọc trùng & sắp xếp ($O(\\log n)$), `map` đếm tần suất khóa bất kỳ ($O(\\log n)$) và `sort` + Lambda Comparator ($O(n \\log n)$).',
    theoryMarkdown: `# Con trỏ & Thư viện STL (\`vector\`, \`set\`, \`map\`, \`sort\`)

> **Mạch kiến thức:** Kế thừa trực tiếp tư duy địa chỉ RAM ở **Bài 11** và bảng ngưỡng độ phức tạp $O(N \\log N)$ ở **Bài 17**, **Bài 18** trao cho bạn bộ vũ khí chuẩn công nghiệp của C++17: \`vector\`, \`sort\`, \`set\`, \`map\`. Ngay sau đó, **Bài 19–20** sẽ kết hợp chúng với \`struct\` để dựng trọn vẹn bảng xếp hạng sinh viên!

Để viết code C++ vừa **ngắn gọn, ít lỗi** vừa **chạy tốc độ cao**, bạn cần hiểu nền tảng **Con trỏ (Pointer)** và làm chủ **Thư viện chuẩn STL (Standard Template Library)**.

## 1. Con trỏ cơ bản (\`&\`, \`*\`, \`nullptr\`)

Mỗi biến đều nằm tại một **địa chỉ cụ thể trong RAM**. **Con trỏ** là một biến đặc biệt dùng để **lưu địa chỉ của biến khác**:

- **Toán tử lấy địa chỉ (\`&\`)**: \`&x\` trả về địa chỉ RAM của biến \`x\`.
- **Toán tử giải tham chiếu (\`*\`)**: \`*p\` đi theo địa chỉ lưu trong \`p\` để đọc hoặc sửa giá trị tại ô nhớ đích.
- **\`nullptr\`**: giá trị an toàn biểu thị con trỏ chưa trỏ đi đâu (tránh con trỏ rác).

\`\`\`cpp
int x = 42;
int *p = &x;   // p lưu địa chỉ của x
*p = 100;      // Ghi 100 vào đúng ô nhớ của x -> bây giờ x == 100!
\`\`\`

> **Liên hệ với mảng:** Tên mảng \`a\` tự động chuyển thành con trỏ trỏ tới \`&a[0]\`, và biểu thức \`a[i]\` thực chất chính là \`*(a + i)\`!

## 2. \`std::vector<T>\` — Mảng động đa năng (\`<vector>\`)

\`vector\` là phiên bản hiện đại của mảng 1 chiều: tự động cấp phát trên Heap (không lo tràn Stack!), tự giãn kích thước khi thêm phần tử và biết rõ kích thước \`v.size()\`.

\`\`\`cpp
vector<int> v = {3, 1, 4};
v.push_back(9);                  // Thêm cuối: O(1) trung bình -> {3, 1, 4, 9}
v.pop_back();                    // Xóa cuối: O(1)
for (int x : v) cout << x << " "; // Vòng lặp range-based cực gọn

// Ma trận động m hàng x n cột khởi tạo toàn 0:
vector<vector<int>> mat(m, vector<int>(n, 0));
\`\`\`

## 3. \`std::set<T>\` — Tập hợp tự sắp xếp & không trùng lặp (\`<set>\`)

\`std::set\` được cài đặt bằng **cây tìm kiếm nhị phân cân bằng (Red-Black Tree)**. Mọi phần tử trong \`set\` luôn **duy nhất** và **tự động sắp xếp tăng dần**.

- \`st.insert(x)\`: thêm $x$ (bỏ qua nếu đã có) — **$O(\\log n)$**.
- \`st.erase(x)\`: xóa $x$ — **$O(\\log n)$**.
- \`st.count(x)\` / \`st.find(x) != st.end()\`: kiểm tra $x$ tồn tại — **$O(\\log n)$**.
- \`*st.begin()\`, \`*st.rbegin()\`: lấy phần tử nhỏ nhất / lớn nhất trong $O(1)$.

## 4. \`std::map<K, V>\` — Bảng ánh xạ Khóa → Giá trị (\`<map>\`)

\`std::map\` lưu các cặp \`(key, value)\` tự động sắp xếp tăng dần theo \`key\`. Đây là bản nâng cấp tối thượng của mảng đếm \`cnt[]\`: đếm tần suất được cả số cực lớn ($|x| \\le 10^{18}$), số âm, lẫn chuỗi \`string\`!

\`\`\`cpp
map<string, int> freq;
freq["cpp"]++;       // Nếu chưa có khóa "cpp", tự tạo với giá trị 0 rồi tăng lên 1
freq["math"] += 2;
for (const auto &[key, val] : freq) { // Structured Binding C++17
    cout << key << ": " << val << "\\n";
}
\`\`\`
Mỗi thao tác chèn, truy cập, tìm kiếm trên \`std::map\` đều có độ phức tạp **$O(\\log n)$**.

## 5. \`std::sort\` & Custom Comparator (\`<algorithm>\`)

\`std::sort(v.begin(), v.end(), cmp)\` chạy trong **$O(n \\log n)$**. Khi cần sắp xếp theo nhiều tiêu chí phức tạp, ta truyền một **hàm so sánh** hoặc **Lambda Expression** trả về \`true\` nếu phần tử \`a\` phải đứng **trước** \`b\`:

\`\`\`cpp
struct Student {
    string name;
    int score;
};

sort(ds.begin(), ds.end(), [](const Student &a, const Student &b) {
    if (a.score != b.score) return a.score > b.score; // Điểm giảm dần
    return a.name < b.name;                           // Hòa điểm: tên tăng dần
});
\`\`\`
`,
    workedExamples: [
      {
        title: 'Ví dụ 1: Minh họa con trỏ thay đổi biến gốc & duyệt mảng bằng số học con trỏ',
        scenario:
          'Dùng con trỏ `int *p` để sửa trực tiếp giá trị biến `x`, và dùng con trỏ `ptr` chạy qua từng phần tử của mảng mà không cần chỉ số `i`.',
        code: `#include <iostream>
using namespace std;

int main() {
    int x = 15;
    int *p = &x;
    *p += 10; // Cộng 10 trực tiếp vào ô nhớ của x
    cout << "Gia tri moi cua x: " << x << "\\n";

    int a[4] = {10, 20, 30, 40};
    int sum = 0;
    for (int *ptr = a; ptr < a + 4; ptr++) {
        sum += *ptr; // Giải tham chiếu lấy giá trị tại địa chỉ ptr
    }
    cout << "Tong mang qua con tro: " << sum << "\\n";
    return 0;
}`,
        output: `Gia tri moi cua x: 25
Tong mang qua con tro: 100`,
        explanation:
          'Bước 1: `int *p = &x;` gán địa chỉ của `x` cho `p`. Lệnh `*p += 10` tăng trực tiếp ô nhớ của `x` từ 15 lên 25.\nBước 2: Con trỏ `ptr` khởi đầu tại `a` (tức `&a[0]`). Mỗi lần `ptr++`, con trỏ tự động nhảy đúng $\\text{sizeof}(\\text{int}) = 4$ bytes tới phần tử kế tiếp.\nBước 3: `*ptr` lần lượt đọc $10, 20, 30, 40$ cho tổng $100$ trong $O(n)$.',
      },
      {
        title: 'Ví dụ 2: Lọc số phân biệt bằng std::set & thống kê tần suất bằng std::map',
        scenario:
          'Cho danh sách mã sản phẩm (dạng chuỗi). Dùng `std::set` biết ngay có bao nhiêu mã phân biệt và dùng `std::map` thống kê số lượng từng mã theo thứ tự từ điển.',
        code: `#include <iostream>
#include <set>
#include <map>
#include <string>
using namespace std;

int main() {
    int n;
    cin >> n;
    set<string> uniqueItems;
    map<string, int> freq;

    for (int i = 0; i < n; i++) {
        string item;
        cin >> item;
        uniqueItems.insert(item);
        freq[item]++;
    }

    cout << "So loai san pham: " << uniqueItems.size() << "\\n";
    for (const auto &[name, cnt] : freq) {
        cout << name << " -> " << cnt << "\\n";
    }
    return 0;
}`,
        input: `5
pen book pen ruler book`,
        output: `So loai san pham: 3
book -> 2
pen -> 2
ruler -> 1`,
        explanation:
          'Bước 1: Mỗi thao tác `uniqueItems.insert(item)` và `freq[item]++` tốn $O(\\log n)$.\nBước 2: `set` tự loại các mã trùng nên `uniqueItems.size() == 3`.\nBước 3: Duyệt `map` bằng `const auto &[name, cnt]` in ra các khóa theo đúng thứ tự từ điển tăng dần: `book`, `pen`, `ruler`. Tổng độ phức tạp là $O(n \\log n)$.',
      },
      {
        title: 'Ví dụ 3: Sắp xếp bảng xếp hạng bằng vector + std::sort với Lambda Comparator',
        scenario:
          'Sắp xếp danh sách thí sinh theo **điểm giảm dần**; nếu điểm bằng nhau thì sắp theo **tên tăng dần** theo thứ tự từ điển.',
        code: `#include <iostream>
#include <vector>
#include <string>
#include <algorithm>
using namespace std;

struct Candidate {
    string name;
    int score;
};

int main() {
    int n;
    cin >> n;
    vector<Candidate> list(n);
    for (int i = 0; i < n; i++) {
        cin >> list[i].name >> list[i].score;
    }

    sort(list.begin(), list.end(), [](const Candidate &a, const Candidate &b) {
        if (a.score != b.score) return a.score > b.score;
        return a.name < b.name;
    });

    for (const auto &c : list) {
        cout << c.name << " " << c.score << "\\n";
    }
    return 0;
}`,
        input: `4
Minh 90
An 95
Binh 90
Chi 85`,
        output: `An 95
Binh 90
Minh 90
Chi 85`,
        explanation:
          'Bước 1: Lưu danh sách bằng `vector<Candidate>` giúp cấp phát linh hoạt theo đúng kích thước $n$.\nBước 2: Trong Lambda Comparator, tiêu chí ưu tiên 1 là `a.score > b.score` (điểm cao hơn đứng trước). Khi hai thí sinh cùng 90 điểm (`Binh` và `Minh`), tiêu chí 2 `a.name < b.name` đặt `Binh` trước `Minh`.\nBước 3: `std::sort` hoàn tất trong $O(n \\log n)$.',
      },
    ],
    comparisonTable: {
      title: 'So sánh các Container STL cốt lõi trong C++',
      headers: ['Container', 'Cấu trúc bên trong', 'Thêm / Tìm / Xóa', 'Thứ tự lưu trữ', 'Khi nào nên dùng'],
      rows: [
        [
          '`std::vector<T>`',
          'Mảng động liên tiếp trên Heap',
          'Truy cập $O(1)$, thêm cuối $O(1)$',
          'Theo thứ tự chèn vào',
          'Thay thế mảng 1D/2D tĩnh trong hầu hết mọi bài toán',
        ],
        [
          '`std::set<T>`',
          'Cây nhị phân cân bằng (RB-Tree)',
          '$O(\\log n)$',
          'Tăng dần, không trùng lặp',
          'Lọc phần tử phân biệt, tìm Min/Max động, tra cứu nhanh',
        ],
        [
          '`std::map<K, V>`',
          'Cây nhị phân cân bằng (RB-Tree)',
          '$O(\\log n)$',
          'Tăng dần theo khóa `K`',
          'Đếm tần suất số lớn ($10^{18}$), số âm, hoặc chuỗi `string`',
        ],
        [
          '`std::unordered_map<K, V>`',
          'Bảng băm (Hash Table)',
          '$O(1)$ trung bình ($O(n)$ xấu nhất)',
          'Không có thứ tự',
          'Cần tra cứu cực nhanh và không cần in theo thứ tự khóa',
        ],
      ],
    },
    commonPitfalls: [
      'Giải tham chiếu con trỏ chưa khởi tạo hoặc con trỏ `nullptr` (`int *p = nullptr; *p = 5;`) gây lỗi sập chương trình (Segmentation Fault) ngay lập tức.',
      'Viết Custom Comparator dùng dấu `<=` hoặc `>=` thay vì `<` hoặc `>`: vi phạm quy tắc Strict Weak Ordering của `std::sort`, có thể gây crash trên test lớn.',
      'Dùng `if (mp[k] > 0)` chỉ để kiểm tra xem khóa `k` có tồn tại trong `map` hay không: toán tử `[]` sẽ **tự động chèn thêm** khóa `k` với giá trị `0` làm tăng `mp.size()`! Hãy dùng `mp.count(k)` hoặc `mp.find(k) != mp.end()`.',
      'Truyền `vector`, `set`, `map` vào hàm bằng tham trị (`void f(vector<int> v)`) khiến mỗi lần gọi hàm copy toàn bộ $O(n)$ phần tử; luôn truyền `const vector<int> &v` (nếu chỉ đọc) hoặc `vector<int> &v` (nếu cần sửa).',
    ],
    exercises: [
      {
        id: 'cpp-10-e1',
        difficulty: 'easy',
        title: 'Lọc phần tử phân biệt & sắp xếp tăng dần bằng std::set',
        prompt:
          'Nhập số nguyên dương $n$ ($1 \\le n \\le 10^5$) và dãy $n$ số nguyên $a_i$ ($|a_i| \\le 10^9$). Hãy dùng `std::set<int>` để in ra:\n- Dòng 1: Số lượng giá trị phân biệt.\n- Dòng 2: Các giá trị phân biệt đó theo thứ tự tăng dần, cách nhau bởi 1 dấu cách.',
        hint: 'Chèn từng phần tử vào `set<int> st;` bằng `st.insert(x)`. Kích thước tập là `st.size()`, duyệt `for (int x : st)` sẽ tự động ra thứ tự tăng dần.',
        solutionMarkdown: `\`std::set\` vừa loại trùng vừa sắp xếp tăng dần tự động trong $O(n \\log n)$ mà không cần mảng đánh dấu (nhất là khi $|a_i| \\le 10^9$ và có cả số âm).\n\n\`\`\`cpp\n#include <iostream>\n#include <set>\nusing namespace std;\n\nint main() {\n    ios::sync_with_stdio(false);\n    cin.tie(nullptr);\n    int n;\n    if (cin >> n) {\n        set<int> st;\n        for (int i = 0; i < n; i++) {\n            int x;\n            cin >> x;\n            st.insert(x);\n        }\n        cout << st.size() << "\\n";\n        bool first = true;\n        for (int x : st) {\n            if (!first) cout << " ";\n            cout << x;\n            first = false;\n        }\n        cout << "\\n";\n    }\n    return 0;\n}\n\`\`\``,
        codeExercise: {
          language: 'cpp',
          starterCode: `#include <iostream>
#include <set>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    if (cin >> n) {
        set<int> st;
        // Doc n so vao set, in so phan tu phan biet va danh sach tang dan
        
    }
    return 0;
}`,
          sampleSolution: `#include <iostream>
#include <set>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    if (cin >> n) {
        set<int> st;
        for (int i = 0; i < n; i++) {
            int x;
            cin >> x;
            st.insert(x);
        }
        cout << st.size() << "\\n";
        bool first = true;
        for (int x : st) {
            if (!first) cout << " ";
            cout << x;
            first = false;
        }
        cout << "\\n";
    }
    return 0;
}`,
          testCases: [
            { label: 'Dãy có trùng lặp và số âm', input: '6\n5 -2 5 10 -2 0', expectedOutput: '4\n-2 0 5 10' },
            { label: 'Tất cả giống nhau', input: '4\n7 7 7 7', expectedOutput: '1\n7' },
            { label: 'Giá trị biên lớn', input: '3\n1000000000 -1000000000 0', expectedOutput: '3\n-1000000000 0 1000000000' },
          ],
        },
      },
      {
        id: 'cpp-10-e2',
        difficulty: 'medium',
        title: 'Thống kê tần suất từ theo thứ tự từ điển bằng std::map',
        prompt:
          'Nhập số nguyên dương $n$ ($1 \\le n \\le 10^5$) và $n$ từ (mỗi từ không chứa khoảng trắng). Hãy dùng `std::map<string, int>` để thống kê số lần xuất hiện của từng từ và in ra mỗi từ trên một dòng theo **thứ tự từ điển tăng dần** ở dạng: `tu soLan`.',
        hint: 'Đọc từng từ `string w; cin >> w; mp[w]++;`. Sau đó duyệt `for (const auto &[w, cnt] : mp)` và in `w << " " << cnt << "\\n"`.',
        solutionMarkdown: `\`std::map<string, int>\` tự động sắp xếp khóa \`string\` theo thứ tự từ điển tăng dần trong $O(n \\log n)$.\n\n\`\`\`cpp\n#include <iostream>\n#include <map>\n#include <string>\nusing namespace std;\n\nint main() {\n    ios::sync_with_stdio(false);\n    cin.tie(nullptr);\n    int n;\n    if (cin >> n) {\n        map<string, int> mp;\n        for (int i = 0; i < n; i++) {\n            string w;\n            cin >> w;\n            mp[w]++;\n        }\n        for (const auto &[w, cnt] : mp) {\n            cout << w << " " << cnt << "\\n";\n        }\n    }\n    return 0;\n}\n\`\`\``,
        codeExercise: {
          language: 'cpp',
          starterCode: `#include <iostream>
#include <map>
#include <string>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    if (cin >> n) {
        map<string, int> mp;
        // Doc n tu, thong ke bang map va in theo thu tu tu dien
        
    }
    return 0;
}`,
          sampleSolution: `#include <iostream>
#include <map>
#include <string>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    if (cin >> n) {
        map<string, int> mp;
        for (int i = 0; i < n; i++) {
            string w;
            cin >> w;
            mp[w]++;
        }
        for (const auto &[w, cnt] : mp) {
            cout << w << " " << cnt << "\\n";
        }
    }
    return 0;
}`,
          testCases: [
            { label: 'Danh sách trái cây', input: '5\napple banana apple cherry banana', expectedOutput: 'apple 2\nbanana 2\ncherry 1' },
            { label: 'Ngôn ngữ lập trình', input: '4\ncpp java cpp python', expectedOutput: 'cpp 2\njava 1\npython 1' },
            { label: 'Một từ duy nhất', input: '3\nhello hello hello', expectedOutput: 'hello 3' },
          ],
        },
      },
      {
        id: 'cpp-10-e3',
        difficulty: 'hard',
        title: 'Sắp xếp bảng xếp hạng nhiều tiêu chí bằng vector & std::sort',
        prompt:
          'Nhập số lượng thí sinh $n$ ($1 \\le n \\le 10^5$). Tiếp theo là $n$ dòng, mỗi dòng gồm tên thí sinh (không chứa khoảng trắng) và điểm số nguyên. Hãy lưu vào `std::vector` và dùng `std::sort` với Custom Comparator sắp xếp theo:\n1. **Điểm giảm dần**.\n2. Nếu bằng điểm nhau, xếp theo **tên tăng dần theo thứ tự từ điển**.\n\nIn danh sách sau khi sắp xếp, mỗi thí sinh trên 1 dòng dạng `ten diem`.',
        hint: 'Định nghĩa `struct Student { string name; int score; };`, dùng `sort(v.begin(), v.end(), [](const Student &a, const Student &b) { if (a.score != b.score) return a.score > b.score; return a.name < b.name; });`.',
        solutionMarkdown: `Kết hợp \`std::vector\` và \`std::sort\` với Lambda Comparator tuân thủ Strict Weak Ordering giúp giải quyết bài toán sắp xếp nhiều tiêu chí trong $O(n \\log n)$.\n\n\`\`\`cpp\n#include <iostream>\n#include <vector>\n#include <string>\n#include <algorithm>\nusing namespace std;\n\nstruct Student {\n    string name;\n    int score;\n};\n\nint main() {\n    ios::sync_with_stdio(false);\n    cin.tie(nullptr);\n    int n;\n    if (cin >> n) {\n        vector<Student> v(n);\n        for (int i = 0; i < n; i++) cin >> v[i].name >> v[i].score;\n        sort(v.begin(), v.end(), [](const Student &a, const Student &b) {\n            if (a.score != b.score) return a.score > b.score;\n            return a.name < b.name;\n        });\n        for (const auto &s : v) {\n            cout << s.name << " " << s.score << "\\n";\n        }\n    }\n    return 0;\n}\n\`\`\``,
        codeExercise: {
          language: 'cpp',
          starterCode: `#include <iostream>
#include <vector>
#include <string>
#include <algorithm>
using namespace std;

struct Student {
    string name;
    int score;
};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    if (cin >> n) {
        vector<Student> v(n);
        for (int i = 0; i < n; i++) cin >> v[i].name >> v[i].score;
        // Sap xep bang std::sort voi custom comparator va in ket qua
        
    }
    return 0;
}`,
          sampleSolution: `#include <iostream>
#include <vector>
#include <string>
#include <algorithm>
using namespace std;

struct Student {
    string name;
    int score;
};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    if (cin >> n) {
        vector<Student> v(n);
        for (int i = 0; i < n; i++) cin >> v[i].name >> v[i].score;
        sort(v.begin(), v.end(), [](const Student &a, const Student &b) {
            if (a.score != b.score) return a.score > b.score;
            return a.name < b.name;
        });
        for (const auto &s : v) {
            cout << s.name << " " << s.score << "\\n";
        }
    }
    return 0;
}`,
          testCases: [
            { label: 'Có thí sinh hòa điểm', input: '4\nMinh 90\nAn 95\nBinh 90\nChi 85', expectedOutput: 'An 95\nBinh 90\nMinh 90\nChi 85' },
            { label: 'Tất cả cùng điểm', input: '3\nZed 100\nAn 100\nKha 100', expectedOutput: 'An 100\nKha 100\nZed 100' },
            { label: 'Điểm âm và dương', input: '3\nLam -5\nHoa 0\nDuc 10', expectedOutput: 'Duc 10\nHoa 0\nLam -5' },
          ],
        },
      },
    ],
  },
];

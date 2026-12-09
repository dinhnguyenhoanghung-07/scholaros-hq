import type { CurriculumLesson } from './curriculumData';

// ============================================================================
// WEB202 · LẬP TRÌNH WEB & HỆ THỐNG (4 CHẶNG · 8 BÀI CỐT LÕI)
// ============================================================================
export const WEB202_CURRICULUM_LESSONS: CurriculumLesson[] = [
  // CHẶNG 1 — GIAO DIỆN NỀN TẢNG (HTML5 & CSS3)
  {
    id: 'web-01-html5-semantic',
    trackId: 'web',
    order: 1,
    title: 'Bài 1: HTML5 Ngữ nghĩa (Semantic HTML) & Khả năng truy cập (Accessibility)',
    summary:
      'Xây dựng cấu trúc tài liệu HTML5 chuẩn ngữ nghĩa (`header, nav, main, article, section`), tối ưu SEO và tuân thủ WCAG A11y.',
    quickSummary:
      'Thay vì lạm dụng "div soup", việc chọn đúng thẻ HTML5 ngữ nghĩa (`<main>`, `<button>`, `<label>`, `<nav>`) tự động mang lại điều hướng bàn phím, trình đọc màn hình (Screen Reader) chuẩn và điểm SEO cao.',
    estimatedMinutes: 25,
    chapterId: 'web-ch1',
    chapterTitle: 'Chặng 1 — Nền tảng Giao diện (HTML5 & CSS3)',
    chapterLabel: 'Chặng 1 · Giao diện chuẩn',
    chapterAccent: 'indigo',
    difficulty: 'Cơ bản',
    theoryMarkdown: `# HTML5 Ngữ nghĩa & Accessibility (A11y)

## 1. Bản đồ thẻ Landmark chuẩn cấu trúc trang

| Thẻ HTML5 | Vai trò ngữ nghĩa | Nguyên tắc sử dụng chuẩn |
| --- | --- | --- |
| \`<header>\` | Đầu trang hoặc đầu bài viết | Chứa thương hiệu, tiêu đề, thanh điều hướng chính |
| \`<nav>\` | Khối liên kết điều hướng chính | Chỉ dùng cho menu chính / breadcrumb, không bọc mọi link nhỏ |
| \`<main>\` | Nội dung trọng tâm duy nhất của trang | Mỗi trang chỉ có **đúng 1 thẻ \`<main>\`** không ẩn |
| \`<article>\` | Nội dung độc lập có thể tách rời chia sẻ | Bài blog, thẻ sản phẩm, bình luận độc lập |
| \`<section>\` | Nhóm nội dung theo chủ đề có tiêu đề riêng | Nên luôn đi kèm thẻ heading (\`<h2>\`–\`<h6>\`) |
| \`<aside>\` | Nội dung phụ trợ (mục lục, gợi ý liên quan) | Không làm đứt mạch nội dung chính nếu ẩn đi |

## 2. Quy tắc vàng Accessibility (A11y)
- **Thứ tự tiêu đề tuyến tính**: Chỉ có 1 \`<h1>\` cho tiêu đề trang, tiếp theo \`<h2>\` → \`<h3>\` (không nhảy cóc từ \`<h1>\` xuống \`<h4>\` chỉ để chỉnh cỡ chữ!).
- **\`<button>\` vs \`<a>\`**: Chuyển trang / có URL dùng \`<a href="...">\`; kích hoạt hành động (mở modal, gửi form, lưu dữ liệu) bắt buộc dùng \`<button type="button|submit">\` (tuyệt đối không gắn \`onClick\` lên \`<div>\` trần).
- **Form có nhãn rõ ràng**: Mọi \`<input>\` phải nối với \`<label htmlFor="id">\` và ảnh nội dung phải có thuộc tính \`alt\` mô tả rõ ý nghĩa.
`,
    workedExamples: [
      {
        title: 'Ví dụ 1 — Chuyển "div soup" thành HTML5 chuẩn ngữ nghĩa & A11y',
        scenario: 'So sánh một thẻ bài viết viết bằng `<div>` thuần với phiên bản HTML5 chuẩn có khả năng thao tác bằng phím Tab/Enter.',
        code: `<article aria-labelledby="post-title">\n  <header>\n    <h2 id="post-title">Tối ưu truy vấn PostgreSQL</h2>\n    <time datetime="2026-12-08">08/12/2026</time>\n  </header>\n  <p>B-Tree Index giúp tăng tốc lọc dữ liệu theo khoảng...</p>\n  <footer>\n    <button type="button" aria-pressed="false">Lưu bài viết</button>\n  </footer>\n</article>`,
        output: 'Trình đọc màn hình nhận diện đúng vai trò bài viết, thời gian xuất bản và trạng thái nút Lưu.',
        explanation:
          'Thẻ `<button type="button">` tự động hỗ trợ focus bằng phím Tab và kích hoạt bằng Enter/Space mà không cần viết thêm JS phức tạp.',
      },
      {
        title: 'Ví dụ 2 — Liên kết `<label>` và `<input>` đúng chuẩn trong Form',
        scenario: 'Đảm bảo người dùng bấm vào chữ nhãn cũng focus thẳng vào ô nhập liệu.',
        code: `<label for="user-email">Email sinh viên</label>\n<input id="user-email" name="email" type="email" required autocomplete="email" />`,
        output: 'Click vào "Email sinh viên" tự động đưa con trỏ vào ô input và trình duyệt gợi ý email đã lưu.',
        explanation:
          'Chỉ dùng `placeholder` thay cho `<label>` là lỗi UX & A11y phổ biến vì khi người dùng gõ chữ, nhãn gợi ý biến mất hoàn toàn.',
      },
    ],
    commonPitfalls: [
      'Gắn sự kiện `onClick` vào `<div>` hoặc `<span>` thay vì `<button>`, khiến người dùng bàn phím không thể bấm Tab/Enter.',
      'Bỏ trống `<label>` và chỉ dùng `placeholder` cho ô nhập liệu.',
      'Đặt nhiều thẻ `<h1>` tùy tiện hoặc nhảy cấp tiêu đề chỉ để làm chữ nhỏ hơn (việc cỡ chữ là của CSS, không phải HTML).',
    ],
    mindmapNodes: [
      {
        label: 'Landmark HTML5 chuẩn',
        children: ['1 thẻ <main> duy nhất mỗi trang', '<header>, <nav>, <article>, <section>, <aside>, <footer>'],
      },
      {
        label: 'Tương tác & Biểu mẫu A11y',
        children: ['Hành động -> <button> · Chuyển hướng -> <a href>', '<label for="..."> gắn chặt id input', 'Hình ảnh nội dung có alt mô tả'],
      },
      {
        label: 'Thứ tự Heading & SEO',
        children: ['Thứ bậc h1 -> h2 -> h3 tuyến tính', 'Thẻ <time datetime> & cấu trúc rõ cho công cụ tìm kiếm'],
      },
    ],
    exercises: [
      {
        id: 'web-01-q1',
        difficulty: 'easy',
        title: 'Câu 1 · Chọn đúng thẻ HTML cho hành động mở hộp thoại',
        prompt: 'Khi xây dựng nút "Mở bộ lọc nâng cao" (không điều hướng sang URL mới), thẻ HTML nào chuẩn ngữ nghĩa và A11y nhất?',
        hint: 'Phân biệt hành động trên cùng trang (Action) với điều hướng sang đường dẫn khác (Navigation).',
        solutionMarkdown: 'Mọi hành động tương tác tại chỗ trên trang phải dùng `<button type="button">` -> `(B)`.',
        mcqExercise: {
          partLabel: 'Kiểm tra hiểu bài · HTML5',
          options: [
            '<div onClick={openFilter}>Mở bộ lọc</div>',
            '<button type="button" onClick={openFilter}>Mở bộ lọc</button>',
            '<a href="#">Mở bộ lọc</a>',
            '<span role="text" onClick={openFilter}>Mở bộ lọc</span>',
          ],
          correctIndex: 1,
          optionExplanations: [
            '(A) Sai: Thẻ <div> không hỗ trợ focus bàn phím mặc định và không có ngữ nghĩa nút bấm.',
            '(B) ĐÚNG: <button type="button"> có sẵn focus Tab, Enter/Space và tránh vô tình submit form.',
            '(C) Sai: <a href="#"> là thẻ liên kết điều hướng, dễ làm cuộn trang lên đầu.',
            '(D) Sai: <span> không phải phần tử tương tác chuẩn.',
          ],
          takeaway: 'Có URL chuyển trang -> <a href>; Kích hoạt hành động -> <button type="button">.',
        },
      },
      {
        id: 'web-01-q2',
        difficulty: 'medium',
        title: 'Câu 2 · Thẻ Landmark chính trên trang web',
        prompt: 'Phát biểu nào sau đây ĐÚNG về việc sử dụng thẻ `<main>` trong một tài liệu HTML5 chuẩn?',
        hint: 'Nghĩ về vai trò giúp trình đọc màn hình nhảy thẳng tới nội dung trọng tâm của trang.',
        solutionMarkdown: 'Mỗi trang chỉ nên có **1 thẻ `<main>` hiển thị duy nhất** chứa nội dung cốt lõi của trang -> `(C)`.',
        mcqExercise: {
          partLabel: 'Kiểm tra hiểu bài · Landmark',
          options: [
            'Mỗi thẻ <article> bên trong trang đều nên chứa một thẻ <main> riêng.',
            'Thẻ <main> nên nằm bên trong thẻ <header> hoặc <nav>.',
            'Mỗi trang chỉ nên có một thẻ <main> hiển thị duy nhất chứa nội dung cốt lõi, không lặp lại thanh điều hướng chung.',
            'Thẻ <main> hoàn toàn giống <div> nên đặt bao nhiêu lần cũng được.',
          ],
          correctIndex: 2,
          optionExplanations: [
            '(A) Sai: Không được lồng <main> vào bên trong <article>, <aside>, <header>, <footer> hay <nav>.',
            '(B) Sai: <main> phải ngang hàng với <header> và <footer>.',
            '(C) ĐÚNG: Quy chuẩn W3C yêu cầu duy nhất một <main> hiển thị cho phần nội dung chính.',
            '(D) Sai: <main> là landmark ngữ nghĩa quan trọng, không phải container trung tính như <div>.',
          ],
          takeaway: 'Cấu trúc chuẩn: <header> + <main> (duy nhất) + <footer>.',
        },
      },
      {
        id: 'web-01-q3',
        difficulty: 'medium',
        title: 'Câu 3 · Thuộc tính `alt` trên ảnh trang trí vs ảnh nội dung',
        prompt: 'Với một biểu tượng trang trí thuần túy (`<img>`) không mang thêm thông tin mới bên cạnh chữ tiêu đề, cách viết thuộc tính `alt` nào đúng chuẩn WCAG?',
        hint: 'Nếu bỏ hẳn `alt`, trình đọc màn hình sẽ đọc tên file ảnh dài ngoằng!',
        solutionMarkdown: 'Đặt `alt=""` (chuỗi rỗng) để trình đọc màn hình biết đây là ảnh trang trí và bỏ qua gọn gàng -> `(A)`.',
        mcqExercise: {
          partLabel: 'Kiểm tra hiểu bài · WCAG A11y',
          options: [
            'alt="" (chuỗi rỗng) để trình đọc màn hình bỏ qua ảnh trang trí',
            'Xóa hẳn thuộc tính alt khỏi thẻ <img>',
            'alt="image123.png" theo đúng tên tập tin',
            'alt="icon trang trí đẹp mắt"',
          ],
          correctIndex: 0,
          optionExplanations: [
            '(A) ĐÚNG: `alt=""` báo rõ cho screen reader bỏ qua yếu tố trang trí thuần túy.',
            '(B) Sai: Thiếu thuộc tính `alt` khiến screen reader đọc nguyên đường dẫn/tên file gây nhiễu.',
            '(C) Sai: Đọc tên file không giúp ích gì cho người khiếm thị.',
            '(D) Sai: Mô tả thừa thãi cho ảnh chỉ mang tính trang trí.',
          ],
          takeaway: 'Ảnh nội dung -> mô tả ngắn gọn trong `alt`; Ảnh trang trí thuần -> `alt=""`.',
        },
      },
    ],
  },

  {
    id: 'web-02-css3-flexbox-grid',
    trackId: 'web',
    order: 2,
    title: 'Bài 2: CSS3 Flexbox, CSS Grid & Thiết kế Responsive Mobile-First',
    summary:
      'Làm chủ Box Model (`border-box`), phân biệt khi nào dùng Flexbox (1 chiều) vs CSS Grid (2 chiều) và kỹ thuật Responsive không vỡ khung.',
    quickSummary:
      'Hiểu bản chất 1 chiều của Flexbox và lưới 2 chiều của CSS Grid giúp bạn dựng mọi layout hiện đại nhanh gấp 3 lần mà không cần hack `float` hay tính toán `calc()` rối rắm.',
    estimatedMinutes: 30,
    chapterId: 'web-ch1',
    chapterTitle: 'Chặng 1 — Nền tảng Giao diện (HTML5 & CSS3)',
    chapterLabel: 'Chặng 1 · Giao diện chuẩn',
    chapterAccent: 'indigo',
    difficulty: 'Cơ bản',
    theoryMarkdown: `# CSS3 Flexbox, CSS Grid & Responsive Mobile-First

## 1. So sánh Flexbox vs CSS Grid — Chọn đúng công cụ ngay từ đầu

| Tiêu chí | Flexbox (\`display: flex\`) | CSS Grid (\`display: grid\`) |
| --- | --- | --- |
| **Số chiều điều khiển** | **1 chiều** (hàng ngang HOẶC cột dọc) | **2 chiều đồng thời** (cả hàng VÀ cột) |
| **Cách căn kích thước** | Nội dung quyết định bố cục (Content-first) | Lưới quyết định bố cục (Layout-first) |
| **Ứng dụng lý tưởng** | Navbar, nhóm nút, căn giữa, danh sách tag | Trang dashboard, lưới thẻ sản phẩm, bố cục 2 cột sidebar + main |
| **Thuộc tính chủ lực** | \`justify-content, align-items, flex-wrap, gap\` | \`grid-template-columns, repeat(auto-fit, minmax(...)), gap\` |

## 2. Công thức Responsive không vỡ layout
- **Box sizing chuẩn**: \`box-sizing: border-box;\` giúp \`width\` đã bao gồm \`padding\` và \`border\`.
- **Chống tràn flex/grid child**: Khi con bên trong Flex/Grid chứa chữ dài hoặc code, luôn thêm **\`min-width: 0\`** (\`min-w-0\` trong Tailwind) để \`truncate\` / \`overflow-x-auto\` hoạt động!
- **Lưới tự co giãn không cần media query**:
  \`grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));\`
- **Mobile-First**: Viết CSS mặc định cho màn nhỏ trước, rồi mở rộng dần bằng \`@media (min-width: 768px)\` (\`md:\`, \`lg:\`).
`,
    workedExamples: [
      {
        title: 'Ví dụ 1 — Sửa lỗi tràn ngang kinh điển của Flex Child (`min-width: 0`)',
        scenario: 'Một thẻ có tiêu đề rất dài nằm trong `display: flex`, đã gắn `overflow: hidden; text-overflow: ellipsis;` nhưng chữ vẫn đâm thủng viền phải!',
        code: `.row { display: flex; align-items: center; gap: 12px; }\n.content {\n  flex: 1;\n  min-width: 0; /* Chìa khóa cho phép flex item co nhỏ hơn độ rộng nội dung! */\n}\n.title { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }`,
        output: 'Tiêu đề tự động cắt gọn dấu "..." gọn đẹp đúng biên phải ở mọi kích thước màn hình.',
        explanation:
          'Mặc định mọi flex item có `min-width: auto`, nghĩa là trình duyệt không cho nó co nhỏ hơn chiều rộng tự nhiên của đoạn chữ bên trong trừ khi bạn đặt `min-width: 0`.',
      },
      {
        title: 'Ví dụ 2 — Lưới thẻ tự động responsive chỉ với 1 dòng CSS Grid',
        scenario: 'Xây dựng lưới khóa học tự động hiển thị 1 cột trên điện thoại, 2 cột trên tablet và 3–4 cột trên desktop.',
        code: `.course-grid {\n  display: grid;\n  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));\n  gap: 20px;\n}`,
        output: 'Tự động chia số cột tối ưu theo độ rộng container, mọi thẻ đều cao bằng nhau theo từng hàng.',
        explanation:
          '`minmax(280px, 1fr)` đảm bảo mỗi cột không hẹp dưới 280px và tự chia đều khoảng trống còn thừa.',
      },
    ],
    commonPitfalls: [
      'Quên `min-width: 0` trên phần tử con của Flex/Grid khiến chữ dài hoặc khối `<pre>` đẩy vỡ khung ngang.',
      'Nhầm `justify-content` (trục chính Main Axis) và `align-items` (trục phụ Cross Axis) khi chuyển `flex-direction: column`.',
      'Cố định `height: 400px` cứng cho thẻ chứa văn bản động khiến chữ tràn xuống đè lên khối bên dưới trên màn nhỏ.',
    ],
    mindmapNodes: [
      {
        label: 'Box Model & Chống tràn',
        children: ['box-sizing: border-box', 'min-width: 0 cho flex/grid child', 'gap thay vì margin hack'],
      },
      {
        label: 'Flexbox (1 chiều)',
        children: ['Main Axis: justify-content', 'Cross Axis: align-items', 'flex: 1 + shrink-0 cho nút/icon'],
      },
      {
        label: 'CSS Grid (2 chiều) & Responsive',
        children: ['repeat(auto-fit, minmax(260px, 1fr))', 'Mobile-First: mặc định mobile -> md: -> lg:'],
      },
    ],
    exercises: [
      {
        id: 'web-02-q1',
        difficulty: 'easy',
        title: 'Câu 1 · Chọn Flexbox hay CSS Grid',
        prompt: 'Bạn cần dàn trang một khu vực dashboard gồm thanh sidebar cố định 260px bên trái và lưới thẻ 3 cột × 2 hàng thẳng hàng cả ngang lẫn dọc. Công cụ CSS nào phù hợp nhất?',
        hint: 'Bố cục cần căn thẳng đồng thời cả 2 chiều (hàng và cột).',
        solutionMarkdown: 'CSS Grid được thiết kế chuyên biệt cho bố cục 2 chiều (hàng & cột đồng thời) -> `(B)`.',
        mcqExercise: {
          partLabel: 'Kiểm tra hiểu bài · CSS Layout',
          options: [
            'float: left kết hợp clearfix',
            'CSS Grid (display: grid)',
            'position: absolute với tọa độ pixel cố định',
            'display: inline-block',
          ],
          correctIndex: 1,
          optionExplanations: [
            '(A) Sai: Kỹ thuật float đã lỗi thời cho dàn trang phức tạp và rất khó căn cao đều nhau.',
            '(B) ĐÚNG: CSS Grid quản lý chính xác đồng thời cột sidebar và lưới thẻ 2 chiều.',
            '(C) Sai: `position: absolute` tách khỏi luồng tài liệu, dễ đè nhau trên màn hình nhỏ.',
            '(D) Sai: `inline-block` bị khoảng trắng ẩn và không kiểm soát tốt lưới responsive.',
          ],
          takeaway: '1 chiều (navbar/button group) -> Flexbox; 2 chiều (dashboard/card grid) -> CSS Grid.',
        },
      },
      {
        id: 'web-02-q2',
        difficulty: 'medium',
        title: 'Câu 2 · Khắc phục lỗi `text-overflow: ellipsis` không chạy trong Flex',
        prompt: 'Một phần tử con `flex: 1` chứa tiêu đề dài vẫn làm tràn khung ngang dù đã đặt `overflow: hidden; white-space: nowrap; text-overflow: ellipsis`. Thuộc tính nào thường bị thiếu trên phần tử con flex đó?',
        hint: 'Giá trị mặc định `min-width: auto` của flex item ngăn nó co nhỏ hơn độ rộng chữ.',
        solutionMarkdown: 'Thêm `min-width: 0` (`min-w-0`) cho flex item để cho phép co nhỏ hơn chiều rộng nội tại của nội dung -> `(C)`.',
        mcqExercise: {
          partLabel: 'Kiểm tra hiểu bài · Flexbox Debug',
          options: ['z-index: 10', 'flex-shrink: 0', 'min-width: 0', 'display: block'],
          correctIndex: 2,
          optionExplanations: [
            '(A) Sai: z-index chỉ điều khiển thứ tự xếp chồng theo trục Z.',
            '(B) Sai: `flex-shrink: 0` còn CẤM co lại, làm tình trạng tràn tệ hơn.',
            '(C) ĐÚNG: Ghi đè `min-width: auto` mặc định để phần tử co lại vừa khung và kích hoạt dấu "...".',
            '(D) Sai: Không thay đổi được hành vi `min-width: auto` của flex item.',
          ],
          takeaway: 'Gặp Flex child tràn chữ/code -> thêm ngay `min-width: 0` (`min-w-0`).',
        },
      },
      {
        id: 'web-02-q3',
        difficulty: 'medium',
        title: 'Câu 3 · Ý nghĩa của `box-sizing: border-box`',
        prompt: 'Một thẻ có `width: 300px; padding: 20px; border: 2px solid #ccc; box-sizing: border-box;`. Tổng chiều rộng thực tế hiển thị trên màn hình của thẻ đó là bao nhiêu?',
        hint: 'Với `border-box`, padding và border được tính BÊN TRONG `width`.',
        solutionMarkdown: 'Với `box-sizing: border-box`, tổng chiều rộng đúng bằng `width` khai báo là `300px` -> `(A)`.',
        mcqExercise: {
          partLabel: 'Kiểm tra hiểu bài · Box Model',
          options: ['300px', '322px', '340px', '344px'],
          correctIndex: 0,
          optionExplanations: [
            '(A) ĐÚNG: `border-box` gói trọn content + padding + border vào đúng 300px.',
            '(B) Sai: Không cộng một bên padding + border.',
            '(C) Sai: Chỉ tính cho trường hợp `content-box` cộng 2 bên padding chưa có border.',
            '(D) Sai: 344px là kết quả của `box-sizing: content-box` mặc định (300 + 40 + 4).',
          ],
          takeaway: 'Luôn chuẩn hóa `*, *::before, *::after { box-sizing: border-box; }` ở gốc CSS.',
        },
      },
    ],
  },

  // CHẶNG 2 — JAVASCRIPT & TRÌNH DUYỆT
  {
    id: 'web-03-js-async-event-loop',
    trackId: 'web',
    order: 3,
    title: 'Bài 3: JavaScript ES6+, Closure, Async/Await & Kiến trúc Event Loop',
    summary:
      'Hiểu tường tận Call Stack, Microtask Queue (`Promise.then`), Macrotask Queue (`setTimeout`), Closure ứng dụng cho `debounce` và cách xử lý lỗi `async/await`.',
    quickSummary:
      'JavaScript chạy đơn luồng nhưng xử lý bất đồng bộ mượt mà nhờ Event Loop. Quy tắc vàng: **Call Stack cạn → Xả SẠCH Microtask Queue → Lấy 1 Macrotask → Lặp lại**.',
    estimatedMinutes: 35,
    chapterId: 'web-ch2',
    chapterTitle: 'Chặng 2 — JavaScript Hiện đại & Hiệu năng Trình duyệt',
    chapterLabel: 'Chặng 2 · JS & Trình duyệt',
    chapterAccent: 'teal',
    difficulty: 'Trung bình',
    theoryMarkdown: `# JavaScript ES6+, Closure & Event Loop

## 1. Thứ tự thực thi bất đồng bộ trong Event Loop

| Hàng đợi / Ngăn xếp | Tác vụ điển hình | Mức ưu tiên thực thi |
| --- | --- | --- |
| **1. Call Stack (Đồng bộ)** | Code chạy trực tiếp, gọi hàm, vòng lặp | Chạy trước tiên đến khi rỗng hoàn toàn |
| **2. Microtask Queue** | \`Promise.then/catch/finally\`, phần sau \`await\`, \`queueMicrotask\` | **Xả sạch 100%** ngay sau mỗi lượt Call Stack rỗng |
| **3. Macrotask (Task) Queue** | \`setTimeout\`, \`setInterval\`, sự kiện DOM, I/O callback | Chỉ lấy **1 tác vụ** mỗi vòng lặp, sau đó lại xả Microtask |

## 2. Closure & Ứng dụng thực tế
- **Closure** xảy ra khi một hàm con ghi nhớ biến trong phạm vi từ vựng (Lexical Scope) của hàm cha ngay cả khi hàm cha đã trả về.
- Ứng dụng cốt lõi: \`debounce(fn, delay)\` cho ô tìm kiếm, \`memoize(fn)\` lưu cache kết quả, đóng gói biến riêng tư (private state).

## 3. \`async/await\` & Chạy song song tối ưu với \`Promise.all\`
- **Tránh lỗi "Waterfall" chậm gấp đôi**: Nếu 2 request không phụ thuộc nhau, KHÔNG \`await\` nối tiếp mà chạy song song bằng \`const [a, b] = await Promise.all([fetchA(), fetchB()]);\`.
- Lưu ý quan trọng với \`fetch()\`: \`fetch\` chỉ \`reject\` khi mất mạng/lỗi CORS — phản hồi HTTP \`404\` hay \`500\` vẫn \`resolve\`, nên luôn kiểm tra \`if (!res.ok) throw new Error(...)\`!
`,
    workedExamples: [
      {
        title: 'Ví dụ 1 — Đoán chính xác thứ tự output của Event Loop',
        scenario: 'Phân tích đoạn code kinh điển hay gặp khi phỏng vấn Frontend / thi WEB202.',
        code: `console.log('1');\nsetTimeout(() => console.log('2'), 0);\nPromise.resolve().then(() => console.log('3'));\nconsole.log('4');`,
        output: '1 -> 4 -> 3 -> 2',
        explanation:
          'Call Stack in đồng bộ `1` và `4`. Tiếp theo Microtask Queue xả `Promise.then` in `3`. Cuối cùng Macrotask Queue chạy `setTimeout(..., 0)` in `2`.',
      },
      {
        title: 'Ví dụ 2 — Viết hàm `debounce` bằng Closure',
        scenario: 'Giảm số lần gọi API tìm kiếm khi người dùng đang gõ liên tục trên ô input.',
        code: `function debounce(fn, delayMs) {\n  let timerId = null;\n  return (...args) => {\n    if (timerId) clearTimeout(timerId);\n    timerId = setTimeout(() => fn(...args), delayMs);\n  };\n}`,
        output: 'Chỉ gọi API 1 lần sau khi người dùng ngừng gõ đủ `delayMs` mili-giây.',
        explanation:
          'Biến `timerId` được giữ sống qua nhiều lần gọi nhờ cơ chế Closure của hàm trả về.',
      },
    ],
    commonPitfalls: [
      'Nghĩ `setTimeout(fn, 0)` sẽ chạy trước `Promise.then` (thực tế Microtask luôn thắng Macrotask).',
      'Dùng `await` tuần tự cho 2–3 API độc lập thay vì `Promise.all`, làm tăng gấp đôi thời gian chờ người dùng.',
      'Quên kiểm tra `res.ok` sau `await fetch(url)` dẫn tới việc coi phản hồi `404/500` là thành công.',
    ],
    mindmapNodes: [
      {
        label: 'Event Loop 3 tầng',
        children: ['Call Stack đồng bộ chạy hết trước', 'Microtask (Promise/await) xả sạch 100%', 'Macrotask (setTimeout) lấy từng 1 tác vụ'],
      },
      {
        label: 'Closure & ES6+',
        children: ['Lexical Scope giữ biến cho debounce / memoize', 'Destructuring, Spread, Optional Chaining (?.)'],
      },
      {
        label: 'Async & Fetch chuẩn',
        children: ['Promise.all cho các request độc lập', 'Luôn kiểm tra res.ok khi dùng fetch()'],
      },
    ],
    exercises: [
      {
        id: 'web-03-q1',
        difficulty: 'medium',
        title: 'Câu 1 · Thứ tự thực thi Event Loop',
        prompt: 'Đoạn mã JavaScript dưới đây in ra theo thứ tự nào?',
        hint: 'Phân loại từng lệnh vào 3 nhóm: Đồng bộ (Call Stack), Microtask (Promise), Macrotask (setTimeout).',
        solutionMarkdown: 'Đồng bộ `A`, `D` chạy trước -> Microtask `C` -> Macrotask `B` => `A, D, C, B` -> `(B)`.',
        mcqExercise: {
          partLabel: 'Kiểm tra hiểu bài · Event Loop',
          passage:
            "console.log('A');\nsetTimeout(() => console.log('B'), 0);\nPromise.resolve().then(() => console.log('C'));\nconsole.log('D');",
          options: ['A, B, C, D', 'A, D, C, B', 'A, D, B, C', 'A, C, D, B'],
          correctIndex: 1,
          optionExplanations: [
            '(A) Sai: `setTimeout` không chạy đồng bộ ngay lập tức.',
            '(B) ĐÚNG: Call Stack (`A`, `D`) -> Microtask (`C`) -> Macrotask (`B`).',
            '(C) Sai: Microtask (`Promise.then`) luôn ưu tiên chạy trước Macrotask (`setTimeout`).',
            '(D) Sai: `Promise.then` là bất đồng bộ nên phải đợi `console.log("D")` chạy xong.',
          ],
          takeaway: 'Luôn nhớ thứ tự: Đồng bộ -> Microtask -> Macrotask.',
        },
      },
      {
        id: 'web-03-q2',
        difficulty: 'medium',
        title: 'Câu 2 · Hành vi xử lý lỗi của `fetch()`',
        prompt: 'Khi `await fetch("/api/item/999")` nhận về mã trạng thái HTTP `404 Not Found` từ server, khối `try / catch` sẽ hành xử thế nào?',
        hint: '`fetch()` chỉ xem lỗi mạng là rejection hay coi cả 404/500 là rejection?',
        solutionMarkdown: '`fetch()` vẫn resolve bình thường với `res.ok === false` và `res.status === 404`, KHÔNG tự nhảy vào `catch` -> `(C)`.',
        mcqExercise: {
          partLabel: 'Kiểm tra hiểu bài · Fetch API',
          options: [
            'Tự động ném ngoại lệ nhảy thẳng vào khối catch.',
            'Treo vô hạn không bao giờ resolve hay reject.',
            'Vẫn resolve bình thường với res.ok === false; cần tự kiểm tra if (!res.ok) để throw lỗi.',
            'Tự động thử gọi lại 3 lần trước khi trả về null.',
          ],
          correctIndex: 2,
          optionExplanations: [
            '(A) Sai: Đây là hành vi của Axios, KHÔNG phải `fetch()` gốc của trình duyệt.',
            '(B) Sai: Server đã trả phản hồi HTTP 404 nên Promise đã hoàn tất.',
            '(C) ĐÚNG: `fetch()` chỉ reject khi gặp lỗi mạng/CORS; mọi phản hồi HTTP 4xx/5xx đều resolve với `res.ok === false`.',
            '(D) Sai: `fetch()` không tự động retry.',
          ],
          takeaway: 'Luôn viết `if (!res.ok) throw new Error(...)` ngay sau `await fetch(...)`.',
        },
      },
      {
        id: 'web-03-q3',
        difficulty: 'easy',
        title: 'Câu 3 · Tối ưu 2 API độc lập bằng `Promise.all`',
        prompt: 'API `/api/profile` mất 300ms và API `/api/notifications` mất 400ms (không phụ thuộc nhau). Nếu gọi bằng `await Promise.all([fetchProfile(), fetchNotifs()])`, tổng thời gian chờ xấp xỉ bao lâu?',
        hint: 'Hai request được gửi đi song song cùng một thời điểm.',
        solutionMarkdown: 'Chạy song song nên thời gian hoàn tất bằng thời gian của request lâu nhất: xấp xỉ `400ms` (thay vì 700ms tuần tự) -> `(B)`.',
        mcqExercise: {
          partLabel: 'Kiểm tra hiểu bài · Async Performance',
          options: ['~300ms', '~400ms', '~700ms', '~1200ms'],
          correctIndex: 1,
          optionExplanations: [
            '(A) Sai: Phải đợi cả request 400ms hoàn tất thì `Promise.all` mới trả về.',
            '(B) ĐÚNG: Tổng thời gian bằng `max(300ms, 400ms) ≈ 400ms`.',
            '(C) Sai: 700ms xảy ra khi `await` nối tiếp tuần tự từng cái (waterfall).',
            '(D) Sai: Không nhân thời gian của hai request.',
          ],
          takeaway: 'Request độc lập nhau -> gom vào `Promise.all` để cắt giảm mạnh thời gian tải trang.',
        },
      },
    ],
  },

  {
    id: 'web-04-dom-browser-perf',
    trackId: 'web',
    order: 4,
    title: 'Bài 4: DOM, Event Delegation, Chu trình Render & Core Web Vitals',
    summary:
      'Hiểu Event Bubbling & Delegation, tránh Layout Thrashing (Reflow/Repaint) và tối ưu 3 chỉ số Core Web Vitals (LCP, INP, CLS).',
    quickSummary:
      'Một trang web chạy mượt 60fps không nằm ở mã phức tạp mà ở việc tôn trọng **Critical Rendering Path**: chỉ animate các thuộc tính Compositor (`transform`, `opacity`), ủy quyền sự kiện lên phần tử cha và đặt sẵn kích thước ảnh để triệt tiêu giật nhảy CLS.',
    estimatedMinutes: 30,
    chapterId: 'web-ch2',
    chapterTitle: 'Chặng 2 — JavaScript Hiện đại & Hiệu năng Trình duyệt',
    chapterLabel: 'Chặng 2 · JS & Trình duyệt',
    chapterAccent: 'teal',
    difficulty: 'Trung bình',
    theoryMarkdown: `# DOM, Chu trình Render & Hiệu năng Trình duyệt

## 1. Critical Rendering Path (Đường render 5 bước)
\`HTML → DOM\` + \`CSS → CSSOM\` ⇒ \`Render Tree\` ⇒ **\`Layout (Reflow)\`** ⇒ **\`Paint (Repaint)\`** ⇒ **\`Composite (GPU)\`**

- **Đắt đỏ nhất (Gây giật lag)**: Thay đổi \`width, height, top, left, margin, font-size\` ép trình duyệt tính lại **Layout + Paint** toàn vùng.
- **Mượt 60fps (GPU Compositor)**: Chỉ animate **\`transform\`** và **\`opacity\`** (bỏ qua hoàn toàn Layout & Paint!).

## 2. Bộ 3 chỉ số Core Web Vitals chuẩn Google

| Chỉ số | Đo lường điều gì? | Ngưỡng Xanh (Tốt) | Cách tối ưu thực chiến |
| --- | --- | --- | --- |
| **LCP** *(Largest Contentful Paint)* | Tốc độ hiển thị phần tử lớn nhất màn đầu | **≤ 2.5 giây** | Preload ảnh hero, nén ảnh WebP/AVIF, tránh render-blocking JS |
| **INP** *(Interaction to Next Paint)* | Độ trễ phản hồi khi người dùng bấm/gõ | **≤ 200 ms** | Chia nhỏ tác vụ JS nặng, dùng debounce, tránh re-render thừa |
| **CLS** *(Cumulative Layout Shift)* | Độ xô lệch bố cục bất ngờ khi tải trang | **≤ 0.1** | Khai báo rõ \`width/height\` hoặc \`aspect-ratio\` cho ảnh & khung tải |

## 3. Event Delegation (Ủy quyền sự kiện)
Thay vì gắn 1.000 listener \`click\` lên 1.000 dòng \`<li>\`, hãy gắn **1 listener duy nhất** lên \`<ul>\` cha và dùng \`event.target.closest('li')\` để xác định dòng vừa bấm — tiết kiệm RAM và tự hoạt động cho phần tử thêm mới sau này!
`,
    workedExamples: [
      {
        title: 'Ví dụ 1 — Tối ưu Animation: `transform` vs `left/top`',
        scenario: 'Cần trượt một thanh thông báo 200px sang phải mượt mà trên cả điện thoại cấu hình thấp.',
        code: `/* ❌ Gây Layout + Paint liên tục mỗi khung hình */\n.toast-slow { transition: left 200ms ease; left: 200px; }\n\n/* ✅ Chạy thẳng trên GPU Compositor 60fps */\n.toast-fast { transition: transform 200ms cubic-bezier(0.16, 1, 0.3, 1); transform: translateX(200px); }`,
        output: 'Chuyển động mượt 60fps, không gây drop frame và ít hao pin hơn hẳn.',
        explanation:
          'Thuộc tính `transform` không làm thay đổi hình học của các phần tử xung quanh nên trình duyệt không cần tính lại Layout.',
      },
      {
        title: 'Ví dụ 2 — Event Delegation trên danh sách động',
        scenario: 'Xử lý click xóa cho danh sách hàng trăm task có thể thêm/xóa liên tục.',
        code: `listEl.addEventListener('click', (e) => {\n  const delBtn = e.target.closest('button[data-delete-id]');\n  if (!delBtn) return;\n  removeItem(delBtn.dataset.deleteId);\n});`,
        output: 'Chỉ dùng đúng 1 listener cho toàn bộ danh sách, không rò rỉ bộ nhớ.',
        explanation:
          'Dựa vào cơ chế nổi bọt (Event Bubbling) của DOM kết hợp `.closest()` để bắt chính xác nút bấm kể cả khi người dùng bấm vào icon SVG bên trong nút.',
      },
    ],
    commonPitfalls: [
      'Gây Layout Thrashing: đọc `el.offsetHeight` rồi lập tức ghi `el.style.width` bên trong vòng lặp `for` khiến trình duyệt phải tính Layout cưỡng bức hàng trăm lần.',
      'Để thẻ `<img>` không có `aspect-ratio` hoặc `width/height` khiến trang web nhảy giật (CLS cao) ngay khi ảnh tải xong.',
      'Dùng `e.target` trực tiếp trong Event Delegation mà quên `.closest()`, dẫn đến bấm vào icon con bên trong `<button>` thì bị trượt sự kiện.',
    ],
    mindmapNodes: [
      {
        label: 'Critical Rendering Path',
        children: ['DOM + CSSOM -> Render Tree -> Layout -> Paint -> Composite', 'Chỉ animate transform & opacity (GPU)'],
      },
      {
        label: 'Core Web Vitals',
        children: ['LCP ≤ 2.5s (tải hero nhanh)', 'INP ≤ 200ms (phản hồi mượt)', 'CLS ≤ 0.1 (không nhảy layout)'],
      },
      {
        label: 'DOM Event Delegation',
        children: ['1 listener trên phần tử cha nhờ Event Bubbling', 'Dùng e.target.closest(...) bắt chính xác phần tử'],
      },
    ],
    exercises: [
      {
        id: 'web-04-q1',
        difficulty: 'easy',
        title: 'Câu 1 · Thuộc tính CSS tối ưu cho Animation 60fps',
        prompt: 'Cặp thuộc tính CSS nào có thể animate mượt trên tầng Compositor (GPU) mà KHÔNG kích hoạt lại Layout (Reflow)?',
        hint: 'Nhớ 2 thuộc tính vàng không làm thay đổi kích thước/vị trí dòng chảy tài liệu.',
        solutionMarkdown: '`transform` và `opacity` được xử lý trực tiếp trên tầng Compositor -> `(C)`.',
        mcqExercise: {
          partLabel: 'Kiểm tra hiểu bài · Rendering',
          options: [
            'width và height',
            'top và margin-left',
            'transform và opacity',
            'padding và border-width',
          ],
          correctIndex: 2,
          optionExplanations: [
            '(A) Sai: Đổi kích thước hộp ép chạy lại toàn bộ Layout và Paint.',
            '(B) Sai: Đổi `top/margin-left` kích hoạt Reflow liên tục mỗi frame.',
            '(C) ĐÚNG: Chỉ chạy tầng Composite (GPU), mượt 60fps.',
            '(D) Sai: Đổi padding/border thay đổi hình học hộp gây Reflow.',
          ],
          takeaway: 'Animate mượt = chỉ động vào `transform` và `opacity`.',
        },
      },
      {
        id: 'web-04-q2',
        difficulty: 'medium',
        title: 'Câu 2 · Xử lý lỗi nhảy bố cục (CLS)',
        prompt: 'Người dùng chuẩn bị bấm vào nút "Xác nhận", nhưng một banner ảnh phía trên vừa tải xong đẩy nút tụt xuống khiến họ bấm nhầm. Chỉ số Core Web Vitals nào bị ảnh hưởng trực tiếp và cách khắc phục chuẩn nhất là gì?',
        hint: 'Hiện tượng xô lệch giao diện bất ngờ khi tài nguyên tải muộn.',
        solutionMarkdown: 'Đó là **CLS (Cumulative Layout Shift)**; cách khắc phục là giữ chỗ trước bằng `width/height` hoặc `aspect-ratio` cho khung ảnh -> `(A)`.',
        mcqExercise: {
          partLabel: 'Kiểm tra hiểu bài · Core Web Vitals',
          options: [
            'CLS — Khai báo sẵn width/height hoặc aspect-ratio cho khung ảnh',
            'LCP — Tăng thời gian setTimeout cho nút bấm',
            'INP — Đổi ảnh sang định dạng BMP không nén',
            'TTFB — Xóa bỏ thẻ <button>',
          ],
          correctIndex: 0,
          optionExplanations: [
            '(A) ĐÚNG: Giữ chỗ sẵn trước khi ảnh tải giúp trình duyệt không bao giờ xô đẩy phần tử bên dưới.',
            '(B) Sai: LCP đo tốc độ tải phần tử lớn nhất, không phải độ xô lệch.',
            '(C) Sai: INP đo độ trễ phản hồi tương tác.',
            '(D) Sai: TTFB đo thời gian nhận byte đầu tiên từ server.',
          ],
          takeaway: 'Triệt tiêu CLS: luôn đặt sẵn `aspect-ratio` / `width & height` cho ảnh, video và skeleton.',
        },
      },
      {
        id: 'web-04-q3',
        difficulty: 'medium',
        title: 'Câu 3 · Bản chất của Event Delegation',
        prompt: 'Vì sao kỹ thuật Event Delegation (gắn 1 listener trên thẻ `<ul>` thay vì 500 thẻ `<li>`) hoạt động được?',
        hint: 'Khi click vào phần tử con, sự kiện đi ngược lên các phần tử cha theo cơ chế nào?',
        solutionMarkdown: 'Nhờ cơ chế **Event Bubbling** (sự kiện nổi bọt từ phần tử đích lên các phần tử tổ tiên) -> `(D)`.',
        mcqExercise: {
          partLabel: 'Kiểm tra hiểu bài · DOM Events',
          options: [
            'Vì trình duyệt tự sao chép listener xuống từng thẻ <li>.',
            'Vì CSS kế thừa thuộc tính sự kiện.',
            'Vì Promise tự động gom các sự kiện click.',
            'Vì cơ chế Event Bubbling đưa sự kiện từ phần tử con nổi lên phần tử cha.',
          ],
          correctIndex: 3,
          optionExplanations: [
            '(A) Sai: Trình duyệt không sao chép listener; chỉ có đúng 1 listener trên thẻ cha.',
            '(B) Sai: CSS không liên quan đến truyền sự kiện DOM.',
            '(C) Sai: Không liên quan đến Promise.',
            '(D) ĐÚNG: Event Bubbling giúp phần tử cha nhận được sự kiện phát sinh từ bất kỳ con/cháu nào bên trong.',
          ],
          takeaway: 'Event Delegation = Event Bubbling + `e.target.closest(selector)`.',
        },
      },
    ],
  },

  // CHẶNG 3 — TYPESCRIPT & REACT
  {
    id: 'web-05-typescript-safety',
    trackId: 'web',
    order: 5,
    title: 'Bài 5: TypeScript An toàn kiểu, Discriminated Unions & Generics',
    summary:
      'Phân biệt `unknown` vs `any`, thiết kế trạng thái UI chống bug bằng Discriminated Union và tái sử dụng logic an toàn với Generics.',
    quickSummary:
      'TypeScript không chỉ để "thêm dấu hai chấm" — sức mạnh thật sự nằm ở **thu hẹp kiểu (Type Narrowing)** và **Discriminated Union**, giúp trình biên dịch ngăn chặn hoàn toàn các trạng thái vô lý (ví dụ vừa `isLoading: true` vừa có `error`) ngay lúc viết code!',
    estimatedMinutes: 35,
    chapterId: 'web-ch3',
    chapterTitle: 'Chặng 3 — TypeScript & Kiến trúc React Hiện đại',
    chapterLabel: 'Chặng 3 · TS & React',
    chapterAccent: 'violet',
    difficulty: 'Trung bình',
    theoryMarkdown: `# TypeScript An toàn kiểu & Kiến trúc Kiểu Dữ liệu

## 1. So sánh \`unknown\` vs \`any\` & Các kiểu tiện ích cốt lõi

| Kiểu / Utility | Ý nghĩa | Khi nào nên dùng |
| --- | --- | --- |
| **\`any\`** | Tắt hoàn toàn kiểm tra kiểu (nguy hiểm!) | Hạn chế tối đa; dễ gây lỗi runtime \`Cannot read properties of undefined\` |
| **\`unknown\`** | An toàn kiểu: **bắt buộc kiểm tra kiểu** (\`typeof\`, \`in\`) trước khi dùng | Dữ liệu từ API ngoài, \`JSON.parse\`, khối \`catch (err: unknown)\` |
| **\`Partial<T>\`** | Biến mọi thuộc tính của \`T\` thành tùy chọn (\`?\`) | Hàm cập nhật một phần (\`updateUser(id, patch: Partial<User>)\`) |
| **\`Pick<T, K>\` / \`Omit<T, K>\`** | Chọn hoặc loại bỏ một nhóm thuộc tính từ \`T\` | Tạo kiểu DTO đầu vào (\`Omit<User, 'id' | 'createdAt'>\`) |
| **\`Record<K, V>\`** | Ánh xạ khóa kiểu \`K\` sang giá trị kiểu \`V\` | Từ điển cấu hình theo enum/union |

## 2. Discriminated Union — Mẫu thiết kế trạng thái UI không thể sai
Thay vì 3 cờ rời rạc \`{ loading: boolean; data?: T; error?: string }\` dễ mâu thuẫn, hãy dùng một trường phân biệt \`status\`:
\`\`\`ts
type AsyncState<T> =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; data: T }
  | { status: 'error'; message: string };
\`\`\`
Khi kiểm tra \`if (state.status === 'success')\`, TypeScript tự động thu hẹp và biết chắc \`state.data\` tồn tại với kiểu \`T\`!
`,
    workedExamples: [
      {
        title: 'Ví dụ 1 — Xử lý lỗi an toàn với `unknown` trong khối `catch`',
        scenario: 'Lấy thông điệp lỗi từ `catch (err)` mà không dùng `any`.',
        code: `function getErrorMessage(err: unknown): string {\n  if (err instanceof Error) return err.message;\n  if (typeof err === 'string') return err;\n  return 'Đã xảy ra lỗi không xác định';\n}`,
        output: 'Trình biên dịch đảm bảo 100% không bao giờ crash khi truy cập `.message` trên giá trị không phải Error.',
        explanation:
          'Dùng `unknown` ép lập trình viên kiểm tra kiểu tại runtime trước khi đọc thuộc tính.',
      },
      {
        title: 'Ví dụ 2 — Hàm Generic `groupBy` tái sử dụng cho mọi kiểu mảng',
        scenario: 'Gom nhóm danh sách bất kỳ theo một khóa trả về từ hàm chọn.',
        code: `function groupBy<T, K extends string>(items: T[], getKey: (item: T) => K): Record<K, T[]> {\n  return items.reduce((acc, item) => {\n    const key = getKey(item);\n    (acc[key] ??= []).push(item);\n    return acc;\n  }, {} as Record<K, T[]>);\n}`,
        output: 'Giữ nguyên 100% kiểu phần tử `T` đầu ra mà không cần ép kiểu thủ công.',
        explanation:
          'Generics `<T, K extends string>` giúp 1 hàm duy nhất phục vụ an toàn cho mọi entity (Lesson, Task, Exam).',
      },
    ],
    commonPitfalls: [
      'Lạm dụng `as SomeType` (Type Assertion) để "bịt miệng" trình biên dịch thay vì kiểm tra dữ liệu thật sự.',
      'Dùng `any` cho phản hồi API làm mất toàn bộ lợi ích gợi ý code và bắt lỗi sớm của TypeScript.',
      'Khai báo nhiều cờ boolean độc lập (`isLoading`, `isError`, `isSuccess`) tạo ra các tổ hợp trạng thái bất khả thi.',
    ],
    mindmapNodes: [
      {
        label: 'An toàn kiểu nền tảng',
        children: ['Ưu tiên unknown thay cho any', 'Type Narrowing: typeof, instanceof, in'],
      },
      {
        label: 'Discriminated Unions',
        children: ['Trường tag phân biệt (status: "loading" | "success" | "error")', 'Loại bỏ trạng thái UI mâu thuẫn'],
      },
      {
        label: 'Generics & Utility Types',
        children: ['Partial<T>, Pick<T, K>, Omit<T, K>, Record<K, V>', 'Hàm & Component tổng quát <T>'],
      },
    ],
    exercises: [
      {
        id: 'web-05-q1',
        difficulty: 'easy',
        title: 'Câu 1 · Khác biệt cốt lõi giữa `unknown` và `any`',
        prompt: 'Vì sao TypeScript khuyến nghị dùng `unknown` thay cho `any` đối với dữ liệu chưa rõ cấu trúc (như kết quả `JSON.parse`)?',
        hint: 'Trình biên dịch có cho phép gọi `.toUpperCase()` trực tiếp trên biến kiểu `unknown` không?',
        solutionMarkdown: '`unknown` bắt buộc bạn phải kiểm tra/thu hẹp kiểu trước khi thao tác, còn `any` tắt luôn bộ kiểm tra kiểu -> `(B)`.',
        mcqExercise: {
          partLabel: 'Kiểm tra hiểu bài · TypeScript',
          options: [
            'unknown giúp code chạy nhanh hơn ở trình duyệt.',
            'unknown bắt buộc phải thu hẹp kiểu (type narrowing) trước khi truy cập thuộc tính/phương thức, tránh lỗi runtime.',
            'unknown tự động chuyển mọi kiểu sang string.',
            'unknown và any hoạt động hoàn toàn giống nhau.',
          ],
          correctIndex: 1,
          optionExplanations: [
            '(A) Sai: TypeScript bị xóa bỏ hoàn toàn khi biên dịch sang JavaScript nên không đổi tốc độ runtime.',
            '(B) ĐÚNG: `unknown` là "top type" an toàn, ép kiểm tra kiểu trước khi sử dụng.',
            '(C) Sai: TypeScript không tự chuyển đổi kiểu dữ liệu lúc chạy.',
            '(D) Sai: `any` cho phép làm mọi thứ không kiểm tra; `unknown` thì ngược lại.',
          ],
          takeaway: 'Luôn chọn `unknown` + Type Guard thay cho `any`.',
        },
      },
      {
        id: 'web-05-q2',
        difficulty: 'medium',
        title: 'Câu 2 · Chọn Utility Type chuẩn',
        prompt: 'Cho `interface Course { id: string; title: string; credits: number; }`. Khi tạo kiểu cho form **tạo mới** khóa học (chưa có `id` vì server tự sinh), Utility Type nào gọn và chuẩn nhất?',
        hint: 'Muốn giữ toàn bộ thuộc tính của `Course` NGOẠI TRỪ `id`.',
        solutionMarkdown: '`Omit<Course, "id">` giữ nguyên `title` và `credits` bắt buộc, đồng thời loại bỏ `id` -> `(C)`.',
        mcqExercise: {
          partLabel: 'Kiểm tra hiểu bài · Utility Types',
          options: [
            'Partial<Course>',
            'Pick<Course, "id">',
            'Omit<Course, "id">',
            'Readonly<Course>',
          ],
          correctIndex: 2,
          optionExplanations: [
            '(A) Sai: `Partial` làm `title` và `credits` thành tùy chọn (có thể bỏ trống) và vẫn giữ `id`.',
            '(B) Sai: `Pick<Course, "id">` chỉ giữ lại duy nhất `id` — ngược yêu cầu.',
            '(C) ĐÚNG: Loại bỏ `id`, giữ nguyên tính bắt buộc của `title` và `credits`.',
            '(D) Sai: `Readonly` chỉ ngăn gán lại giá trị, vẫn yêu cầu `id`.',
          ],
          takeaway: 'Tạo DTO tạo mới bỏ trường hệ thống sinh -> dùng `Omit<Entity, "id" | "createdAt">`.',
        },
      },
      {
        id: 'web-05-q3',
        difficulty: 'medium',
        title: 'Câu 3 · Sức mạnh của Discriminated Union',
        prompt: 'Lợi ích lớn nhất khi mô hình hóa state gọi API bằng Discriminated Union (`status: "loading" | "success" | "error"`) là gì?',
        hint: 'Nghĩ đến sự kết hợp giữa các trạng thái loại trừ lẫn nhau và khả năng suy luận của TypeScript.',
        solutionMarkdown: 'Ngăn chặn trạng thái bất khả thi (như vừa loading vừa error) và cho phép TypeScript tự động thu hẹp kiểu `data` khi `status === "success"` -> `(A)`.',
        mcqExercise: {
          partLabel: 'Kiểm tra hiểu bài · Type Design',
          options: [
            'Ngăn trạng thái mâu thuẫn và giúp TypeScript tự thu hẹp chính xác trường dữ liệu theo từng nhánh status.',
            'Tự động gửi lại API khi gặp lỗi mạng.',
            'Giảm dung lượng tệp bundle JavaScript đi 50%.',
            'Loại bỏ hoàn toàn nhu cầu dùng try/catch.',
          ],
          correctIndex: 0,
          optionExplanations: [
            '(A) ĐÚNG: Thiết kế "Make impossible states impossible" là nguyên tắc vàng của TypeScript hiện đại.',
            '(B) Sai: Kiểu dữ liệu không thay đổi logic mạng.',
            '(C) Sai: Kiểu TypeScript không tồn tại trong bundle JS.',
            '(D) Sai: Vẫn cần bắt lỗi ở tầng gọi API để chuyển sang `{ status: "error", message }`.',
          ],
          takeaway: 'Dùng Discriminated Union cho mọi trạng thái máy hữu hạn (loading / success / error).',
        },
      },
    ],
  },

  {
    id: 'web-06-react-hooks-state',
    trackId: 'web',
    order: 6,
    title: 'Bài 6: React Component, Hooks (`useState / useEffect / useMemo`) & Quản lý State',
    summary:
      'Hiểu luồng dữ liệu một chiều, tính bất biến (Immutability), cleanup trong `useEffect`, ổn định `key` khi render danh sách và tránh lạm dụng Effect.',
    quickSummary:
      'Hầu hết bug React khó chịu (state cũ / stale closure, vòng lặp vô hạn, mất nội dung input trong list) đều xuất phát từ 3 nguyên nhân: **mutate state trực tiếp**, **thiếu cleanup trong `useEffect`**, và **dùng `index` làm `key`** cho danh sách có thêm/xóa.',
    estimatedMinutes: 35,
    chapterId: 'web-ch3',
    chapterTitle: 'Chặng 3 — TypeScript & Kiến trúc React Hiện đại',
    chapterLabel: 'Chặng 3 · TS & React',
    chapterAccent: 'violet',
    difficulty: 'Trung bình',
    theoryMarkdown: `# React Component, Hooks & Quản lý State chuẩn mực

## 1. Bảng vai trò cốt lõi của các React Hooks

| Hook | Vai trò chính | Lưu ý tránh sai kinh điển |
| --- | --- | --- |
| **\`useState\`** | Lưu trạng thái làm component re-render khi đổi | Khi cập nhật dựa trên giá trị cũ -> dùng **functional update** \`setCount(c => c + 1)\` |
| **\`useEffect\`** | Đồng bộ component với **hệ thống bên ngoài** (API, timer, subscription) | Luôn trả về hàm **cleanup** (\`clearInterval\`, \`AbortController\`); **không** dùng để tính giá trị phái sinh! |
| **\`useMemo\`** | Ghi nhớ kết quả tính toán nặng giữa các lần render | Dùng cho lọc/sắp xếp danh sách lớn; tính toán đơn giản tính trực tiếp trong render là đủ |
| **\`useRef\`** | Giữ tham chiếu DOM hoặc giá trị bền vững **không gây re-render** | Không đọc/ghi \`ref.current\` trực tiếp làm dữ liệu hiển thị thay cho state |

## 2. Nguyên tắc "Derived State" — Đừng tạo \`useState\` + \`useEffect\` thừa!
- ❌ **Sai**: Lưu \`items\` vào state, rồi tạo thêm state \`filteredItems\` và dùng \`useEffect\` để đồng bộ mỗi khi \`query\` đổi (gây 2 lần render thừa!).
- ✅ **Đúng**: Tính thẳng trong thân render (hoặc bọc \`useMemo\`): \`const filteredItems = useMemo(() => items.filter(...), [items, query]);\`.

## 3. Quy tắc \`key\` trong danh sách
- Dùng **ID ổn định, duy nhất** của dữ liệu (\`key={lesson.id}\`).
- Tránh \`key={index}\` khi danh sách có thể **sắp xếp, lọc hoặc xóa ở giữa**, vì React sẽ gắn nhầm state nội bộ của phần tử cũ sang phần tử mới đứng cùng vị trí!
`,
    workedExamples: [
      {
        title: 'Ví dụ 1 — Chống Race Condition trong `useEffect` bằng `AbortController`',
        scenario: 'Người dùng chuyển nhanh từ môn A sang môn B; nếu request môn A trả về muộn hơn môn B sẽ ghi đè dữ liệu sai lên màn hình!',
        code: `useEffect(() => {\n  const controller = new AbortController();\n  fetch(\`/api/courses/\${courseId}\`, { signal: controller.signal })\n    .then((r) => r.json())\n    .then((data) => setCourse(data))\n    .catch((err) => {\n      if (err.name !== 'AbortError') setError(err.message);\n    });\n  return () => controller.abort(); // Hủy request cũ ngay khi courseId đổi!\n}, [courseId]);`,
        output: 'Luôn hiển thị đúng dữ liệu của `courseId` mới nhất, không bao giờ bị request cũ ghi đè.',
        explanation:
          'Hàm cleanup chạy trước khi effect mới khởi chạy (hoặc khi unmount), hủy bỏ ngay request lỗi thời.',
      },
      {
        title: 'Ví dụ 2 — Cập nhật bất biến (Immutable) mảng trong `useState`',
        scenario: 'Đánh dấu hoàn thành 1 bài học theo `id` mà không làm đột biến mảng gốc.',
        code: `setLessons((prev) =>\n  prev.map((item) =>\n    item.id === targetId ? { ...item, completed: !item.completed } : item\n  )\n);`,
        output: 'React nhận diện tham chiếu mảng mới và re-render chính xác.',
        explanation:
          'Sửa trực tiếp `lessons[i].completed = true; setLessons(lessons);` sẽ KHÔNG kích hoạt re-render vì tham chiếu mảng không đổi (`Object.is(prev, next) === true`).',
      },
    ],
    commonPitfalls: [
      'Gọi `setCount(count + 1)` nhiều lần liên tiếp trong cùng 1 sự kiện mà không dùng functional updater `setCount(c => c + 1)`.',
      'Bỏ quên dependency trong mảng `useEffect` (dẫn tới Stale Closure đọc mãi giá trị cũ) hoặc đặt object/hàm mới tạo mỗi render vào dependency gây vòng lặp vô hạn.',
      'Dùng `useEffect` để đồng bộ dữ liệu phái sinh (như tổng điểm, danh sách đã lọc) thay vì tính trực tiếp trong render.',
    ],
    mindmapNodes: [
      {
        label: 'State & Tính bất biến',
        children: ['Functional update: setX(prev => ...)', 'Tạo mảng/object mới khi cập nhật (.map, .filter, spread)', 'Derived state -> tính thẳng trong render / useMemo'],
      },
      {
        label: 'useEffect chuẩn mực',
        children: ['Chỉ dùng để đồng bộ hệ thống ngoài (fetch, timer, event)', 'Luôn viết cleanup (AbortController, clearInterval)'],
      },
      {
        label: 'Danh sách & Hiệu năng',
        children: ['key={item.id} ổn định, tránh key={index} cho list động', 'useRef cho DOM / biến không cần re-render'],
      },
    ],
    exercises: [
      {
        id: 'web-06-q1',
        difficulty: 'easy',
        title: 'Câu 1 · Functional Update trong `useState`',
        prompt: 'Nếu `count` đang bằng `0` và trong 1 hàm `onClick` ta gọi 2 dòng liên tiếp: `setCount(c => c + 1); setCount(c => c + 1);` thì sau khi React render lại, `count` có giá trị bao nhiêu?',
        hint: 'Mỗi hàm updater nhận giá trị mới nhất vừa được xếp hàng trước đó.',
        solutionMarkdown: 'Nhờ dùng functional update `c => c + 1`, lần 1 tăng 0 -> 1, lần 2 nhận 1 -> 2 => kết quả bằng `2` -> `(C)`.',
        mcqExercise: {
          partLabel: 'Kiểm tra hiểu bài · React State',
          options: ['0', '1', '2', 'Gây lỗi vòng lặp vô hạn'],
          correctIndex: 2,
          optionExplanations: [
            '(A) Sai: State được cập nhật bình thường.',
            '(B) Sai: `1` chỉ xảy ra nếu viết `setCount(count + 1); setCount(count + 1);` (cả 2 cùng đọc `count = 0` của render hiện tại).',
            '(C) ĐÚNG: Functional updater nối tiếp giá trị mới nhất trong hàng đợi batching.',
            '(D) Sai: Gọi trong event handler `onClick` không gây vòng lặp render.',
          ],
          takeaway: 'Cập nhật state phụ thuộc state cũ -> luôn dùng `setState(prev => ...)`.',
        },
      },
      {
        id: 'web-06-q2',
        difficulty: 'medium',
        title: 'Câu 2 · Khi nào KHÔNG nên dùng `useEffect`?',
        prompt: 'Trong component hiển thị danh sách `lessons` và từ khóa `searchQuery`, cách nào chuẩn React nhất để tạo danh sách `visibleLessons` đã lọc?',
        hint: '`visibleLessons` hoàn toàn có thể tính trực tiếp từ `lessons` và `searchQuery`.',
        solutionMarkdown: 'Tính trực tiếp trong render (hoặc dùng `useMemo`) thay vì tạo state phụ và `useEffect` -> `(B)`.',
        mcqExercise: {
          partLabel: 'Kiểm tra hiểu bài · React Best Practices',
          options: [
            'Tạo state riêng visibleLessons rồi dùng useEffect gọi setVisibleLessons mỗi khi searchQuery đổi.',
            'Tính trực tiếp trong render (hoặc bọc trong useMemo nếu danh sách lớn) từ lessons và searchQuery.',
            'Lưu visibleLessons vào window.localStorage rồi đọc lại bằng setInterval.',
            'Sửa trực tiếp mảng lessons gốc bằng lessons.splice().',
          ],
          correctIndex: 1,
          optionExplanations: [
            '(A) Sai (anti-pattern): Gây thừa 1 lần re-render không cần thiết và dễ lệch đồng bộ.',
            '(B) ĐÚNG: Dữ liệu phái sinh (Derived State) nên tính ngay trong pha render.',
            '(C) Sai: Vừa phức tạp vừa lãng phí tài nguyên.',
            '(D) Sai: Mutate mảng gốc phá vỡ tính bất biến của React.',
          ],
          takeaway: 'Nếu tính được từ props/state sẵn có trong lúc render -> KHÔNG tạo thêm `useState` + `useEffect`!',
        },
      },
      {
        id: 'web-06-q3',
        difficulty: 'medium',
        title: 'Câu 3 · Vai trò của hàm cleanup trong `useEffect`',
        prompt: 'Điều gì xảy ra nếu bạn khởi tạo `setInterval` hoặc `window.addEventListener("keydown", ...)` trong `useEffect` mà KHÔNG trả về hàm cleanup?',
        hint: 'Nghĩ xem chuyện gì xảy ra khi component bị gỡ bỏ (unmount) rồi gắn lại nhiều lần.',
        solutionMarkdown: 'Timer hoặc listener cũ vẫn tiếp tục chạy ngầm gây **rò rỉ bộ nhớ (memory leak)** và nhân đôi sự kiện -> `(A)`.',
        mcqExercise: {
          partLabel: 'Kiểm tra hiểu bài · useEffect Cleanup',
          options: [
            'Gây rò rỉ bộ nhớ (memory leak) và kích hoạt lặp nhiều lần khi component mount/unmount nhiều lượt.',
            'React tự động hủy mọi setInterval và window listener nên không ảnh hưởng.',
            'Trình biên dịch TypeScript sẽ báo lỗi không cho build.',
            'Component sẽ không bao giờ chạy useEffect lần đầu.',
          ],
          correctIndex: 0,
          optionExplanations: [
            '(A) ĐÚNG: Các đăng ký bên ngoài (window/interval/WebSocket) nằm ngoài vòng đời React nên bắt buộc dọn trong cleanup.',
            '(B) Sai: React không thể tự biết để hủy timer/listener bạn tự gắn lên `window`.',
            '(C) Sai: Hàm cleanup là tùy chọn nên TypeScript không báo lỗi.',
            '(D) Sai: Effect vẫn chạy lần đầu nhưng để lại rác sau khi unmount.',
          ],
          takeaway: 'Mở tài nguyên ngoài (interval, listener, fetch, socket) trong `useEffect` -> luôn đóng lại trong `return () => ...`.',
        },
      },
    ],
  },

  // CHẶNG 4 — BACKEND, BẢO MẬT & PRODUCTION
  {
    id: 'web-07-rest-api-security',
    trackId: 'web',
    order: 7,
    title: 'Bài 7: Thiết kế REST API, Xác thực (JWT/Cookie) & Bảo mật Web (OWASP)',
    summary:
      'Chuẩn hóa HTTP Methods & Status Codes, cơ chế CORS, so sánh Cookie `HttpOnly` vs `localStorage` cho token và phòng chống XSS / CSRF / SQL Injection.',
    quickSummary:
      'Một hệ thống Web an toàn không tin dữ liệu đầu vào từ client: xác thực & phân quyền luôn kiểm tra ở **Server**, phòng chống **XSS** (không chèn HTML thô), **SQL Injection** (dùng Parameterized Query), và giữ session an toàn với `HttpOnly + SameSite` Cookie.',
    estimatedMinutes: 35,
    chapterId: 'web-ch4',
    chapterTitle: 'Chặng 4 — Backend API, Cơ sở dữ liệu & Triển khai Production',
    chapterLabel: 'Chặng 4 · API, DB & Prod',
    chapterAccent: 'amber',
    difficulty: 'Nâng cao',
    theoryMarkdown: `# REST API, Xác thực & Bảo mật Web (OWASP Top 10)

## 1. HTTP Methods & Mã trạng thái (Status Codes) chuẩn REST

| Method | Bản chất | Idempotent? | Status Codes thường trả về |
| --- | --- | --- | --- |
| **\`GET\`** | Đọc tài nguyên (không đổi dữ liệu) | Có | \`200 OK\`, \`304 Not Modified\`, \`404 Not Found\` |
| **\`POST\`** | Tạo tài nguyên mới / thực thi tác vụ | Không | \`201 Created\`, \`400 Bad Request\`, \`409 Conflict\` |
| **\`PUT\`** | Thay thế toàn bộ tài nguyên | Có | \`200 OK\`, \`204 No Content\` |
| **\`PATCH\`** | Cập nhật một phần thuộc tính | Không hẳn | \`200 OK\`, \`400 Bad Request\`, \`422 Unprocessable\` |
| **\`DELETE\`** | Xóa tài nguyên | Có | \`200 OK\`, \`204 No Content\`, \`404 Not Found\` |

- **Phân biệt \`401\` vs \`403\`**:
  - **\`401 Unauthorized\`**: Chưa đăng nhập hoặc token hết hạn/không hợp lệ (chưa biết bạn là ai).
  - **\`403 Forbidden\`**: Đã đăng nhập nhưng **không đủ quyền** truy cập tài nguyên này (ví dụ user thường gọi API của Admin).

## 2. 4 Lỗ hổng bảo mật Web cốt lõi & Cách phòng chống

| Lỗ hổng | Cơ chế tấn công | Cách phòng thủ chuẩn |
| --- | --- | --- |
| **XSS** *(Cross-Site Scripting)* | Chèn mã JS độc vào trang để đánh cắp token/phiên | Escape output tự động (JSX mặc định an toàn), cấm \`dangerouslySetInnerHTML\` với dữ liệu chưa sanitize, bật CSP |
| **SQL Injection** | Nối chuỗi trực tiếp input vào câu SQL (\`' OR 1=1 --\`) | **100% Parameterized Query / Prepared Statement** hoặc ORM chuẩn |
| **CSRF** | Trang độc hại lừa trình duyệt tự gửi kèm Cookie phiên sang server | Dùng \`SameSite=Lax/Strict\` Cookie + CSRF Token cho thao tác đổi trạng thái |
| **Lộ Secret / IDOR** | Đưa API key ra frontend hoặc đổi \`?userId=2\` xem trộm dữ liệu người khác | Giữ secret ở \`process.env\` trên Server; mọi route đều kiểm tra \`resource.ownerId === req.user.id\` |
`,
    workedExamples: [
      {
        title: 'Ví dụ 1 — Chống SQL Injection bằng Parameterized Query',
        scenario: 'Truy vấn người dùng theo email gửi từ client.',
        code: `// ❌ NGUY HIỂM: Nối chuỗi trực tiếp -> dính SQL Injection ngay lập tức!\nconst badSql = \`SELECT id, name FROM users WHERE email = '\${req.body.email}'\`;\n\n// ✅ AN TOÀN: Tham số hóa tách biệt hoàn toàn mã lệnh SQL và dữ liệu\nconst { rows } = await db.query(\n  'SELECT id, name FROM users WHERE email = $1',\n  [req.body.email]\n);`,
        output: 'Kể cả kẻ tấn công gửi `\' OR 1=1 --`, database vẫn coi đó là 1 chuỗi chữ bình thường.',
        explanation:
          'Prepared Statement biên dịch khung câu lệnh SQL trước rồi mới nạp tham số `$1` dưới dạng giá trị thuần túy.',
      },
      {
        title: 'Ví dụ 2 — Bảo vệ Token phiên bằng `HttpOnly` Cookie',
        scenario: 'Thiết lập Cookie đăng nhập từ Express backend cho ứng dụng Web.',
        code: `res.cookie('session_token', signedJwt, {\n  httpOnly: true,   // JS phía client (kể cả XSS) KHÔNG đọc được document.cookie\n  secure: true,     // Chỉ gửi qua HTTPS\n  sameSite: 'lax',  // Chặn phần lớn tấn công CSRF từ trang ngoài\n  maxAge: 7 * 24 * 60 * 60 * 1000,\n});`,
        output: 'Giảm thiểu tối đa rủi ro đánh cắp phiên qua XSS lẫn CSRF.',
        explanation:
          'Lưu token nhạy cảm trong `localStorage` dễ bị đọc sạch nếu trang chẳng may dính 1 lỗi XSS từ thư viện bên thứ ba.',
      },
    ],
    commonPitfalls: [
      'Nhầm mã lỗi `401` (chưa xác thực) với `403` (đã xác thực nhưng không đủ quyền).',
      'Chỉ ẩn nút "Xóa bài" trên giao diện React mà quên kiểm tra quyền sở hữu (`ownerId`) ở API Backend (lỗ hổng IDOR).',
      'Đặt API key bí mật vào biến `VITE_*` khiến khóa bị đóng gói lộ thẳng trong file JS gửi về trình duyệt.',
    ],
    mindmapNodes: [
      {
        label: 'Chuẩn REST & HTTP',
        children: ['GET/PUT/DELETE idempotent · POST tạo mới (201)', '401 = Chưa đăng nhập · 403 = Không đủ quyền'],
      },
      {
        label: 'Xác thực & Phiên an toàn',
        children: ['HttpOnly + Secure + SameSite Cookie', 'Kiểm tra quyền sở hữu (ownerId) ở Server cho mọi route'],
      },
      {
        label: 'Phòng thủ OWASP',
        children: ['Chống XSS: không bơm HTML thô', 'Chống SQLi: 100% Parameterized Query', 'Không đưa secret vào frontend bundle'],
      },
    ],
    exercises: [
      {
        id: 'web-07-q1',
        difficulty: 'easy',
        title: 'Câu 1 · Phân biệt HTTP `401` và `403`',
        prompt: 'Một sinh viên đã đăng nhập hợp lệ bằng tài khoản thường, nhưng cố gọi `DELETE /api/admin/users/5`. Server nên trả về mã HTTP nào?',
        hint: 'Hệ thống ĐÃ biết người dùng là ai, nhưng họ không có quyền Admin.',
        solutionMarkdown: 'Đã xác thực danh tính nhưng không có quyền truy cập tài nguyên -> `403 Forbidden` -> `(C)`.',
        mcqExercise: {
          partLabel: 'Kiểm tra hiểu bài · REST HTTP',
          options: ['400 Bad Request', '401 Unauthorized', '403 Forbidden', '404 Not Found'],
          correctIndex: 2,
          optionExplanations: [
            '(A) Sai: 400 dùng khi dữ liệu đầu vào sai định dạng/thiếu trường.',
            '(B) Sai: 401 dùng khi chưa đăng nhập hoặc token hết hạn/không hợp lệ.',
            '(C) ĐÚNG: 403 Forbidden biểu thị người dùng đã xác thực nhưng không đủ quyền hạn.',
            '(D) Sai: Dùng khi không tìm thấy tài nguyên (trừ trường hợp cố ý che giấu sự tồn tại).',
          ],
          takeaway: '401 = Ai đó? (Authentication) | 403 = Biết rồi, nhưng không được phép! (Authorization).',
        },
      },
      {
        id: 'web-07-q2',
        difficulty: 'medium',
        title: 'Câu 2 · Ý nghĩa của cờ `HttpOnly` trên Cookie phiên',
        prompt: 'Thuộc tính `HttpOnly: true` trên Cookie phiên đăng nhập giúp bảo vệ chống lại rủi ro nào trực tiếp nhất?',
        hint: 'Thuộc tính này ngăn JavaScript trên trình duyệt truy cập `document.cookie`.',
        solutionMarkdown: 'Ngăn mã JavaScript độc hại (XSS) đọc trộm token phiên qua `document.cookie` -> `(B)`.',
        mcqExercise: {
          partLabel: 'Kiểm tra hiểu bài · Web Security',
          options: [
            'Chặn hoàn toàn lỗi SQL Injection ở cơ sở dữ liệu.',
            'Ngăn mã JavaScript phía client (tấn công XSS) đọc trộm giá trị cookie qua document.cookie.',
            'Mã hóa toàn bộ mật khẩu bằng thuật toán bcrypt.',
            'Bắt buộc trang web chỉ chạy trên giao thức HTTP không có SSL.',
          ],
          correctIndex: 1,
          optionExplanations: [
            '(A) Sai: SQLi thuộc tầng truy vấn database, không liên quan đến cookie flag.',
            '(B) ĐÚNG: Trình duyệt vẫn tự gửi cookie trong request HTTP nhưng khóa chặt không cho JS đọc.',
            '(C) Sai: `HttpOnly` không băm mật khẩu.',
            '(D) Sai: Tên `HttpOnly` dễ gây hiểu nhầm — muốn bắt buộc HTTPS thì kết hợp thêm `Secure: true`!',
          ],
          takeaway: 'Bộ 3 chuẩn cho Cookie phiên: `HttpOnly + Secure + SameSite`.',
        },
      },
      {
        id: 'web-07-q3',
        difficulty: 'medium',
        title: 'Câu 3 · Phòng chống SQL Injection triệt để',
        prompt: 'Biện pháp nào được coi là tuyến phòng thủ gốc rễ và hiệu quả nhất chống SQL Injection?',
        hint: 'Tách biệt hoàn toàn cấu trúc câu lệnh SQL với giá trị người dùng nhập.',
        solutionMarkdown: 'Sử dụng **Parameterized Queries / Prepared Statements** (hoặc ORM có tham số hóa) -> `(A)`.',
        mcqExercise: {
          partLabel: 'Kiểm tra hiểu bài · OWASP',
          options: [
            'Sử dụng Parameterized Queries / Prepared Statements cho mọi truy vấn chứa dữ liệu đầu vào.',
            'Chỉ kiểm tra độ dài chuỗi ở ô <input> trên giao diện React.',
            'Đổi tên các bảng trong database sang tiếng Việt không dấu.',
            'Ẩn thông báo lỗi bằng cách trả về 200 OK cho mọi request.',
          ],
          correctIndex: 0,
          optionExplanations: [
            '(A) ĐÚNG: Tham số hóa đảm bảo dữ liệu đầu vào không bao giờ bị hiểu nhầm là cú pháp SQL.',
            '(B) Sai: Kẻ tấn công gọi thẳng API qua curl/Postman sẽ bỏ qua hoàn toàn kiểm tra ở frontend.',
            '(C) Sai: "Security through obscurity" không ngăn được tấn công khai thác metadata bảng.',
            '(D) Sai: Che lỗi không ngăn lệnh SQL độc chạy ngầm trong DB.',
          ],
          takeaway: 'Tuyệt đối không bao giờ nối chuỗi biến người dùng vào câu lệnh SQL.',
        },
      },
    ],
  },

  {
    id: 'web-08-postgresql-production',
    trackId: 'web',
    order: 8,
    title: 'Bài 8: SQL / PostgreSQL B-Tree Index & Triển khai Production Tin cậy',
    summary:
      'Nguyên tắc lập chỉ mục ghép B-Tree (Leftmost Prefix, Equality before Range), đọc `EXPLAIN ANALYZE`, tránh lỗi N+1 Query và checklist triển khai Production.',
    quickSummary:
      'Một ứng dụng Web nhanh ở 100 bản ghi có thể treo cứng ở 1 triệu bản ghi nếu thiếu Index đúng thứ tự hoặc dính lỗi N+1 Query. Hiểu B-Tree Index và quy trình CI/CD + quan sát Production giúp bạn tự tin đưa sản phẩm lên vận hành thật.',
    estimatedMinutes: 35,
    chapterId: 'web-ch4',
    chapterTitle: 'Chặng 4 — Backend API, Cơ sở dữ liệu & Triển khai Production',
    chapterLabel: 'Chặng 4 · API, DB & Prod',
    chapterAccent: 'amber',
    difficulty: 'Nâng cao',
    theoryMarkdown: `# PostgreSQL B-Tree Index & Triển khai Production

## 1. 3 Quy tắc vàng thiết kế Composite B-Tree Index
1. **Leftmost Prefix (Quy tắc tiền tố trái)**: Index \`(a, b, c)\` tăng tốc hiệu quả cho truy vấn lọc theo \`(a)\`, \`(a, b)\`, \`(a, b, c)\`, nhưng **không hiệu quả** nếu chỉ lọc mình \`(c)\`.
2. **Equality before Range (Bằng trước, Khoảng sau)**: Luôn đặt cột so sánh bằng (\`=\`) **trước** cột lọc khoảng (\`>\`, \`<\`, \`BETWEEN\`) hoặc \`ORDER BY\`:
   \`CREATE INDEX idx_orders_user_date ON orders (user_id, created_at DESC);\`
3. **Đo thật bằng \`EXPLAIN (ANALYZE, BUFFERS)\`**: Đừng đoán! Nếu thấy \`Seq Scan\` trên bảng triệu dòng thay vì \`Index Scan\`, hãy kiểm tra lại kiểu dữ liệu hoặc có đang bọc hàm lên cột không (VD: \`WHERE LOWER(email) = ...\` làm mất tác dụng index thường!).

## 2. Lỗi N+1 Query & Cách xử lý

| Vấn đề | Biểu hiện | Cách sửa chuẩn |
| --- | --- | --- |
| **N+1 Queries** | 1 truy vấn lấy 100 bài viết + vòng lặp 100 truy vấn lấy tên tác giả = **101 round-trip DB** | Dùng \`JOIN\`, truy vấn gộp \`WHERE id = ANY($1)\`, hoặc \`DataLoader\` |
| **Index dư thừa** | Đánh index lên mọi cột dù ít truy vấn | Chỉ đánh index cho cột lọc/join nóng vì mỗi index làm chậm \`INSERT/UPDATE\` và tốn RAM/đĩa |

## 3. Checklist đưa ứng dụng lên Production an toàn
- **Biến môi trường tách bạch**: Không commit \`.env\`; cấu hình \`NODE_ENV=production\`, secret quản lý riêng trên nền tảng deploy.
- **Healthcheck & Graceful Shutdown**: Có endpoint \`/api/health\`, đóng pool kết nối DB gọn gàng khi nhận tín hiệu \`SIGTERM\`.
- **Logging có cấu trúc & Giám sát**: Ghi log JSON (không log mật khẩu/token!), bật tự động sao lưu database định kỳ.
`,
    workedExamples: [
      {
        title: 'Ví dụ 1 — Thiết kế Composite Index cho truy vấn lịch sử đơn hàng',
        scenario: 'Truy vấn chạy nhiều nhất: `SELECT * FROM orders WHERE user_id = $1 AND status = \'paid\' AND created_at >= $2 ORDER BY created_at DESC LIMIT 20;`',
        code: `-- Đặt các cột lọc '=' (user_id, status) lên trước cột lọc khoảng/sắp xếp (created_at)\nCREATE INDEX idx_orders_user_status_created\nON orders (user_id, status, created_at DESC);`,
        output: 'PostgreSQL dùng Index Scan + trả về đúng 20 dòng mới nhất trong < 2ms (không cần Sort lại!).',
        explanation:
          'Nếu đặt `created_at` lên đầu, phần lọc khoảng sẽ phá vỡ thứ tự sắp xếp của các cột phía sau.',
      },
      {
        title: 'Ví dụ 2 — Khử lỗi N+1 Query bằng `JOIN` hoặc `IN / ANY`',
        scenario: 'Lấy 50 bài học kèm tên môn học tương ứng chỉ trong 1 truy vấn duy nhất.',
        code: `SELECT l.id, l.title, s.code AS subject_code, s.name AS subject_name\nFROM lessons l\nJOIN subjects s ON s.id = l.subject_id\nWHERE l.published = true\nORDER BY l.created_at DESC\nLIMIT 50;`,
        output: 'Giảm từ 51 truy vấn xuống đúng 1 truy vấn mạng, tốc độ nhanh gấp 10–30 lần.',
        explanation:
          'Mỗi round-trip tới database tốn độ trễ mạng; gom dữ liệu ngay ở tầng SQL giúp giảm tải mạnh cả API lẫn DB.',
      },
    ],
    commonPitfalls: [
      'Đặt cột lọc khoảng (`created_at >= ...`) đứng TRƯỚC cột lọc bằng (`user_id = ...`) trong Composite Index.',
      'Bọc hàm lên cột có index (`WHERE EXTRACT(YEAR FROM created_at) = 2026`) khiến PostgreSQL bỏ qua index và quét toàn bảng (`Seq Scan`).',
      'Quên rằng đánh quá nhiều index sẽ làm chậm tốc độ ghi (`INSERT/UPDATE`) và phình dung lượng lưu trữ.',
    ],
    mindmapNodes: [
      {
        label: 'B-Tree Index PostgreSQL',
        children: ['Leftmost Prefix: (a, b, c) hỗ trợ a và (a, b)', 'Equality (=) trước, Range (>, <, ORDER BY) sau', 'Đo bằng EXPLAIN (ANALYZE, BUFFERS)'],
      },
      {
        label: 'Tối ưu truy vấn & N+1',
        children: ['Tránh gọi SQL trong vòng lặp (N+1)', 'Dùng JOIN hoặc WHERE id = ANY($1)'],
      },
      {
        label: 'Triển khai Production',
        children: ['Tách biến môi trường & không lộ secret', 'Healthcheck, Graceful Shutdown & Backup DB tự động'],
      },
    ],
    exercises: [
      {
        id: 'web-08-q1',
        difficulty: 'medium',
        title: 'Câu 1 · Thứ tự cột chuẩn trong Composite B-Tree Index',
        prompt: 'Với truy vấn thường xuyên: `WHERE department_id = 5 AND salary > 2000 ORDER BY salary DESC`, thứ tự cột nào tối ưu nhất cho B-Tree Index?',
        hint: 'Áp dụng quy tắc "Equality before Range" (Bằng trước, Khoảng sau).',
        solutionMarkdown: 'Đặt cột so sánh bằng `department_id` trước, cột lọc khoảng & sắp xếp `salary DESC` phía sau -> `(A) (department_id, salary DESC)`.',
        mcqExercise: {
          partLabel: 'Kiểm tra hiểu bài · PostgreSQL Index',
          options: [
            '(department_id, salary DESC)',
            '(salary DESC, department_id)',
            'Tạo 2 index rời nhau cho mỗi cột mà không dùng composite index',
            'Không cần index vì ORDER BY luôn tự tối ưu',
          ],
          correctIndex: 0,
          optionExplanations: [
            '(A) ĐÚNG: Lọc chính xác `department_id = 5` rồi quét trực tiếp khoảng `salary > 2000` theo thứ tự giảm dần sẵn có trên cây B-Tree.',
            '(B) Sai: Đặt cột lọc khoảng `salary` lên đầu làm mất khả năng thu hẹp nhánh nhanh cho `department_id`.',
            '(C) Sai: Composite index (A) hiệu quả hơn hẳn so với việc phải BitmapAnd 2 index rời.',
            '(D) Sai: Thiếu index khiến DB phải `Seq Scan` toàn bảng rồi `Sort` rất tốn CPU/RAM.',
          ],
          takeaway: 'Composite Index = Cột `=` trước → Cột `>, <, BETWEEN, ORDER BY` sau.',
        },
      },
      {
        id: 'web-08-q2',
        difficulty: 'easy',
        title: 'Câu 2 · Nhận diện lỗi N+1 Query',
        prompt: 'Đoạn code Backend lấy danh sách 40 khóa học, sau đó chạy `for (const c of courses) { await db.query("SELECT COUNT(*) FROM lessons WHERE course_id = $1", [c.id]); }`. Đây là vấn đề hiệu năng gì?',
        hint: 'Đếm tổng số truy vấn DB được gửi đi: 1 truy vấn cha + 40 truy vấn con.',
        solutionMarkdown: 'Đây là lỗi **N+1 Query** kinh điển (1 + 40 = 41 truy vấn thay vì 1 truy vấn `GROUP BY` / `LEFT JOIN`) -> `(B)`.',
        mcqExercise: {
          partLabel: 'Kiểm tra hiểu bài · DB Performance',
          options: [
            'Deadlock giao dịch',
            'Lỗi N+1 Query',
            'Memory Leak của DOM',
            'CORS Preflight Failure',
          ],
          correctIndex: 1,
          optionExplanations: [
            '(A) Sai: Deadlock xảy ra khi 2 transaction khóa chéo tài nguyên của nhau.',
            '(B) ĐÚNG: 1 câu lấy N bản ghi + N câu con trong vòng lặp = N+1 round-trip.',
            '(C) Sai: Đây là code Backend, không liên quan đến DOM trình duyệt.',
            '(D) Sai: CORS là chính sách bảo mật trình duyệt.',
          ],
          takeaway: 'Thấy `await db.query(...)` nằm bên trong vòng lặp `for` -> báo động đỏ N+1 Query!',
        },
      },
      {
        id: 'web-08-q3',
        difficulty: 'medium',
        title: 'Câu 3 · Đánh đổi khi tạo quá nhiều Index',
        prompt: 'Vì sao ta KHÔNG nên tạo B-Tree Index cho tất cả mọi cột trong một bảng ghi dữ liệu liên tục (như bảng logs/orders)?',
        hint: 'Mỗi khi thêm/sửa một dòng mới, PostgreSQL phải cập nhật thêm những cấu trúc nào?',
        solutionMarkdown: 'Mỗi index phải được cập nhật lại mỗi khi `INSERT/UPDATE/DELETE`, làm **chậm thao tác ghi** và tốn thêm dung lượng đĩa/RAM -> `(D)`.',
        mcqExercise: {
          partLabel: 'Kiểm tra hiểu bài · System Trade-offs',
          options: [
            'Vì PostgreSQL chỉ cho phép tối đa 2 index trên mỗi bảng.',
            'Vì index làm câu lệnh SELECT chạy chậm hơn.',
            'Vì index sẽ tự động xóa dữ liệu cũ sau 30 ngày.',
            'Vì mỗi index làm tăng chi phí ghi (INSERT/UPDATE/DELETE) và tiêu tốn thêm dung lượng lưu trữ/bộ nhớ.',
          ],
          correctIndex: 3,
          optionExplanations: [
            '(A) Sai: PostgreSQL cho phép tạo nhiều index trên một bảng.',
            '(B) Sai: Index sinh ra để tăng tốc SELECT phù hợp.',
            '(C) Sai: Index không tự xóa dữ liệu bảng.',
            '(D) ĐÚNG: Luôn cân bằng giữa tốc độ đọc và chi phí ghi/lưu trữ khi lập index.',
          ],
          takeaway: 'Đánh index dựa trên truy vấn thực tế đo bằng `EXPLAIN ANALYZE`, không đánh tràn lan.',
        },
      },
    ],
  },
];

// ============================================================================
// SELF01 · ĐỌC SÁCH & PHƯƠNG PHÁP HỌC SÂU (3 CHẶNG · 5 BÀI CỐT LÕI)
// ============================================================================
export const SELF01_CURRICULUM_LESSONS: CurriculumLesson[] = [
  // CHẶNG 1 — CƠ CHẾ HIỂU SÂU & TRÍ NHỚ DÀI HẠN
  {
    id: 'self-01-feynman-active-recall',
    trackId: 'self',
    order: 1,
    title: 'Bài 1: Kỹ thuật Feynman & Chủ động gợi nhớ (Active Recall)',
    summary:
      'Phá vỡ "ảo giác năng lực" của việc đọc lướt/highlight, áp dụng quy trình 4 bước Feynman và kỹ thuật Active Recall giúp tăng gấp 2 lần khả năng ghi nhớ.',
    quickSummary:
      'Đọc lại giáo trình nhiều lần tạo cảm giác "quen mắt" nhưng không giúp bạn giải được bài khi gấp sách lại. Chỉ khi **tự đóng sách và lôi kiến thức ra khỏi đầu (Active Recall)** rồi **diễn giải lại đơn giản (Feynman)**, kết nối thần kinh mới thực sự được củng cố.',
    estimatedMinutes: 20,
    chapterId: 'self-ch1',
    chapterTitle: 'Chặng 1 — Cơ chế Hiểu sâu & Ghi nhớ Dài hạn',
    chapterLabel: 'Chặng 1 · Hiểu & Nhớ sâu',
    chapterAccent: 'rose',
    difficulty: 'Cơ bản',
    theoryMarkdown: `# Kỹ thuật Feynman & Chủ động gợi nhớ (Active Recall)

## 1. So sánh Học thụ động vs Học chủ động

| Phương pháp | Biểu hiện quen thuộc | Hiệu quả giữ kiến thức sau 7 ngày |
| --- | --- | --- |
| **Thụ động (Ảo giác hiểu bài)** | Đọc đi đọc lại sách, tô bút highlight kín trang, chép nguyên văn slide | Thấp — chỉ tạo cảm giác "quen mắt" (Illusion of Competence) |
| **Active Recall (Gợi nhớ chủ động)** | Gấp sách lại, tự trả lời câu hỏi, tự giải bài tập, làm Flashcard / Quiz | **Rất cao** — chính nỗ lực "lục tìm trong trí nhớ" là thứ khóa chặt ký ức |

## 2. Quy trình 4 bước Kỹ thuật Feynman
1. **Chọn 1 khái niệm cụ thể** và viết tên nó lên đầu trang giấy trắng (VD: *Event Loop*, *Thức giả định TOEIC*).
2. **Giảng lại bằng ngôn ngữ đời thường** như thể đang giải thích cho một học sinh lớp 8 — **cấm dùng biệt ngữ chưa giải thích**.
3. **Phát hiện chỗ bị vấp/bí từ**: Bất kỳ chỗ nào bạn nói vòng vo hoặc phải giở sách xem lại chính là **lỗ hổng hiểu bài thật sự** → quay lại tài liệu vá đúng chỗ đó!
4. **Tinh gọn & Gắn ví dụ ẩn dụ**: Rút gọn thành 3 câu sắc nét + 1 ví dụ đời thực dễ nhớ (áp dụng ngay ở hộp *"Ghi 1 dòng vừa vỡ ra"* cuối mỗi bài học!).
`,
    workedExamples: [
      {
        title: 'Ví dụ 1 — Áp dụng Feynman cho khái niệm "Con trỏ (Pointer) trong C++"',
        scenario: 'Chuyển từ định nghĩa hàn lâm khô khan sang cách giải thích Feynman 3 câu.',
        code: `❌ Định nghĩa học vẹt: "Con trỏ là biến lưu địa chỉ ô nhớ của biến khác trong vùng nhớ ảo."\n✅ Giải thích Feynman: "Hãy tưởng tượng dãy tủ đồ ở siêu thị đều có số ngăn. Biến thường giống chiếc ba lô bên trong tủ, còn Con trỏ là tờ giấy ghi SỐ NGĂN TỦ đó — nhờ số ngăn, bạn đưa tờ giấy cho người khác là họ tự mở đúng ngăn tủ đó để sửa đồ mà không cần bê cả tủ đi copy!"`,
        output: 'Hiểu sâu bản chất truyền tham chiếu/con trỏ và nhớ lâu hàng năm trời.',
        explanation:
          'Khi bạn tạo ra được một hình ảnh ẩn dụ chính xác bằng ngôn từ của riêng mình, bạn đã thực sự sở hữu kiến thức đó.',
      },
      {
        title: 'Ví dụ 2 — Biến 1 buổi đọc chương sách thành Active Recall trong 5 phút',
        scenario: 'Sau khi đọc xong 15 trang sách, thay vì đọc lại từ đầu, hãy dùng kỹ thuật "Tờ giấy trắng (Blank Sheet)".',
        code: `1. Gấp sách lại.\n2. Viết nhanh 3–5 ý cốt lõi và 2 câu hỏi kiểm tra từ trí nhớ.\n3. Mở sách đối chiếu -> dùng bút màu khác bổ sung đúng những chỗ mình quên.`,
        output: 'Tiết kiệm 50% thời gian đọc lại nhưng nhớ chính xác gấp đôi.',
        explanation:
          'Phần bạn viết bằng bút màu khác chính là danh sách ưu tiên cần ôn lại ở lần kế tiếp.',
      },
    ],
    commonPitfalls: [
      'Tô highlight gần như toàn bộ đoạn văn khiến trang sách rực màu nhưng não gần như không xử lý sâu.',
      'Vừa đọc đáp án/lời giải mẫu vừa gật gù "à dễ thế" rồi bỏ qua không tự giải lại từ đầu.',
      'Dùng thuật ngữ phức tạp để che đậy việc chưa hiểu bản chất khi thực hành Feynman.',
    ],
    mindmapNodes: [
      {
        label: 'Active Recall (Gợi nhớ chủ động)',
        children: ['Phá bỏ ảo giác quen mắt khi đọc lướt', 'Gấp sách -> tự viết / tự giải / làm Flashcard'],
      },
      {
        label: '4 bước Feynman',
        children: ['1. Chọn 1 khái niệm', '2. Giảng bằng lời đơn giản', '3. Vá đúng chỗ bị vấp', '4. Cô đọng + ví dụ ẩn dụ'],
      },
    ],
    exercises: [
      {
        id: 'self-01-q1',
        difficulty: 'easy',
        title: 'Câu 1 · Nhận diện "Ảo giác năng lực" (Illusion of Competence)',
        prompt: 'Thói quen học tập nào dưới đây dễ tạo ra "ảo giác hiểu bài" nhất (cảm thấy rất quen thuộc khi nhìn tài liệu nhưng vào phòng thi lại không làm được)?',
        hint: 'So sánh giữa đọc thụ động nhiều lượt với tự kiểm tra không nhìn tài liệu.',
        solutionMarkdown: 'Đọc đi đọc lại tài liệu và tô highlight mà không tự gấp sách kiểm tra tạo ra ảo giác quen mắt -> `(A)`.',
        mcqExercise: {
          partLabel: 'Kiểm tra hiểu bài · Phương pháp học',
          options: [
            'Đọc lại giáo trình 4 lần và tô highlight kín các dòng quan trọng mà không tự kiểm tra.',
            'Gấp sách lại và tự tóm tắt 3 ý chính ra giấy trắng.',
            'Tự giải bài tập trắc nghiệm rồi đối chiếu giải thích chỗ sai.',
            'Giảng lại khái niệm cho một người bạn bằng ví dụ đời thường.',
          ],
          correctIndex: 0,
          optionExplanations: [
            '(A) ĐÚNG: Não nhầm lẫn "sự quen mắt" (familiarity) với "sự thành thạo" (mastery).',
            '(B) Sai: Đây là Active Recall rất hiệu quả.',
            '(C) Sai: Kiểm tra chủ động kèm sửa lỗi là cách học sâu tốt nhất.',
            '(D) Sai: Đây là kỹ thuật Feynman giúp bộc lộ lỗ hổng ngay lập tức.',
          ],
          takeaway: 'Quen mắt khi đọc ≠ Tự lôi được ra dùng khi thi!',
        },
      },
      {
        id: 'self-01-q2',
        difficulty: 'easy',
        title: 'Câu 2 · Giá trị lớn nhất của Bước 3 trong Kỹ thuật Feynman',
        prompt: 'Khi tự giảng lại một kiến thức bằng lời đơn giản và bất ngờ bị khựng lại không giải thích được tiếp, điều đó có ý nghĩa gì?',
        hint: 'Đó là tín hiệu tiêu cực hay là "mỏ vàng" của việc tự học?',
        solutionMarkdown: 'Khoảnh khắc bị vấp đó đã chỉ điểm chính xác lỗ hổng kiến thức thật sự để bạn quay lại tài liệu vá ngay -> `(C)`.',
        mcqExercise: {
          partLabel: 'Kiểm tra hiểu bài · Feynman',
          options: [
            'Chứng tỏ môn này quá khó và bạn không có năng khiếu.',
            'Bạn nên chép nguyên văn định nghĩa trong sách học thuộc lòng.',
            'Bạn vừa phát hiện chính xác lỗ hổng hiểu bài để quay lại tài liệu vá đúng chỗ đó.',
            'Bạn nên bỏ qua khái niệm này sang chương khác ngay.',
          ],
          correctIndex: 2,
          optionExplanations: [
            '(A) Sai: Bị khựng lại là chuyện bình thường và cực kỳ hữu ích khi học sâu.',
            '(B) Sai: Học vẹt định nghĩa không giải quyết được hiểu bản chất.',
            '(C) ĐÚNG: Mục tiêu cốt lõi của Feynman là làm lộ rõ chỗ mình "tưởng đã hiểu nhưng thực ra chưa".',
            '(D) Sai: Bỏ qua sẽ khiến kiến thức chương sau bị hổng nền.',
          ],
          takeaway: 'Chỗ nào bạn giải thích còn vòng vo -> chính là chỗ cần quay lại đào sâu!',
        },
      },
      {
        id: 'self-01-q3',
        difficulty: 'medium',
        title: 'Câu 3 · Kết hợp Active Recall vào lịch học hằng ngày',
        prompt: 'Trong 30 phút tự học một bài TOEIC hoặc C++ mới, phân bổ thời gian nào mang lại độ nhớ lâu cao nhất?',
        hint: 'Cân bằng giữa nạp kiến thức mới và dành thời gian đủ lớn để tự gợi nhớ/thực hành.',
        solutionMarkdown: 'Dành khoảng 10–12 phút đọc lý thuyết + ví dụ, sau đó dành **18–20 phút gấp tài liệu tự giải bài tập/trắc nghiệm và viết 1 dòng đúc kết** -> `(B)`.',
        mcqExercise: {
          partLabel: 'Kiểm tra hiểu bài · Ứng dụng thực tế',
          options: [
            '28 phút đọc lý thuyết kỹ từng chữ, 2 phút lướt qua đáp án bài tập.',
            '10–12 phút nắm lý thuyết cốt lõi, 18–20 phút tự làm bài luyện & tự viết đúc kết không nhìn sách.',
            '30 phút chỉ chép lại toàn bộ bài học sang vở đẹp.',
            '30 phút xem video bài giảng tốc độ 2x liên tục không dừng.',
          ],
          correctIndex: 1,
          optionExplanations: [
            '(A) Sai: Quá lệch về đọc thụ động, thiếu luyện gợi nhớ.',
            '(B) ĐÚNG: Tỷ lệ vàng ~35% nạp kiến thức : 65% Active Recall & thực hành.',
            '(C) Sai: Chép nguyên văn không ép não tái cấu trúc thông tin.',
            '(D) Sai: Xem thụ động không dừng khiến tỷ lệ lưu giữ rất thấp.',
          ],
          takeaway: 'Quy tắc tỷ lệ vàng: ít nhất 50–65% thời gian buổi học phải là tự làm / tự gợi nhớ.',
        },
      },
    ],
  },

  {
    id: 'self-02-spaced-repetition-sm2',
    trackId: 'self',
    order: 2,
    title: 'Bài 2: Lặp lại ngắt quãng (Spaced Repetition) & Thuật toán SM-2',
    summary:
      'Hiểu đường cong quên lãng Ebbinghaus, cách thuật toán SM-2 giãn khoảng ôn (1 → 6 → 15 → 35 ngày) và nguyên tắc viết thẻ Flashcard "nguyên tử" dễ nhớ.',
    quickSummary:
      'Nhồi nhét 3 tiếng trong 1 tối cho kết quả kém xa 20 phút mỗi ngày trải đều qua 6 ngày. Thuật toán **SM-2** tự động đưa thẻ Flashcard trở lại ngay **trước khoảnh khắc bạn sắp quên**, giúp giữ hàng nghìn từ vựng TOEIC & công thức với công sức tối thiểu.',
    estimatedMinutes: 20,
    chapterId: 'self-ch1',
    chapterTitle: 'Chặng 1 — Cơ chế Hiểu sâu & Ghi nhớ Dài hạn',
    chapterLabel: 'Chặng 1 · Hiểu & Nhớ sâu',
    chapterAccent: 'rose',
    difficulty: 'Cơ bản',
    theoryMarkdown: `# Lặp lại ngắt quãng & Thuật toán SM-2

## 1. Cách SM-2 tính ngày ôn tiếp theo dựa trên độ tự tin

| Mức đánh giá khi ôn thẻ | Tác động đến khoảng giãn (\`interval\`) | Ý nghĩa với trí nhớ |
| --- | --- | --- |
| **1 — Quên (Again)** | Reset về **1 ngày** · giảm hệ số dễ (\`EF\`) | Ký ức bị đứt -> cần vá ngay ngày mai |
| **2 — Khó (Hard)** | Giãn nhẹ (\`~1.2x\`) · giảm nhẹ \`EF\` | Nhớ nhưng tốn sức -> ôn lại sớm hơn bình thường |
| **3 — Tốt (Good)** | Chuỗi chuẩn: **1 ngày → 6 ngày → \`interval × EF\`** | Nhịp vàng tối ưu hóa thời gian ôn |
| **4 — Dễ (Easy)** | Giãn mạnh + tăng \`EF\` | Quá chắc -> đẩy ra xa để tiết kiệm thời gian cho thẻ khó |

## 2. 4 Nguyên tắc vàng tạo Flashcard "Nguyên tử" (Hiệu quả gấp 5 lần)
1. **1 thẻ = 1 ý nhỏ duy nhất**: Đừng nhét 10 dòng định nghĩa lên 1 mặt thẻ — não không thể chấm đúng/sai rõ ràng!
2. **Học theo ngữ cảnh (Cloze / Collocation)**: Thay vì mặt trước chỉ ghi \`reimburse\`, hãy ghi: *"Employees will be ______ for travel expenses upon submitting receipts."*
3. **Hiểu trước, nạp thẻ sau**: Chỉ tạo Flashcard cho kiến thức bạn đã hiểu bản chất (hoặc lỗi sai thật từ Sổ lỗi).
4. **Duy trì dọn sạch thẻ đến hạn mỗi ngày (5–10 phút)**: Tránh để dồn 300 thẻ quá hạn gây nản.
`,
    workedExamples: [
      {
        title: 'Ví dụ 1 — Sửa một thẻ Flashcard TOEIC tệ thành thẻ "Nguyên tử"',
        scenario: 'Cải thiện thẻ học từ vựng để phản xạ ngay khi gặp trong Part 5.',
        code: `❌ Thẻ tệ (Quá khô & rời rạc):\nMặt trước: "comply / adhere / abide"\nMặt sau: "tuân thủ, đi với with, to, by"\n\n✅ Thẻ nguyên tử (1 ý + ngữ cảnh thật):\nMặt trước: "All suppliers must ______ WITH local safety standards. (tuân thủ)"\nMặt sau: "comply (comply with = adhere to = abide by)"`,
        output: 'Trả lời trong 2 giây và nhớ chính xác giới từ đi kèm khi thi thật.',
        explanation:
          'Câu điền khuyết gắn giới từ `WITH` giúp não ghi nhớ thẳng cặp collocation thay vì dịch nghĩa rời rạc.',
      },
      {
        title: 'Ví dụ 2 — Lịch ôn 1 thẻ từ vựng TOEIC trong 2 tháng nhờ SM-2',
        scenario: 'Chỉ cần đúng 5 lần ôn (tổng cộng chưa tới 40 giây!) để giữ một cụm từ suốt cả học kỳ.',
        code: `Ngày 1 (học mới) -> Ngày 2 (+1d) -> Ngày 8 (+6d) -> Ngày 23 (+15d) -> Ngày 60 (+37d)`,
        output: 'Tiết kiệm > 80% thời gian so với việc đọc lại sổ từ vựng mỗi tuần.',
        explanation:
          'Mỗi lần bạn cố gợi nhớ thành công ngay trước điểm rơi quên, đường cong quên lãng trở nên phẳng hơn rất nhiều.',
      },
    ],
    commonPitfalls: [
      'Nhồi cả 1 đoạn văn dài vào 1 thẻ Flashcard khiến mỗi lần ôn rất nặng nề và dễ bỏ cuộc.',
      'Chấm "Dễ (4)" cho có dù thực ra phải nghĩ rất lâu — làm lệch thuật toán SM-2 đẩy thẻ đi quá xa.',
      'Tạo hàng trăm thẻ mới trong 1 ngày khiến 1 tuần sau bị ngợp hàng trăm thẻ đến hạn.',
    ],
    mindmapNodes: [
      {
        label: 'Thuật toán SM-2',
        children: ['Ôn ngay trước điểm rơi quên (Ebbinghaus)', 'Chuỗi chuẩn: 1d -> 6d -> interval × EaseFactor', 'Quên (1) -> reset về 1 ngày'],
      },
      {
        label: 'Thiết kế thẻ Nguyên tử',
        children: ['1 thẻ = 1 ý nhỏ sắc nét', 'Dùng câu ngữ cảnh / điền khuyết (Cloze)', 'Giới hạn 10–20 thẻ mới mỗi ngày'],
      },
    ],
    exercises: [
      {
        id: 'self-02-q1',
        difficulty: 'easy',
        title: 'Câu 1 · Nguyên tắc thiết kế Flashcard hiệu quả nhất',
        prompt: 'Trong 4 kiểu thẻ Flashcard sau, thẻ nào tuân thủ tốt nhất nguyên tắc "Nguyên tử" cho thuật toán SM-2?',
        hint: 'Mỗi thẻ chỉ kiểm tra đúng 1 mảnh kiến thức ngắn gọn, có ngữ cảnh rõ ràng.',
        solutionMarkdown: 'Thẻ điền khuyết ngắn gọn kiểm tra đúng 1 collocation trong ngữ cảnh -> `(B)`.',
        mcqExercise: {
          partLabel: 'Kiểm tra hiểu bài · Flashcard SM-2',
          options: [
            'Mặt trước: "Tóm tắt toàn bộ 12 thì tiếng Anh" — Mặt sau: 1 trang dài công thức.',
            'Mặt trước: "The director insisted that the report ______ submitted by noon." — Mặt sau: "be (Thức giả định: insist that + S + V0)".',
            'Mặt trước: "Chương 3 C++" — Mặt sau: 8 khái niệm về vòng lặp và hàm.',
            'Mặt trước: "10 từ vựng chủ đề tài chính" — Mặt sau: danh sách 10 từ cùng lúc.',
          ],
          correctIndex: 1,
          optionExplanations: [
            '(A) Sai: Quá dài, không thể chấm chính xác độ nhớ cho từng thì.',
            '(B) ĐÚNG: 1 thẻ = 1 cấu trúc ngữ pháp + 1 ngữ cảnh thực chiến, ôn trong 3 giây.',
            '(C) Sai: Gom quá nhiều ý vào 1 thẻ gây ngán và khó nhớ.',
            '(D) Sai: Nếu nhớ 8 từ, quên 2 từ thì thuật toán không biết nên reset hay giãn thẻ.',
          ],
          takeaway: 'Chia nhỏ kiến thức thành thẻ nguyên tử — ít chữ nhưng sắc bén.',
        },
      },
      {
        id: 'self-02-q2',
        difficulty: 'easy',
        title: 'Câu 2 · Thời điểm ôn tối ưu theo Spaced Repetition',
        prompt: 'Theo khoa học trí nhớ và SM-2, thời điểm nào mang lại hiệu quả củng cố ký ức mạnh nhất khi ôn lại một thẻ?',
        hint: 'Không phải lúc vừa đọc xong 2 phút, cũng không phải lúc đã quên sạch 6 tháng.',
        solutionMarkdown: 'Ôn ngay **sát thời điểm bạn sắp quên** (khi cần một chút nỗ lực gợi nhớ — Desirable Difficulty) -> `(C)`.',
        mcqExercise: {
          partLabel: 'Kiểm tra hiểu bài · Đường cong quên lãng',
          options: [
            'Lặp đi lặp lại 10 lần liên tiếp trong cùng 5 phút.',
            'Chỉ ôn đúng 1 đêm trước ngày thi.',
            'Ôn đúng thời điểm ngay trước khi ký ức sắp mờ đi, tạo nỗ lực gợi nhớ vừa đủ.',
            'Không bao giờ cần ôn lại nếu đã hiểu ở lần học đầu tiên.',
          ],
          correctIndex: 2,
          optionExplanations: [
            '(A) Sai: Lặp quá sát nhau không tạo độ khó gợi nhớ, chỉ nằm ở trí nhớ ngắn hạn.',
            '(B) Sai: Nhồi nhét phút chót dễ quên sạch ngay sau khi thi.',
            '(C) ĐÚNG: Nỗ lực gợi nhớ ở "điểm rơi quên" kích thích củng cố trí nhớ dài hạn mạnh nhất.',
            '(D) Sai: Không ôn ngắt quãng thì đường cong Ebbinghaus sẽ kéo trí nhớ xuống rất nhanh.',
          ],
          takeaway: 'Trải đều 10 phút/ngày thắng tuyệt đối 2 tiếng nhồi nhét 1 lần/tuần.',
        },
      },
      {
        id: 'self-02-q3',
        difficulty: 'medium',
        title: 'Câu 3 · Khi đánh giá trung thực trong SM-2',
        prompt: 'Nếu bạn quên mất đáp án của một thẻ đã giãn tới 15 ngày, bạn nên bấm nút đánh giá nào?',
        hint: 'Thuật toán cần biết sự thật để lên lịch cứu lại ký ức kịp thời.',
        solutionMarkdown: 'Bấm **1 (Quên / Again)** để SM-2 đưa thẻ về ôn lại sau 1 ngày và vá lại đường nhớ -> `(A)`.',
        mcqExercise: {
          partLabel: 'Kiểm tra hiểu bài · Vận hành SM-2',
          options: [
            'Bấm 1 (Quên) để reset chu kỳ ngắn và ôn lại ngay ngày mai.',
            'Bấm 3 (Tốt) vì "đọc đáp án xong thấy mình cũng quen quen".',
            'Bấm 4 (Dễ) để nhanh hết thẻ đến hạn.',
            'Xóa luôn thẻ đó khỏi bộ thẻ.',
          ],
          correctIndex: 0,
          optionExplanations: [
            '(A) ĐÚNG: Đánh giá trung thực là nhiên liệu giúp SM-2 cá nhân hóa chính xác trí nhớ của bạn.',
            '(B) Sai: Tự lừa dối thuật toán khiến thẻ bị đẩy đi 35 ngày và bạn sẽ quên hẳn.',
            '(C) Sai: Làm hỏng hoàn toàn lịch ôn của thẻ khó.',
            '(D) Sai: Thẻ hay quên chính là lỗ hổng cần được giữ lại (hoặc viết lại cho gọn hơn).',
          ],
          takeaway: 'Quên là bấm 1 ngay — đừng ngại reset thẻ, đó là cách não xây lại ký ức bền hơn.',
        },
      },
    ],
  },

  // CHẶNG 2 — GHI CHÉP & TẬP TRUNG SÂU
  {
    id: 'self-03-cornell-zettelkasten',
    trackId: 'self',
    order: 3,
    title: 'Bài 3: Ghi chép Cornell & Mạng tri thức Zettelkasten (`[[Liên kết]]`)',
    summary:
      'Biến sổ tay từ "nhà kho chép bài bị bỏ quên" thành hệ thống tri thức sống kết nối ý tưởng xuyên môn bằng Cornell + Zettelkasten.',
    quickSummary:
      'Ghi chú theo **Cornell** biến mỗi trang ghi chép thành công cụ tự kiểm tra (Active Recall) ngay trên lề trái; còn **Zettelkasten** nối các ghi chú nguyên tử bằng \`[[liên kết hai chiều]]\` để kiến thức C++, Web và Tiếng Anh hỗ trợ lẫn nhau.',
    estimatedMinutes: 25,
    chapterId: 'self-ch2',
    chapterTitle: 'Chặng 2 — Hệ thống Ghi chép & Tập trung Sâu',
    chapterLabel: 'Chặng 2 · Ghi chép & Deep Work',
    chapterAccent: 'amber',
    difficulty: 'Trung bình',
    theoryMarkdown: `# Ghi chép Cornell & Hệ thống Zettelkasten

## 1. Cấu trúc 3 vùng của một trang ghi chép Cornell

| Vùng trang | Chiếm diện tích | Ghi gì vào đây? |
| --- | --- | --- |
| **Cột phải (Notes)** | ~70% | Ý chính cô đọng, công thức, sơ đồ ngắn trong lúc học/nghe giảng |
| **Cột trái (Cue / Câu hỏi)** | ~30% | **Câu hỏi gợi mở** & từ khóa (viết sau buổi học) → Che cột phải để tự trả lời! |
| **Dải đáy (Summary)** | 3–4 dòng cuối | Tóm tắt toàn bài bằng **chính lời của bạn** theo kiểu Feynman |

## 2. 3 Nguyên lý cốt lõi của Zettelkasten (Hộp ghi chú liên kết)
1. **Tính nguyên tử (Atomicity)**: Mỗi ghi chú lâu dài (*Permanent Note*) chỉ xoay quanh **1 ý tưởng trọn vẹn** (dễ tìm, dễ ghép nối).
2. **Diễn đạt bằng ngôn từ riêng**: Không copy-paste nguyên đoạn sách; viết lại ngắn gọn để kiểm chứng mức độ hiểu.
3. **Liên kết hai chiều \`[[Tên ghi chú]]\`**: Khi tạo ghi chú mới, luôn tự hỏi *"Ý này nối với kiến thức nào mình đã biết?"* (VD: ghi chú \`[[Event Loop JS]]\` nối với \`[[Hàng đợi Queue trong C++]]\`).
`,
    workedExamples: [
      {
        title: 'Ví dụ 1 — Một ghi chú Cornell chuẩn trong Sổ tay',
        scenario: 'Chuyển bài học thành ghi chú vừa dễ tra cứu vừa dùng để tự kiểm tra trước ngày thi.',
        code: `## Câu hỏi tự kiểm tra (Cornell Cues)\n- Vì sao "The number of" chia số ít còn "A number of" chia số nhiều?\n- Khi nào KHÔNG được dùng "that" trong mệnh đề quan hệ?\n\n## Ghi chép trọng tâm\n- "The number of" lấy danh từ chính là "number" (số ít).\n- Cấm "that" sau dấu phẩy (,) và sau giới từ (in which).\n\n## Tóm tắt 2 câu (Summary)\nLuôn tìm danh từ chính trước giới từ để chia thì, và nhớ 2 vùng cấm của "that": dấu phẩy + giới từ.`,
        output: 'Trước ngày thi chỉ cần đọc phần Câu hỏi tự kiểm tra mà không cần đọc lại cả giáo trình dài.',
        explanation:
          'Phần Cue biến Sổ tay thành ngân hàng câu hỏi Active Recall có sẵn cho riêng bạn.',
      },
      {
        title: 'Ví dụ 2 — Liên kết Zettelkasten xuyên môn',
        scenario: 'Nối kiến thức thuật toán sang thực chiến Web giúp nhớ lâu gấp đôi.',
        code: `Trong ghi chú [[PostgreSQL B-Tree Index]]:\n"Cấu trúc cây cân bằng cho tốc độ tìm kiếm O(log n) tương tự [[Cây tìm kiếm nhị phân & std::map trong C++]], tối ưu cho cả lọc bằng và lọc khoảng."`,
        output: 'Hiểu sâu bản chất liên môn thay vì học rời rạc từng môn thi xong lại quên.',
        explanation:
          'Trí nhớ con người hoạt động theo mạng lưới liên kết (associative network), không phải thư mục cây rời rạc.',
      },
    ],
    commonPitfalls: [
      'Ghi chú thành bản sao chép nguyên văn sách giáo khoa (Collector\'s Fallacy — ảo giác sưu tầm mà không tiêu hóa).',
      'Tạo hàng trăm ghi chú rời rạc không có câu hỏi tự kiểm tra (Cornell Cue) và không liên kết `[[...]]`.',
      'Dành quá nhiều thời gian trang trí màu sắc ghi chú thay vì suy nghĩ và diễn giải lại ý chính.',
    ],
    mindmapNodes: [
      {
        label: 'Ghi chép Cornell',
        children: ['Cột phải: Ý chính cô đọng', 'Cột trái: Câu hỏi tự kiểm tra (Cue)', 'Đáy trang: Tóm tắt 2–3 câu bằng lời riêng'],
      },
      {
        label: 'Zettelkasten thực chiến',
        children: ['1 ghi chú = 1 ý nguyên tử', 'Viết lại bằng lời của chính mình', 'Nối [[Liên kết]] xuyên môn học'],
      },
    ],
    exercises: [
      {
        id: 'self-03-q1',
        difficulty: 'easy',
        title: 'Câu 1 · Mục đích thật sự của cột trái (Cue) trong Cornell',
        prompt: 'Trong phương pháp ghi chép Cornell, công dụng quan trọng nhất của cột bên trái (Cue / Câu hỏi) khi ôn thi là gì?',
        hint: 'Liên hệ với kỹ thuật Active Recall đã học ở Bài 1.',
        solutionMarkdown: 'Che cột ghi chú bên phải và nhìn cột câu hỏi bên trái để **tự truy xuất kiến thức (Active Recall)** -> `(C)`.',
        mcqExercise: {
          partLabel: 'Kiểm tra hiểu bài · Cornell Notes',
          options: [
            'Để trang trí đề mục cho đẹp mắt.',
            'Để chép lại nguyên văn định nghĩa trong sách.',
            'Dùng làm câu hỏi gợi mở: che cột phải lại và tự trả lời để luyện Active Recall.',
            'Để ghi ngày tháng năm học bài.',
          ],
          correctIndex: 2,
          optionExplanations: [
            '(A) Sai: Cornell chú trọng hiệu quả nhận thức, không phải hình thức.',
            '(B) Sai: Chép nguyên văn không kích hoạt gợi nhớ.',
            '(C) ĐÚNG: Cột Cue biến chính trang vở ghi chép thành bài tự kiểm tra siêu tốc.',
            '(D) Sai: Ngày tháng chỉ là siêu dữ liệu nhỏ ở đầu trang.',
          ],
          takeaway: 'Cột Cue biến ghi chú thụ động thành công cụ Active Recall.',
        },
      },
      {
        id: 'self-03-q2',
        difficulty: 'medium',
        title: 'Câu 2 · Tránh "Ảo giác sưu tầm" (Collector\'s Fallacy)',
        prompt: 'Hành vi nào sau đây là dấu hiệu rõ nhất của "Collector\'s Fallacy" khi xây dựng sổ tay tri thức?',
        hint: 'Lưu thật nhiều nhưng không đọc kỹ và không viết lại bằng ngôn từ riêng.',
        solutionMarkdown: 'Copy-paste hàng loạt bài viết/PDF vào sổ tay nhưng không tóm tắt lại bằng lời của mình và không liên kết -> `(A)`.',
        mcqExercise: {
          partLabel: 'Kiểm tra hiểu bài · Zettelkasten',
          options: [
            'Lưu và copy-paste hàng chục bài viết dài vào sổ tay nhưng không tự tóm tắt hay diễn giải lại.',
            'Viết một ghi chú ngắn 10 dòng bằng lời riêng về 1 lỗi C++ vừa sửa xong.',
            'Liên kết ghi chú về B-Tree SQL với ghi chú về Cấu trúc dữ liệu C++.',
            'Tạo 3 câu hỏi tự kiểm tra ở đầu ghi chú chương sách.',
          ],
          correctIndex: 0,
          optionExplanations: [
            '(A) ĐÚNG: Nhầm lẫn giữa việc "sở hữu file tài liệu" với việc "đã hiểu kiến thức trong đầu".',
            '(B) Sai: Đây là thực hành ghi chú nguyên tử rất tốt.',
            '(C) Sai: Đây là tinh thần kết nối lõi của Zettelkasten.',
            '(D) Sai: Đây là thực hành Cornell chuẩn mực.',
          ],
          takeaway: '10 ghi chú tự viết sắc nét có giá trị hơn 1.000 bài viết copy-paste không bao giờ mở lại.',
        },
      },
      {
        id: 'self-03-q3',
        difficulty: 'easy',
        title: 'Câu 3 · Nguyên tắc "Nguyên tử" trong Zettelkasten',
        prompt: 'Vì sao Zettelkasten khuyên mỗi ghi chú lâu dài chỉ nên tập trung vào 1 ý tưởng trọn vẹn duy nhất?',
        hint: 'Nghĩ đến khả năng tìm kiếm lại và ghép nối ý tưởng đó với nhiều môn học/dự án khác nhau.',
        solutionMarkdown: 'Giúp dễ dàng liên kết chéo `[[...]]` vào nhiều ngữ cảnh khác nhau và tra cứu nhanh không bị chìm trong bài viết dài -> `(B)`.',
        mcqExercise: {
          partLabel: 'Kiểm tra hiểu bài · Tính nguyên tử',
          options: [
            'Vì ứng dụng ghi chú không cho phép viết quá 100 từ.',
            'Để dễ tái sử dụng, dễ tìm kiếm và dễ liên kết chéo sang nhiều chủ đề khác nhau.',
            'Để tăng tổng số lượng file cho đẹp biểu đồ.',
            'Để không cần đọc lại ghi chú đó bao giờ nữa.',
          ],
          correctIndex: 1,
          optionExplanations: [
            '(A) Sai: Không phải giới hạn kỹ thuật mà là nguyên tắc tổ chức tư duy.',
            '(B) ĐÚNG: Mỗi mảnh nguyên tử giống một viên gạch Lego dễ lắp ghép vào nhiều bài viết/môn học.',
            '(C) Sai: Số lượng không phải mục tiêu; chất lượng kết nối mới là mục tiêu.',
            '(D) Sai: Ghi chú nguyên tử sinh ra để được mở lại và liên kết thường xuyên.',
          ],
          takeaway: 'Ghi chú nguyên tử = Viên gạch Lego tri thức dễ ghép nối xuyên môn.',
        },
      },
    ],
  },

  {
    id: 'self-04-deep-work-90min',
    trackId: 'self',
    order: 4,
    title: 'Bài 4: Deep Work 90 phút & Quản trị Năng lượng Tập trung',
    summary:
      'Hiểu chi phí "tàn dư chú ý" (Attention Residue) khi chuyển tab liên tục, áp dụng chu kỳ tập trung sinh học Ultradian 90 phút và Pomodoro linh hoạt.',
    quickSummary:
      'Chất lượng học tập = **Thời gian × Mức độ tập trung sâu**. Mỗi lần liếc thông báo điện thoại 10 giây, não mất tới **15–23 phút** để quay lại độ sâu tư duy ban đầu (Attention Residue). Bảo vệ 1–2 khối Deep Work sạch nhiễu mỗi ngày tạo ra bước nhảy vọt thực sự.',
    estimatedMinutes: 20,
    chapterId: 'self-ch2',
    chapterTitle: 'Chặng 2 — Hệ thống Ghi chép & Tập trung Sâu',
    chapterLabel: 'Chặng 2 · Ghi chép & Deep Work',
    chapterAccent: 'amber',
    difficulty: 'Trung bình',
    theoryMarkdown: `# Deep Work 90 phút & Chống Tàn dư Chú ý

## 1. Công thức năng suất học sâu của Cal Newport
> **Kết quả học chất lượng cao = (Thời gian dành ra) × (Cường độ tập trung sâu)**

- **Tàn dư chú ý (Attention Residue)**: Khi bạn đang giải bài khó rồi nhảy sang kiểm tra tin nhắn 30 giây, một phần lớn bộ nhớ làm việc vẫn còn "dính" lại ở tin nhắn đó suốt 15–20 phút sau -> tư duy bị nông và dễ làm sai lỗi ngớ ngẩn.

## 2. Chọn nhịp tập trung phù hợp với loại công việc

| Nhịp tập trung | Cấu trúc phiên | Phù hợp nhất cho |
| --- | --- | --- |
| **Pomodoro Khởi động** | \`25 phút làm + 5 phút nghỉ\` | Khi đang mệt/trì hoãn, ôn Flashcard, làm bài tập Part 5 ngắn |
| **Pomodoro Chuyên sâu** | \`50 phút làm + 10 phút nghỉ\` | Giải đề TOEIC Reading, học bài lý thuyết mới + làm bài luyện |
| **Khối Deep Work (Ultradian)** | \`90 phút tập trung sâu + 20 phút nghỉ thật\` | Code thuật toán C++/Web khó, làm Full Test TOEIC, đọc sách chuyên ngành |

## 3. Quy tắc "Nghỉ thật" giữa các phiên (Non-Screen Rest)
- ❌ **Nghỉ giả**: Hết 25 phút học lại cầm điện thoại lướt mạng xã hội (não vẫn bị nhồi thông tin -> không hồi phục!).
- ✅ **Nghỉ thật**: Đứng dậy đi lại, uống nước, nhìn ra xa 20 giây, hít thở sâu (Box Breathing 4–4–4–4) — giúp bộ nhớ chuyển từ ngắn hạn sang dài hạn (Memory Consolidation).
`,
    workedExamples: [
      {
        title: 'Ví dụ 1 — Thiết lập nghi thức bắt đầu Deep Work trong 60 giây',
        scenario: 'Loại bỏ ma sát và cám dỗ trước khi bấm đồng hồ tập trung.',
        code: `1. Chốt ĐÚNG 1 mục tiêu đầu ra cụ thể: "Hoàn thành Bài 4 TOEIC + 4 câu trắc nghiệm".\n2. Đặt điện thoại úp màn hình ở chế độ Im lặng ngoài tầm với.\n3. Đóng toàn bộ tab không liên quan, bật chế độ Tập trung (Focus Mode).\n4. Mở 1 tờ giấy nháp "Parking Lot" để ghi nhanh ý nghĩ vẩn vơ rồi học tiếp.`,
        output: 'Vào trạng thái dòng chảy (Flow) nhanh hơn và không bị đứt mạch giữa chừng.',
        explanation:
          'Kỹ thuật "Parking Lot" giúp bạn không bị nỗi lo "quên mất việc vặt" kéo ra khỏi phiên học sâu.',
      },
    ],
    commonPitfalls: [
      'Đa nhiệm (Multitasking): vừa nghe nhạc có lời sôi động, vừa mở tab mạng xã hội, vừa làm bài tập lập trình/TOEIC.',
      'Dùng 5 phút nghỉ Pomodoro để lướt video ngắn — khiến dopamine tăng đột biến và không muốn quay lại phiên học thứ hai.',
      'Đặt mục tiêu phiên học quá mơ hồ ("Học Tiếng Anh") thay vì đầu ra đo được ("Hoàn thành Bài 5 + 15 thẻ Flashcard").',
    ],
    mindmapNodes: [
      {
        label: 'Attention Residue (Tàn dư chú ý)',
        children: ['Chuyển ngữ cảnh 10s -> mất 15–20p để sâu lại', 'Cất điện thoại ngoài tầm mắt trước khi bấm giờ'],
      },
      {
        label: 'Nhịp tập trung & Nghỉ thật',
        children: ['25/5 (khởi động) · 50/10 (vừa) · 90/20 (Deep Work)', 'Nghỉ không màn hình (đi lại, uống nước, thở 4-4-4-4)'],
      },
    ],
    exercises: [
      {
        id: 'self-04-q1',
        difficulty: 'easy',
        title: 'Câu 1 · Hiểu đúng về "Attention Residue" (Tàn dư chú ý)',
        prompt: 'Vì sao việc chỉ dừng 15 giây để trả lời một tin nhắn giữa lúc đang giải bài khó lại gây hại lớn đến hiệu quả buổi học?',
        hint: 'Não bộ không chuyển mạch tức thì như công tắc đèn.',
        solutionMarkdown: 'Một phần lớn khả năng tập trung vẫn lưu lại ở nội dung tin nhắn suốt 15–20 phút sau đó, làm suy giảm độ sâu tư duy -> `(B)`.',
        mcqExercise: {
          partLabel: 'Kiểm tra hiểu bài · Deep Work',
          options: [
            'Vì mất đúng 15 giây thời gian nên tổng giờ học ít hơn.',
            'Vì "tàn dư chú ý" khiến não mất 15–20 phút mới lấy lại được trạng thái tư duy sâu ban đầu.',
            'Vì màn hình điện thoại làm hỏng trí nhớ dài hạn ngay lập tức.',
            'Thực ra không hề ảnh hưởng nếu bạn gõ tin nhắn đủ nhanh.',
          ],
          correctIndex: 1,
          optionExplanations: [
            '(A) Sai: Thiệt hại thật không phải 15 giây mà là chi phí chuyển mạch kéo dài phía sau.',
            '(B) ĐÚNG: Hiện tượng Attention Residue được chứng minh bởi GS. Sophie Leroy.',
            '(C) Sai: Không làm hỏng trí nhớ ngay lập tức, mà phá vỡ bộ nhớ làm việc (working memory) hiện tại.',
            '(D) Sai: Não người không thể đa nhiệm thực sự với các tác vụ đòi hỏi nhận thức cao.',
          ],
          takeaway: 'Bảo vệ sự liên tục của phiên tập trung quan trọng hơn kéo dài thời gian ngồi bàn.',
        },
      },
      {
        id: 'self-04-q2',
        difficulty: 'easy',
        title: 'Câu 2 · Cách nghỉ giải lao đúng chuẩn giữa các phiên Pomodoro',
        prompt: 'Giữa 2 phiên học 50 phút, hoạt động nghỉ 10 phút nào giúp não phục hồi và củng cố kiến thức tốt nhất?',
        hint: 'Phân biệt "nghỉ thật" (không màn hình) với "nghỉ giả" (lướt mạng).',
        solutionMarkdown: 'Đứng dậy vươn vai, uống nước, nhìn ra xa hoặc hít thở sâu không nhìn màn hình -> `(C)`.',
        mcqExercise: {
          partLabel: 'Kiểm tra hiểu bài · Phục hồi năng lượng',
          options: [
            'Lướt nhanh 10 phút video ngắn giải trí.',
            'Đọc tin tức thời sự và trả lời toàn bộ tin nhắn nhóm.',
            'Đứng dậy đi lại, uống nước, nhìn ra xa hoặc thở đều — tránh nạp thêm thông tin màn hình.',
            'Bỏ qua giờ nghỉ và học liên tục 4 tiếng không dừng.',
          ],
          correctIndex: 2,
          optionExplanations: [
            '(A) Sai: Video ngắn kích thích dopamine mạnh khiến phiên học sau trở nên nặng nề, khó tập trung.',
            '(B) Sai: Vẫn nạp thông tin mới gây tàn dư chú ý.',
            '(C) ĐÚNG: Cho mạng chế độ mặc định (DMN) của não thời gian sắp xếp và củng cố điều vừa học.',
            '(D) Sai: Vượt quá giới hạn chu kỳ Ultradian làm hiệu suất giảm mạnh ở giờ thứ 3–4.',
          ],
          takeaway: 'Nghỉ giữa phiên = Rời màn hình + Vận động nhẹ + Hít thở.',
        },
      },
      {
        id: 'self-04-q3',
        difficulty: 'medium',
        title: 'Câu 3 · Đặt mục tiêu cho 1 phiên Deep Work',
        prompt: 'Mục tiêu phiên học 50 phút nào dưới đây được định nghĩa tốt nhất để tránh lan man?',
        hint: 'Mục tiêu tốt có phạm vi hẹp, đo đếm được đầu ra cụ thể.',
        solutionMarkdown: 'Có đầu ra rõ ràng, kiểm chứng được sau đúng 50 phút: "Hoàn thành Bài 6 TOEIC + đạt ≥ 3/3 câu trắc nghiệm + lưu 1 dòng đúc kết" -> `(D)`.',
        mcqExercise: {
          partLabel: 'Kiểm tra hiểu bài · Thiết kế phiên học',
          options: [
            'Giỏi Tiếng Anh hơn.',
            'Học lập trình Web cho xong.',
            'Cố gắng tập trung thật tốt.',
            'Hoàn thành Bài 6 TOEIC, làm xong 3 câu thực hành cuối bài và trích 5 thẻ Flashcard mới.',
          ],
          correctIndex: 3,
          optionExplanations: [
            '(A) Sai: Quá chung chung, không đo được sau 50 phút.',
            '(B) Sai: Phạm vi quá rộng dễ gây áp lực và trì hoãn.',
            '(C) Sai: Chỉ nói thái độ, không có đầu ra hành động cụ thể.',
            '(D) ĐÚNG: Rõ phạm vi, vừa sức 50 phút và kiểm chứng được ngay khi hết giờ.',
          ],
          takeaway: 'Trước khi bấm đồng hồ, luôn chốt đúng 1 đầu ra cụ thể cho phiên đó.',
        },
      },
    ],
  },

  // CHẶNG 3 — ĐỌC SÁCH PHÂN TÍCH & HỆ THỐNG THÓI QUEN 1%
  {
    id: 'self-05-analytical-reading-habits',
    trackId: 'self',
    order: 5,
    title: 'Bài 5: Đọc sách Phân tích (4 Cấp độ) & Hệ thống Thói quen 1% (Atomic Habits)',
    summary:
      'Làm chủ 4 cấp độ đọc sách của Mortimer Adler, quy tắc 2 phút khởi đầu phá bỏ trì hoãn và vòng lặp 4 quy luật xây thói quen tự học bền bỉ.',
    quickSummary:
      'Bạn không vươn tới tầm mức mục tiêu của mình — bạn rơi xuống mức **hệ thống thói quen hằng ngày** của mình. Cải thiện 1% mỗi ngày kết hợp phương pháp đọc sách phân tích giúp việc tự học trở thành bản sắc tự nhiên thay vì dựa vào ý chí nhất thời.',
    estimatedMinutes: 25,
    chapterId: 'self-ch3',
    chapterTitle: 'Chặng 3 — Đọc sách Phân tích & Kỷ luật Bền bỉ 1%',
    chapterLabel: 'Chặng 3 · Đọc sâu & Thói quen 1%',
    chapterAccent: 'teal',
    difficulty: 'Trung bình',
    theoryMarkdown: `# Đọc sách Phân tích & Hệ thống Thói quen 1%

## 1. 4 Cấp độ Đọc sách (Mortimer Adler — *How to Read a Book*)

| Cấp độ | Cách thực hiện | Mục tiêu đạt được |
| --- | --- | --- |
| **1. Đọc sơ cấp** | Hiểu nghĩa câu chữ cơ bản | Nắm nội dung bề mặt |
| **2. Đọc kiểm tra (Inspectional)** | Trong 15 phút: đọc Mục lục, Lời mở đầu, Chương kết, lướt tiêu đề lớn | Biết **cấu trúc toàn cuốn sách** và quyết định có đáng đọc sâu không |
| **3. Đọc phân tích (Analytical)** | Đặt 4 câu hỏi lớn, gạch luận điểm chính, phản biện lại tác giả, ghi chú Cornell | **Tiêu hóa trọn vẹn** 1 cuốn sách giá trị và biến thành hành động |
| **4. Đọc đồng chủ đề (Syntopical)** | Đọc 2–3 cuốn cùng chủ đề, so sánh góc nhìn & tự tổng hợp lập luận riêng | Xây dựng tư duy độc lập cấp chuyên gia |

## 2. 4 Quy luật xây Thói quen Tự học bền bỉ (*Atomic Habits*)
1. **Rõ ràng (Make it Obvious)**: Dùng công thức dự định thực thi: *"Tôi sẽ [Học 1 bài TOEIC / ôn 15 Flashcard] vào lúc [20:00] tại [Bàn học của tôi]"*.
2. **Hấp dẫn (Make it Attractive)**: Ghép việc học với nghi thức dễ chịu (pha tách trà, bật nhạc Lo-Fi nhẹ, theo dõi Cây Tri Thức lớn lên mỗi ngày).
3. **Dễ dàng (Make it Easy) — Quy tắc 2 Phút**: Khi lười nhất, thu nhỏ thói quen xuống **dưới 2 phút** (*"Mở app và làm đúng 1 câu trắc nghiệm"*). Vượt qua lực cản khởi đầu là phần khó nhất!
4. **Thỏa mãn (Make it Satisfying)**: Đánh dấu hoàn thành bài thật, giữ chuỗi ngày đều đặn và áp dụng quy tắc **"Không bao giờ bỏ lỡ 2 ngày liên tiếp"**.
`,
    workedExamples: [
      {
        title: 'Ví dụ 1 — Áp dụng Quy tắc 2 Phút vào những ngày kiệt sức',
        scenario: 'Tối đi học về mệt chỉ muốn nghỉ, làm sao không đứt chuỗi lộ trình TOEIC 800+?',
        code: `❌ Mục tiêu nặng nề: "Tối nay phải giải trọn 1 đề TOEIC 2 tiếng" -> Quá mệt -> Bỏ luôn!\n✅ Quy tắc 2 Phút: "Mình chỉ mở ôn đúng 5 thẻ Flashcard (2 phút) rồi nghỉ." -> Thường sau khi mở máy 2 phút, bạn sẽ tự nhiên có đà làm thêm 15 phút nữa; còn nếu vẫn mệt, bạn vẫn giữ nguyên bản sắc người học mỗi ngày!`,
        output: 'Duy trì đều đặn 95% số ngày trong tháng thay vì "hừng hực 3 ngày rồi bỏ 2 tuần".',
        explanation:
          'Một thói quen phải được thiết lập tính đều đặn trước khi tối ưu hóa cường độ.',
      },
      {
        title: 'Ví dụ 2 — 4 Câu hỏi cốt lõi khi đọc sách Phân tích',
        scenario: 'Khung 4 câu hỏi dán ở đầu mỗi ghi chú tóm tắt sách trong Sổ tay.',
        code: `1. Cuốn sách / chương này bàn về vấn đề cốt lõi nào?\n2. Tác giả lập luận chi tiết bằng những bằng chứng/mô hình nào?\n3. Điều đó có đúng toàn bộ hay có ngoại lệ nào trong hoàn cảnh của mình?\n4. "Thế thì sao?" — Mình sẽ thay đổi 1 hành động cụ thể nào trong tuần này?`,
        output: 'Đọc 1 cuốn sách chất lượng mang lại thay đổi hành vi thật sự.',
        explanation:
          'Câu hỏi số 4 ("Thế thì sao?") là cầu nối biến tri thức trên giấy thành kết quả ngoài đời thực.',
      },
    ],
    commonPitfalls: [
      'Cố đọc từ trang 1 đến trang cuối mọi cuốn sách theo kiểu thụ động mà bỏ qua bước Đọc kiểm tra 15 phút để nắm khung xương trước.',
      'Chờ "có cảm hứng" mới ngồi vào bàn học thay vì thiết kế giờ cố định + Quy tắc 2 phút.',
      'Bỏ lỡ 1 ngày vì bận đột xuất rồi tự trách mình và buông xuôi cả tuần (vi phạm quy tắc "Không bỏ lỡ 2 ngày liên tiếp").',
    ],
    mindmapNodes: [
      {
        label: '4 Cấp độ Đọc sách',
        children: ['Sơ cấp -> Kiểm tra 15p (Mục lục/khung)', 'Phân tích (4 câu hỏi lớn & phản biện)', 'Đồng chủ đề (so sánh nhiều sách)'],
      },
      {
        label: 'Hệ thống Thói quen 1%',
        children: ['Rõ ràng (Giờ + Địa điểm cố định)', 'Dễ dàng (Quy tắc 2 phút khởi đầu)', 'Quy tắc vàng: Không bỏ lỡ 2 ngày liên tiếp'],
      },
    ],
    exercises: [
      {
        id: 'self-05-q1',
        difficulty: 'easy',
        title: 'Câu 1 · Bước Đọc kiểm tra (Inspectional Reading)',
        prompt: 'Trước khi đọc sâu một cuốn sách chuyên ngành dày 400 trang, bước "Đọc kiểm tra" 15 phút đầu tiên giúp bạn làm gì?',
        hint: 'Tưởng tượng bạn xem bản đồ toàn thành phố trước khi đi vào từng con hẻm.',
        solutionMarkdown: 'Đọc Mục lục, lời mở đầu và lướt tiêu đề để nắm toàn bộ khung xương/mục tiêu cuốn sách và chọn phần trọng tâm nhất -> `(B)`.',
        mcqExercise: {
          partLabel: 'Kiểm tra hiểu bài · Đọc sách phân tích',
          options: [
            'Đọc thật nhanh để thuộc lòng toàn bộ trang 1 đến trang 50.',
            'Nắm khung cấu trúc tổng thể (qua Mục lục, mở đầu, chương kết) để biết sách giải quyết gì và nên đọc sâu phần nào.',
            'Đếm xem cuốn sách có bao nhiêu ví dụ minh họa.',
            'Chép nguyên văn toàn bộ mục lục ra giấy.',
          ],
          correctIndex: 1,
          optionExplanations: [
            '(A) Sai: Đọc đuổi 50 trang đầu không cho thấy bức tranh tổng thể của cả cuốn sách.',
            '(B) ĐÚNG: Có "bản đồ" trước giúp các chương sau gắn khớp ngay vào cấu trúc lớn trong não.',
            '(C) Sai: Không giúp hiểu luận điểm sách.',
            '(D) Sai: Không cần chép máy móc, chỉ cần quét để nắm kiến trúc tư duy.',
          ],
          takeaway: 'Luôn dành 15 phút Đọc kiểm tra để dựng bản đồ trước khi đọc sâu từng chương.',
        },
      },
      {
        id: 'self-05-q2',
        difficulty: 'easy',
        title: 'Câu 2 · Ứng dụng đúng "Quy tắc 2 Phút"',
        prompt: 'Mục đích thật sự của "Quy tắc 2 Phút" (thu nhỏ bước khởi đầu việc học xuống dưới 2 phút) là gì?',
        hint: 'Phần khó nhất khi tự học là bước chuyển từ "đang nghỉ" sang "đã bắt đầu".',
        solutionMarkdown: 'Giảm tối đa lực cản tâm lý lúc bắt đầu để duy trì bản sắc học đều đặn mỗi ngày -> `(A)`.',
        mcqExercise: {
          partLabel: 'Kiểm tra hiểu bài · Atomic Habits',
          options: [
            'Xóa bỏ ma sát khởi đầu để dễ dàng bắt tay vào làm và duy trì nhịp đều đặn mỗi ngày.',
            'Khẳng định rằng chỉ cần học 2 phút mỗi ngày là đủ đạt 800+ TOEIC.',
            'Ép bản thân giải 1 đề thi trong 2 phút.',
            'Thay thế hoàn toàn các phiên Deep Work 90 phút.',
          ],
          correctIndex: 0,
          optionExplanations: [
            '(A) ĐÚNG: Khi đã vượt qua ngưỡng 2 phút đầu tiên, quán tính hành động sẽ kéo bạn học tiếp rất nhẹ nhàng.',
            '(B) Sai: 2 phút là cánh cửa bước vào thói quen, không phải giới hạn trần của việc học.',
            '(C) Sai: Phi thực tế.',
            '(D) Sai: Quy tắc 2 phút giúp bạn mở cánh cửa dẫn vào Deep Work, không thay thế Deep Work.',
          ],
          takeaway: 'Thiết lập thói quen trước (2 phút đều đặn) → Nâng cường độ sau (Deep Work).',
        },
      },
      {
        id: 'self-05-q3',
        difficulty: 'medium',
        title: 'Câu 3 · Phản ứng chuẩn khi lỡ bỏ 1 ngày học',
        prompt: 'Giả sử hôm qua bạn có việc đột xuất/ốm nên không kịp học chút nào. Nguyên tắc quản trị thói quen nào quan trọng nhất hôm nay?',
        hint: 'Quy tắc nổi tiếng của James Clear để ngăn một lần trượt biến thành bỏ cuộc hoàn toàn.',
        solutionMarkdown: '**Không bao giờ bỏ lỡ 2 ngày liên tiếp** — hôm nay quay lại ngay dù chỉ bằng một phiên nhẹ 5–10 phút -> `(C)`.',
        mcqExercise: {
          partLabel: 'Kiểm tra hiểu bài · Kỷ luật bền bỉ',
          options: [
            'Bỏ luôn tuần này, đợi sang đầu tháng sau làm lại cho đẹp chuỗi.',
            'Hôm nay ép học bù gấp 4 lần đến 2 giờ sáng để tự phạt mình.',
            'Áp dụng quy tắc "Không bỏ lỡ 2 ngày liên tiếp": quay lại nhịp học ngay hôm nay dù chỉ 1 phiên gọn nhẹ.',
            'Xóa hết lịch sử cũ để không phải nhìn thấy ngày bị đứt.',
          ],
          correctIndex: 2,
          optionExplanations: [
            '(A) Sai: Tư duy "tất cả hoặc không gì cả" là kẻ thù lớn nhất của kỷ luật dài hạn.',
            '(B) Sai: Học bù quá sức gây kiệt sức và khiến bạn sợ ngồi vào bàn ngày hôm sau.',
            '(C) ĐÚNG: Bỏ lỡ 1 ngày là tai nạn; bỏ lỡ 2 ngày liên tiếp là khởi đầu của một thói quen xấu mới.',
            '(D) Sai: Dữ liệu thật giúp bạn nhìn rõ nhịp học để điều chỉnh.',
          ],
          takeaway: 'Bỏ 1 ngày = bình thường. Không bao giờ bỏ 2 ngày liên tiếp = bí quyết thắng đường dài!',
        },
      },
    ],
  },
];

# Đề xuất Đại Cải Tổ ScholarOS — ChatGPT Plus (`Work · GPT-6.3 Astra High`) — Vòng 1
- **Project URL:** https://chatgpt.com/g/g-p-6b1e3429f7348191b6651709ee70e729-scholaros-red-team-chatgpt-plus/project
- **Chat URL:** https://chatgpt.com/g/g-p-6b1e3429f7348191b6651709ee70e729-scholaros-red-team-chatgpt-plus/c/6b1f9379-fe5c-83ec-b6ea-11ca41708e51

## I. Ba phát hiện Red-Team bổ sung cực kỳ nghiêm trọng
1. **`[P0-09]` Gian lận bằng ĐỘ DÀI đáp án (xáo trộn vẫn chưa đủ!):**
   - Toàn diện Quiz: **118/120** đáp án đúng là phương án dài nhất!
   - Toàn diện Vận dụng D+7: **120/120** đáp án đúng là phương án dài nhất!
   - C++ MCQ: **45/52 (86,5%)** đáp án đúng là dài nhất!
   - TOEIC Giáo trình: **52/155**, TOEIC B1 Listening: **33/48**, TOEIC B1 Reading: **28/75**, TOEIC Mini-Test: **69/110**.
   - **Kết luận:** Phải biên tập lại độ dài các phương án nhiễu + shuffle Fisher–Yates theo `attemptSeed` + thêm CI gate: tỷ lệ thắng nếu luôn chọn phương án dài nhất không vượt xác suất ngẫu nhiên quá 15 điểm %.
2. **`[P0-10]` Part 2 TOEIC lệch đáp án A:** 3 đề B1 có 21 câu Part 2 (3 lựa chọn) với phân bố **19 A / 2 B / 0 C** (chọn A ăn 90,5%!), và Diagnostic 14q còn 2 câu Part 2 bị 4 lựa chọn thay vì 3!
3. **`[P1-NEW]` Checkpoint B1 bị trùng đề:** 12/40 câu Checkpoint B1 dùng lại nội dung từ Mini-Test 1 & 2 -> cần bản đánh giá mới có ngữ liệu độc lập hoàn toàn (giữ ID cũ bảo toàn lịch sử).

## II. Trụ cột 1 — Bảo vệ dữ liệu (Sprint 1)
- Loại bỏ `ensureCleanRealMigrationOnce()` tự ý reset trong `App.tsx`; quản lý qua `schemaVersion, dbVersion, backupVersion, contentVersion, revision, generationId`; không autosave trước khi load xong.
- Đưa miền dữ liệu lớn sang **IndexedDB đa thế hệ** làm nguồn chính để Transaction Restore & Rollback có hiệu lực thật; không chỉ check `!== null`.
- Backup mới gồm `manifest.json + records/ + media/ + checksums SHA-256`; nếu backup cũ mất payload `media-ref://` phải báo rõ thiếu media.
- Error Boundary + màn hình cứu hộ 4 lựa chọn (Thử lại / Tải bản cứu hộ / Quay về bản ổn định trước / Nhập sao lưu).

## III. Trụ cột 2 — Sự thật học tập & Sư phạm (Sprint 2)
- Chuyển cấu trúc câu hỏi sang `options: { id, text, feedback }[]` + `correctOptionId` + `attemptSeed` Fisher–Yates shuffle; giữ lịch sử cũ theo `contentVersion`.
- CI Distribution Check: Quiz Toàn diện 30/30/30/30, Transfer D+7 30/30/30/30, C++ MCQ 13/13/13/13, giải thích khớp 100%, test 10.000 lượt shuffle, chống đoán theo độ dài.
- 5 trạng thái độc lập (`Đã đọc`, `Tự thử`, `Quiz đạt >= 80%` [giữ 60% ở Toàn diện để mở thực hành nhưng tách nhãn], `AC thật từ Judge`, `Vận dụng D+7`). C++ có cả quiz + code bắt buộc phải đạt cả hai.
- Tách `plannedSeconds / timerElapsedSeconds / activeStudySeconds`; 20p = 1.200 giây thật; Streak tính lại từ log hợp lệ theo UTC+7.
- Radar TOEIC: chia theo tổng số câu của từng Part trong đề; tách Độ phủ / Điểm Part / Độ chính xác trên câu đã làm; cấm nộp trắng tính điểm.

## IV. Trụ cột 3 — UX & Mobile 1 tay (Sprint 3–4)
- **Sidebar 6 mục:** `1. Hôm nay | 2. Học (C++, TOEIC, Toàn diện, Web, môn tự tạo) | 3. Luyện tập (Arena, Quiz, Listening, Reading, Mini-Test) | 4. Ôn tập | 5. Kế hoạch | 6. Thư viện`.
- Đưa AI Tutor/Deep Research vào ngữ cảnh Trợ giảng; Google & NotebookLM vào Thư viện; Music vào Tập trung; Khoanh vùng vào Công cụ/thanh chọn; 3D/Genie 4 vào Công cụ → Phòng thí nghiệm; Theme vào Cài đặt; Cây Tri Thức vào Học → Tiến độ; Mood vào Check-in cuối ngày; Toán rỗng vào Thêm môn.
- Trang `Hôm nay`: `<= 12` nút trên thân trang, CTA "Tiếp tục học" ở `Y <= 360px` desktop / `<= 420px` mobile.
- Mobile 1 tay: Bottom Nav `Hôm nay · Học · Luyện · Ôn · Thêm` (`>= 44×44px`), Micro-step hiện tên đầy đủ dọc, Dock tự thu nhỏ khi mở editor/lỗi, dừng rAF cây khi khuất viewport.

## V. Trụ cột 4 — Kỹ thuật cốt lõi (Sprint 3 & 5)
- `PlainText / InlineRichText / BlockRichText` + test cả ngân hàng cấm rò rỉ backtick/`.katex-error`.
- Flashcards phân domain (Ngôn ngữ / Lập trình / Khái niệm) bảo toàn lịch ôn SM-2 hiện tại.
- URL Hash (`#/today`, `#/learn/cpp/cpp-1`, `#/practice/arena/...`, `#/review/mistakes`, ...); lưu Quiz từng chọn + Pomodoro timestamp.
- **AI Proxy:** Giữ contract `/api/ai/*` phía frontend và triển khai adapter trên worker/backend; bỏ coi `VITE_SCHOLAR_TOKEN` là bí mật.
- **C++ Judge:** Kiểm tra HTTP + `Content-Type: application/json` + schema + `cpp === true` + phiên bản compiler (loại 200 HTML); tách rõ *Qua mẫu – AC cục bộ – AC máy chủ*; gửi `problemId` để server đối chiếu bộ test chuẩn thay vì tin `testCases` client gửi lên.
- **TOEIC Listening:** 6 SVG riêng cho Part 1 B1, audio tĩnh 30/30 bộ + Mini-Test + tải offline, tách chế độ Luyện tập vs Mô phỏng (đọc cả 4 câu Part 1 / 3 đáp án Part 2 thay vì lộ text).

## VI. Trụ cột 5 — Hiệu năng & Refactor (Sprint 6)
- Ngân sách khởi động: `<= 850 KB` chưa nén / `<= 250 KB` gzip (giảm ~67,8%).
- Tách `App.tsx`, `SubjectsView.tsx`, `QuizView.tsx` + tháo static import ở `TodayHub`, `CommandPalette`, `subjectGoalProgress`, `GlobalStudyDock`.
- Hợp nhất ~50 khóa `localStorage` qua **4 đợt** sao chép/đối chiếu/rollback an toàn.

## VII. 3 Quyết định phản biện gửi Gemini Pro
1. Có đồng ý nâng lỗi **đoán đáp án bằng độ dài (`P0-09`)** và cấp thành thạo sai lên **P0**?
2. Có đồng ý chuyển sang kiến trúc **IndexedDB đa thế hệ** làm nguồn chính để bảo vệ dữ liệu & rollback thật?
3. Có đồng ý tách hoàn toàn kết quả **học có trợ giúp / tự đánh dấu** khỏi **năng lực được kiểm chứng**?

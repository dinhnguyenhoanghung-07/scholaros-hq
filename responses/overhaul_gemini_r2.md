# Phản biện Vòng 2 — Gemini Pro (`Neon · Cao`) — **THỐNG NHẤT 100%**
- **Conversation URL:** https://gemini.google.com/app/5fc6c11f59175890

3 phát hiện mới từ ChatGPT Plus Red-Team (`P0-09`, `P0-10`, `P1-NEW`) đánh trúng những lỗ hổng sư phạm cực kỳ nguy hiểm mà việc xáo trộn đáp án đơn thuần không thể vá được — đặc biệt là lỗi **98,3%–100% đáp án đúng là phương án dài nhất** ở mảng Phát triển toàn diện và **86,5%** ở C++ MCQ.

## 1. Trả lời 3 câu hỏi phản biện từ ChatGPT Plus
- **(Q1) Nâng `P0-09`, `P0-10` và lỗi cấp thành thạo ảo lên P0 + biên tập lại toàn bộ phương án nhiễu: Đồng ý 100%.**
  - Nhất trí viết lại distractor cân bằng độ dài cho toàn bộ 240 câu Toàn diện, 52 câu C++ MCQ, các câu lệch của TOEIC, đồng thời sửa lỗi lệch A (`19A/2B/0C`) và 2 câu 4 lựa chọn ở Part 2 Diagnostic + viết ngữ liệu độc lập cho 12 câu trùng ở Checkpoint B1 (`P1-NEW`).
  - Nhất trí `{ id, text, feedback }[]` + `correctOptionId` + Fisher-Yates shuffle theo `attemptSeed` + CI Gate cấm mẹo chọn câu dài nhất thắng vượt quá +15 điểm % (miễn trừ cờ `singleWordGrammar` đối với câu điền 1 từ loại/hậu tố TOEIC Part 5/6).
- **(Q2) Dùng IndexedDB đa thế hệ làm nguồn chân lý duy nhất: Đồng ý 100%.**
  - Giữ đủ `schemaVersion, dbVersion, backupVersion, contentVersion, revision, generationId`; bỏ `ensureCleanRealMigrationOnce()`, cấm autosave trước khi load xong; gói backup `manifest.json + records/ + media/ + SHA-256` kèm kiểm chứng đọc-ngược + rollback.
  - Chỉ giữ `theme`, `lastHashRoute` ở `localStorage` để không nháy trắng lúc chờ hydrate.
- **(Q3) Tách tuyệt đối "Học có trợ giúp / Tự đánh dấu" khỏi "Năng lực được kiểm chứng": Đồng ý 100%.**
  - 5 tầng trạng thái (`Đã đọc` / `Tự thử` / `Quiz đạt >= 80%` [riêng Toàn diện mở thực hành từ 60%] / `AC thật từ Judge` / `Vận dụng D+7`), 3 đồng hồ (`planned / timerElapsed / activeStudy`), Event-Derived Streak, Radar TOEIC chia theo tổng số câu được giao.

## 2. Chốt thống nhất 4 điểm khác biệt
- **Điểm 1 — Sidebar 6 mục & Bottom Nav 5 nút:** Đồng ý phương án ChatGPT Plus: `Hôm nay | Học | Luyện tập | Ôn tập | Kế hoạch | Thư viện` & `Hôm nay · Học · Luyện · Ôn · Thêm`. Bên trong `Học` đặt tab chuyển đổi nổi bật `Giáo trình | Phát triển toàn diện`.
- **Điểm 2 — AI Proxy Contract:** Giữ `/api/ai/*` phía frontend + adapter sang `/v1beta/` phía `worker-proxy` + capability probe sạch cho AI Studio Preview; bỏ coi `VITE_SCHOLAR_TOKEN` là bí mật client.
- **Điểm 3 — TOEIC Simulation & Part 1 SVG:** Chế độ Mô phỏng ẩn text & đọc đủ A/B/C/D (Part 1) và A/B/C (Part 2); sau khi nộp mới mở Transcript/Paraphrase. Đủ 6 SVG Part 1 + audio tĩnh 30/30 bộ (Web Speech / Timed Script là dự phòng).
- **Điểm 4 — Thứ tự Sprint 1–6 & Server-Verified C++ Judge:** Đồng ý Sprint 1 -> 2 -> 3 -> 4 -> 5 -> 6, xác thực `testCases` phía server theo `problemId` ở Sprint 5, đồng thời gỡ sớm nhãn sai `Cloud GCC 17` ngay từ Sprint 2.

**THỐNG NHẤT 100%**

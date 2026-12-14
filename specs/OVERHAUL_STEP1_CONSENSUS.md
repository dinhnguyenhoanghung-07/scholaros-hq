# SPEC ĐẠI CẢI TỔ SCHOLAROS V4 — ĐỒNG THUẬN 100% (GEMINI PRO × CHATGPT PLUS)
- **Điểm xuất phát (Codex Audit `9bea249`):** `4,6 / 10`
- **Mục tiêu nghiệm thu:** `>= 8,5–9 / 10` (`>= 85/100`), `0` lỗi P0, bảo toàn 100% **28 ID V2 / 70 bài C++ Arena / 24 bài Phát triển toàn diện / dữ liệu TOEIC B1**, `0%` mất dữ liệu người dùng.

## I. Kiến trúc Chốt (5 Trụ cột Thống nhất 100%)
1. **Trụ cột 1 — Nền móng Dữ liệu & Khôi phục (`Sprint 1`):**
   - **IndexedDB đa thế hệ (`generationId`, `schemaVersion`, `dbVersion`, `backupVersion`, `contentVersion`, `revision`)** là nguồn chân lý duy nhất, chia 6 Domain Stores logic (`profile`, `learning`, `review`, `planner`, `library`, `activity`) + stores kỹ thuật (`media`, `meta`, `journal`, `quarantine`). Chỉ giữ 2 cờ giao diện nhẹ (`theme`, `lastHashRoute`) ở `localStorage` tránh nháy khung.
   - Bỏ `ensureCleanRealMigrationOnce()`, cấm autosave trước khi load/hydrate xong, cấm ghi đè lịch/kỳ thi cá nhân bằng seed (`only seed when !hasInitializedStore && raw === null`).
   - **Dual-Read / Single-Write** đọc `localStorage` cũ trong tối thiểu **2 bản ổn định**; không hồi sinh field người dùng đã chủ động xóa sau khi V4 xác minh thành công.
   - **Sanitizer Read-Time Guard** lọc `[null]`/`undefined` + **Error Boundary 2 tầng** (Global + per-View) kèm màn hình khôi phục khẩn cấp 4 nút (Thử lại / Tải bản cứu hộ / Quay về snapshot trước / Nhập sao lưu).
   - **Atomic Restore** 4 pha (`Pre-flight` -> `Snapshot` -> `Strict Write` không catch rỗng -> `Read-Back Verify` checksum/count & auto-rollback nếu lỗi) + **2 chế độ Backup**: Sao lưu Nhanh JSON (cảnh báo số media nặng bị trừ, không sinh `media-ref://` mồ côi) vs Sao lưu Đầy đủ ZIP (`manifest.json + records/ + media/ + SHA-256`).

2. **Trụ cột 2 — Sự thật Học tập & Sư phạm (`Sprint 2`):**
   - **Sửa P0-05, P0-09 (độ dài), P0-10 (Part 2), P1-NEW (Checkpoint trùng):** Biên tập lại phương án nhiễu cân bằng độ dài cho 240 câu Toàn diện, 52 câu C++ MCQ, câu lệch TOEIC; sửa 19A/2B/0C Part 2 + 2 câu 4-lựa chọn Diagnostic + 12 câu trùng Checkpoint B1. Chuyển cấu trúc câu hỏi sang `{ id, text, feedback }[]` + `correctOptionId` + Fisher–Yates shuffle theo `attemptSeed` (lưu trong IndexedDB).
   - **CI Gate `npm run audit:questions`:** kiểm phân bố A/B/C/D (`<= 35%` cho 4 lựa chọn; 3 lựa chọn kiểm chuẩn riêng), mẹo chọn câu dài nhất (`<= +15 điểm %` so với ngẫu nhiên, trừ cờ `singleWordGrammar` Part 5/6), giải thích khớp 100% sau 10.000 lượt shuffle, cấm trùng đề độc lập & lộ đáp án.
   - **5 Trạng thái Trung thực + Ngưỡng `60% / 80%` (bỏ 70%):** `Đã đọc` -> `Tự thử` (>= 60% mở thực hành có hỗ trợ) -> `Quiz đạt` (>= 80%, hoặc 4/5) -> `AC thật từ Judge` (C++ có cả quiz + code bắt buộc đạt cả hai) -> `Vận dụng D+7` (Toàn diện cần >= 5/7 ngày lịch khác nhau + D+7 >= 80%). Gỡ sớm nhãn sai `Cloud GCC 17`.
   - **3 đồng hồ & Streak thật:** Tách `plannedSeconds / timerElapsedSeconds / activeStudySeconds` (pause idle); Event-Derived Streak tính lại theo ngày VN (bỏ tick quest tự lùi streak); Radar TOEIC chia theo tổng số câu được giao của từng Part + cấm nộp trắng 0 câu vào lịch sử thi.
   - Xử lý gọn 2 môn Toán 0 bài sang "Môn tự nhập / Kho tài liệu cá nhân" (không hiện giáo trình rỗng cạnh C++/TOEIC).

3. **Trụ cột 3 — Luồng học & Kỹ thuật Cốt lõi (`Sprint 3` + `Sprint 5`):**
   - **3 chuẩn văn bản:** `PlainText`, `InlineRichText` (MCQ, đáp án, Flashcards — hết sạch backtick/LaTeX thô + CI check `.katex-error`), `BlockRichText` (giáo trình, giải thích dài, AI Tutor).
   - **Flashcards theo miền (`language | code | concept`)** liên kết Mistake Bank qua `linkedCardId` (bỏ luyện phát âm US/UK & đặt câu tiếng Anh trên thẻ C++, giữ nguyên lịch ôn SM-2).
   - **Persistence & Routing:** Quiz + Pomodoro timestamp lưu bền vững trong **IndexedDB** (`sessionStorage` cache) + **URL Hash Routing** (`#/today`, `#/learn/...`, `#/practice/...`, `#/review/...`, `#/plan`, `#/library`).
   - **AI Proxy (`Sprint 2–3` probe, `Sprint 5` full):** Giữ `/api/ai/*` phía frontend (`resolveAiUrl`), viết adapter dịch sang `/v1beta/` phía Worker (bổ sung CORS `scholaros-hung2007.ai.studio`, `x-gemini-api-key`), bỏ `VITE_SCHOLAR_TOKEN` khỏi client secrets; static AI Studio không có backend hiện rõ trạng thái không bắn 404 mù.
   - **C++ Judge (`Sprint 2` capability check + gỡ nhãn giả, `Sprint 5` full):** Chỉ bật nút chạy khi `HTTP 200` + `Content-Type: application/json` + schema + `cpp === true`; 4 trạng thái rõ ràng; gửi `problemId` để server kiểm test chuẩn (phân biệt `Đã chạy / Qua mẫu / AC cục bộ / AC máy chủ`).
   - **TOEIC Listening & Part 1 (`Sprint 5`):** 6 SVG riêng cho Part 1 B1; Audio 3 tầng (static MP3/Opus + offline cache -> Web Speech check `voices.length` -> Timed Script không tính điểm Listening); tách Learn vs Exam Simulation chuẩn IIBC (Exam đọc đủ A/B/C/D cho Part 1 & A/B/C cho Part 2 với audio cố định khớp đáp án đã cân bằng).

4. **Trụ cột 4 — Tinh gọn UX 6 mục & Mobile 1 tay (`Sprint 4`):**
   - **Sidebar 6 mục:** `Hôm nay | Học | Luyện tập | Ôn tập | Kế hoạch | Thư viện` (trong `Học`, C++ / TOEIC / Toàn diện ngang hàng; thử thách Toàn diện hằng ngày ghim tại `Hôm nay`).
   - **Bottom Nav 5 nút (`>= 44×44px`):** `Hôm nay · Học · Luyện · Ôn · Thêm`.
   - **`Hôm nay`:** `<= 12` nút mặc định (tối đa 15), Hero Tiếp tục học tại `Y = 80–260px` (CTA bottom `<= 360px` desktop / `<= 420px` mobile); gỡ Cây Tri Thức, mood picker, hạt nền khỏi trang chủ; xóa số liệu hardcode (`12/38` -> động).
   - **Mobile `390×844`:** Header tối đa 2 nút (`>= 220px` tiêu đề); Micro-Stepper 1 dòng + xổ dọc đủ chữ; Focus Dock tự thu nhỏ khi mở editor/lỗi + padding đáy động (không che lỗi C++ Arena); dừng rAF cây ngoài viewport.

5. **Trụ cột 5 — Hiệu năng & Refactor Kiến trúc (`Sprint 6`):**
   - **Ngân sách JS khởi động (tính cả modulepreload + auto-fetch):** `<= 850 KB` chưa nén / `<= 250 KB` gzip. Tạo `catalogIndex.ts` (~20 KB), lazy-load `curriculum-data`, `cpp-arena-data`, `BlockRichText + KaTeX`, tách `pomodoroStore.ts` khỏi `FocusModeView`.
   - **Strangler Fig Refactor:** tách dần `App.tsx` (5.821d), `SubjectsView.tsx` (8.731d), `QuizView.tsx` (5.284d) + 4 đợt chuyển kho `localStorage` -> IndexedDB.

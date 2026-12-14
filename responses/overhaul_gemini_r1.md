# Đề xuất Đại Cải Tổ ScholarOS — Gemini Pro (`Neon · Cao`) — Vòng 1
- **Conversation URL:** https://gemini.google.com/app/5fc6c11f59175890

Kết quả kiểm định 4,6/10 từ Codex là một cú phanh cực kỳ đáng giá: ScholarOS đang đi đúng hướng về nội dung nhưng đã phình tính năng vượt quá sức chịu tải của nền móng dữ liệu, sự trung thực sư phạm và cấu trúc giao diện.
Để kéo ScholarOS lên ngưỡng 8,5–9/10 mà vẫn bảo toàn tuyệt đối 28 ID V2, 70 bài C++ Arena, 24 bài Phát triển toàn diện, dữ liệu TOEIC B1 và 0% mất dữ liệu người dùng, dưới đây là Phương án Đại Cải Tổ 5 Trụ cột (chia theo 6 Sprint có cổng kiểm định chặn lỗi) để đối chiếu và chốt thống nhất với ChatGPT Plus.

## Trụ cột 1: Bảo vệ Dữ liệu & Migration An toàn Tuyệt đối (Sprint 1)
1. **Migration phi phá hủy & Cấm ghi đè dữ liệu mẫu (P0-01)**
   - Quy tắc Seed nghiêm ngặt: Toàn bộ bộ khởi tạo mẫu (như 5 kỳ thi mẫu 12/2026 trong `plannerToolsStorage.ts`) chỉ được chạy khi thỏa mãn đồng thời 2 điều kiện: tài khoản chưa từng khởi tạo (`!hasInitializedStore`) và khóa lưu trữ hiện tại hoàn toàn trống (`raw === null`).
   - Danh mục Migration đầy đủ trong `App.tsx`: Rà soát và đưa trọn 5 nhánh đang bị sót (`tasks`, `scratchpad`, `library`, `schedule`, `goals`) vào bảng đăng ký `STORAGE_REGISTRY` thống nhất, lũy đẳng (idempotent).
2. **Lớp Sanitizer bắt buộc & Cách ly dữ liệu hỏng (P0-04)**
   - Sanitize tại cửa đọc (Read-Time Guard): loại bỏ phần tử `null` / `undefined` / không phải object, ép kiểu mặc định cho các trường thiếu.
   - Cách ly thay vì xóa trắng: sao lưu JSON lỗi sang `scholaros_quarantine_<key>_<timestamp>` và thông báo cho phép tải về trước khi reset.
   - Error Boundary 2 tầng (Global + per-View) với Màn hình Khôi phục Khẩn cấp gồm 3 nút: (1) Tải sao lưu JSON, (2) Quét & dọn bản ghi lỗi (`[null]`), (3) Quay về Trang chủ.
3. **Restore theo Giao dịch (Atomic Transaction) & Kiểm chứng thật (P0-02)**
   - 4 pha bắt buộc: Pre-flight Check (`navigator.storage.estimate()`, Sanitizer) -> Snapshot Rollback -> Strict Write (không catch rỗng) -> Read-Back Verify (đối chiếu số lượng + checksum, lỗi thì rollback tự động).
4. **Giải quyết triệt để Media > 50 KB (P0-03)**
   - Mở đủ Whitelist IndexedDB + `mediaResolver` duy nhất (hiển thị khung giữ chỗ tử tế nếu thiếu blob).
   - Tách 2 chế độ Sao lưu: Sao lưu Nhanh (nhẹ, cảnh báo không kèm media nặng, không xuất `media-ref://` mồ côi) vs Sao lưu Đầy đủ (Full Bundle `.scholaros-full.json` / `.zip` chứa payload media).

## Trụ cột 2: Sự thật Học tập & Sư phạm Trung thực (Sprint 2)
1. **Sửa tận gốc lỗi lệch đáp án 240/240 A & 46/52 B (P0-05)**
   - Tầng 1 (Dataset + CI Gate `npm run audit:questions`): đảo phân bố đáp án đúng về ~25% ± 5% (4 lựa chọn) / 33% ± 5% (Part 2 3 lựa chọn); chuẩn hóa giải thích bỏ hardcoded chữ cái; tự động FAIL nếu >35% lệch.
   - Tầng 2 (Deterministic Runtime Shuffle): `{ id, text, isCorrect, distractorNote }`, xáo trộn theo `attemptSeed` lưu theo phiên.
2. **Mô hình 5 Trạng thái Trung thực:** Chưa học / Đã đọc / Đã tự thử / Đạt kiểm chứng (Quiz >= 70% [60% Chặng 0]; Code C++ phải AC thật từ `g++` Judge) / Đã vận dụng (5/7 ngày lịch khác nhau thực sự; SM-2 sau >= 7 ngày).
   - Chặn cộng phút & Streak ảo: Thời gian tính theo thời gian hoạt động thật (pause sau 2-3p idle); Daily Quest chỉ tính theo sự kiện thật; Streak tính lại từ `studyLogByDate` (bỏ tick quest sẽ lùi lại streak nếu tụt ngưỡng).
3. **Sửa Radar TOEIC, Đồng bộ Mistake Bank ↔ SM-2 & Môn Toán trống**
   - Radar TOEIC chia theo tổng số câu của từng Part; chặn nộp bài trắng 0 câu vào lịch sử thi.
   - `Mistake Bank` lưu `linkedCardId` làm Single Source of Truth với SM-2.
   - Môn Toán trống (0 bài): Ẩn khỏi thanh lộ trình chính hoặc chuyển sang "Môn tự nhập / Kho tài liệu cá nhân".

## Trụ cột 3: Tinh gọn UX, Điều hướng & Tối ưu Mobile 1 tay (Sprint 3–4)
1. **Rút gọn Sidebar từ 16 mục xuống đúng 6 mục lõi:** `Hôm nay`, `Giáo trình`, `Phát triển toàn diện`, `Ôn tập` (gộp SM-2 + Mistake Bank + Quiz), `Kế hoạch & Tập trung`, `Thư viện & Ghi chú` (kèm NotebookLM/Drive). Đưa Hỏi Em/Khoanh vùng/Deep Research vào 1 Drawer; 3D/Genie 4 vào ngữ cảnh bài học; Music vào Focus Dock; Theme/Google/Backup vào Cài đặt.
2. **Thiết kế lại `Hôm nay` (<= 15 nút, nút "Tiếp tục học" ở Y = 80–260px):** Khối 1 Hero Tiếp tục học -> Khối 2 Daily Quest thật + Hàng đợi SM-2 -> Khối 3 Dưới đường gấp (kỳ thi, lỗi mới). Gỡ Cây Tri Thức, mood picker, hạt nền khỏi `Hôm nay`. Xóa con số hardcode (dùng selector động).
3. **Mobile 1 tay (`390×844`):** Bottom Nav 5 nút >= 44×44px; Header tối đa 2 nút phải trả lại >= 220px tiêu đề; `LessonMicroStepper` thành dạng gọn 1 dòng + xổ xuống; padding đáy động & tự thu gọn Focus Dock thành pill trên header khi mở C++ Arena / Quiz / Mini-Test.

## Trụ cột 4: Sửa Lỗi Kỹ thuật Cốt lõi (Sprint 3 & 5)
1. **`PlainText / InlineRichText / BlockRichText`** cho toàn app (hết sạch `` `lower_bound(x)` `` hay `**nhỏ nhất**` thô).
2. **`cardDomain: 'language' | 'code' | 'concept'`** cho Flashcards (thẻ C++ ẩn hoàn toàn phát âm US/UK & đặt câu tiếng Anh).
3. **Quiz sessionStorage persistence (`attemptSeed`, `answersMap`), Timestamp-based Pomodoro, Hash Routing (`#/today`, `#/subjects/cpp/...`).**
4. **AI Proxy `/v1beta/`, C++ Judge Capability Check (check `content-type: application/json`, xóa nhãn giả `Cloud GCC 17`), TOEIC Part 1 SVG (3–8 KB/tranh) + Audio 3 tầng (pre-generated MP3/Opus / Web Speech có check voices / Timed Script mode).**

## Trụ cột 5: Hiệu năng & Refactor Kiến trúc (Sprint 6)
1. **Hạ JS khởi động từ 2,64 MB -> <= 850 KB (`<= 250 KB` gzip):** tạo `catalogIndex.ts` (~20 KB), chỉ lazy-load `BlockRichText + KaTeX` khi cần, tách `pomodoroStore.ts` khỏi `FocusModeView.tsx`, `IntersectionObserver` cho `livingTreeRenderer.ts`.
2. **Tách `App.tsx`, `SubjectsView.tsx`, `QuizView.tsx` theo Strangler Fig** và **gom ~50 khóa `localStorage` thành 6 `scholaros_v4_*` stores (Dual-Read, Single-Write)** không làm mất dữ liệu live.

## 3 Điểm mở đối chiếu với ChatGPT Plus
1. Ngưỡng đỗ Quiz: giữ 2 mức (60% Chặng 0 / 70% thực chiến & Toàn diện) hay 70% đồng loạt?
2. Audio 30 bộ TOEIC Listening: sinh sẵn 30 file MP3/Opus tĩnh trong repo/CDN cho toàn bộ hay chỉ Mini-Test + Drill dùng Web Speech/fallback?
3. Kéo AI Proxy (404) + C++ Judge capability check lên cuối Sprint 2 trước phần UX để người học hết lỗi đỏ ngay lập tức?

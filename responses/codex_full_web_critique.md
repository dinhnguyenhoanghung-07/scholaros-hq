# Báo cáo kiểm định toàn diện ScholarOS — Codex (`GPT-6.3 Astra High`)
- **Repository:** `dinhnguyenhoanghung-07/scholaros-hq`
- **Branch / Commit:** `dev` @ `9bea249717345da2dc03c8bf06a423a963dfdf80`
- **Task URL:** https://chatgpt.com/local/6b1f8bc6-9328-83ec-9b75-1008ecdce107
- **Chế độ:** READ-ONLY Audit (`npm ci`, `npm run build` Vite 8.4.2, `tsc --noEmit`, `30/30` client tests, `2/2` smoke tests, `126/126` C++ B1 GCC 14.2.0, `368/368` Arena + `121/121` Curriculum Local Judge, Headless Chromium `156.0.8078.79` tại `1280×800` & `390×844`)

---

**Điểm tổng thể: 4,6 / 10**

Nếu đây là sản phẩm cá nhân của một sinh viên đang tự xây dựng công cụ học tập, khối lượng công việc đã thực hiện là đáng kể. Nhưng nếu chấm theo tiêu chuẩn một sản phẩm EdTech hoàn chỉnh, đủ tin cậy để sinh viên sử dụng hằng ngày và sẵn sàng trả tiền, chưa thể cho quá 5/10.

Vấn đề lớn nhất của ScholarOS là sự mất cân đối giữa số lượng tính năng, chất lượng triển khai và độ tin cậy của kết quả học tập:
- Toàn bộ **240/240 câu hỏi** trong phần *Phát triển toàn diện* có đáp án đúng ở vị trí **A (`correctIndex: 0`)**.
- **46/52 câu** trắc nghiệm C++ trong giáo trình có đáp án đúng ở vị trí **B (`correctIndex: 1`)** (chọn B toàn bộ được `88,46%`).
- Người học làm sai quiz (`0/1`), chưa chạy code, bấm "Đánh dấu xong" + "Đã hiểu" vẫn được ghi nhận hoàn thành bài và mở sang bài tiếp theo.
- Phiên học 15 phút có thể bỏ qua các bước và vẫn được cộng đủ 15 phút.
- Migration hồ sơ cũ & Restore khi đầy storage có thể làm mất dữ liệu thật, thậm chí báo khôi phục thành công giả.
- Dữ liệu chứa phần tử `null` (`notes: [null]`, `mistakeBank: [null]`) gây trắng toàn bộ màn hình (`body.innerText === ''`).
- Bản build mặc định không chạy được chấm C++ (`GET /api/code/capabilities` rơi về HTML fallback, `POST /api/code/run` 404), **Hỏi Em** & **Deep Research** trả 404 do không khớp contract `/v1beta/` của `app/worker-proxy`.
- Trang chủ tải ngay **2.644.276 byte** JS chưa nén (`738.822 byte` encoded / `742.422 byte` transfer) trước khi người dùng chọn môn học.

---

## II. Bảng chấm điểm 7 trục

| Trục đánh giá | Điểm | Nhận xét |
|---|---:|---|
| (a) UX, điều hướng, mật độ thông tin | **5/10** | Nhiều lựa chọn ngang hàng, thiếu phân cấp hành động chính |
| (b) Hiệu năng | **5/10** | Localhost khá nhanh nhưng chi phí khởi động quá lớn (`2,64 MB` JS + `367 KB` CSS) |
| (c) Chất lượng sư phạm | **5/10** | Tài liệu & bài tập tốt, nhưng hệ thống đánh giá năng lực thiếu tin cậy (lệch đáp án A/B + cho tick giả) |
| (d) Độ ổn định | **4/10** | Lỗi tích hợp AI/Judge, mất state Quiz/Pomodoro, nguy cơ mất dữ liệu & màn hình trắng |
| (e) Kiến trúc, bảo trì | **3,5/10** | God components (`SubjectsView` 8.731 dòng, `App` 5.821 dòng, `QuizView` 5.284 dòng), ~50 khóa `localStorage`, coupling cao |
| (f) Mobile (`390×844`) | **4,5/10** | Không tràn ngang (`scrollWidth === 390`), nhưng header bóp còn `79px`, micro-step `57px`, Focus Dock che lỗi |
| (g) Tính thực dụng hằng ngày | **5/10** | Có giá trị nếu dùng vài chức năng riêng, tốn công quản lý & dễ nản khi dùng toàn bộ |
| **Trung bình** | **4,6/10** | **Chưa đủ độ tin cậy để trở thành công cụ học tập chính** |

---

## VI. Tổng hợp lỗi theo mức ưu tiên

### 🔴 P0 — Nghiêm trọng (Cần xử lý trước khi phát hành cho số đông)
- **P0-01 — Migration xóa dữ liệu thật:** `src/App.tsx:489–507` bỏ sót `tasks, library, schedule, goals, scratchpad`; `src/utils/plannerToolsStorage.ts:157–165` ghi đè kỳ thi cá nhân bằng 5 kỳ thi mặc định nếu thiếu migration flag.
- **P0-02 — Restore báo thành công giả:** `src/utils/storage.ts:132–153` nuốt lỗi ghi; `src/utils/backupStorage.ts:585–590` chỉ check key tồn tại (`!== null`) khiến `SettingsModal.tsx:286–305` báo thành công khi `flashcards`/`mistakes` ghi hụt.
- **P0-03 — Backup media lớn (`> 50 KB`) không phục hồi được:** xuất ra `media-ref://med_bkp_001` thiếu payload nhị phân và chưa có client resolver/IndexedDB whitelist đầy đủ.
- **P0-04 — Crash trắng toàn trang khi có phần tử `null`:** `notes: [null]` (`App.tsx:412–449`, `TodayHub.tsx:462`) hoặc `mistakeBank: [null]` (`progressV3Storage.ts:339–357`, `LearningProgressHubCard.tsx:74`) + chưa có React Error Boundary.
- **P0-05 — Ngân hàng trắc nghiệm mất giá trị đo:** **240/240 đáp án A** trong *Phát triển toàn diện* (`holisticSkillsLessons.ts`, `holisticFoundationsLessons.ts`), **46/52 đáp án B** trong giáo trình C++; không shuffle phương án (`QuizView.tsx:2765–2780`, `SubjectsView.tsx:6673`).
- **P0-06 — AI Frontend ↔ Worker bất đồng bộ contract:** Frontend gọi `/api/ai/chat`, `/api/ai/deep-research/start` (404), trong khi `app/worker-proxy/src/index.ts:129–136` chỉ nhận `/v1beta/...`.
- **P0-07 — Chấm C++ chết ở bản build mặc định:** `GET /api/code/capabilities` trả `200 text/html` (SPA fallback), `POST /api/code/run` trả `404` dù UI gắn nhãn `Cloud GCC 17`. Khi nối đúng `VITE_LOCAL_JUDGE_URL=http://127.0.0.1:4321` thì pass **368/368 Arena + 121/121 Curriculum**.
- **P0-08 — TOEIC Listening 0/30 bộ có file audio dự phòng:** Thiết bị thiếu giọng Web Speech (`speechSynthesis.getVoices().length === 0`) bị chặn luyện nghe hoàn toàn.

### 🟠 P1 — Quan trọng (Ảnh hưởng niềm tin, hiệu năng & mobile)
- **Tiến độ & thời lượng thiếu trung thực (P1-01..P1-08):** Làm sai quiz `0/1` + bấm tay vẫn hoàn thành bài; `LearningProgressHubCard` 20p xong trong 3 click; bỏ chọn quest vẫn giữ streak; phiên 15p skip bước vẫn cộng 15p; SM-2 tính tối thiểu 2p theo số lượt.
- **Mất state & thiếu routing (P1-09..P1-13):** Chuyển tab mất tiến độ Quiz (`1/10 -> 0/10`); reload mất Pomodoro đang đếm (`24:08 -> 25:00`); mọi view đều là `/`.
- **Markdown/LaTeX thô & Lỗi ngữ cảnh (P1-14, P1-29):** `` `lower_bound(x)` ``, `**...**` hiển thị thô ở `SubjectsView.tsx:6728, 6816, 6827` (49/52 câu C++ & 100/155 câu TOEIC có backtick trong giải thích) và `QuizView.tsx:3513–3520`; thẻ lỗi C++ hiện khung luyện phát âm US/UK + viết câu tiếng Anh (`FlashcardsView.tsx:1233, 1569–1586`).
- **Hiệu năng khởi động (P1-15..P1-16):** Tải `2.644.276 byte` JS (`12` file preloaded ngay lúc mở trang vì `TodayHub`, `CommandPalette`, `subjectGoalProgress`, `MarkdownRenderer` kéo theo); `FocusModeView` bị `GlobalStudyDock` import tĩnh làm hỏng dynamic import; `livingTreeRenderer.ts` chưa dừng rAF khi canvas cuộn khỏi màn hình.
- **Mobile & Che UI (P1-17..P1-18):** Header mobile co tiêu đề còn `79px` (`Trang chủ ...`); `LessonMicroStepper` cắt chữ còn `57px` (`1. Khá...`); Focus Dock đè lên dòng báo lỗi `Không chạy được mã nguồn (mã 404)` trên C++ Arena.
- **Đồng bộ số liệu, Backup & TOEIC (P1-19..P1-28):** `QuizView.tsx:4692` vẫn ghi "12 bài C++ (38 quiz) / 16 bài TOEIC (111 quiz)" thay vì `22/52` và `23/155`; `toeicV3FoundationData.ts:164` ghi 25p vs mô tả 10p; `Mistake Bank` đề nghị đẩy lại sau khi đã lưu SM-2 (`SubjectsView.tsx:1866`); Radar TOEIC chỉ tính trên số câu đã chọn (nộp trắng được); Backup sót draft Mini-Test TOEIC (`scholaros_toeic_*`); 5 kỳ thi `seedData.ts` gắn cứng 12/2026; Toán `MATH101/MATH201` trống 0 bài.

---

## X–XIV. Bố cục đề xuất & Lộ trình 8 Sprint lên chuẩn 8,5–9/10

1. **Cắt/Ẩn/Gộp ~50–60% thành phần thừa trên trang chủ:** Thu nhỏ Cây Tri Thức, bỏ `chọn sáng/chiều/tối`, `gọi cơn gió`, `tạo ảnh 8K` khỏi trang chính; gộp nút Tiếp tục học thành 1 khối duy nhất ngay màn hình đầu (`Hôm nay`, `Học tập`, `Ôn tập`, `Thư viện`, `Kế hoạch`); gộp `Khoanh Hỏi Em` & `Khoanh 3D` thành 1 nút; đưa `Google & Notebook`, `Deep Research`, `Music`, `Genie 4`, đổi theme vào menu công cụ/thư viện/cài đặt.
2. **Thứ tự 8 Sprint cải tổ:**
   - **Sprint 1:** Schema migration an toàn, bảo vệ dữ liệu (`null` guard + Error Boundary), sửa Restore/Backup giả.
   - **Sprint 2:** Trộn/cân bằng lại toàn bộ 240 câu Toàn diện + 52 câu C++ + đề TOEIC; tách rạch ròi *Đã đọc / Đã thử / Quiz đạt / AC thật / Ôn sau 7 ngày*; bỏ cộng thời gian ảo.
   - **Sprint 3:** Thống nhất contract AI Worker (`/api/ai/*` vs `/v1beta/`), auto-detect Local Judge + báo lỗi thật thay vì gắn mác Cloud giả, thêm audio thực (hoặc fallback rõ) + ảnh Part 1 TOEIC.
   - **Sprint 4:** Tinh gọn Sidebar xuống 5–7 mục, đưa nút "Tiếp tục học" lên đầu `Hôm nay`, sửa header & Focus Dock trên Mobile.
   - **Sprint 5:** Chuẩn hóa 3 lớp `PlainText / InlineRichText / BlockRichText` để triệt sạch backtick/LaTeX thô; tách luyện phát âm tiếng Anh khỏi thẻ C++; giữ state Quiz & Pomodoro qua chuyển tab/reload.
   - **Sprint 6:** Refactor `App.tsx` / `SubjectsView.tsx` / `QuizView.tsx` theo domain; kéo JS khởi động xuống dưới `<= 850 KB` chưa nén (`<= 250 KB` truyền tải).
   - **Sprint 7–8:** Regression test Playwright + thử nghiệm người dùng thật.

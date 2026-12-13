# DÀN Ý THỐNG NHẤT BƯỚC 1 — GIÁO TRÌNH C++ & TOEIC (0 → 800+) V3, TIẾN ĐỘ ĐA TẦNG & ĐỘNG LỰC KIÊN TRÌ

- **Ngày hợp nhất:** 2026-12-13
- **Liên minh thực hiện:** Antigravity (Đầu não Kỹ thuật) · Gemini Pro (Maker Học liệu & Hệ Google, `Neon Trung bình`) · ChatGPT Plus (Red-Team & Hành vi học, `Medium`)
- **Hiến chương áp dụng:** `AI_ALLIANCE_V2_GEMINI_CHATGPT.md` (`V2.1`)
- **Nguyên tắc cốt lõi:** *"Học dễ bắt đầu, dễ tiếp tục, khó học đối phó và đo được năng lực thật — tuyệt đối bảo toàn 100% ID bài V2 & dữ liệu `.scholaros.json`."*

---

## 1. Trọng tài Hợp nhất — Giải quyết 5 điểm giao thoa giữa Gemini Pro & ChatGPT Plus

| Chủ đề | Đề xuất ban đầu | Phán quyết Thống nhất (Antigravity Arbitrated) |
| :--- | :--- | :--- |
| **1. ID bài V2 cũ (`cpp-1..12`, `toeic-01..12`)** | Gemini đề xuất sắp 8 chặng C++; ChatGPT cảnh báo không đổi ID cũ. | **Giữ nguyên 100% ID V2 (`cpp-1..12`, `toeic-01..12`)**, chỉ gắn thêm Chặng 0 (`cpp-0-*`, `toeic-00-*`) và các Bài đệm (`cpp-bridge-*`) để tiến độ cũ của anh không bao giờ bị reset. |
| **2. Học IPA vs Từ vựng Chặng 0 TOEIC** | Gemini đề xuất 12 cặp âm + 400 từ; ChatGPT phản biện không bắt học xong hết IPA mới qua S–V–O. | **Học song song ngay từ Ngày 1:** mỗi bài Chặng 0 (`15–20 phút`) gồm 2 cặp âm dễ nhầm + 1 mẫu câu S–V–O sống còn + 20 từ vựng sinh tồn + nghe câu ngắn (gồm 10–12 bài, tổng ~400 từ). |
| **3. Thang điểm TOEIC & Score Estimator** | Gemini đề xuất ước lượng 10–990; ChatGPT cảnh báo không dùng công thức `% đúng × 990` cho Quiz ngắn. | **Thang chính thức `10–990` (`5–495` L/R).** Quiz 5–10 câu chỉ hiện `% đúng` + điểm yếu; Mini-Test hiện điểm thô + Radar 7 Part (`N/A` nếu chưa làm Part đó); Score Estimator `10–990` chỉ mở khi có đề đủ chuẩn/Full Mock trong Pha B. |
| **4. Hoàn thành bài vs Năng lực thật** | Gemini đề xuất Micro-Stepper 4 bước + Streak Freeze; ChatGPT đề xuất tách `Completion` khỏi `Mastery`. | **Tách rạch ròi 2 chỉ số trên mọi thẻ môn:** **`Hoàn thành (Completion %)`** (số Micro-Step đã đi qua) và **`Làm chủ (Mastery %)`** (tỷ lệ bài/kỹ năng vượt qua thực hành độc lập không mở đáp án gợi ý toàn phần). |
| **5. Audio TOEIC Listening Studio** | Gemini đề xuất Web Speech + `audioUrl`; ChatGPT yêu cầu tách 3 chế độ + Guardrail giọng trình duyệt. | **Web Speech API đa giọng + `audioUrl` slot + Single Audio Controller** (xử lý `getVoices()`/`voiceschanged`, không phát chồng, tự dừng khi rời trang) với 3 chế độ tách biệt: `Learn Mode` · `Dictation Mode` (chép chính tả dung sai dấu câu/hoa thường) · `Exam Mode` (1.0x chuẩn, khóa tua & khóa transcript). |

---

## 2. Kiến trúc Giáo trình C++ V3 (`Chặng 0 → Chặng 7`)

- **Chuẩn giảng dạy:** C++17 thực dụng (`std::string`, `std::vector`, hiểu bộ nhớ an toàn), giữ nguyên `cpp-1..12` và bổ sung các chặng/bài đệm ở các điểm đứt gãy:
  1. **Chặng 0 — Khởi động & Tư duy đọc lỗi (Mới):** Cài đặt/chạy thử, phân biệt Compile Error vs Runtime/Logic Error, kỹ năng **Dry-Run / Trace tay từng dòng RAM** + Mini-Project *Máy tính CLI kiểm tra dữ liệu đầu vào*.
  2. **Chặng 1–2 — Nền tảng, Điều khiển luồng & Bài đệm Index:** Giữ `cpp-1..5`, thêm **Bài đệm Vòng lặp → Mảng** (mô phỏng chỉ số `i`, lỗi off-by-one) + Mini-Project *ATM / Game đoán số*.
  3. **Chặng 3–4 — Hàm, Mảng, Chuỗi & Cầu nối Struct/File/OOP:** Giữ `cpp-6..10`, thêm **Bài đệm Hàm → Con trỏ/Tham chiếu (`&`)** + chặng cầu nối **Struct, Đọc/Ghi File (`fstream`) & OOP nhập môn thực chiến (`class`, constructor, encapsulation)** + Mini-Project *Sổ chi tiêu `.csv` / Quản lý Kho mini*.
  4. **Chặng 5–7 — STL, Hashing, Quay lui & Quy hoạch động:** Giữ `cpp-10..12`, thêm **Bài đệm Đệ quy Call-Stack & Đệ quy → Memoization/DP** nhúng trực tiếp **`AlgorithmVisualizer`** ngay trong bài học + Mini-Project *Bộ giải mê cung*.
- **Tính năng học tập C++ mới:**
  - **Interactive Trace Box** trong bài học: đoán giá trị biến trước khi bấm *"Chạy từng dòng (Step)"*.
  - **Hint Ladder 3 nấc** trong `CppPracticeArena`: `Nấc 1: Tư duy` → `Nấc 2: Khung giả mã` → `Nấc 3: Soi bẫy test biên` (không tự lộ full code; xem full code là nút riêng và phân tách `Solved Independently` vs `Solved With Hint`).
  - **Bộ đề bẫy C++ mở rộng:** Chia nguyên (`5 / 2`), `=` vs `==`, off-by-one, shadowing, `&` vs value, iterator invalidation, và **UB-safe rules** (câu Undefined Behavior giải thích chuẩn quy tắc C++ chứ không chấm theo 1 output ngẫu nhiên của `g++ -O2`).
  - **Sandbox Verification Gate (`P0`):** Kiểm chứng `local-judge` & runner cô lập tiến trình, timeout vòng lặp vô hạn, giới hạn RAM/output, không ghép thô tên file/code vào shell.

---

## 3. Kiến trúc Giáo trình TOEIC 0 → 800+ V3 (`Chặng 0 → Chặng 4`)

- **Chặng 0 — Mất gốc tuyệt đối (`0 → 250`, học song song từ Ngày 1):**
  - `10` bài ngắn chia nhỏ (`15–20p/bài`), mỗi bài học đồng thời: 1–2 cặp âm **IPA thực dụng** dễ nhầm (`-ed/-s`, `/iː/-/ɪ/`, nối âm) + 1 **mẫu câu S–V–O sống còn** (To be, thì gốc Hiện tại/Quá khứ/Tương lai, câu hỏi/phủ định) + **40 từ vựng sinh tồn** (tổng ~400 từ thuộc 20 chủ đề đời sống/công sở) + luyện nghe câu ngắn.
- **Chặng 1 (`250 → 450`) → Chặng 4 (`750 → 800+`):**
  - Giữ nguyên toàn bộ `toeic-01..12` + `4 Checkpoint`, bổ sung `skillId`, `trapType`, giải thích từng đáp án sai và bài nghe thực hành cho **đủ 7 Part**.
- **TOEIC Listening Studio (3 Chế độ rõ ràng):**
  - **`Learn Mode`:** Chỉnh tốc độ `0.8x / 1.0x / 1.2x`, chọn giọng Anh/Mỹ/Úc (từ `getVoices()`), bật/tắt Transcript song ngữ & highlight cụm Paraphrase.
  - **`Dictation Mode`:** Nghe chép đục lỗ / chép câu Part 1–4, tự động so khớp bỏ qua dấu câu/viết hoa/khoảng trắng thừa, khoanh màu từ nghe sót hoặc nghe nhầm.
  - **`Exam Mode`:** Cố định `1.0x`, khóa nút tua và khóa Transcript cho tới khi nộp bài.
- **Từ vựng công sở ETS 12 chủ đề + Nút đẩy SM-2 1 chạm:** Hiển thị Từ + IPA + Nghĩa công sở chuẩn bối cảnh + Ví dụ + Nghe phát âm + nút đẩy sang `Thẻ nhớ SM-2`.
- **Mini-Test bấm giờ (25 phút / 35 câu rải 7 Part) + Radar 7 Part (`N/A` cho Part chưa làm đủ dữ liệu).**

---

## 4. Thanh Tiến độ 5 Tầng & Động lực Chống Bỏ Cuộc (Anti-Burnout)

1. **5 tầng tiến độ & Thẻ Hero "Tiếp tục chỗ đang học dở":**
   - `Tầng 1: Toàn môn (Completion % & Mastery %)` → `Tầng 2: Chặng` → `Tầng 3: Bài học` → `Tầng 4: Micro-Step (3–5 phút/bước, tự lưu nháp code/bài dở khi reload)` → `Tầng 5: Mức làm chủ kỹ năng`.
   - Ngay đầu trang `Hôm nay` & đầu trang `Giáo trình`, đặt nút 1-chạm **"Tiếp tục ngay chỗ đang học dở"** (nhảy thẳng vào đúng bài & đúng Micro-Step đang dừng).
2. **Daily Quest thích ứng 3 mức (`Ngày bận 5p` · `Bình thường 20p` · `Tăng tốc 40p`):**
   - Ngày thường gồm 3 nhiệm vụ gọn: Ôn thẻ SM-2 đến hạn + 1–2 Micro-Step mới + 1 bài thực hành (Code `g++` hoặc Dictation 5p).
   - Giữ **Streak** (múi giờ `Asia/Ho_Chi_Minh`) chỉ cần hoàn thành tối thiểu 1 nhiệm vụ thực chất.
   - **Streak Freeze (2 lượt/tuần hoặc tối đa 2 giữ trữ)** + **Recovery Mode 5 phút** (khi anh nghỉ vài ngày quay lại không bị hàng trăm thẻ tồn dồn ép gây nản!).
3. **Mistake Bank → SM-2 1 chạm (Không trùng lặp):**
   - Câu sai từ C++ Quiz/Arena hoặc TOEIC Listening/Mini-Test tự gom vào `Mistake Bank`, deduplicate theo `questionId + skillId + trapType`. Bấm đẩy sang `Thẻ nhớ SM-2` theo chuẩn `Dot` mà **không bao giờ ghi đè `easeFactor` / `interval` / `dueAt` đang ôn**.
4. **Dự báo tiến độ về đích (Pha B):** Chỉ hiển thị khoảng dự kiến sau tối thiểu 14 ngày dữ liệu học thật (tránh hứa ảo).

---

## 5. Kênh Data Pipeline 1 chạm & Chia Pha Triển khai (Pha A → Pha B)

- **Nguyên tắc lưu trữ:** Tách **Content Pack JSON theo chặng (lazy-load)** khỏi **User State (`.scholaros.json` `schemaVersion: 3`)** để không làm phình main bundle. Mọi thao tác import đều đi qua **Backup Gate + Schema Validation + Idempotency (chống trùng ID) + XSS-safe Sanitize**.
- **Hỗ trợ nhập nhanh 1 chạm:** Hỗ trợ JSON Pack (bài học/quiz/từ vựng) và CSV chuẩn `Dot` (`id,courseId,skillId,front,back,hint`) + Xuất `.ics` Google Calendar/Tasks & CSV Google Sheets (Pha B).

### Lộ trình Triển khai Đề xuất (Để code gọn, test kỹ & dùng được ngay)
- **PHA A — Core Learning Engine & Nền tảng Mất gốc (Sprint kế tiếp):**
  - `A0 — Data Foundation & Backup Gate`: Migration V2 → V3 bảo toàn 100% dữ liệu cũ, mở rộng schema `progressV3` + `mistakeBank` + lazy-load content pack + Backup/Import Guard.
  - `A1 — Tiến độ 5 Tầng & Micro-Stepper`: Thẻ Hero *"Tiếp tục chỗ đang học dở"*, tách **Completion % vs Mastery %**, Micro-Stepper 4 bước (lưu nháp khi reload), Daily Quest (`Ngày bận 5p / Bình thường 20p`), Streak (giờ VN) + Freeze + Recovery Mode, và Mistake Bank → SM-2 (chống trùng).
  - `A2 — C++ Foundation (V3)`: Thêm **Chặng 0** (Cài đặt, đọc lỗi, Trace tay), **Interactive Trace Box**, **Hint Ladder 3 nấc** trong `CppPracticeArena`, **Bài đệm** (`Vòng lặp→Mảng`, `Hàm→&`), bộ đề bẫy UB-safe, và kiểm chứng Sandbox `local-judge`.
  - `A3 — TOEIC Foundation (0→250) & Listening Studio`: Thêm **Chặng 0** (10 bài học song song IPA + S–V–O + ~400 từ sinh tồn), **TOEIC Listening Studio** (`Learn / Dictation / Exam Mode` với Web Speech đa giọng + Single Audio Controller), và **Mini-Test bấm giờ** (`% đúng` + Radar sơ bộ Part có `N/A`).
- **PHA B — Mở rộng Thực chiến, Phân tích Sâu & Hệ sinh thái Google (Sprint tiếp theo):**
  - C++ Chặng cầu nối **Struct / File I/O / OOP nhập môn**, **Mini-Project** cuối mỗi chặng, nhúng sâu `AlgorithmVisualizer` cho Quay lui/DP.
  - TOEIC **12 chủ đề từ vựng công sở**, **Full Mock 200 câu** (kèm Asset Audio chuẩn), **Score Estimator `10–990` có hiệu chuẩn**, **Radar 7 Part đầy đủ**, **Dự báo mốc hoàn thành**, và đồng bộ **Google Sheets CSV / Calendar `.ics` / NotebookLM links / YouTube timestamp**.

- **Cổng kiểm định mục tiêu V3:** Regression `TC-01..TC-30` + Bổ sung `TC-31..TC-60` (do ChatGPT Plus đề xuất) = **60/60 PASS** qua quy trình **Bước 3 Kép + Bước 4 Gatekeeper**.

---

## 6. Bổ sung Bắt buộc từ Kiểm định Mã nguồn Thực chiến Codex (`GPT-6.3 Astra High`, `93622fe`)

> Xem chi tiết tại [step1_v3_codex_high_audit.md](../responses/step1_v3_codex_high_audit.md). Đây là các điểm **bắt buộc phải đưa vào đầu Pha A** trước khi mở rộng học liệu V3:

1. **Khóa đúng 28 ID giáo trình + 185 ID bài tập thực tế:**
   - TOEIC dùng ID đầy đủ (`toeic-01-tenses-svo` … `toeic-12-final-sprint-800-mock` + `toeic-check-1..4`), **không viết tắt `toeic-01..12`**.
   - C++ dùng `cpp-1..12` + `55` bài Arena.
2. **Đóng các lỗ hổng Backup/Migration (`[P0]` — Cổng `A0`):**
   - Hợp nhất 2 schema V2 lệch nhau (`app/shared/schema.v2.ts` + `migrator.ts` vs `app/client/src/utils/backupStorage.ts`), ánh xạ đủ mọi trường SM-2 (`easeFactor`, `repetitions`, `lapses`, `nextReview`, `lastReviewed`, `sourceMistakeId`, `deckId`).
   - Đưa đủ các kho bị sót vào backup (`scholaros_skills_hub_v1`, `scholaros_math3d_saved_v1`, `scholaros_voice_practice_v1`, full IndexedDB chat/media refs).
   - Khôi phục qua vùng **staging + đọc lại kiểm chứng** trước khi swap (không báo thành công giả khi `localStorage` hết quota) và **đóng băng `ensureCleanRealMigrationOnce()`** (chỉ dọn đúng seed ID xác định, cấm xóa theo vắng mặt cờ).
3. **Đóng lỗ hổng Sandbox & Chấm điểm (`[P0]` — Cổng `A2`):**
   - Kiểm chứng/bổ sung cô lập OS (`env`, RAM/PID/FS/network) & token xác thực cho `local-judge/server.mjs` / `legacy-server/server.ts`; tách rạch ròi AC từ compiler thật vs mô phỏng AI trong `CppPracticeArena.tsx`.
4. **Sửa ngay 4 lỗi thật đang tồn tại trong giáo trình & tiến độ (`[P1]`):**
   - Sửa expected output `cpp-11-e2` (`cppCurriculumV2Expansion.ts:1099`) từ `"6"` -> `"4"`.
   - Sửa hoặc gắn cờ `runnable` cho 3 worked examples C++ lỗi biên dịch (`cpp-11` ex2, `cpp-12` ex1–2).
   - Sửa điều kiện hoàn thành bài Quiz (`SubjectsView.tsx:1443-1489`: hiện tại đúng `0/7` vẫn pass vì `answeredCount === totalCount`), tắt linear TOEIC score estimator (`subjectGoalProgress.ts:419-540`), và điều hướng đúng thứ tự `toeic-check-1..4` ngay sau từng chặng.
5. **Cắt tĩnh bundle theo ngân sách hiệu năng:**
   - Chuyển `curriculumData` (`575 kB` đang `modulepreload`) sang manifest + lazy-load theo chặng và sửa import tĩnh `FocusModeView.tsx` ở `GlobalStudyDock.tsx` để giữ Initial JS `<= 400 kB gzip`.

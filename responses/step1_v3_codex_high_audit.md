# Codex (`GPT-6.3 Astra High`) — Báo cáo Kiểm định Mã nguồn Thực chiến V3 (Read-Only)

- **Task URL:** `https://chatgpt.com/local/6b1e50e9-50b8-83ec-b382-aca8ee51f13e`
- **Cloud Environment:** `scholaros-hq` (`dinhnguyenhoanghung-07/scholaros-hq`, nhánh `dev` tại commit `93622fe`)
- **Model / Reasoning Effort:** `GPT-6.3 Astra High` (`5m 34s`)
- **Screenshot:** `C:\Users\LAPTOP\.gemini\antigravity\brain\4cd2ac0b-e227-4c54-b253-be3580b7963f\browser_evidence\02c8572f-6ee0-4ce9-bf44-76bec52ddde0\final_step_216.png`

---

## 1. Kết quả chạy kiểm tra thực tế trên bản sao sạch của `dev (93622fe)`
- **TypeScript (`tsc --noEmit`):** PASS (exit 0)
- **Vite Production Build:** PASS (`903 ms`; main `index` `1,372.01 kB` / `344.82 kB gzip`; `curriculum-data` `575.14 kB` / `181.55 kB gzip` đang `modulepreload`; tổng JS tải đầu `~2.49 MB` / `693 kB gzip`)
- **Unit tests client (`math3dEngine.test.ts` + `step2Ux.test.ts`):** **9/9 PASS**
- **Shared smoke tests (`app/shared/smoke.test.mjs`):** **2/2 PASS**
- **Chạy thực nghiệm 55 bài C++ Arena bằng `g++ 14.2.0` (`-std=c++17 -O2`):** **55/55 lời giải & 248/248 test PASS**
- **Chạy thực nghiệm 36 bài code giáo trình C++:** **107/108 test PASS (`1 FAIL` tại `cpp-11-e2`)**
- **Chạy thực nghiệm 34 ví dụ C++ trong bài:** **31/34 chạy đúng (`3 FAIL` ở `cpp-11` ex2, `cpp-12` ex1–2)**
- **Local Judge (`127.0.0.1:4321`) test thật:** AC / WA / CE / TLE (2003 ms) hoạt động, dọn job sạch, nhưng chưa có OS-level RAM/PID/FS/network sandbox.

---

## 2. Các lỗi thật `[P0 / P1]` Codex bắt được trong mã nguồn (Phải sửa trong Pha A)

### Nhóm `[P0]` An toàn dữ liệu & Sandbox
1. **Hai cấu trúc V2 lệch nhau (`app/shared/schema.v2.ts` / `migrator.ts` vs `app/client/src/utils/backupStorage.ts`):** Export/import UI dùng `ScholarOSBackupFile`, không tương thích `ScholarOSBackupV2` (`EFactor`/`repetition` reset khi đi nhầm adapter). Phải xây adapter thống nhất + map đầy đủ trường SM-2 (`easeFactor`, `repetitions`, `lapses`, `nextReview`, `lastReviewed`, `sourceMistakeId`, `deckId`).
2. **Backup bỏ sót kho dữ liệu & Media refs:** `offloadHeavyDataUrls()` thay >50KB bằng `media-ref://...` nhưng client chưa đóng gói/resolve blob khi restore; thiếu `scholaros_skills_hub_v1`, `scholaros_math3d_saved_v1`, `scholaros_voice_practice_v1`, Pending Study Pack Notes, và full IndexedDB chat/media (`tutorOverlayStore` cắt ảnh/video/nhạc khỏi localStorage).
3. **Restore báo thành công khi `localStorage` hết quota (`backupStorage.ts:529-543`, `SettingsModal.tsx:286-301`):** Cần khôi phục vào staging, đọc lại đối chiếu số lượng/fingerprint trước khi swap snapshot.
4. **Cơ chế dọn dữ liệu mẫu có thể xóa dữ liệu thật (`App.tsx:452-496`):** `ensureCleanRealMigrationOnce()` xóa snapshot nếu mất cờ `scholaros_clean_real_v1`. Phải đóng băng cơ chế xóa mù theo cờ, chỉ dọn đúng ID seed xác định.
5. **Local Judge & Legacy Server thiếu cô lập OS (`[P0]`):** Tiến trình con kế thừa `process.env`, chưa giới hạn RAM/PID/FS/network, `local-judge` kiểm tra CORS rộng & khai báo `X-Scholar-Token` chưa verify ở route chạy mã; `legacy-server` bind `0.0.0.0`.
6. **Arena chấp nhận AC mô phỏng AI làm tiến độ (`CppPracticeArena.tsx:745-756`):** Cần tách rõ kết quả compiler thực vs mô phỏng AI vs chạy thử tự do.

### Nhóm `[P1]` Giáo trình & Logic Tiến độ
7. **28 ID V2 thật cần khóa chính xác (không viết tắt):** `cpp-1`..`cpp-12` + `toeic-01-tenses-svo`, `toeic-02-parts-of-speech-part5`, `toeic-03-phonetics-part1-part2`, `toeic-04-relative-passive`, `toeic-05-conjunctions-part6`, `toeic-06-part7-single-passage`, `toeic-07-part3-part4-traps`, `toeic-08-part7-double-triple`, `toeic-09-business-collocations`, `toeic-10-advanced-grammar-800`, `toeic-11-time-management-120min`, `toeic-12-final-sprint-800-mock` + `toeic-check-1..4`.
8. **Test case sai tại `cpp-11-e2` (`cppCurriculumV2Expansion.ts:1099`):** Expected `"6"` sai, đáp án đúng cho `7 3 / 1 -1 5 -2 3 0 0` là `"4"`.
9. **3 Worked Examples C++ biên dịch lỗi (`cpp-11` ex2 thiếu `<cstdint>`, `cpp-12` ex1 thiếu `main`, `cpp-12` ex2 thiếu `<vector>`/`main`):** Cần sửa/gắn `runnable`.
10. **Trả lời sai `0/7` Quiz vẫn hoàn thành bài (`SubjectsView.tsx:1443-1489`):** Điều kiện `ratio >= 0.6 || answeredCount === totalCount` cho qua luôn dù đúng `0` câu. Phải tách `Completion` khỏi `Mastery`.
11. **Ước lượng điểm TOEIC từ `%` hoàn thành bài (`subjectGoalProgress.ts:419-540`):** `100%` -> `815`. Cần tắt linear estimator ở Pha A, thay bằng tỷ lệ đúng & Part Radar (`N/A` cho Part chưa làm).
12. **Thứ tự Checkpoint TOEIC bị đẩy xuống cuối (`toeic-check-1..4` có order `13..16`):** Cần điều hướng theo manifest đúng từng chặng (`toeic-01..03` -> `toeic-check-1`).
13. **Khác:** `Heatmap` C++ Arena ghi đè ngày AC, `FlashcardsView` bulk import tạo trùng + Dictation chấm theo tập từ (đảo thứ tự vẫn 100%), `sm2.ts` theo timezone máy thay vì `Asia/Ho_Chi_Minh`, `MarkdownRenderer` KaTeX error fallback trả HTML thô, `GlobalStudyDock` import tĩnh `FocusModeView` làm hỏng code-splitting.

---

## 3. Khuyến nghị Thứ tự Triển khai Pha A từ Codex High
1. Khóa fixture dữ liệu V2 + chuẩn hóa 28 ID thật & 185 exercise IDs.
2. Sửa Backup Gate + đóng băng `ensureCleanRealMigrationOnce()` + build Migration V2 → V3 (`A0`).
3. Đạt Sandbox Gate & tách verdict compiler thực vs mô phỏng AI.
4. Sửa ngay lỗi C++ V2 (`cpp-11-e2` + 3 ví dụ + sửa bug quiz `0/7` + tắt estimator giả + sửa thứ tự checkpoint TOEIC).
5. Triển khai `A1` (Tiến độ 5 tầng, Resume Hero, Micro-Stepper, Daily Quest 5/20/40p, Streak VN + Freeze, Mistake Bank dedup) → `A2` (C++ Chặng 0, Trace Box, Hint Ladder 3 nấc) → `A3` (TOEIC Chặng 0 400 từ, Listening Studio 3 chế độ, Mini-Test 25p) và cắt static bundle imports (`initial JS <= 400 kB gzip`).
6. Nghiệm thu đầy đủ `TC-01..TC-60` (Pha A hoàn tất trọn vẹn trước khi Publish V3).

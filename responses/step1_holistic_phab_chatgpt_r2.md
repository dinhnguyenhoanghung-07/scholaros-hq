# Vòng 2 Consensus — ChatGPT Plus (`Work` · `GPT-6.3 Astra High`)

- Chat URL: `https://chatgpt.com/g/g-p-6b1e3429f7348191b6651709ee70e729-scholaros-red-team-chatgpt-plus/c/6b1e89ba-4d04-83ec-b766-3c94bc37501f`
- Phán quyết: **APPROVE FOR STEP 2 PLANNING** (`B0 → B1 → B2a → B2b → B3`)

## 1. Phát triển toàn diện — Chốt 13 cụm P0 (7 Kỹ năng + 6 Kiến thức nền tảng)
- **Phần 1 — Phát triển Kỹ năng (7 cụm):**
  - `dev-s01`: Tư duy và phản biện
  - `dev-s02`: Giao tiếp và thuyết phục
  - `dev-s03`: Tự quản và kỷ luật (Dopamine, động lực, lập kế hoạch)
  - `dev-s04`: Sức khỏe và tự lập (Endorphin, vận động, giấc ngủ, dinh dưỡng, nấu ăn sinh viên)
  - `dev-s05`: Tự học và ứng dụng AI (nối `SELF01` tránh trùng, Prompt & kiểm chứng AI)
  - `dev-s06`: Tài chính cá nhân (tiết kiệm, kiếm tiền, giữ tiền, chống lừa đảo)
  - `dev-s07`: Công nghệ và nghề nghiệp (an toàn mạng, Git, CV, phỏng vấn)
- **Phần 2 — Phát triển Kiến thức nền tảng (6 cụm):**
  - `dev-k01`: Kinh tế học (cung cầu, lạm phát, lãi suất, chi phí cơ hội)
  - `dev-k02`: Pháp luật và thuế Việt Nam (TNCN, BHXH, hợp đồng, nguồn chính thức & ngày kiểm tra)
  - `dev-k03`: Lịch sử (VN & thế giới song song + lịch sử máy tính)
  - `dev-k04`: Triết học (logic, Khắc kỷ, Hiện sinh, nhận thức luận, đạo đức AI)
  - `dev-k05`: Tâm lý học (hành vi, cảm xúc, Kahneman, 8 thiên kiến kèm ví dụ phản chứng)
  - `dev-k06`: Xác suất và tư duy thống kê
- **Chống ngợp:** Hiển thị 13 cụm (mặc định thu gọn 2 phần), mỗi tuần gợi ý 1 chủ đề & 1 thử thách 7 ngày, không khóa chéo, không tự đổ hàng loạt thẻ SM-2.
- **Định lượng Phát triển toàn diện:** B1 = 13 bài nhập môn (1 bài/cụm, 65 quiz, 13 thử thách 7 ngày, max 65 SM-2); B2 = 65 bài (5 bài/cụm, 325 quiz, 65 thử thách 7 ngày).

## 2. Khuôn 5 lớp nội dung + 4 Micro-Step & Schema lưu trữ
- **Giữ 4 Micro-Step** trên `LessonMicroStepper` (`1/4 Tình huống & ngộ nhận`, `2/4 Mô hình tư duy & ví dụ`, `3/4 Quiz tình huống`, `4/4 Nhận nhiệm vụ thực hành & lập kế hoạch`) + **Thanh công cụ xuyên suốt** cho lớp 5 (`Hỏi Em · SM-2 · Focus · NotebookLM`).
- **Kho lưu trữ riêng (`scholaros_development_progress_v1`)** bổ sung vào Backup/Restore: lưu `challenge` (thử thách 7 ngày + `evidence`) & `transferCheck` (kiểm tra vận dụng sau ≥ 7 ngày); không nhân bản `streak`, `quest`, `mistakeBank`.
- **3 mức tiến độ (computed):** Đã học (4 Micro-Step + đủ quiz) → Đã thực hành (7 ngày thử thách) → Đã vận dụng (bài check mới ≥ 4/5 sau ≥ 7 ngày).
- **Daily Quest nối mượt:** `5p` (1 Micro-Step), `20p` (thay 1 Micro-Step), `40p` (1 bài hoàn chỉnh) + `Thử thách 7 ngày` là nhiệm vụ bổ trợ; chống cộng trùng Streak.

## 3. Chốt định lượng TOEIC & C++ Pha B (theo nhịp B1 → B2a → B2b → B3)
- **TOEIC:** Từ vựng `144 (B1) → 384 (B2a) → 864 (B2b/B3)`; `4` bài đệm (`40→60→80` câu); Listening `30 bộ / 48 câu (B1) → 74 / 122 (B2a) → 120 / 192 (B2b)` (Part 2 đúng 3 đáp án, Part 3–4 dùng chung audio 3 câu); Reading `75 → 150 → 300`; Mini-Test 20 câu (`2 → 4 → 8`); Checkpoint 40 câu (`1 → 2 → 4`); Full Mock 200 câu (`2` ở B3, giữ nguyên đề 14 câu Pha A làm quen).
- **C++:** `3 (B1) → 7 (B2a) → 12 (B2b)` bài học mới (`Big-O`, `long long`, `getline()`, 2×`Struct`, 2×`Con trỏ`, 2×`File I/O`, 3×`OOP`) + `9 → 21 → 36` bài code mới + `6 → 14 → 24` Trace/Debug + `72 → 168 → 288` test case + `3` Mini-Project (`Chuẩn hóa dữ liệu`, `Quản lý sinh viên`, `Quản lý chi tiêu cá nhân`).
- **8 điều kiện khóa B0 (bắt buộc trước khi nhập hàng loạt học liệu):** `B0-01` Tách luồng SM-2, `B0-02` Guard `skillsStorage`, `B0-03` Listening Schema (3 đáp án P2, nhóm P3–4), `B0-04` Mini-Test Catalog, `B0-05` Lazy-load, `B0-06` `scholaros_development_progress_v1` + Backup/Restore rollback, `B0-07` Chống cộng trùng Progress/Streak, `B0-08` Bảo toàn 28 ID V2 + 185 bài tập + 55 Arena + Pha A.

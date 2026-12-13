# Vòng 1 — ChatGPT Plus Project (`Work` · `GPT-6.3 Astra High`) · Phát triển toàn diện & V3 Pha B

- Project URL: `https://chatgpt.com/g/g-p-6b1e3429f7348191b6651709ee70e729-scholaros-red-team-chatgpt-plus/project`
- Chat URL: `https://chatgpt.com/g/g-p-6b1e3429f7348191b6651709ee70e729-scholaros-red-team-chatgpt-plus/c/6b1e89ba-4d04-83ec-b766-3c94bc37501f`
- Model: `Work · GPT-6.3 Astra High` (đã đọc trực tiếp `scholaros-hq` nhánh `dev`, commit `a3ed8b3`)

## 1. Phân loại Phát triển toàn diện
- **Nguyên tắc:**
  - **Phần 1 — Phát triển Kỹ năng:** "Tôi có thể làm được gì?" (Thực hành, sản phẩm, xử lý tình huống) — 8 cụm: Tư duy và giải quyết vấn đề; Tự học và kỷ luật; Sức khỏe và năng lượng; Giao tiếp và ứng xử; AI và công nghệ; Tài chính cá nhân; Tự lập và đời sống; Nghề nghiệp và làm việc nhóm.
  - **Phần 2 — Phát triển Kiến thức nền tảng:** "Tôi hiểu và giải thích được gì?" (Lập luận, phân tích, vận dụng) — 7 cụm: Kinh tế học; Pháp luật và thuế Việt Nam; Lịch sử (VN & thế giới song song); Triết học; Tâm lý học; Xác suất và thống kê; Công nghệ và xã hội.
- **Điều chỉnh tránh sai/trùng:** Dopamine & Endorphin vào *Sức khỏe và năng lượng* (tránh myth "reset dopamine"); Bản chất con người -> *Hiểu hành vi và tâm lý ứng xử* (không thao túng); Tiết kiệm/Kiếm tiền/Giữ tiền -> *Tài chính cá nhân* 3 chặng; Tự học liên kết tận dụng `SELF01` (Active Recall, SM-2, Feynman, Deep Work); Thuế/BHXH/Luật VN phải ghi nguồn chính thức & ngày kiểm tra gần nhất, tránh hardcode mức tiền dễ lỗi thời.

## 2. Phân tầng P0 / P1 & Lộ trình 8 tuần đầu
- **8 chủ đề P0 cốt lõi (mỗi tuần 1 thử thách chính):**
  1. Tự học, kỷ luật và lập kế hoạch (tự xây lịch 1 tuần)
  2. Giấc ngủ, năng lượng và tập trung (nhật ký 7 ngày)
  3. Tư duy phản biện và sử dụng AI (kiểm chứng lời giải AI)
  4. An toàn mạng và chống lừa đảo (xử lý giả mạo)
  5. Tài chính và đời sống sinh viên (ngân sách trọ/ăn uống)
  6. Teamwork và công cụ CNTT (README, Git, báo lỗi)
  7. Xác suất, thống kê và thiên kiến (bóc quảng cáo gây hiểu nhầm)
  8. Lao động, thuế và BHXH (hiểu hợp đồng & phiếu lương mẫu)
- **9 chủ đề P1 mở rộng:** Triết học & đạo đức học; Lịch sử VN & thế giới; Tâm lý học ứng dụng; Kinh tế học; Thuyết phục/đàm phán/thuyết trình; CV/portfolio/phỏng vấn; Kiếm tiền từ kỹ năng chuyên môn; Nấu ăn & tự lập nâng cao; Bản quyền/quyền riêng tư/đạo đức công nghệ.
- **Khuôn bài học 7 bước:** (1) Mục tiêu & câu hỏi mở 1p -> (2) 3 ý cốt lõi 3–5p -> (3) Ví dụ sinh viên 2–3p -> (4) 5 câu quiz tình huống bẫy 4–6p -> (5) Giải thích phương án sai -> (6) Thử thách hành động 7 ngày -> (7) Hỏi Em, SM-2 chuẩn Dot, Focus 25p.
- **Tách 3 mức tiến độ:** Đã học -> Đã thực hành -> Đã vận dụng (sau 7 ngày).

## 3. Định lượng V3 Pha B (chia B0 / B1 / B2 / B3)
- **TOEIC 0 → 800+:**
  - Từ vựng Chặng 0: `144` từ (8 gói × 18 từ, gồm 16 từ cũ + 128 mới); Cuối Pha B: +720 từ công sở = `864` mục từ.
  - 4 bài đệm bắt buộc (`Part 5 hậu tố/từ loại`, `-s/-es`, `-ed`, `nối âm & nghe theo cụm`) với 40–80 câu luyện.
  - Listening Drills: `120` bộ / `192` câu (P1: 24, **P2: 60 với đúng 3 phương án A/B/C**, P3: 20×3=60, P4: 16×3=48).
  - Mini-Test & Mock: 8 Mini-Test × 20 câu (B1 làm 2 đề), 4 Checkpoint bổ sung × 40 câu (B1 làm 1 đề), 2 Full Mock 200 câu ở cuối Pha B (B3).
- **C++:** `12` bài mới (`Big-O`, `long long`, `getline()`, 2×`Struct`, 2×`Con trỏ`, 2×`File I/O`, 3×`OOP`) + `36` bài code + `24` câu đọc code/trace/sửa lỗi + tối thiểu `288` test case + `3` Mini-Project (2 test public + 6 test hidden/bổ sung + wrong-solution anti-test).

## 4. Cảnh báo Red-Team trên mã nguồn `a3ed8b3` (cần xử lý ở B0)
1. **P0:** Đẩy từ vựng SM-2 đang đi qua luồng ghi Mistake Bank -> cần luồng thêm thẻ SM-2 trực tiếp.
2. **P0:** `SkillsHub` có nguy cơ ghi đè danh sách rỗng khi đọc dữ liệu lỗi -> tách rỗng thật và lỗi parse.
3. **P0:** Kiểu dữ liệu Listening cố định 4 phương án -> phải hỗ trợ 3 phương án cho Part 2 & nhóm 3 câu/đoạn cho Part 3–4.
4. **P0:** Mini-Test hardcode `TOEIC_MINI_TEST_01` -> chuyển sang danh mục nhiều đề theo ID/phiên bản.
5. **P0:** Giáo trình import tĩnh -> tách lazy-load chunks theo chặng (`<= 400 kB gzip` initial JS).
6. **P1:** Tên `Kỹ năng` xuất hiện ở nhiều vị trí -> đồng bộ menu/mobile/tiêu đề/điều hướng.
7. **Schema lưu trữ:** Giữ tab ID `skills` & `scholaros_skills_hub_v1` cho danh sách kỹ năng cá nhân cũ; thêm `scholaros_development_progress_v1` cho tiến độ giáo trình Phát triển toàn diện mới (kèm Backup/Restore).

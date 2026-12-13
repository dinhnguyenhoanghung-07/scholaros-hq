# Vòng 1 — Gemini Pro (`Neon · Cao`) · Phát triển toàn diện & V3 Pha B

- Conversation URL: `https://gemini.google.com/app/5fc6c11f59175890`
- Model: `Gemini 4 Neon · Cao (High)`

## 1. Rà soát phân loại 2 Phần trong Phát triển toàn diện
- **Phần 1 — Phát triển Kỹ năng (How-to / Hành vi & Thực thi):** Năng lực rèn bằng thao tác lặp lại hằng ngày, tạo thay đổi hành vi trong 1–2 tuần.
- **Phần 2 — Phát triển Kiến thức nền tảng (Why / Mô hình tư duy & Hệ thống):** Quy luật nền hiểu cách con người, xã hội và thị trường vận hành.

### Gộp cụm & Chuyển nhóm:
1. Tách `Dopamine + Endorphin + Sức khỏe + Nấu ăn` thành:
   - *Quản trị Dopamine, Kỷ luật & Lập kế hoạch*
   - *Sức khỏe, Vận động (Endorphin) & Nấu ăn sinh viên*
2. Tách `Hiểu bản chất con người`:
   - Phần 2: *Tâm lý học Nền tảng & Bản chất Hành vi*
   - Phần 1: *Giao tiếp, Thuyết phục & Ứng xử tinh tế*
3. Tách `Tiết kiệm / Kiếm tiền / Giữ tiền / Thuế`:
   - Phần 1: *Tài chính Cá nhân Thực chiến* (Kiếm – Giữ – Tiết kiệm – Đọc phiếu lương Gross/Net & tự tính Thuế TNCN cơ bản)
   - Phần 2: *Kinh tế học Cơ bản & Hệ thống Thuế VN* (Cung–Cầu, lạm phát, chi phí cơ hội, VAT/TNCN/TNDN & ngân sách)
4. Gộp *Khoa học Tự học & Tư duy Phản biện*, nâng tên Prompt AI thành *Làm việc cùng AI (Prompt & Tư duy Kiểm chứng)*.

## 2. Bổ sung cho sinh viên (CNTT tại VN) — Phân tầng P0 / P1
- **P0 (13 cụm = 7 Kỹ năng + 6 Kiến thức nền tảng):**
  - Thêm mới 4 mảng thiết yếu:
    1. *An toàn số, Bảo mật cá nhân & Phòng chống lừa đảo* (P1 Kỹ năng)
    2. *Kỹ năng Nghề nghiệp CNTT & Cộng tác nhóm* (CV, GitHub, Git PR, Code Review, STAR) — gộp cùng An toàn số thành cụm 7 hoặc tách rõ.
    3. *Pháp luật Đời sống, Lao động & Hợp đồng cơ bản tại VN* (Thuê trọ, Hợp đồng thử việc/CTV, thuế vãng lai 10%, BHXH, NDA/bản quyền code) (P2 Kiến thức nền tảng)
    4. *Tư duy Xác suất, Thống kê & Đọc hiểu Dữ liệu (Data Literacy)* (P2 Kiến thức nền tảng)
- **P1 (mở rộng sau):** Viết lách & Thuyết trình Minto Pyramid; Sơ cứu y tế & PCCC phòng trọ; Đàm phán & Networking; Bức tranh Công nghệ & Kinh tế Nền tảng.

## 3. Cấu trúc chuẩn 5 lớp cho mỗi chủ đề + Lộ trình 13 cụm P0 (3 chặng: Nhập môn -> Cơ chế -> Thực chiến)
1. Chặng 1: Khai mở bằng Tình huống thật (~3–4p) + Ngộ nhận phổ biến
2. Chặng 2: Hiểu cơ chế gốc & Mô hình lõi (tối đa 1 Mental Model)
3. Chặng 3: Thực hành & Quiz tình huống bẫy (4–5 câu, sai đổ vào Mistake Bank với `trapType` riêng)
4. Chặng 4: Thử thách Hành động 7 ngày (`7-Day Micro-Challenge`) nối Daily Quest & Streak
5. Chặng 5: Nối vòng 1 chạm (`Hỏi Em` Socratic/Đóng vai, tối đa 3–5 thẻ SM-2, `Focus` 25p, NotebookLM)

## 4. Chốt định lượng V3 Pha B (C++ & TOEIC) + Kiến trúc dữ liệu
- **TOEIC:** 390 từ vựng (B1: 150 từ Chặng 0 chia 10 gói × 15 từ; B2: 240 từ công sở 12 chủ đề × 20 từ); +3 bài đệm Chặng 0→1 (`toeic-00-04..06`); 74 câu Listening Drills (P1:12, P2:20, P3:24, P4:18); 4 bộ Mini-Test × 35 câu = 140 câu theo ngưỡng 450/650/750/800+.
- **C++:** +6 bài mới (`cpp-bridge-complexity-traps` + 5 bài Struct, Con trỏ, File I/O, OOP Class/Đóng gói, Kế thừa + Mini-Project -> tổng 23 bài); Arena nâng lên 60 bài code (+24 bài, mỗi bài 8–10 test biên) & 60 quiz bẫy (+22).
- **Bảo toàn dữ liệu:** Giữ nguyên 28 ID V2 + key `scholaros_skills_hub_v1` (chỉ đổi nhãn UI + metadata `pillar: 'skills' | 'foundations'` và `tier: 'P0' | 'P1'` + `LEGACY_SKILL_ID_MAP`), lazy-load chunks theo phân hệ/chặng.

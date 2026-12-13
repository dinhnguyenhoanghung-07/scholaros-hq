# Vòng 2 Consensus — Gemini Pro (`Neon · Cao`)

- Conversation URL: `https://gemini.google.com/app/5fc6c11f59175890`
- Model: `Gemini 4 Neon · Cao (High)`

## 1. Hợp nhất Cấu trúc Phát triển toàn diện (15 cụm dài hạn, B1 ra 24 bài phủ 12/15 cụm)
- Dùng khung dài hạn **8 + 7 = 15 cụm** của ChatGPT + giữ chuẩn hóa sinh học Dopamine/Endorphin, nối `SELF01`, và `source` + `lastVerifiedAt` cho Luật & Thuế VN.
- Mô hình **Khung Đủ – Sâu theo Đợt** ở B1 (`24` bài):
  - **6 cụm Làm Sâu (3 bài/cụm = 18 bài):** Tự học & Kỷ luật (nối SELF01); Tư duy & Giải quyết vấn đề; Sức khỏe & Năng lượng; AI & An toàn mạng; Tài chính cá nhân; Pháp luật & Thuế VN.
  - **6 cụm Mở Chặng Nhập môn (1 bài lõi/cụm = 6 bài, dày lên 3 bài ở B2):** Giao tiếp & Tâm lý ứng xử; Tự lập & Đời sống (nấu ăn sinh viên); Triết học; Tâm lý học; Kinh tế học; Lịch sử (VN & Thế giới).
  - **3 cụm Mở rộng ở B2:** Nghề nghiệp CNTT & Teamwork; Xác suất & Thống kê; Công nghệ & Xã hội.

## 2. Chốt Khuôn bài học chuẩn (4 Chặng UI × 3 Mức tiến độ)
- Giữ 4 bước trên `LessonMicroStepper`: (1) Khai mở & Bản chất (~4p) → (2) Cơ chế & Mô hình lõi (~5p) → (3) Phản xạ & Quiz tình huống bẫy (~5p) → (4) Vận dụng đời sống (Thử thách 7 ngày) + thanh công cụ xuyên suốt (Hỏi Em / SM-2 trực tiếp / Focus / NotebookLM).
- 3 mức tiến độ computed: *Đã học* (Chặng 1+2) → *Đã thực hành* (Quiz ≥ 60%) → *Đã vận dụng* (Thử thách ≥ 5/7 ngày / kiểm tra vận dụng).

## 3. Chốt B0 & Định lượng Pha B (TOEIC + C++)
- **B0:** Toàn bộ 5 bản vá mã nguồn `a3ed8b3` + `scholaros_development_progress_v1` vào Backup/Restore + lazy-load chunks (`<= 400 kB gzip`).
- **TOEIC:** Tinh chỉnh **Mini-Test = 28 câu (~20 phút)** (`P1:3, P2:5, P3:3, P4:3, P5:6, P6:4, P7:4`) để giữ đúng cấu trúc chùm câu Part 3/4/6/7 và Radar 7 Part đáng tin cậy; Checkpoint = 40 câu; Full Mock = 200 câu (ở B3). Tiến độ từ vựng `144 (B1) → ~450 (B2) → 864 (B3)`.
- **C++:** Chia đôi tải biên soạn & test `g++`:
  - **B1:** `5` bài mới (Big-O, `long long`, `getline()`, Struct 1–2) + `15` bài code + `10` câu trace + `1` Mini-Project.
  - **B2:** `7` bài mới (Con trỏ 1–2, File I/O 1–2, OOP 1–3) + `21` bài code + `14` câu trace + `2` Mini-Project.

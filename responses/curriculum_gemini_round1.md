# Vòng 1 — Gemini App (`ScholarOS HQ — Kiến trúc & Giáo trình`)

- **Loại Workspace:** Gemini Notebook (bật bộ nhớ liên kết qua các phiên chat + Lưu hướng dẫn hệ thống lâu dài)
- **URL:** `https://gemini.google.com/notebook/dd4de890-177d-4d2c-8894-edcefcd6e1d9`
- **Chat URL:** `https://gemini.google.com/app/db49f1fb9b925c24`

---

## [SYNC-CURRICULUM-R1] — BẢN THIẾT KẾ KHUNG GIÁO TRÌNH CHUẨN HÓA SCHOLAROS HQ

### 1. MÔN LẬP TRÌNH C++ (`CS101`: Mất gốc -> Thuật toán & `g++ -O2`)
**Triết lý thiết kế:** Cắt bỏ lý thuyết C++ hàn lâm rườm rà, giữ đúng 30% nền tảng cốt lõi hệ thống (bộ nhớ, `&`, con trỏ, OOP thực dụng) để không bị hổng khi lên năm 2–3, và dồn 70% vào tư duy thuật toán + thực chiến chấm `g++ -O2`.

**Cấu trúc chuẩn cho 1 Bài học (Unit) trên ScholarOS**
- **Lý thuyết siêu cô đọng (5–8p):** Khái niệm + công thức Big-O (KaTeX) + code mẫu chuẩn C++17/20.
- **Ví dụ chạy tay (Dry-run, 5p):** Bảng theo dõi biến (Trace table) từng dòng lệnh — chống học vẹt.
- **Bẫy hay sai (Pitfalls, 2p):** Liệt kê lỗi `WA`, `TLE`, `RE`, tràn số `int` ($> 2 \cdot 10^9$).
- **Thực hành chấm thật (10p):** 1 bài Easy warm-up + 1 bài Medium trên Phòng luyện `g++ -O2`.
- **Củng cố (Hậu Focus):** 3–5 thẻ SM-2 + 3 câu Quiz đọc code đoán output.

**Khung giáo trình 9 Chặng + Chặng 0/Bổ trợ (Tổng ~65–75 phiên Focus 25p)**
1. **Chặng 1 · Biến & Rẽ nhánh** (5 phiên): Kiểu dữ liệu, tràn số `int` vs `long long`, `double`, kỷ luật Fast I/O (`'\n'` vs `endl`), `if/else`, `switch`.
2. **Chặng 2 · Vòng lặp, Hàm & Bộ nhớ** (6 phiên): `for/while/do-while`, hàm, Stack vs Global, bổ sung Tham trị vs Tham chiếu (`&`), Con trỏ (`*`) ở mức đọc hiểu bộ nhớ.
3. **Chặng 3 · Mảng 1D, Big-O & Prefix Sum** (7 phiên): Mảng 1D, Frequency Array, phân tích Big-O thực chiến ($10^8$ ops/s), Prefix Sum & Difference Array.
4. **Chặng 4 · Ma trận, Chuỗi & Binary Search** (8 phiên): Mảng 2D (`dx, dy`), Prefix Sum 2D, `std::string` + `cin.ignore()`, Binary Search chuẩn & BS on Answer (`lower_bound`/`upper_bound`).
5. **Chặng 5 · Bitwise & Đệ quy** (6 phiên): `& | ^ << >>`, bitmask ($N \le 20$), cây đệ quy + đọc lỗi `RE` (Segfault / Stack Overflow).
6. **Chặng 6 · Two Pointers & Sliding Window** (7 phiên): 2 con trỏ ngược/cùng chiều, cửa sổ trượt cố định & co giãn, tối ưu $O(N^2) \rightarrow O(N)$.
7. **Chặng 7 · Chuỗi nâng cao** (6 phiên): `stringstream`, Rolling Hash / KMP cơ bản, bẫy `\r\n`.
8. **Chặng 8 · Struct, OOP thực dụng & Chuẩn STL** (10 phiên): `struct` + comparator `std::sort`, `class`/`constructor` vừa đủ, STL (`vector, pair, map vs unordered_map, set, stack, queue, priority_queue`).
9. **Chặng 9 · Quay lui & Quy hoạch động (DP)** (12 phiên): Backtracking, DP tư duy State + Transition + Base Case, Memoization -> Bottom-up (Fibonacci, Staircase, Knapsack 0/1, LIS, LCS, Grid DP).
10. **Thực chiến Contest 60p/90p** (3–6 phiên): Thi thử định kỳ sau mỗi 3 chặng + Stress-testing.

---

### 2. MÔN TIẾNG ANH NỀN TẢNG & TOEIC (`ENG101`: 0 -> 800+ & Giao tiếp)
**Triết lý thiết kế:** Song song 2 trục (Dual-Track): Trục A (Nền tảng & Phản xạ: IPA, S-V-O, Shadowing, Luyện nói Rubric 10) + Trục B (Chiến thuật TOEIC 800+: 600–800+ từ vựng công sở, bẫy Part 5–6, Listening Part 1–4 & Reading Part 7).
- **Chặng 1 (0 -> 450, 20 phiên):** 44 âm IPA (`-s/-ed`), câu đơn S-V-O, 6 thì lõi, 300 từ vựng lõi, làm quen Part 1–2, Read aloud (Rubric 10).
- **Chặng 2 (450 -> 650, 25 phiên):** Câu phức/MĐQH/Bị động/So sánh, Shadowing 0.9x->1.0x, 600 từ TOEIC 12 chủ đề, bẫy Part 5 (từ loại, liên từ vs giới từ), Part 2 gián tiếp & Part 3–4 đọc trước câu hỏi 8s, Describe a picture.
- **Chặng 3 (650 -> 750, 25 phiên):** Giọng Anh–Úc, chuỗi 3 câu hỏi ứng dụng/phỏng vấn, 800+ từ vựng Paraphrase, Part 6 điền câu, Part 7 Skim/Scan đơn + kép + NOT/TRUE/Imply.
- **Chặng 4 (750 -> 800+, 20 phiên):** Express an opinion / Propose a solution 60s, chiến thuật chia 75p Reading (P5: 10p, P6: 8p, P7 đơn: 25p, P7 kép/ba: 30p, kiểm tra: 2p), Full Test 120p + Error Log.

---

### 3. 5 Câu hỏi Phản biện từ Gemini gửi sang Grok Pro (`[SYNC-CURRICULUM-R2]`)
1. **Rủi ro quá tải Chặng 8 & Chặng 9 môn C++:** Gộp Struct + OOP + 7 STL vào Chặng 8 (10 phiên) và Backtracking + DP vào Chặng 9 (12 phiên) — có nên tách OOP sang `CS102` để giữ mạch 45+ bài `g++ -O2` không bị loãng?
2. **Độ vênh số phiên Focus (25p) vs debug C++ thực tế:** Bài Medium Sliding Window/DP thường tốn 40–60p cả nghĩ lẫn debug. Cần chia nhịp 1 phiên Lý thuyết + Dry-run / 1–2 phiên Thực chiến Code như thế nào cho thật?
3. **Rủi ro "bội thực thẻ SM-2" ở `ENG101`:** Nạp đồng thời Từ vựng + Collocation + Paraphrase + Error Log dễ đẩy hàng đợi lên 100–150 thẻ/ngày sau 3 tuần. Đề xuất Daily Cap (số thẻ mới tối đa/ngày) bao nhiêu?
4. **Chống lệ thuộc AI ở `C++ Algo Coach` & `TOEIC Daily Drill`:** Cần Guardrails cứng gì trong System Prompt để ép người học tự dry-run (C++) và tự giải thích lỗi sai (TOEIC) trước khi mở khóa lời giải?
5. **Schema JSON/Markdown tối thiểu cho 1 bài học (`scholaros-hq`):** Cần những trường nào để Antigravity IDE import 1 phát ăn ngay vào ScholarOS (gồm Phòng luyện C++, TOEIC, Rubric 10, SM-2, Quiz)?

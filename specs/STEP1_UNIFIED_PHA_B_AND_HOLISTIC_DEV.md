# Bản Thiết Kế Thống Nhất 2 AI (Gemini Pro `Neon Cao` × ChatGPT Plus `GPT-6.3 Astra High`)
## Mảng 1: Phát triển toàn diện | Mảng 2: V3 Pha B (C++ & TOEIC 800+)

- **Repo / Nhánh nền tảng:** `dinhnguyenhoanghung-07/scholaros-hq` — nhánh `dev` (từ `a3ed8b3`)
- **Nguyên tắc tối thượng:**
  1. Bảo toàn **100%** 28 ID bài học/checkpoint V2, 185 ID bài tập giáo trình V2, 55 ID `CppPracticeArena`, toàn bộ ID Pha A, và kho dữ liệu cũ `scholaros_skills_hub_v1`.
  2. Tách bạch rõ **Cơ hội dùng ngay không ngợp** vs **Lộ trình sâu dài hạn** qua phân kỳ kỹ thuật **`B0 → B1 → B2 → B3`**.

---

## PHẦN I — PHÁT TRIỂN TOÀN DIỆN (THAY THẾ NHÃN "KỸ NĂNG")

### 1. Quy tắc Đổi tên & Tương thích dữ liệu
- **Tab ID giữ nguyên:** `'skills'` (tránh hỏng routing/deep-link cũ).
- **Nhãn hiển thị UI mới:** **`Phát triển toàn diện`** (đồng bộ ở Sidebar, Mobile nav, Hub header, Hướng dẫn sử dụng).
- **Kho lưu trữ dữ liệu tách bạch 1-nơi-lưu-chính:**
  - `scholaros_skills_hub_v1`: Giữ nguyên kỹ năng cá nhân & cột mốc người dùng tự tạo (có guard không ghi đè `[]` khi parse JSON lỗi).
  - `scholaros_development_progress_v1`: Kho mới dành riêng cho tiến độ *Phát triển toàn diện* (Thử thách 7 ngày, minh chứng/ghi chú thực hành, lịch & điểm kiểm tra vận dụng `transferCheck`), tích hợp đầy đủ vào `backupStorage.ts` (`schemaVersion: 3`) + rollback.
  - `scholaros_progress_v3_state_v1`: Tái sử dụng nguyên trạng cho Micro-Step, mastery quiz, `Mistake Bank`, `Daily Quest` & `Streak`.
  - Flashcards SM-2: Thêm hàm **`addFlashcardsDirect`** (không đi vòng qua `Mistake Bank`).

### 2. Cây phân loại 2 Phần lớn — 15 Cụm chính thức (Kèm lộ trình triển khai B1 vs B2)

#### Phần 1: Phát triển Kỹ năng (*"Tôi có thể làm được gì?"*) — 8 cụm
| ID cụm | Cụm chủ đề | Nội dung cốt lõi | Đợt B1 | Đợt B2 |
|---|---|---|---|---|
| `dev-s01` | 🧠 Tư duy & Phản biện | Tư duy phản biện, 10 ngụy biện logic, phân tích giả định, ra quyết định | **Sâu (3 bài)** | Nâng cấp 5 bài + P1 Minto |
| `dev-s02` | 📚 Tự học & Kỷ luật | Tự học (*liên kết `SELF01` tránh trùng*), Quản trị Dopamine đúng sinh học (bỏ myth "reset dopamine"), chống trì hoãn, lập kế hoạch | **Sâu (3 bài)** | Nâng cấp 5 bài |
| `dev-s03` | ❤️ Sức khỏe, Năng lượng & Tự lập | Giấc ngủ, vận động (Endorphin), bệnh nghề nghiệp IT, Nấu ăn sinh viên thực tế (meal-prep 30p, ngân sách gọn) | **Sâu (3 bài)** | Nâng cấp 5 bài + Sơ cứu/PCCC |
| `dev-s04` | 💬 Giao tiếp & Thuyết phục | Lắng nghe phản chiếu, thuyết phục Ethos-Pathos-Logos, hiểu tâm lý ứng xử, đặt ranh giới | **Nhập môn (1 bài lõi)** | Đủ 3–5 bài + Đàm phán/Networking |
| `dev-s05` | 🤖 AI & An toàn mạng | Prompt Engineering 4 phần, săn ảo giác AI, bảo mật 2FA/mật khẩu, phòng chống lừa đảo số | **Sâu (3 bài)** | Nâng cấp 5 bài |
| `dev-s06` | 💰 Tài chính cá nhân | Tiết kiệm – Kiếm tiền – Giữ tiền, ngân sách trọ sinh viên, đọc phiếu lương Gross/Net, chống lừa đảo tài chính | **Sâu (3 bài)** | Nâng cấp 5 bài |
| `dev-s07` | 💻 Nghề nghiệp CNTT & Teamwork | Git/PR/Code Review thực chiến, CV kỹ thuật, GitHub Portfolio, phỏng vấn STAR | *Mở khung P1 / hoặc 1 bài nhập môn* | Đủ 3–5 bài |

*(Lưu ý: trong B1, ghép hợp lý để đảm bảo mọi mong muốn của anh đều có mặt từ B1: Tư duy phản biện, Thuyết phục/Giao tiếp, Dopamine/Kỷ luật/Lập kế hoạch, Endorphin/Sức khỏe/Nấu ăn, Prompt AI & An toàn mạng, Tài chính cá nhân Tiết kiệm-Kiếm-Giữ!)*

#### Phần 2: Phát triển Kiến thức nền tảng (*"Tôi hiểu & giải thích được quy luật gì?"*) — 7 cụm
| ID cụm | Cụm chủ đề | Nội dung cốt lõi | Đợt B1 | Đợt B2 |
|---|---|---|---|---|
| `dev-k01` | ⚖️ Pháp luật & Thuế Việt Nam | Hợp đồng thuê trọ, hợp đồng thử việc/CTV, thuế TNCN/vãng lai 10%, BHXH, NDA/bản quyền code *(bắt buộc ghi `source` + `lastVerifiedAt`)* | **Sâu (3 bài)** | Mở rộng 5 bài |
| `dev-k02` | 📈 Kinh tế học cơ bản | Khan hiếm, chi phí cơ hội, cung–cầu, lạm phát, lãi suất kép & sắc thuế VAT/TNDN | **Nhập môn (1 bài lõi)** | Mở rộng 3–5 bài |
| `dev-k03` | 🌍 Lịch sử VN & Thế giới | Chuỗi Nhân–Quả lịch sử Việt Nam & Thế giới song song + Lịch sử ngành Máy tính | **Nhập môn (1 bài lõi)** | Mở rộng 3–5 bài |
| `dev-k04` | 🏛️ Triết học thực dụng | Nghệ thuật đặt câu hỏi, Logic, Chủ nghĩa Khắc kỷ (Vòng tròn kiểm soát), Hiện sinh & Đạo đức AI | **Nhập môn (1 bài lõi)** | Mở rộng 3–5 bài |
| `dev-k05` | 🧩 Tâm lý học & Bản chất hành vi | Tư duy Nhanh vs Chậm (Kahneman), 8 thiên kiến nhận thức *(kèm ví dụ phản chứng)*, động lực | **Nhập môn (1 bài lõi)** | Mở rộng 3–5 bài |
| `dev-k06` | 📊 Xác suất, Thống kê & Dữ liệu | Tương quan vs nhân quả, trung bình vs trung vị, bẫy biểu đồ & kiểm chứng số liệu | **Nhập môn (1 bài lõi)** | Mở rộng 3–5 bài |
| `dev-k07` | 🌐 Công nghệ & Xã hội | Quyền riêng tư, bản quyền phần mềm, kinh tế nền tảng SaaS/AI | *Mở khung P1* | Đủ 3 bài |

### 3. Khuôn Bài học Chuẩn 5 Lớp × 4 Micro-Step UI × 3 Mức Tiến độ
- **Chống ngợp trên UI:** Hiển thị đủ 2 Phần lớn (thu gọn theo mặc định), có thẻ gợi ý **"Tiêu điểm tuần này (1 chủ đề chính + 1 Thử thách 7 ngày)"**, không khóa chéo các môn.
- **4 bước trên `LessonMicroStepper`:**
  1. `1/4 Khai mở & Bản chất (~4p)` — Hook tình huống đời thực sinh viên + Ngộ nhận phổ biến + Nguồn kiểm chứng (`lastVerifiedAt` nếu là Luật/Thuế).
  2. `2/4 Cơ chế & Mô hình lõi (~5p)` — Tối đa 1 Mental Model có bảng đối chiếu *Làm sai vs Làm đúng* + ví dụ sinh viên.
  3. `3/4 Quiz tình huống bẫy (~5p)` — 5 câu trắc nghiệm tình huống bẫy, giải thích từng phương án sai, câu sai lưu `Mistake Bank` (`subject: 'other'`).
  4. `4/4 Thử thách 7 ngày (~2p nhận nhiệm vụ)` — Bảng tick 7 ngày hành động thật + kiểm tra vận dụng sau 7 ngày.
- **Thanh công cụ hỗ trợ xuyên suốt (tùy chọn):** `💬 Hỏi Em đóng vai/phản biện`, `🗂️ Đẩy 2–4 thẻ Mental Model sang SM-2 (trực tiếp)`, `⏱️ Focus 25p`, `📘 NotebookLM / Audio Overview`.
- **3 Mức Tiến độ (tính toán từ dữ liệu thật):**
  - `📖 Đã học`: Hoàn thành bước 1–2 + trả lời đủ Quiz.
  - `🛠️ Đã thực hành`: Quiz đạt `>= 60%` và bắt đầu/hoàn thành Thử thách 7 ngày (`>= 5/7` ngày).
  - `🏆 Đã vận dụng`: Vượt bài kiểm tra tình huống vận dụng mới (`transferCheck >= 4/5`) sau ít nhất 7 ngày.

---

## PHẦN II — V3 PHA B: LÀM DÀY C++ & TOEIC (0 → 800+) THEO NHỊP B0 → B1 → B2 → B3

### 1. Khóa B0 Kỹ thuật (Bắt buộc làm trước khi bơm học liệu hàng loạt)
- `B0-01`: Tách luồng `addFlashcardsDirect` cho SM-2 (không đi qua Mistake Bank, chống trùng, không làm bẩn số lỗi).
- `B0-02`: Guard `skillsStorage.ts` tách biệt mảng rỗng thật vs lỗi đọc JSON (`corrupted raw backup`).
- `B0-03`: Nâng cấp `ToeicListeningDrillItem` hỗ trợ **Part 2 = 3 đáp án (A/B/C)** và **Part 3–4 = `audioGroup` (1 audio → 3 câu hỏi)**.
- `B0-04`: Chuyển `ToeicListeningStudio` từ single `TOEIC_MINI_TEST_01` sang **`TOEIC_MINI_TEST_CATALOG`** theo ID (giữ nguyên đề 14 câu Pha A làm đề làm quen + hỗ trợ nhiều Mini-Test/Checkpoint).
- `B0-05`: Lazy-load chunk cho dữ liệu giáo trình/từ vựng/listening/phát triển toàn diện (`Initial JS <= 400 kB gzip`, không làm sai mẫu số tiến độ).
- `B0-06`: Thêm `scholaros_development_progress_v1` vào `backupStorage.ts` (`schemaVersion: 3`, rollback nguyên tử).
- `B0-07`: Chống cộng trùng `Streak`, `Daily Quest` & `Mistake Bank` khi học song song 3 trụ cột.
- `B0-08`: Kiểm thử tự động bảo toàn 28 ID V2, 185 ID bài tập V2, 55 Arena, và toàn bộ ID Pha A.

### 2. Định lượng TOEIC Pha B
| Hạng mục | B1 (Triển khai ngay đợt này) | B2 (Mở rộng chiều sâu) | B3 (Chốt đỉnh 800+) |
|---|---|---|---|
| Từ vựng Chặng 0 | **144 từ** (8 gói × 18 từ, gồm 16 từ cũ) | 144 từ | 144 từ |
| Từ vựng công sở ETS | 0 | **+306 từ** (~450 tổng) | **+414 từ** (**864 tổng**) |
| Bài đệm Chặng 0→1 | **4 bài** (Part 5 hậu tố/từ loại, `-s/-es`, `-ed`, nối âm) + **40 câu** | +20 câu (**60**) | +20 câu (**80**) |
| Listening Drills | **30 bộ / 48 câu** (P1:6, P2:15×3-opt, P3:5×3, P4:4×3) | **74 bộ / 122 câu** | **120 bộ / 192 câu** |
| Reading Practice | **75 câu** (P5/P6/P7) | **150 câu** | **300 câu** |
| Mini-Test chuẩn 7 Part | **2 đề × 28 câu** (`P1:3, P2:5, P3:3, P4:3, P5:6, P6:4, P7:4`) *(+ giữ đề 14q Pha A)* | **4 đề** | **8 đề** |
| Checkpoint tổng hợp | **1 đề × 40 câu** | **2 đề × 40 câu** | **4 đề × 40 câu** |
| Full Mock 200 câu | 0 | 0 | **2 đề 200 câu (120p)** |

### 3. Định lượng C++ Pha B
| Hạng mục | B1 (Triển khai ngay đợt này) | B2 (Mở rộng chiều sâu) | B3 (Nghiệm thu) |
|---|---|---|---|
| Bài học cầu nối mới | **5 bài** (`Big-O`, `long long`, `getline()`, `Struct 1`, `Struct 2`) | **+7 bài = 12 bài** (`Con trỏ 1–2`, `File I/O 1–2`, `OOP 1–3`) | 12 bài |
| Bài luyện Code (`CppPracticeArena`) | **+15 bài** (2 public + 6 private test + 1 wrong solution check, chạy `g++` thật) | **+21 bài = +36 bài mới** | Tổng **288+ test case** |
| Câu đọc code / Trace / Debug | **+10 câu** | **+14 câu = +24 câu** | 24 câu |
| Mini-Project thực tế | **1** (*Chuẩn hóa dữ liệu & Quản lý SV bằng Struct*) | **+2 = 3** (*Quản lý File CSV & Chi tiêu OOP*) | 3 Mini-Project |

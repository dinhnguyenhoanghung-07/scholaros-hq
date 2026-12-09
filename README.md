# ScholarOS HQ — Trung tâm Điều phối Dự án & Lộ trình Cá nhân

> **Gợi ý trên Antigravity IDE:** Anh có thể mở thư mục `C:\Users\LAPTOP\.gemini\antigravity\scratch\scholaros-hq` làm **Active Workspace** để theo dõi toàn bộ tài liệu, phản hồi của các AI, lịch làm việc và bàn giao code từ Google AI Studio về Antigravity IDE.

---

## 1. Dự án này dùng để làm gì?

`ScholarOS HQ` là nơi điều phối tập trung cho **2 trụ cột chính** (và 1 ngăn dự phòng tương lai) với sự phối hợp của 4 bên: **Gemini App**, **Grok (Grok Pro)**, **Grok Bots** và **Antigravity (IDE/Agent)**.

1. **Trụ cột 1 — Phát triển & Mở rộng hệ sinh thái ScholarOS**
   - Tiếp tục tối ưu bản live `ScholarOS Ultra` đang chạy trên Google AI Studio.
   - Chuẩn bị kiến trúc và kế hoạch đưa mã nguồn về phát triển chủ động trên **Antigravity IDE**.
   - Lên lộ trình đóng gói thành **App (PWA / Desktop / Mobile)** và nâng cấp các tính năng lớn tiếp theo.
2. **Trụ cột 2 — Kế hoạch học tập & Chinh phục mục tiêu cá nhân**
   - **`ENG101` — Tiếng Anh TOEIC (`0 → 800+`)**: 4 chặng · 12 bài học + 30 câu Quiz + Luyện nói Speaking.
   - **`CS101` — Lập trình C++ & Thuật toán**: 10 bài học + Phòng luyện `45+` bài (`g++ -O2`) + Thi thử Contest.
   - **`MATH101 / MATH201` — Toán Cao cấp & Toán Rời rạc**: Sẵn sàng chờ nhập đề cương PDF/AI.
   - **`WEB202` & `SELF01`**: Lập trình Web và Đọc sách / Phương pháp tự học sâu.
3. **Trụ cột 3 (Dự phòng tương lai)**
   - Lưu trong `future_projects/` — sẵn sàng kích hoạt khi anh muốn mở thêm sản phẩm / web / app mới.

---

## 2. Phân vai 4 bên điều phối

| Thành viên | Vai trò chính | Trách nhiệm cụ thể |
| :--- | :--- | :--- |
| **Gemini App** | **Kiến trúc & Lộ trình** | Thiết kế kiến trúc tổng thể đưa ScholarOS sang Antigravity IDE/App, lập roadmap 4 tuần và khung lịch học tuần gắn 2 trụ cột. |
| **Grok (Grok Pro)** | **Phản biện & Xu hướng mới** | Stress-test phương án của Gemini, chỉ ra điểm mù/rủi ro quá tải, cập nhật công cụ/xu hướng mới nhất 2026 và đề xuất đòn bẩy thực chiến. |
| **Grok Bots** | **Tự động hóa & Nhắc việc lặp lại** | Chạy định kỳ: quét tin công nghệ liên quan ScholarOS, gửi mini-drill TOEIC 800+ buổi sáng, gợi ý bài C++, và rà soát tiến độ cuối tuần. |
| **Antigravity (Em)** | **Điều phối trưởng & Trực tiếp Build** | Khởi tạo dự án, dẫn dắt thảo luận chéo giữa Gemini & Grok, tổng hợp phương án chốt cuối cùng (`MASTER_PLAN_SYNTHESIS.md`), trực tiếp code/build/kiểm thử. |

---

## 3. Cây thư mục dự án

```text
scholaros-hq/
├── README.md                        # Tổng quan dự án & hướng dẫn Active Workspace
├── PROJECT_CHARTER.md               # Hiện trạng ScholarOS Ultra, mục tiêu & quy tắc bất biến
├── AI_TEAM_CHARTER.md               # Quy chế phối hợp 4 bên & quy trình thảo luận 3 vòng
├── MASTER_PLAN_SYNTHESIS.md         # Bản tổng hợp chốt cuối cùng (sau khi các AI thảo luận xong)
├── prompts/
│   ├── 01_gemini_app_brief.md       # Đề bài gửi Gemini App (Vòng 1)
│   ├── 02_grok_brief.md             # Đề bài phản biện gửi Grok Pro (Vòng 2)
│   └── 03_grok_bots_brief.md        # Đặc tả thiết kế 4 Grok Bots chạy định kỳ
├── responses/
│   ├── gemini_response.md           # Phương án Vòng 1 từ Gemini App
│   ├── grok_response.md             # Phản biện & xu hướng mới từ Grok Pro
│   ├── grok_bots_response.md        # Bộ prompt & lịch chạy 4 Grok Bots
│   └── gemini_round2_alignment.md   # Phản hồi thảo luận chéo Vòng 2 từ Gemini App
└── future_projects/
    └── README.md                    # Ngăn dự phòng Trụ cột 3 (ý tưởng web/app mới về sau)
```

# AI TEAM CHARTER — Quy chế Phối hợp 4 Bên (`ScholarOS HQ`)

Mục tiêu của quy chế này là giúp **4 bên (Gemini App · Grok Pro · Grok Bots · Antigravity)** phối hợp ăn ý, không trùng lặp công việc, không đẻ ra lý thuyết suông làm anh bị ngợp.

---

## 1. Phân chia vai trò & ranh giới trách nhiệm

### 1) Gemini App — *Kiến trúc sư & Người lập lộ trình*
- **Điểm mạnh:** Nhìn bức tranh tổng thể, gắn kết mượt với hệ sinh thái Google (AI Studio, Gemini 4, Docs/Sheets, NotebookLM, Android/PWA).
- **Nhiệm vụ:**
  - Thiết kế kiến trúc chuyển dự án ScholarOS từ Google AI Studio về **Antigravity IDE**.
  - Đề xuất lộ trình đóng gói **App** (PWA nâng cao / Capacitor / Electron hoặc giữ Web + PWA trước).
  - Xếp khung **lịch học tuần 2 trụ cột** (cân bằng giờ làm việc/dev và giờ học TOEIC + C++ + Toán).

### 2) Grok (Grok Pro) — *Cố vấn Phản biện & Thợ săn Xu hướng 2026*
- **Điểm mạnh:** Phản biện thẳng thắn, không nể nang, cập nhật rất nhanh xu hướng AI/Web/Dev tools 2026.
- **Nhiệm vụ:**
  - Bắt lỗi kế hoạch của Gemini App: chỉ ra điểm over-engineering, điểm mù kỹ thuật hoặc nguy cơ anh bị quá tải giữa chừng.
  - Gợi ý các công cụ, thư viện, workflow hoặc cách học mới đáng áp dụng trong năm 2026.
  - Đề xuất tối ưu bảng phân công giữa 4 bên để tiết kiệm thời gian tối đa.

### 3) Grok Bots — *Đội Trợ lý Chạy lịch Tự động & Luyện tập Ngắn*
- **Điểm mạnh:** Chạy lặp lại đúng hẹn, không quên việc, phù hợp tạo nhịp đều hằng ngày/hằng tuần.
- **Nhiệm vụ:**
  - Không thay thế việc tự học sâu trên ScholarOS; chỉ đóng vai **mồi lửa, kiểm tra nhanh 5–10 phút, săn tin mới & tổng kết cuối tuần**.
  - Bộ 4 Bot chuẩn:
    1. `ScholarOS Tech Radar` (hàng tuần)
    2. `TOEIC 800+ Daily Drill` (hàng sáng)
    3. `C++ Algo Coach` (3 buổi/tuần)
    4. `Weekly Retro & Risk Check` (tối Chủ Nhật)

### 4) Antigravity (Em) — *Điều phối trưởng & Người trực tiếp Build*
- **Điểm mạnh:** Nắm trọn lịch sử ScholarOS, có công cụ IDE/code/trình duyệt/kiểm thử trực tiếp.
- **Nhiệm vụ:**
  - Quản lý thư mục `scholaros-hq`, tổng hợp ý kiến đa chiều thành 1 bản chốt duy nhất (`MASTER_PLAN_SYNTHESIS.md`).
  - Trực tiếp thực thi mã nguồn, chuyển giao dự án về Antigravity IDE, cài đặt kiểm thử tự động, và **tự động cập nhật mục `Hướng dẫn sử dụng` (`userGuideData.ts`)** mỗi khi web có tính năng mới.

---

## 2. Quy trình Thảo luận 3 Vòng (Cross-Discussion Protocol)

1. **Vòng 1 — Khởi tạo & Kiến trúc (Gemini App):** Nhận `01_gemini_app_brief.md` → đưa ra phương án kiến trúc, lộ trình 4 tuần, bảng phân công nháp và 3 giả định cần kiểm chứng.
2. **Vòng 2 — Phản biện chéo & Thiết kế Bots (Grok Pro & Grok Bots):** Đọc đề bài + bản đề xuất của Gemini App → phản biện thẳng 3–5 điểm mù, bổ sung công cụ/xu hướng 2026, đồng thời xuất trọn bộ cấu hình 4 Grok Bots.
3. **Vòng 3 — Chốt phương án & Tổng hợp (Gemini App đối đáp gọn → Antigravity chốt):** Gemini App xem phản biện của Grok để điều chỉnh cho thực tế hơn → Antigravity chốt bảng phân công + lịch tuần cuối cùng vào `MASTER_PLAN_SYNTHESIS.md`.

---

## 3. Nguyên tắc ra quyết định khi 2 AI bất đồng
- **Ưu tiên 1:** Cái nào bảo vệ được **nhịp học thật hằng ngày** của anh (không vỡ lịch TOEIC & C++) luôn thắng.
- **Ưu tiên 2:** Đơn giản, ít bảo trì, tận dụng ngay cái ScholarOS Ultra đã có — tránh đập đi xây lại vô ích.
- **Ưu tiên 3:** Quyết định cuối cùng thuộc về **Anh**, dựa trên bảng tổng hợp so sánh rõ ràng do Antigravity trình bày.

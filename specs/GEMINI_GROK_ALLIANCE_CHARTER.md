# GEMINI ↔ GROK ↔ ANTIGRAVITY — LONG-TERM PROJECT ALLIANCE CHARTER (`ScholarOS HQ`)

**Ngày thiết lập:** `10/12/2026`  
**Mục tiêu cốt lõi:** Gắn kết chặt chẽ **Gemini App**, **Grok Pro (+ 4 Grok Bots)** và **Antigravity IDE** thành một hệ thống phối hợp khép kín, đồng bộ chuẩn dữ liệu, nhất quán lộ trình dài hạn trên mọi môn học của anh Hưng (trước mắt: **Giáo trình C++ `CS101`**, **Giáo trình Tiếng Anh & TOEIC `ENG101`**, tiếp theo là Toán & Kỹ năng).

---

## 1. Kiến trúc 2 Dự án Gắn kết Lâu dài

| Nền tảng | Tên Dự án / Gem Cố định | Vai trò Xuyên suốt | Công việc hằng tuần |
| :--- | :--- | :--- | :--- |
| **Gemini App** (`gemini.google.com`) | **`ScholarOS HQ — Kiến trúc & Giáo trình`** | Kiến trúc sư Sư phạm & Thiết kế Giáo trình Chuẩn | Thiết kế khung giáo trình bài bản (`Chặng → Chương → Bài → KaTeX → Thẻ SM-2 → Quiz`), chuyển PDF/đề cương thành học liệu, tổng hợp `Weekly Focus Brief`. |
| **Grok Pro** (`grok.com`) | **`ScholarOS HQ — Red Team & Thực chiến`** | Cố vấn Phản biện (*Red Team*), Soi bẫy & Radar thực chiến | Phản biện thẳng thắn mọi giáo trình/kế hoạch từ Gemini (tìm chỗ quá tải, thiếu thực tế, bẫy thi TOEIC, lỗi edge-case/TLE C++), đồng bộ nhắc nhịp với **4 Grok Bots** trên `grok.com`. |
| **Antigravity IDE** (`scholaros-hq`) | **Điều phối trưởng & Kỹ sư Full-Stack** | Cầu nối đồng bộ giữa Gemini ↔ Grok ↔ Mã nguồn `ScholarOS` | Chuyển giao tài liệu `[SYNC-...]`, lưu giữ hồ sơ tại `specs/`, `prompts/`, `responses/`, triển khai lên `ScholarOS` & tự động cập nhật `userGuideData.ts`. |

---

## 2. Giao thức Giao tiếp Chéo Chuẩn hóa (`[SYNC-...]`)

Để Gemini và Grok luôn "hiểu nhau", không nói lệch bối cảnh qua nhiều tuần:
1. Mọi chủ đề thảo luận đều dùng thẻ định danh thống nhất:
   - `[SYNC-ARCH-...]`: Quyết định kiến trúc app / PWA / Cloudflare / Google Drive Sync.
   - `[SYNC-CURRICULUM-...]`: Thiết kế & phản biện giáo trình từng môn (`CPP`, `ENG-TOEIC`, `MATH`, `SKILLS`).
   - `[SYNC-WEEKLY-...]`: Chốt trọng tâm tuần giữa **Gemini Brief**, **Grok Weekly Retro**, và **4 Grok Bots**.
2. **Quy trình 2 vòng chuẩn cho mỗi Giáo trình mới:**
   - **Vòng 1 (Gemini App):** Lập khung xương sư phạm chi tiết (chặng, mục tiêu đầu ra, danh sách bài, phân bổ thời lượng, bộ câu hỏi & tiêu chuẩn đầu ra) + **3–5 câu hỏi phản biện gửi Grok Pro**.
   - **Vòng 1 Red-Team (Grok Pro):** Soi lỗ hổng thực tế, tải học hằng ngày, bẫy đề thi/chấm bài, đề xuất cắt/thêm cụ thể.
   - **Vòng 2 Chốt đồng thuận (Gemini App):** Tiếp thu có chọn lọc phản biện của Grok Pro -> xuất **Bản Chốt Giáo trình Cuối cùng** đưa thẳng vào `specs/` của `scholaros-hq`.
3. **Liên kết với 4 Grok Bots hiện có (KHÔNG xóa/sửa các Bot cũ ngoài dự án):**
   - `TOEIC 800+ Daily Drill` (`06:30`), `C++ Algo Coach` (`T3/T5/CN 19:30`), `ScholarOS Tech Radar` (`CN 20:00`), `Weekly Retro & Risk Check` (`CN 21:00`).

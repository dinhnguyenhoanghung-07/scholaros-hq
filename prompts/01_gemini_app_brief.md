# Đề bài Vòng 1 gửi Gemini App — Kiến trúc & Lộ trình `ScholarOS HQ`

Chào Gemini, anh Hưng và Antigravity vừa lập dự án **`ScholarOS HQ`** và phân công bạn giữ vai **Kiến trúc sư tổng thể & Người lập lộ trình** trong đội 4 bên (`Gemini App · Grok Pro · Grok Bots · Antigravity IDE/Agent`).

Dưới đây là toàn bộ hiện trạng để bạn nắm chắc trước khi thiết kế phương án (Vòng 1 — sau đó bản phương án của bạn sẽ được gửi sang Grok phản biện chéo trước khi chốt):

---

## 1. Bối cảnh hiện tại
- **Trụ cột 1 — Hệ sinh thái ScholarOS Ultra:**
  - Đang chạy live ổn định tại Google AI Studio Build (React + TypeScript + Node backend chạy judge `g++ -O2` cho C++, dữ liệu chính lưu bền trên trình duyệt `IndexedDB` + `localStorage`, xuất nhập `.scholaros.json`).
  - Đã có đủ: `Hôm nay` (Cây Sồi Cổ Thụ Canvas + Nano Banana 3 ảnh 8K, Focus 15p/2p), `Môn học` (`ENG101 TOEIC 0->800+` 12 bài, `CS101 C++` 10 bài + `45+` bài code chấm `g++ -O2` + Contest 60p/90p, `WEB202`, `SELF01`, `MATH101/201` chờ nhập đề cương PDF), `Hỏi Em` (hệ **Gemini 4** `Auto/Hydrogen/Neon/Carbon`, Nano Banana 3 ảnh/SVG sửa chữ, Omni 1.2 video, Lyria 3.5 nhạc), `Nghiên cứu sâu` (`Deep Research`), `Luyện nói & Vấn đáp` (Rubric thang 10), `Sổ tay` (chép lời bài giảng), `Google & Notebook` (nhúng Doc/Sheet), `Thẻ nhớ SM-2`, `Quiz`, `Focus Studio` (luân phiên `25<->5`), `Kế hoạch` (Heatmap 365), `Hướng dẫn sử dụng` (28 mục, tách data để tự cập nhật).
  - Mong muốn sắp tới: **chuẩn bị đưa mã nguồn từ Google AI Studio về phát triển chủ động trên Antigravity IDE**, đóng gói thành **App (PWA / Mobile / Desktop)** thuận tiện dùng hằng ngày mà không làm gián đoạn việc học, và mở rộng thông minh.
- **Trụ cột 2 — Kế hoạch học tập cá nhân thực chiến trên ScholarOS:**
  - **`ENG101`**: Tiếng Anh TOEIC từ mất gốc (`0 -> 450 -> 650 -> 750 -> 800+`).
  - **`CS101`**: Thành thạo C++ & Thuật toán (`45+` bài & Contest).
  - **`MATH101 / MATH201`**: Toán Cao cấp & Toán Rời rạc (sắp tới sẽ nhập PDF/đề cương vào ScholarOS).
  - **`WEB202` & `SELF01`**: Học nền tảng web và kỹ năng đọc sách / tự học sâu.
- **Trụ cột 3 (Dự phòng tương lai):** Làm sản phẩm/web/app mới về sau — **tạm thời chưa triển khai** ở giai đoạn này để giữ tập trung.

---

## 2. Yêu cầu Gemini App trả lời rõ 4 phần (bằng tiếng Việt, thực tế, gọn, có thể hành động ngay)

1. **Kiến trúc & Lộ trình 4 tuần đưa ScholarOS về Antigravity IDE + Đóng gói App:**
   - Chọn chiến lược nào ít rủi ro nhất (ví dụ: giữ web live học hằng ngày + export code về Antigravity IDE làm nhánh chuẩn Git + hoàn thiện PWA trước hay đóng gói Capacitor/Electron/Tauri ngay?) — giải thích rõ *vì sao* và từng bước Tuần 1 → Tuần 4.
   - Giải quyết bài toán **đồng bộ dữ liệu cá nhân** khi chuyển từ URL AI Studio sang IDE local / App cài trên điện thoại & máy tính (kèm chiến lược giữ nguyên backend chấm `g++` & gọi Gemini API an toàn).
2. **Khung Lịch học & Build 1 tuần mẫu (cân bằng Trụ cột 1 + Trụ cột 2):**
   - Thiết kế lịch phân bổ thời gian trong tuần (ngày thường & cuối tuần) sao cho việc học `TOEIC 0->800+`, `C++`, `Toán` luôn là ưu tiên hàng đầu, không bị việc code/nâng cấp app chiếm hết thời gian.
   - Chỉ rõ cách dùng trực tiếp các tính năng đang có trên ScholarOS (Focus `25<->5`, SM-2, Quiz, C++ Arena, Luyện nói) trong lịch đó.
3. **Đề xuất Bảng phân chia công việc cụ thể cho 4 bên:**
   - Chia rõ đầu việc cho: **Gemini App** (bạn), **Grok Pro**, **Grok Bots** (các bot lặp lại định kỳ), và **Antigravity (IDE/Agent)**.
4. **3 Giả định / Rủi ro quan trọng nhất cần Grok phản biện:**
   - Tự nêu thẳng 3 điểm mà phương án trên có thể sai, có thể gây quá tải, hoặc cần Grok Pro kiểm tra bằng góc nhìn phản biện & công cụ mới nhất 2026.

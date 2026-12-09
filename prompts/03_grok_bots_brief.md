# Đặc tả Thiết kế Bộ 4 Grok Bots (`ScholarOS HQ`)

Grok hãy giúp thiết kế hoàn chỉnh **4 Grok Bots / Grok Tasks chạy định kỳ** để hỗ trợ đều đặn cho 2 trụ cột của dự án **`ScholarOS HQ`** mà **không gây loãng hay làm phiền** (mỗi lần chạy ngắn gọn, đọc hết trong 1–3 phút, có thể copy thẳng vào `ScholarOS` hoặc dùng ngay).

---

## Danh sách 4 Bots cần thiết kế

1. **Bot 1 — `ScholarOS Tech Radar` (Nghiên cứu xu hướng & công cụ định kỳ)**
   - **Tần suất đề xuất:** 1 lần/tuần (ví dụ sáng Thứ Hai hoặc Thứ Bảy).
   - **Nhiệm vụ:** Theo dõi các cập nhật mới thực sự hữu ích liên quan đến React/Vite PWA, đóng gói App (Capacitor/Tauri/Electron), Antigravity/AI IDE workflows, và API/công cụ AI học tập. Chỉ lọc tối đa 3 điểm đáng áp dụng cho ScholarOS, kèm lý do ngắn gọn vì sao nên/chưa nên tích hợp.

2. **Bot 2 — `TOEIC 800+ Daily Drill` (Nhắc & luyện phản xạ tiếng Anh mỗi ngày)**
   - **Tần suất đề xuất:** Mỗi sáng (5–7 phút thực chiến), tự bám theo chặng hiện tại (`Chặng 1: Mất gốc -> 450` / `Chặng 2: 450 -> 650` / `Chặng 3: 650 -> 750` / `Chặng 4: 750 -> 800+`).
   - **Nhiệm vụ:** Gửi 5 câu trắc nghiệm nhanh bẫy Part 5–6 (hoặc 1 đoạn ngắn Part 7 / 5 từ vựng TOEIC hay ra thi theo chủ đề), ẩn đáp án xuống cuối kèm giải thích bẫy siêu ngắn để anh tự làm rồi chấm nhanh.

3. **Bot 3 — `C++ Algo Coach` (Gợi ý tư duy thuật toán & soi lỗi hay gặp)**
   - **Tần suất đề xuất:** 3 buổi/tuần (ví dụ Thứ 3 · Thứ 5 · Thứ 7).
   - **Nhiệm vụ:** Đưa ra 1 mẫu bài hoặc mẹo tối ưu độ phức tạp (`O(n log n)`, STL `vector/map/set`, DP/Graph cơ bản, hoặc 1 bẫy `TLE/WA/tràn số long long` hay gặp trong C++) khớp với Phòng luyện `45+` bài trên ScholarOS, có gợi ý tư duy trước khi xem lời giải.

4. **Bot 4 — `Weekly Retro & Risk Check` (Rà soát tiến độ & cảnh báo lệch nhịp cuối tuần)**
   - **Tần suất đề xuất:** Tối Chủ Nhật hàng tuần.
   - **Nhiệm vụ:** Hỏi đúng 4 câu ngắn gọn để anh nhập số liệu thật từ ScholarOS (`Báo cáo Tuần Ultra` + số bài TOEIC/C++ đã qua), rồi chỉ ra 1 chỗ đang bị lệch nhịp (ví dụ: mải chỉnh app bỏ học TOEIC, hoặc kẹt ở bài C++ nào), và đề xuất đúng 3 ưu tiên cho tuần kế tiếp.

---

## Định dạng đầu ra mong muốn từ Grok

Với **mỗi Bot (1 → 4)**, hãy xuất ra rõ ràng:
1. **Tên Bot & Lịch chạy tối ưu** (ngày/giờ khuyến nghị).
2. **System Prompt / Task Prompt hoàn chỉnh** (viết sẵn trong khối code để anh copy-paste tạo Bot / Task trên Grok trong 10 giây).
3. **Mẫu 1 lần chạy thử** (ngắn gọn để kiểm tra chất lượng đầu ra trước khi dùng thật).
4. **Cách liên kết dữ liệu gọn gàng với ScholarOS** (lưu gì sang `Sổ tay`, `Thẻ nhớ SM-2`, hay `Kế hoạch`).

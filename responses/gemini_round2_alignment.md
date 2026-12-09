# Phản hồi Vòng 3 — Gemini App (`Neon · Cao`) Đối đáp Chốt Phương án cùng Grok Pro

**Nguồn:** `https://gemini.google.com/app/253a4b5f07906fc8?pli=1` (cùng luồng `Chiến Lược ScholarOS HQ`)  
**Thời gian thu thập:** `09/12/2026`  
**Model trên Gemini App:** `Gemini 4 Neon · Cấp độ tư duy: Cao`

---

Phản biện của Grok Pro rất trúng vào các điểm dễ gây vỡ tiến độ nhất của bản Vòng 1. Phương án chốt cuối Vòng 3 giữ nguyên định hướng **PWA trước + Local-First**, nhưng kéo dài lên **6 tuần**, bỏ hoàn toàn tầng sync tự viết và bỏ container `g++` miễn phí trên cloud để đảm bảo tuyệt đối độ bền và thời gian học cho Anh Hưng.

---

## 1. Đối đáp chốt phương án: Đồng ý & Tinh chỉnh

### 4 điểm ĐỒNG Ý điều chỉnh theo Grok Pro
1. **Giãn lộ trình từ 4 tuần lên 6 tuần:** Giúp mỗi phiên Build Sprint chiều Thứ 7 (`3 giờ`) giải quyết trọn vẹn đúng 1 mục tiêu, không bị áp lực deadline làm tràn sang ngày thường.
2. **Bỏ tự viết sync 2 chiều `IndexedDB`:** Tránh sa lầy `4–8 tuần` vào xử lý xung đột dữ liệu (*conflict resolution*) và migration cho lịch sử SM-2.
3. **Bỏ container `g++` free/512MB trên cloud:** Chấm C++ với `-O2` và `<bits/stdc++.h>` rất dễ gặp cold start `15–50 giây`, tràn RAM (OOM) giữa Contest và mang rủi ro thực thi mã từ xa (RCE) nếu thiếu cấu hình `seccomp`/`cgroup`/`network=none`.
4. **Deploy PWA lên Cloudflare Pages + Đóng băng `WEB202` & `SELF01` trong 6 tuần:** Cloudflare Pages miễn phí băng thông, biên tốc độ cao và hỗ trợ HTTPS sẵn cho PWA; tạm dừng 2 môn phụ giúp dồn toàn lực cho TOEIC, C++ và Toán.

### 4 điểm GIỮ NGUYÊN hoặc TINH CHỈNH cho sát thực tế
1. **Đồng bộ chuẩn Google Ecosystem (`Google Drive appDataFolder`):** Thay vì thêm dịch vụ lưu trữ bên thứ ba (R2/PocketBase) gây phân mảnh, dùng thẳng **Google Drive AppData** lưu snapshot `.scholaros.json` (có `schemaVersion`, xoay vòng 3 bản gần nhất). Ảnh 8K (Nano Banana) và PDF đề cương lưu ở Drive thường và chỉ gắn link vào JSON. Anh Hưng bấm 1 nút Sync (hoặc auto-sync cuối phiên) là khớp giữa laptop và điện thoại.
2. **Kiến trúc Hybrid Judge & Cloudflare Worker Proxy:**
   - *Trên laptop (95% thời lượng code C++ & Contest):* Chạy **Local Judge** (dịch vụ Node gọn nhẹ gọi `g++ -O2` cục bộ, chỉ lắng nghe trên `127.0.0.1` với timeout `2 giây`). Trình duyệt cho phép PWA trên HTTPS gọi thẳng về `http://localhost` nên tốc độ chấm gần như `0ms`, không tốn phí cloud và không lo lộ cổng ra mạng.
   - *Trên điện thoại:* Không mở container `g++` tự host. Dùng để đọc đề, ôn thuật toán qua thẻ SM-2, hoặc nếu cần chạy thử code ngắn thì gọi sandbox công khai uy tín qua proxy.
   - *Gemini API Proxy:* Đặt trên **Cloudflare Workers** thay vì thuê server Node `24/7` — không cold start, giấu tuyệt đối API key và khóa bằng mã xác thực cá nhân.
3. **Bảo vệ môn Toán đại học bằng cơ chế "Bật chế độ Thi" (*Exam-Mode Override*):** Đẩy `ENG101` lên `4 tối/tuần`, nhưng giữ `MATH101/201` ở mức `2 tối/tuần` để không hụt nhịp học kỳ. Khi có lịch thi giữa kỳ/cuối kỳ Toán trong vòng `14 ngày`, tự động mượn tạm `1 tối ENG101` và phiên Build Sprint Thứ 7 để ôn Toán, thi xong trả lại nhịp cũ.
4. **Khóa tối Chủ nhật là "No-Code Ops Only":** Rà soát tối Chủ nhật cùng 2 bot lúc `20:00` và `21:00`, tuyệt đối không mở Antigravity IDE vào tối Chủ nhật — chỉ chốt đúng `1 Sprint Ticket` duy nhất cho Thứ 7 tuần sau.

---

## 2. Lộ trình CHỐT CUỐI (6 tuần) & Khung lịch tuần hài hòa

### Lộ trình triển khai 6 tuần (Build Sprint: `3 giờ` mỗi chiều Thứ 7)
- **Tuần 1 — Đóng băng bản học & Tách kiến trúc trên Antigravity:** Giữ bản Google AI Studio học hằng ngày; export code về Antigravity IDE (`main`/`dev`), tách `client/` + `local-judge/` (`127.0.0.1`) + `worker-proxy/` (Cloudflare Worker), thêm `schemaVersion` vào `.scholaros.json`.
- **Tuần 2 — Deploy PWA Cloudflare Pages & Nối Local Judge:** Cấu hình `vite-plugin-pwa`, deploy `client/` lên Cloudflare Pages và `worker-proxy/` lên Cloudflare Workers; nối PWA với `local-judge`; test nhập `.scholaros.json`.
- **Tuần 3 — Đồng bộ Snapshot qua Google Drive `appDataFolder`:** OAuth `drive.appdata` sao lưu/khôi phục 1 chạm (giữ 3 bản xoay vòng); tách file nặng ra khỏi JSON để snapshot nhẹ dưới vài MB (`1–2 giây` sync).
- **Tuần 4 — Cắt chuyển chính thức (*Cutover*) & Tối ưu Mobile PWA:** Nạp `.scholaros.json` lần cuối sang Cloudflare Pages, cài PWA lên điện thoại & thanh tác vụ Windows; ngừng dùng bản AI Studio; tinh chỉnh mobile cho `SM-2`, `Quiz`, `Luyện nói`.
- **Tuần 5 — Nạp đề cương `MATH101/201` & Quick-Import cho Grok Bots:** Nạp PDF đề cương Toán Cao cấp & Toán Rời rạc; thêm tính năng Quick-Import để dán 1 chạm thẻ SM-2 và bài tập từ 4 Grok Bots.
- **Tuần 6 — Kiểm thử bền vững & Cổng quyết định `Tauri v2`:** Viết smoke test cho judge `g++`, Drive sync, SM-2; cập nhật `Hướng dẫn sử dụng`; quyết định giữ PWA + Local Judge hay đóng gói `Tauri v2 sidecar` (tự bật `local-judge` ngầm không cần mở terminal tay trên Windows).

### Khung lịch 1 tuần hài hòa (Khớp lịch 4 Grok Bots)

| Thời gian | Trọng tâm | Nội dung thực chiến | Công cụ & Bot đi kèm |
| :--- | :--- | :--- | :--- |
| **06:30–07:00 (T2–CN)** | Khởi động + `ENG101` | Làm nhanh 5 câu TOEIC từ Bot → mở app quét sạch thẻ đến hạn và giữ chuỗi | Bot `TOEIC Drill` (`06:30`) → Cây Sồi (`15p/2p`) + `Thẻ nhớ SM-2` |
| **Tối T2 (`75p + 50p`)** | `ENG101` + `MATH` | Ca 1: Bài mới `ENG101` + Quiz + `10p` Luyện nói Rubric 10. Ca 2: Đề cương `MATH101/201` | `Môn học ENG101`, `Luyện nói`, `Google & Notebook`, `Sổ tay` |
| **Tối T3 (`75p + 45p`)** | `CS101` + `ENG101` | `19:30` nhận bài từ Bot → Ca 1: Giải 2–3 bài C++ chấm cục bộ. Ca 2: Nghe–đọc TOEIC nhẹ | Bot `C++ Algo Coach` (`19:30`) → `CS101 Arena` (Local `g++`), `ENG101` |
| **Tối T4 (`75p + 50p`)** | `ENG101` + `MATH` | Ca 1: Bài mới `ENG101` + Quiz + Luyện nói. Ca 2: Bài tập mẫu `MATH` + thẻ công thức | `Môn học ENG101`, `Sổ tay`, `Thẻ nhớ SM-2` |
| **Tối T5 (`75p + 45p`)** | `CS101` + `ENG101` | `19:30` nhận bài từ Bot → Ca 1: Giải C++ thuật toán + lưu mẫu SM-2. Ca 2: Ôn từ vựng & lỗi sai TOEIC | Bot `C++ Algo Coach` (`19:30`) → `CS101 Arena`, `Hỏi Em`, `Quiz` |
| **Tối T6 (`60p + 15p`)** | Đệm linh hoạt | Bù bài `ENG101` hoặc bài tập `MATH`; `15p` cuối ghi bug app cho Thứ 7 *(không mở IDE)* | `Môn học`, `Sổ tay` |
| **Sáng Thứ 7 (`90p`)** | Thực chiến | Tuần chẵn: Contest `CS101` (`60p/90p`). Tuần lẻ: Mini-test `ENG101` | `CS101 Contest`, `Quiz`, `Kế hoạch (Heatmap 365)` |
| **Chiều Thứ 7 (`3h`)** | Build Sprint | Phiên code duy nhất trong tuần theo mốc Tuần 1–6; hết giờ commit & đóng IDE | `Antigravity IDE`, cập nhật data `Hướng dẫn sử dụng` |
| **Chủ nhật (`Sáng 45p · Tối 75p`)** | Ôn tập & Điều phối | Sáng: dọn lỗi sai SM-2 + Toán tồn. `19:30`: C++ Coach (`25p`). `20:00–21:15`: Radar + Retro chốt tuần | Bot `C++` (`19:30`), Bot `Tech Radar` (`20:00`), Bot `Weekly Retro` (`21:00`) |

---

## 3. Luồng phối hợp giữa Học liệu/Spec của Gemini App & 4 Grok Bots

1. **Bản đồ chủ điểm tuần (*Context Sync*):** Sáng Thứ 2, Gemini App xuất 1 đoạn `Weekly Focus Brief` ngắn (5 dòng: đang học bài mấy `ENG101`, chủ đề thuật toán nào `CS101`, phần nào `MATH101/201`) để anh cập nhật cho Bot `TOEIC Drill` & `C++ Algo Coach` ra đề trúng bài đang học.
2. **Dán nhanh thẻ lỗi sai (*Quick-Import Contract*):** Định dạng thẻ gọn (`[SM2-CARD] front :: back` — tránh dấu gạch đứng làm vỡ bảng Markdown) để Tuần 5 gắn tính năng Quick-Import dán 1 chạm từ Bot vào `Thẻ nhớ SM-2`.
3. **Bộ lọc công nghệ (*Radar → Spec*):** Bot `Tech Radar` (`CN 20:00`) chỉ quét đúng 5 từ khóa gắn với stack đã chốt (`Cloudflare Pages/Workers`, `Vite PWA`, `Google Drive API`, `Gemini API`, `Tauri v2`). Tin hữu ích đưa qua Gemini App duyệt vào Spec trước khi Antigravity code.
4. **Khép vòng Retro (*Heatmap → Ticket*):** Cuối tuần xuất 1 dòng chỉ số thật từ ScholarOS (`Báo cáo Tuần Ultra`) dán vào Bot `Weekly Retro` (`CN 21:00`), sau đó gửi kết quả về Gemini App sáng Thứ 2 để vừa chỉnh độ nặng học liệu (kích hoạt chế độ thi Toán nếu cần) vừa chốt đúng `1 Sprint Ticket` cho Thứ 7.

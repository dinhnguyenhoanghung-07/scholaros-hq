# Phản hồi Vòng 1 — Gemini App (`Gemini 4 Neon · Cấp độ tư duy: Cao`)

**Nguồn:** `https://gemini.google.com/app/253a4b5f07906fc8?pli=1`  
**Thời gian thu thập:** `09/12/2026`  
**Model trên Gemini App:** `Gemini 4 Neon · Cấp độ tư duy: Cao`

---

Phương án tối ưu nhất cho ScholarOS HQ là chiến lược **Chạy song song (Dual-Track) + PWA trước, Native sau**: giữ nguyên bản trên Google AI Studio để Anh Hưng học hằng ngày không gián đoạn, đưa mã nguồn về Antigravity IDE chuẩn hóa thành kiến trúc tách biệt Frontend/Backend, cài như ứng dụng thực thụ qua PWA ở Tuần 2–3, và chỉ xét đóng gói Capacitor/Tauri sau Tuần 4 nếu PWA thực sự gặp trần kỹ thuật.

## 1. Kiến trúc & Lộ trình 4 tuần: Từ AI Studio về Antigravity IDE

### Tại sao chọn PWA trước thay vì Capacitor / Electron / Tauri ngay?
- **Không đánh đổi thời gian học lấy lỗi build:** Đóng gói Capacitor (Android SDK, Gradle, ký APK) hay Electron/Tauri ngay lúc này rất dễ đốt 1–2 tuần vào cấu hình môi trường thay vì học TOEIC và C++. PWA chỉ cần thêm manifest và Service Worker là cài thẳng ra màn hình chính điện thoại lẫn thanh tác vụ Windows trong 1 buổi.
- **Một nguồn chân lý cho cả PC và điện thoại:** Capacitor không thể chạy trình biên dịch `g++ -O2` cục bộ trên điện thoại; Electron/Tauri chạy được `g++` cục bộ trên máy tính nhưng lại tạo ra 2 luồng dữ liệu rời rạc giữa PC và điện thoại. Mô hình PWA (Frontend) + Backend API duy nhất giúp cả hai thiết bị dùng chung một hệ thống chấm code, một bộ proxy AI và một nguồn dữ liệu.
- **An toàn cho việc học:** Bản AI Studio tiếp tục chạy ổn định suốt Tuần 1–2; chỉ cắt chuyển (cutover) khi hệ thống mới đã vượt qua kiểm thử thực tế với dữ liệu thật của Anh Hưng.

### Lộ trình từng tuần
- **Tuần 1 — Đóng băng bản học & Đưa code về Antigravity:**
  - Học tập: Vẫn học 100% trên bản live tại Google AI Studio.
  - Codebase: Export mã nguồn về Antigravity IDE, khởi tạo Git (nhánh `main` ổn định, `dev` phát triển).
  - Tách lớp: Tách rõ thư mục `client/` (React + TypeScript + Vite) và `server/` (Node + judge `g++ -O2` + Gemini API Proxy). Đưa toàn bộ API key vào `.env` của `server/`.
  - Chuẩn dữ liệu: Gắn thêm trường `schemaVersion` và `updatedAt` vào định dạng `.scholaros.json` để chống hỏng dữ liệu khi nâng cấp.
- **Tuần 2 — Deploy kiến trúc tách rời & Đóng gói PWA:**
  - Backend: Đóng gói `server/` vào 1 Dockerfile gọn nhẹ (cài sẵn `g++`, chạy sandbox giới hạn thời gian và RAM cho mỗi lần chấm code) rồi deploy lên dịch vụ container như Render, Railway, Fly.io hoặc Cloud Run.
  - Frontend PWA: Tích hợp `vite-plugin-pwa` (cache giao diện, chế độ standalone, icon riêng) và deploy lên tên miền HTTPS cố định (Netlify, Vercel hoặc Cloudflare Pages).
  - Kiểm thử chéo: Xuất `.scholaros.json` từ AI Studio nhập thử vào URL mới; kiểm tra đủ bộ tính năng cốt lõi (Cây Sồi, Focus, SM-2, chấm `g++ -O2`, Hỏi Em, Luyện nói).
- **Tuần 3 — Đồng bộ dữ liệu đa thiết bị & Cắt chuyển:**
  - Tầng Sync Local-First: Nối tầng đồng bộ ngầm cho `IndexedDB` lên Cloud (Supabase hoặc Google Drive AppData) để điện thoại và laptop tự khớp tiến độ.
  - Tách media nặng: Ảnh 8K (Nano Banana), audio hoặc PDF đề cương được lưu trên Object Storage/Drive thay vì nhồi vào `IndexedDB` hay file JSON.
  - Cutover: Xuất `.scholaros.json` lần cuối từ AI Studio, nạp vào PWA mới, cài PWA ra màn hình chính điện thoại và laptop. Chấm dứt việc học trên bản AI Studio.
- **Tuần 4 — Nạp đề cương Toán & Đánh giá nhu cầu Native:**
  - Mở rộng học liệu: Nhập PDF đề cương `MATH101` (Toán Cao cấp) và `MATH201` (Toán Rời rạc) vào module `Môn học` và `Sổ tay`.
  - Gia cố độ bền: Bật cơ chế sao lưu tự động cuối ngày và bộ kiểm thử nhanh (smoke test) cho judge `g++` và lịch ôn SM-2.
  - Cổng quyết định Native: Sau 7 ngày dùng PWA hằng ngày, nếu không vướng lỗi nền (audio/notification trên mobile hoặc nhu cầu chấm C++ hoàn toàn offline), giữ nguyên PWA. Chỉ mở nhánh Tauri (PC) hoặc Capacitor (Mobile) nếu có rào cản cụ thể.

### Giải pháp cho 3 nút thắt kỹ thuật cốt lõi
1. **Đồng bộ dữ liệu khi đổi Origin (AI Studio → Local/PWA):** `IndexedDB` và `localStorage` bị khóa theo tên miền, nên khi đổi URL dữ liệu sẽ trống. Xử lý theo 2 bước:
   - *Di cư ngay (Tuần 1–2):* Dùng file `.scholaros.json` có kiểm tra phiên bản (`schemaVersion`) để chuyển toàn bộ dữ liệu cũ sang tên miền mới.
   - *Đồng bộ bền vững (Tuần 3):* Giữ nguyên Local-First (mọi thao tác ghi vào `IndexedDB` trước để phản hồi 0ms và học được khi mất mạng). Khi có mạng, một sync worker đồng bộ ngầm bảng tiến độ (SM-2, streak Heatmap, bài nộp C++, ghi chú) lên Supabase (1 tài khoản duy nhất khóa bằng Row-Level Security) hoặc Google Drive API. Mọi bản ghi gộp theo mốc `updatedAt` mới nhất.
2. **Giữ nguyên Backend chấm `g++ -O2` an toàn:** Mỗi bài nộp C++ chạy trong tiến trình con có giới hạn cứng: thời gian chạy tối đa 2 giây (timeout), giới hạn bộ nhớ (`ulimit`), khóa quyền mạng và tự xóa file thực thi tạm ngay sau khi trả kết quả.
3. **Gọi Gemini API an toàn:** Tuyệt đối không đặt API key trong mã React/PWA khi đưa lên URL công khai. Mọi yêu cầu tới hệ Gemini 4 đi qua Backend Proxy kèm mã xác thực cá nhân (`Bearer Token` hoặc JWT) và đặt ngưỡng giới hạn lượt gọi (`rate limit`).

---

## 2. Khung Lịch học & Build 1 tuần mẫu (Quy tắc 80/20)

> **Nguyên tắc cốt lõi:** Ngày thường đóng băng tính năng (*Feature Freeze*) — chỉ học và ghi nhanh lỗi/ý tưởng vào danh sách chờ; chỉ mở Antigravity IDE vào đúng 1 phiên *Build Sprint* chiều Thứ 7.

| Khung giờ / Ngày | Trọng tâm Trụ cột | Nội dung thực chiến | Tính năng ScholarOS sử dụng |
| :--- | :--- | :--- | :--- |
| **Đầu ngày (T2–CN)** (20–30p) | Học (Khởi động) | Giữ chuỗi học, quét sạch thẻ đến hạn để không dồn tồn đọng sang tối | `Hôm nay` (Cây Sồi, Focus 15p/2p), `Thẻ nhớ SM-2` |
| **Tối T2, T4, T6 — Ca 1** (75p) | Học — `ENG101` | Lộ trình TOEIC mất gốc (`0 → 450 → 650+`): học bài mới, luyện nghe-đọc và phản xạ nói cơ bản | `Môn học ENG101`, `Focus Studio (25↔5)`, `Quiz`, `Luyện nói & Vấn đáp (Rubric 10)` |
| **Tối T3, T5 — Ca 1** (75p) | Học — `CS101` | Giải 2–3 bài C++ & thuật toán; chỉ hỏi gợi ý tư duy nếu bí quá 20 phút | `CS101 Arena (g++ -O2)`, `Focus Studio (25↔5)`, `Hỏi Em`, `SM-2` |
| **Tối T2, T3, T5 — Ca 2** (50p) | Học — `MATH101/201` | Học Toán Cao cấp & Toán Rời rạc theo đề cương, giải bài tập mẫu và tóm tắt định lý | `Google & Notebook`, `Sổ tay`, `Focus Studio (25↔5)`, `SM-2` |
| **Tối T4, T6 — Ca 2** (45p) | Học — `WEB202` & `SELF01` | Đọc sâu nền tảng web và kỹ năng tự học; ghi chú lỗi app phát sinh trong ngày (tối đa 10p) | `Môn học WEB202/SELF01`, `Sổ tay`, `Nghiên cứu sâu` |
| **Sáng Thứ 7** (90–120p) | Học (Thực chiến) | Thi thử định kỳ: tuần chẵn làm `CS101 Contest (60p/90p)`, tuần lẻ làm mini-test `ENG101` | `CS101 Contest`, `Quiz`, `Kế hoạch (Heatmap 365)` |
| **Chiều Thứ 7** (2.5–3h) | Build — Trụ cột 1 | Phiên Build Sprint duy nhất trong tuần theo đúng mốc Tuần 1 → Tuần 4; hết giờ là commit & đóng IDE | `Antigravity IDE`, cập nhật data cho `Hướng dẫn sử dụng` (28 mục) |
| **Chủ nhật** (Sáng 60p · Chiều 45p) | Ôn tập & Điều phối | Sáng: ôn toàn bộ lỗi sai trong tuần. Chiều: rà soát báo cáo đội 4 bên, chốt lịch tuần mới, tối nghỉ hoàn toàn | `Thẻ nhớ SM-2`, `Quiz`, `Luyện nói`, `Kế hoạch (Heatmap 365)` |

---

## 3. Bảng phân chia công việc cho đội 4 bên

| Thành viên | Vai trò chính | Đầu việc cụ thể | Ranh giới (Không làm) |
| :--- | :--- | :--- | :--- |
| **Gemini App** | Kiến trúc sư tổng thể & Lập lộ trình | Thiết kế kiến trúc hệ thống, cấu trúc `.scholaros.json`/DB, chốt Spec cho từng Sprint Thứ 7; chuyển hóa PDF đề cương `MATH101/201` và lộ trình TOEIC thành học liệu có cấu trúc nạp vào ScholarOS; giữ kỷ luật phạm vi. | Không trực tiếp sửa từng dòng code trong repo; không đảm nhận nhắc việc tự động hằng ngày. |
| **Grok Pro** | Phản biện kỹ thuật (Red Team) & Radar 2026 | Phản biện chéo bản thiết kế của Gemini trước khi chốt; rà soát lỗ hổng bảo mật, chi phí API/hosting và bẫy kỹ thuật; đề xuất công cụ/thư viện/nền tảng deploy cập nhật nhất năm 2026 tốt hơn phương án mặc định. | Không tự ý viết lại lộ trình học hay thay đổi kiến trúc đang chạy khi chưa qua bước chốt giữa Anh Hưng và Gemini. |
| **Grok Bots** | Vận hành tự động & Nhắc nhịp định kỳ | Chạy 3 luồng bot gọn: (1) Bot Khởi động sáng; (2) Bot Tổng kết tuần chiều Chủ nhật; (3) Bot Radar tuần. *(Antigravity ghi chú: giữ đủ bộ 4 Bot như thiết kế `03_grok_bots_brief.md` bằng cách tách C++ & TOEIC rõ ràng cho Grok thiết kế).* | Không ra quyết định kiến trúc, không sinh mã nguồn tính năng mới cho app. |
| **Antigravity IDE/Agent** | Kỹ sư thực thi & Đóng gói sản phẩm | Quản lý Git, tái cấu trúc code từ AI Studio về chuẩn modular (`client/` + `server/` + Docker `g++`), cấu hình PWA, lập trình tầng đồng bộ dữ liệu, viết smoke test và tự động cập nhật file dữ liệu cho `Hướng dẫn sử dụng`. | Chỉ triển khai theo Spec/Ticket đã duyệt cho Build Sprint; không tự thêm tính năng ngoài kế hoạch trong ngày thường. |

---

## 4. Ba Giả định & Rủi ro cần Grok Pro phản biện chéo

1. **Rủi ro hiệu năng & chi phí của Backend chấm `g++ -O2` trên Cloud Container:**
   - Gói container giá rẻ/miễn phí năm 2026 dễ bị cold start `15–50 giây` hoặc giới hạn RAM `256–512MB`; biên dịch `-O2` + `<bits/stdc++.h>` dễ OOM/lag đúng lúc thi Contest `60p/90p`.
   - Cần Grok kiểm tra: dùng Judge0/Piston managed, hay chạy mô hình hybrid (g++ cục bộ trên laptop + cloud fallback trên điện thoại)?
2. **Rủi ro "Over-engineering" ở Tuần 3 khi tự viết tầng Đồng bộ Local-First:**
   - Sync 2 chiều `IndexedDB` cho SM-2 & Heatmap dễ sinh xung đột dữ liệu, kéo dài Tuần 3 sang Tuần 5–6.
   - Cần Grok kiểm tra: với đúng 1 người dùng cá nhân, công cụ 2026 nào gọn nhất (Turso/ElectricSQL/PowerSync/Supabase đơn giản hóa hay nút *"Đồng bộ đám mây"* snapshot cuối phiên)?
3. **Rủi ro quá tải nhận thức khi gánh 5 nhóm môn + 1 dự án Tech cùng lúc:**
   - TOEIC mất gốc `0 → 450` đòi hỏi tiếp xúc dày mỗi ngày (`60–90 phút`), học 3 buổi tối/tuần có thể chậm bật điểm khi gộp cùng `C++` + `MATH101/201` + `WEB202` + `SELF01` + Build cuối tuần.
   - Cần Grok kiểm tra: có nên đóng băng tạm `WEB202` & `SELF01` trong `4 tuần` để dồn toàn lực cho bộ ba **`TOEIC (mỗi ngày) + C++ + Toán`**, và giãn lộ trình app từ `4 tuần` thành `6 tuần` không?

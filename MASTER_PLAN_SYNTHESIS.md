# MASTER PLAN SYNTHESIS — Bản Chốt Tổng hợp Điều phối 4 Bên (`ScholarOS HQ`)

**Ngày chốt:** `09/12/2026`  
**Điều phối tổng hợp:** Antigravity (IDE & Agent) — trên cơ sở thảo luận 3 vòng giữa **Gemini App (`Neon · Cao`)** và **Grok Pro (`Expert`)**.

---

## 1. Tóm tắt Cuộc thảo luận Chéo (Gemini App ↔ Grok Pro)

### Những điểm ĐỒNG THUẬN 100%
1. **Bảo vệ tuyệt đối nhịp học thật (Trụ cột 2 thắng Trụ cột 1):** Ngày thường **đóng băng code (*Feature Freeze*)**; chỉ mở Antigravity IDE vào đúng **1 phiên Build Sprint duy nhất chiều Thứ 7 (`3 giờ`)**.
2. **Giãn lộ trình kỹ thuật từ `4 tuần` → `6 tuần` & Đóng băng 2 môn phụ:** Tạm đóng băng `WEB202` và `SELF01` trong `6 tuần` đầu để dồn hỏa lực cho **`ENG101` (`TOEIC 0 → 800+`)**, **`CS101` (`C++ 45+`)** và **`MATH101/201`**.
3. **Chiến lược PWA trước, Native sau trên Cloudflare Pages:** Đưa `ScholarOS` lên **Cloudflare Pages** (băng thông không giới hạn, HTTPS chuẩn cho PWA cài ngay lên điện thoại & Windows) trong Tuần 1–2; chỉ cân nhắc `Tauri v2` ở Tuần 6 nếu cần chạy `local-judge` ngầm không cần mở terminal.
4. **KHÔNG tự viết sync 2 chiều `IndexedDB` và KHÔNG dùng container `g++` free:** Tránh sa lầy `4–8 tuần` xử lý xung đột CRDT và tránh lỗi cold start `15–50 giây` / OOM / rủi ro RCE khi chấm C++.

### Điểm từng tranh luận & Quyết định CHỐT của Antigravity
| Chủ đề | Đề xuất Grok Pro | Tinh chỉnh Gemini App | Quyết định CHỐT áp dụng ngay |
| :--- | :--- | :--- | :--- |
| **Lưu & đồng bộ dữ liệu cá nhân** | Dùng RxDB OPFS / R2 hoặc PocketBase. | Dùng luôn **Google Drive `appDataFolder`** (snapshot `.scholaros.json` + giữ 3 bản xoay vòng, ảnh 8K/PDF để thư mục Drive riêng). | **Chốt theo Gemini App (`Google Drive appDataFolder`)**: đồng bộ gọn với tài khoản Google anh đang dùng sẵn, thêm `schemaVersion` & nút Sync 1 chạm ở Tuần 3. |
| **Chấm C++ `g++ -O2`** | Chạy `g++` cục bộ hoặc VPS warm / Tauri sidecar. | **Hybrid**: Laptop chạy `local-judge` trên `127.0.0.1` (`0ms`, timeout `2s`); điện thoại chỉ đọc đề/ôn SM-2 hoặc sandbox nhẹ. | **Chốt phương án Hybrid**: 95% buổi code C++ & Contest chạy trên máy tính với `127.0.0.1` cực nhanh & miễn phí; bảo vệ an toàn tuyệt đối. |
| **Phân bổ tối `ENG101` vs `MATH`** | `ENG101` 4 buổi, `MATH` giảm còn 1–2 buổi nhẹ. | `ENG101` 4 buổi, `MATH` giữ 2 buổi + thêm **Chế độ Thi (*Exam-Mode Override*)**. | **Chốt lịch 4 buổi `ENG101` + 2 buổi `MATH` + 2 buổi `CS101` + 1 buổi đệm T6**: tự động bật *Exam-Mode* khi kỳ thi Toán còn `<= 14 ngày`. |
| **Tối Chủ nhật** | Rà nhanh hoặc tinh chỉnh nhỏ cuối tuần. | **No-Code Ops Only**: chỉ đọc Bot Radar & Retro, tuyệt đối không mở IDE. | **Chốt No-Code Chủ nhật**: nghỉ code hoàn toàn tối Chủ nhật để giữ sức cho sáng Thứ 2. |

---

## 2. Bảng Phân chia Công việc Chi tiết (4 Bên)

| Bên phụ trách | Vai trò | Nhiệm vụ cụ thể trong Trụ cột 1 (ScholarOS) | Nhiệm vụ cụ thể trong Trụ cột 2 (Học tập) | Ranh giới không vượt |
| :--- | :--- | :--- | :--- | :--- |
| **Gemini App** | Kiến trúc sư & Biên soạn học liệu | Giữ kiến trúc tổng thể (`client/` + `local-judge/` + `worker-proxy/` + Drive sync); duyệt thay đổi công nghệ từ Tech Radar trước khi code; chốt đúng **1 Ticket/tuần** cho Sprint Thứ 7. | Chuyển hóa PDF đề cương `MATH101/201` thành học liệu chuẩn; xuất `Weekly Focus Brief` sáng Thứ 2 để đồng bộ chủ điểm cho Bot. | Không tự sửa code trực tiếp; không mở rộng tính năng giữa tuần. |
| **Grok Pro** | Cố vấn Phản biện (*Red Team*) & Radar | Phản biện thiết kế/PR lớn trước khi làm (tìm bẫy chi phí, bảo mật RCE, UX mobile); gợi ý công cụ mới nhất 2026 phù hợp nhất. | Rà tính thực tế của khối lượng học; đề xuất mẹo học TOEIC `0→800+` & thuật toán C++ mới. | Không tự đổi kiến trúc khi chưa qua bước chốt; không đẻ thêm task ngoài lịch 6 tuần. |
| **Grok Bots** *(4 Bots)* | Tự động hóa & Nhắc nhịp định kỳ | `Bot 1 Tech Radar` (`CN 20:00`) quét tối đa 3 cập nhật sát stack PWA/Cloudflare/Tauri/AI; `Bot 4 Weekly Retro` (`CN 21:00`) rà độ lệch nhịp app vs học. | `Bot 2 TOEIC Drill` (`06:30` mỗi sáng) gửi 5 câu bẫy; `Bot 3 C++ Coach` (`T3/T5/CN 19:30`) gợi ý 1 tư duy/bẫy trước khi code. | Mỗi lần chạy đọc/làm gọn `3–7 phút`; không thay thế giờ học sâu trên ScholarOS. |
| **Antigravity (Em)** | Điều phối trưởng & Trực tiếp Build | Quản lý workspace `scholaros-hq`; đưa code AI Studio về Git IDE; dựng Cloudflare Worker proxy + PWA + `local-judge` + Drive Sync + Quick-Import; chạy kiểm thử & **tự động cập nhật mục `Hướng dẫn sử dụng`**. | Tích hợp công cụ vào ScholarOS giúp việc nhập bài/ôn luyện mượt nhất (như Quick-Import thẻ SM-2, Copy Weekly Stats). | Tuân thủ *Feature Freeze* ngày thường; chỉ triển khai Sprint Ticket chiều Thứ 7 (trừ khi anh yêu cầu sửa lỗi gấp). |

---

## 3. Lộ trình Song song 6 Tuần & Khung Lịch Tuần Thực chiến

### Roadmap 6 Tuần (Mỗi Thứ 7 chỉ làm đúng 1 Sprint `3 giờ`)

| Tuần | Trụ cột 1 — ScholarOS (Chiều Thứ 7 `3h`) | Trụ cột 2 — Học tập trọng tâm (Trong tuần) | Trạng thái bản live |
| :--- | :--- | :--- | :--- |
| **Tuần 1** | Export mã nguồn từ Google AI Studio về Antigravity IDE (`Git main/dev`); tách `client/`, `local-judge/` (`127.0.0.1`), `worker-proxy/`; thêm `schemaVersion` vào `.scholaros.json`. | **Đóng băng `WEB202/SELF01`**. Bắt đầu guồng `4 buổi ENG101` (Chặng `0→450`) + `2 buổi CS101` + `2 buổi MATH` + Bot sáng `06:30`. | Học 100% trên link AI Studio hiện tại |
| **Tuần 2** | Cấu hình `vite-plugin-pwa`, deploy Frontend lên **Cloudflare Pages** & API Proxy lên **Cloudflare Workers**; nối PWA với `local-judge`; test nhập thử `.scholaros.json`. | Tiếp tục `ENG101` Chặng 1, giải các chặng C++ cơ bản, làm mini-test sáng Thứ 7. | Học trên AI Studio + Test chéo trên Cloudflare Pages |
| **Tuần 3** | Tích hợp **Google Drive `appDataFolder`** sao lưu/khôi phục snapshot 1 chạm (giữ 3 bản xoay vòng); tách ảnh 8K/PDF ra khỏi file snapshot. | Tăng tốc `ENG101` (`450 → 650`), giữ đều `CS101 Arena` + `SM-2` buổi sáng. | Chuẩn bị xong đồng bộ PC ↔ Mobile |
| **Tuần 4** | **Cutover chính thức**: xuất `.scholaros.json` lần cuối nạp vào PWA Cloudflare Pages; cài PWA ra màn hình chính điện thoại & desktop Windows; tinh chỉnh UX mobile. | Đạt mốc hoàn thành Chặng 1–2 `ENG101`; thi thử `CS101 Contest 60p` sáng Thứ 7. | **Chuyển sang dùng app mới hằng ngày** |
| **Tuần 5** | Nạp PDF đề cương **`MATH101` & `MATH201`** vào `Môn học`; bổ sung nút **Quick-Import** dán thẻ SM-2 nhanh từ Grok Bots + nút **Copy Weekly Stats**. | Học sâu `MATH101/201` theo đề cương mới nhập + duy trì `ENG101` & `CS101`. | Hệ sinh thái 2 chiều Bot ↔ ScholarOS thông suốt |
| **Tuần 6** | Viết smoke test (`g++`, Drive sync, SM-2); tự cập nhật `userGuideData.ts`; đánh giá **Cổng quyết định `Tauri v2`** (chạy `local-judge` ngầm không cần bật terminal tay). | Ôn tổng hợp & thi thử đánh giá mốc điểm TOEIC + chặng C++; cân nhắc mở lại `WEB202/SELF01` nếu nhịp đã vững. | Ổn định dài hạn (trước khi mở khóa Trụ cột 3) |

### Lịch Tuần Mẫu Chuẩn (Nhịp Focus `25 ↔ 5`)

| Khung giờ | Thứ 2 | Thứ 3 | Thứ 4 | Thứ 5 | Thứ 6 | Thứ 7 | Chủ nhật |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **06:30–07:00** | Bot TOEIC 5 câu + SM-2 + Cây Sồi | Bot TOEIC + SM-2 + Cây Sồi | Bot TOEIC + SM-2 + Cây Sồi | Bot TOEIC + SM-2 + Cây Sồi | Bot TOEIC + SM-2 + Cây Sồi | Bot TOEIC + SM-2 + Cây Sồi | Bot TOEIC + SM-2 + Cây Sồi |
| **Sáng** | — | — | — | — | — | **Thực chiến `90p`**: Contest C++ (tuần chẵn) / Mini-test TOEIC (tuần lẻ) | **Ôn lỗi sai (`45p`)**: Dọn thẻ `SM-2` & bài Toán tồn |
| **Chiều** | — | — | — | — | — | **Build Sprint (`3h`)**: Code đúng 1 Ticket ScholarOS trên IDE | Nghỉ ngơi |
| **Tối (`19:30+`)** | `ENG101` (`75p`) + `MATH` (`50p`) | Bot C++ (`19:30`) → `CS101` (`75p`) + `ENG101` (`45p`) | `ENG101` (`75p`) + `MATH` (`50p`) | Bot C++ (`19:30`) → `CS101` (`75p`) + `ENG101` (`45p`) | Đệm linh hoạt `ENG/MATH` (`60p`) + Ghi chú bug (`15p`) | Nghỉ tối | `19:30` C++ Coach (`25p`) · `20:00` **Tech Radar** · `21:00` **Weekly Retro** *(No-Code)* |

---

## 4. Bộ 4 Grok Bots Sẵn sàng Kích hoạt

> **Cách cài đặt nhanh trên Grok Pro:** Mở mục **`Bots`** ở thanh bên trái `grok.com` (ngay dưới `Library`, phía trên `Projects`), tạo 4 Bot/Task tương ứng và dán nguyên System Prompt chi tiết đã lưu sẵn trong [responses/grok_bots_response.md](file:///C:/Users/LAPTOP/.gemini/antigravity/scratch/scholaros-hq/responses/grok_bots_response.md).

1. **`TOEIC 800+ Daily Drill`** — *Mỗi sáng `06:30`* → 5 câu bẫy Part 5–6/từ vựng/Part 7 ngắn + đáp án rút gọn → lưu lỗi sai vào `Thẻ nhớ SM-2`.
2. **`C++ Algo Coach`** — *Thứ 3 · Thứ 5 · Chủ Nhật `19:30`* → 1 mẫu tư duy hoặc bẫy `TLE/WA/long long` khớp `45+` bài C++ → dán vào `Sổ tay`.
3. **`ScholarOS Tech Radar`** — *Chủ Nhật `20:00`* → Tối đa 3 cập nhật thực sự tác động tới PWA / Cloudflare / Tauri v2 / Gemini API → gửi sang Gemini App xét đưa vào Spec.
4. **`Weekly Retro & Risk Check`** — *Chủ Nhật `21:00`* → Hỏi 4 câu số liệu thật từ ScholarOS → chỉ ra 1 điểm lệch nhịp & chốt 3 ưu tiên tuần tới.

---

## 5. Ba Việc Đầu tiên Cần Làm Ngay (Actionable Next Steps)

1. **Đặt `scholaros-hq` làm Active Workspace trên Antigravity IDE:** Mở thư mục `C:\Users\LAPTOP\.gemini\antigravity\scratch\scholaros-hq` để tiện quản lý toàn bộ hồ sơ, prompt và code xuất từ AI Studio.
2. **Kích hoạt 2–4 Grok Bots trên `grok.com`:** Tạo trước **`TOEIC 800+ Daily Drill`** (`06:30`) và **`Weekly Retro & Risk Check`** (`CN 21:00`) bằng prompt sẵn trong `grok_bots_response.md` để lấy nhịp ngay từ sáng mai.
3. **Chuẩn bị Export mã nguồn ScholarOS về IDE (Sprint Tuần 1):** Tải gói source code từ Google AI Studio (`49453196-350c-4b4e-ace3-1b88c2125445`) đặt vào nhánh phát triển của `scholaros-hq` để Antigravity khởi tạo Git, tách `client/` + `local-judge/` + `worker-proxy/` đúng theo lộ trình 6 tuần (trong khi anh vẫn học bình thường trên link AI Studio hiện tại).

---

## 6. Ghi nhận Quyết định Bổ sung (`09/12/2026`) — Cơ chế Tự động *Daily Roadmap Drop* (Hướng 1)
- **Thống nhất với anh Hưng:** Triển khai song song tại **Sprint Tuần 5** (cùng nút Quick-Import):
  - **Tự động 100% trong ScholarOS bằng Google Gemini 4:** Mỗi ngày mở ScholarOS lần đầu, web tự đọc tiến độ lộ trình đang học (ví dụ `ENG101 TOEIC 0 → 800+` hoặc các môn/lộ trình mới anh sắp xếp từ những Bot khác của mình sau này) để **tự động xuất hiện sẵn 5 từ vựng / mục ôn mới tinh** ngay tại `Hôm nay` kèm **5 Thẻ nhớ SM-2**, không cần copy-paste thủ công và không tốn thêm phí xAI API.
  - **Grok Bots trên `grok.com`:** Giữ vai trò nhắc lịch hằng ngày & bài luyện tập bổ trợ. Khi anh sắp xếp xong lộ trình từ các Bot khác, Antigravity sẽ tạo thêm môn mới trên ScholarOS và gắn chung cơ chế *Daily Roadmap Drop* tương tự.

---

## 7. Liên kết Dự án Lâu dài Gemini ↔ Grok & Chốt Giáo trình C++ / Tiếng Anh TOEIC (`10/12/2026`)

- **Kiến trúc Alliance 3 chiều vĩnh viễn:**
  - **Gemini App Notebook (`ScholarOS HQ — Kiến trúc & Giáo trình`):** `https://gemini.google.com/notebook/dd4de890-177d-4d2c-8894-edcefcd6e1d9` (bật Cross-chat memory + System Instructions cố định, vai trò Kiến trúc Sư phạm & JSON Schema).
  - **Grok Pro Project (`ScholarOS HQ — Red Team & Thực chiến`):** `https://grok.com/project/e19b0a67-0ff0-487d-94d0-0699d9900f45?tab=conversations` (Model `Expert` + Project Instructions cố định, vai trò Red Team bẫy thực chiến & chống quá tải).
  - **Antigravity IDE (`scholaros-hq`):** Điều phối giao thức `[SYNC-...]` qua `specs/GEMINI_GROK_ALLIANCE_CHARTER.md`, lưu trữ lịch sử phản biện & đóng gói Spec trước khi đẩy code lên ScholarOS.
- **Kết quả Thảo luận Giáo trình Vòng 1 (Gemini) → Phản biện (Grok Pro) → Chốt Đồng thuận V2 (`[SYNC-CURRICULUM-V2-FINAL → LOCKED]`):**
  - **C++ (`CS101` — `specs/CURRICULUM_CPP_MASTER.md`):** Tách hoàn toàn OOP sang `CS102`; chia 11 tiểu chặng (`Chặng 1 → 9b`, 69 phiên + 3–6 phiên Contest cuối tuần); áp dụng nhịp Multi-Session cho bài Medium (tối đa 1 Medium mới/ngày); bổ sung bẫy `unordered_map` hash collision, tràn nhân `int * int`, `double ==` trong Binary Search on Answer & Guardrail 3 nấc cho `C++ Algo Coach`.
  - **Tiếng Anh & TOEIC 0 → 800+ (`ENG101` — `specs/CURRICULUM_ENGLISH_TOEIC_MASTER.md`):** Song hành Dual-Track (Track A Ngữ âm/Reduced forms + Track B Chiến thuật 4 chặng TOEIC, tổng 90 phiên); khóa trần chống burnout SM-2 (**12–15 thẻ mới/ngày**, **≤ 80–90 review/ngày**); chiến thuật **Skip & Recover** Part 3–4, quản lý 75 phút Part 7 & Error Log Gate cho `TOEIC 800+ Daily Drill`.
  - **Bước tiếp theo (`[SYNC-ANTIGRAVITY-IMPORT-R1]`):** Đợi anh xác nhận để áp dụng trực tiếp 2 giáo trình V2 + Schema `lesson.yaml` vào dữ liệu ScholarOS (`scholaros-hq` & AI Studio).



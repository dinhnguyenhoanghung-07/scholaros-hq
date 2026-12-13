# Phản hồi Bước 1 — ChatGPT Plus Red-Team (`ScholarOS Red-Team — ChatGPT Plus`)

- **Project URL:** `https://chatgpt.com/g/g-p-6b1e3429f7348191b6651709ee70e729-scholaros-red-team-chatgpt-plus/project`
- **Chat URL:** `https://chatgpt.com/g/g-p-6b1e3429f7348191b6651709ee70e729-scholaros-red-team-chatgpt-plus/c/6b1e3474-1358-83ec-914f-4b0b46cff6aa`

## 1. Đánh giá Phân công, Cập nhật Công cụ & 12 Lớp Bảo vệ
- **Cập nhật tính năng OpenAI (13/12/2026):**
  - ChatGPT Canvas cũ đã được thay thế bằng **`Writing Blocks`**, **`Code Blocks`** và **`Work`**.
  - Gói Plus chia sẻ hạn mức giữa `Work` / `Codex`, còn **`Instant Chat` không tiêu hao quỹ dùng chung đó** → ưu tiên `Instant Chat` cho việc đơn giản, chỉ dùng `Work`/`Codex` khi thật sự cần thực thi nặng.
- **Gia cố 8 lớp bảo vệ & Bổ sung thêm 4 lớp (thành 12 lớp):**
  - Gia cố #1–#3 & #7: Gắn Git commit SHA vào mỗi bản Publish; **test cả khôi phục (import restore)** chứ không chỉ xuất `.scholaros.json`; bổ sung **Safari iOS + bàn phím ảo + touch thật**; phân biệt **lỗi quan sát trực tiếp vs suy luận** (nếu trình duyệt không test được WebGL/touch thì đánh dấu `BLOCKED` / `NOT TESTED`).
  - Bổ sung 4 lớp mới:
    - **#9 Rollback Gate:** Luôn có commit SHA ổn định để quay lui ngay nếu bản Publish gặp lỗi nghiêm trọng.
    - **#10 Security & Cost Gate:** Không lộ API key ở frontend/log, chống gửi request trùng (double-click), kiểm soát chi phí Gemini API.
    - **#11 Regression Gate:** Mỗi lỗi đã sửa có test hồi quy tương ứng nếu khả thi.
    - **#12 Evidence Gate:** Không tuyên bố `PASS` nếu chưa có bằng chứng kiểm thử thật.

## 2. Phản biện Kỹ thuật 4 Hạng mục Sprint
1. **Smart Scroll Hỏi Em (`useSmartChatScroll`):**
   - Xây dựng 1 hook dùng chung cho cả `TutorWorkspace` và `GlobalTutorDrawer`.
   - Xử lý đủ: kéo lên khi đang stream, cuộn bằng phím (`Page Up`, `Home`, `End`, mũi tên) + scrollbar, Markdown/code block sinh dở, KaTeX/ảnh nở khung (`ResizeObserver`), cô lập `conversationId`/`requestId` khi chuyển hội thoại lúc đang stream, lưu trạng thái cuộn theo cuộc hội thoại, cleanup Strict Mode, lỗi mạng giữ nội dung đã nhận + nút Thử lại.
2. **Làm lại giao diện Hỏi Em gọn thoáng:**
   - Desktop Drawer `480–520px` (nút mở rộng `>= 600px` / toàn trang); Mobile Bottom Sheet dùng `dvh` + `visualViewport` + vùng chạm `>= 44×44px` + tách kéo sheet với cuộn nội dung.
   - Hiện `active pill` + nút `×` tắt nhanh nếu đang bật Nano Banana 3 / Omni / Lyria; không tự kế thừa công cụ tốn phí khi chuyển sang chat mới; tách trạng thái request đang chạy khi người dùng vừa đổi cấu hình; tắt các hiệu ứng trang trí nặng không cần thiết.
3. **Khoanh vùng gửi ảnh (`regionCapture.ts`):**
   - Phân biệt rạch ròi 3 hệ tọa độ: **Viewport (CSS px)** | **Capture (Vùng ảnh nguồn)** | **Bitmap (Pixel ảnh thực)**. Tính tỷ lệ theo kích thước ảnh bitmap thực tế chứ không mặc định nhân `devicePixelRatio`.
   - Xử lý: nested scroll nhiều cấp, browser zoom `80–150%`, kéo ngược từ phải-dưới lên trái-trên, resize/cuộn lúc khoanh, CORS tainted canvas, WebGL đọc đúng frame trước khi xuất ảnh (tránh bật mù `preserveDrawingBuffer: true` gây tụt FPS), nén ảnh mục tiêu `<= 2 MB`, xử lý lỗi IndexedDB quota & giải phóng Blob URL; **chỉ gửi AI sau khi người dùng xác nhận trên bản xem trước (cho phép Khoanh lại / Hủy)**.
4. **Không gian 3D & QA còn sót + Quy hoạch `z-index`:**
   - Đảm bảo bật/tắt Toàn màn hình **KHÔNG unmount/tạo lại Canvas 3D** (tránh mất góc nhìn `yaw/pitch/zoom`, `target`, scene & WebGL context; trả focus về nút mở khi thoát `Esc`).
   - Tập trung quy hoạch `z-index`: `Toast (140) > Confirm Dialog (130) > Region Capture Overlay (120) > GlobalTutorDrawer (100) > Toàn màn hình 3D (90) > Focus Dock (50) > App (0)`.
   - Mở Hỏi Em trên nền 3D không được làm xoay nhầm camera bên dưới.

## 3. Dàn ý Triển khai Thống nhất (`P0 → P1 → P2`) & Tiêu chí Định lượng
- **P0 (Chặn phát hành, 6 mục):** Backup/Restore trên origin Publish, validate schema/chống trùng, bảo mật API key, Commit SHA & Rollback ID, cô lập stream theo conversationId/requestId, chống double-click / chỉ gửi ảnh sau khi xác nhận xem trước.
- **P1 (Chức năng & Trải nghiệm chính, 12 mục):** Hook Smart Scroll dùng chung, Region Capture chuẩn đa tọa độ/WebGL + xem trước/Khoanh lại, Drawer + Mobile `dvh`/`44px`, hiển thị & tắt nhanh công cụ đang bật, Fullscreen 3D không reset camera + chuẩn `z-index`, Focus Dock `1280×800` không che nút đáy.
- **P2 (Hoàn thiện, 5 mục):** Header Hỏi Em 1 hàng, sửa toàn bộ `"Vào Môn học"` -> `"Vào Giáo trình"`, đệm trái `25:00` ở `Đêm Sao`, kiểm tra React Profiler & cập nhật `SPRINT_CHANGELOG.md` + `BACKLOG.md`.

## 4. Cam kết Vai trò ChatGPT Plus & Chuẩn Bàn giao
- Giữ 6 vai trò trong Project: Phản biện Red-Team, QA Web Độc Lập (đánh dấu `BLOCKED`/`NOT TESTED` trung thực nếu thiếu quyền WebGL/DOM), Đẻ đề bẫy TOEIC, Đẻ đề bẫy C++, Sinh test case/regression, Đóng gói thẻ `Mặt trước | Mặt sau | Gợi ý` cho Dot/SM-2 (mỗi thẻ đúng 1 đơn vị kiến thức).
- Quy ước phiếu QA `[P0/P1/P2]` rõ ràng để Antigravity đối chiếu ở Bước 4.

# Dàn ý Triển khai Thống nhất — Sprint Sửa lỗi Hỏi Em, Khoanh vùng chính xác, 3D & Tối giản UI

> **Đồng thuận giữa:** Gemini Pro (`notebook/38394051...`) + ChatGPT Plus Red-Team (`project/g-p-6b1e34...`) + Antigravity (`scholaros-hq`).  
> **Trạng thái:** Chờ Anh duyệt để bắt đầu **Bước 2 (Code + Test + Sync AI Studio + Publish)**.

---

## Phần A: Quy hoạch Thứ tự Lớp Hiển thị (`z-index` chuẩn hóa tập trung)
Định nghĩa thống nhất trên toàn ứng dụng để không bao giờ đè/kẹt giữa 3D Toàn màn hình, Hỏi Em, Khoanh vùng và Toast:
- `z-[140]`: Thông báo **Toast** *(dùng `pointer-events-none` khung ngoài để không cản thao tác khoanh vùng)*
- `z-[130]`: Hộp thoại xác nhận / Lightbox ảnh / Modal công cụ (`VideoStudio`, `MusicStudio`, `ImageStudio`)
- `z-[120]`: **`RegionCaptureOverlay`** (lớp phủ Khoanh vùng toàn màn hình)
- `z-[100]`: **`GlobalTutorDrawer`** (bảng nổi Hỏi Em bên phải)
- `z-[90]`: **Toàn màn hình `Không gian 3D`** *(dùng một host ổn định không làm unmount `<canvas>`, bỏ `transform` tồn đọng trên `.tab-view-enter` bằng `animation-fill-mode: backwards` để `fixed inset-0` thoát khỏi stacking context của `<main>` mà vẫn giữ nguyên `yaw/pitch/zoom`, `sliderVal` và WebGL context!)*
- `z-30`: `GlobalStudyDock` / Sidebar / Header

---

## Phần B: Danh sách Đầu việc Thống nhất (`P0 → P1 → P2`)

### Nhóm P0 — Bảo toàn dữ liệu, Độ chính xác & Ổn định Lõi (Bắt buộc 100%)
1. **Kiểm soát Vòng đời & Chống mất/nhầm dữ liệu trước Publish:**
   - Rà soát không có API key bí mật trong client bundle/log; chống double-click gửi trùng request trong `TutorWorkspace` & `GlobalTutorDrawer`; cô lập stream theo `conversationId` + `requestId` (đổi luồng chat giữa chừng hoặc gặp lỗi mạng không làm mất chữ đã stream hay văng sang luồng khác).
   - Trước khi bấm **Publish** ở Bước 2, kiểm chứng xuất tệp `.scholaros.json` -> import test chống trùng trên origin mới.
2. **Sửa triệt để lỗi "Hỏi Em" giật & tự kéo xuống khi lướt lên (`useSmartChatScroll.ts` dùng chung):**
   - Tạo hook dùng chung **`useSmartChatScroll`** cho cả `TutorWorkspace.tsx` và `GlobalTutorDrawer.tsx`.
   - Chỉ tự bám đáy khi trạng thái đang ở đáy (`distanceToBottom <= 80px`); **ngừng bám đáy ngay lập tức** khi phát hiện ý định cuộn lên (`wheel` âm, `touchmove`, kéo scrollbar hoặc phím `PageUp`/`Home`/`ArrowUp`) — tách biệt hoàn toàn với `scrollTop` do code gán.
   - Gắn `ResizeObserver` vào khung danh sách tin nhắn để công thức KaTeX hoặc ảnh Nano Banana 3 vừa tải không làm hụt đáy khi đang ghim; khi bấm **Gửi** tin mới hoặc bấm nút nổi **`↓ Xuống mới nhất`** (đặt phía trên ô nhập liệu trên Mobile để không bị bàn phím che) thì tự động bám đáy lại mượt mà.
   - Gom cập nhật streaming qua `requestAnimationFrame` (~40ms) và bọc bong bóng tin nhắn cũ bằng memo hóa ổn định (`React.memo` với props ổn định) để không giật khi lướt đọc lịch sử.
3. **Sửa triệt để lỗi "Khoanh vùng gửi ảnh" bị cắt lệch / sai hình (`regionCapture.ts` & `RegionCaptureOverlay.tsx`):**
   - Phân biệt rõ **3 hệ tọa độ**: `Viewport CSS px` vs `Container DOM rect` vs `Rendered Bitmap px`.
   - Khắc phục nested scroll / zoom trình duyệt (`80%–150%`) / DPR (`1–3`) bằng cách tính tỷ lệ cắt thực tế từ `snapshotCanvas.width / containerScrollWidth` (hoặc đồng bộ đúng vị trí cuộn của từng ancestor cuộn `scrollTop/scrollLeft` vào vùng cắt trong `domToCanvas`, cộng hỗ trợ kéo ngược từ phải-dưới lên trái-trên không âm kích thước).
   - Xử lý riêng Canvas 2D/3D (đọc trực tiếp đúng buffer đang hiển thị trước khi cắt, tuyệt đối không bật bừa `preserveDrawingBuffer: true` gây tụt FPS; nếu bị tainted/cross-origin hoặc đen thì báo rõ thay vì gửi ảnh hỏng).
   - **Bắt buộc giữ bước Xem trước trước khi Gửi:** Sau khi khoanh xong, hiện ảnh thumbnail đã nén gọn (`<= 2 MB`, rõ chữ/KaTeX) ngay thanh đính kèm của Hỏi Em / Không gian 3D kèm nút **`Khoanh lại`** hoặc **`× Gỡ`** — chỉ gọi AI khi Anh bấm Gửi/Dựng hình!

### Nhóm P1 — Giao diện Thoáng sạch (`Hỏi Em`, `Không gian 3D`, `Focus Dock`)
4. **Thiết kế lại giao diện `Hỏi Em` tối giản kiểu ChatGPT/Claude (`GlobalTutorDrawer` & `TutorWorkspace`):**
   - **Đầu khung gọn 1 hàng:** Ghép chọn luồng + Chat mới + chọn Model + Trí nhớ + Mở rộng (`480–520px` mặc định -> mở rộng `600px+` / Toàn trang) gọn gàng; ngữ cảnh trang thu gọn thành 1 chip nhỏ dễ tắt.
   - **Ô nhập thoáng sạch (`+ Công cụ`):** Gom các công cụ phụ ít dùng liên tục (`Vẽ ảnh Nano Banana 3`, `Tạo video Omni 1.2`, `Tạo nhạc Lyria`, `Chèn Code`, `Đính kèm tệp`, `Khoanh vùng Hỏi Em / 3D`) vào **1 nút `+ Công cụ`** (Menu gọn trên Desktop, Bottom Sheet hỗ trợ `dvh` & vùng chạm `>= 44×44px` trên Mobile `390×844`). Chỉ để lộ bên ngoài đúng các nút chính: **`+ Công cụ`**, chọn nhanh chế độ gia sư gọn, `Mic`, `Tra cứu web` và `Gửi`.
   - **Chống quên tắt công cụ tốn phí:** Nếu đang chọn `Nano Banana 3` / `Omni` / `Lyria`, luôn hiện **active pill nổi bật kèm nút `×` tắt trong 1 chạm** ngay trên ô nhập; không tự kế thừa công cụ tạo media khi chuyển sang cuộc trò chuyện mới.
5. **Hoàn thiện `Không gian 3D` (`Math3DViewerCanvas` & `Math3DWorkspaceView`):**
   - Bỏ `transform` lưu lại sau hiệu ứng trên `.tab-view-enter` (`index.css`) để chế độ **Toàn màn hình 3D (`z-[90]`)** phủ kín hoàn toàn Sidebar, Header và Focus Dock **mà không phải unmount `<canvas>`** (giữ nguyên `yaw/pitch/zoom`, `sliderVal`, scene & WebGL state); bấm **`Esc`** thoát mượt và trả focus về nút kích hoạt; mở `Hỏi Em` trên nền 3D không làm xoay nhầm camera bên dưới.
   - Điều chỉnh chiều cao chuẩn khung 3D ở `1280×800` (~`350–365px` ở `workspaceMode`) và gom nhẹ khoảng cách để **toàn bộ 2 thanh nút đáy (`Trục Oxyz/Lưới/...` và `Lưu hình 3D/Tải PNG/Chụp góc 3D/Chèn vào Em`) hiện trọn vẹn phía trên Focus Dock mà không cần cuộn**.

### Nhóm P2 — Dọn sạch Lỗi QA còn sót & Chốt Sprint
6. Sửa triệt để mọi chữ `"Môn học"` còn sót trong [userGuideData.ts](file:///C:/Users/LAPTOP/.gemini/antigravity/scratch/scholaros-hq/app/client/src/data/userGuideData.ts) (nhất là Quy trình 2 `"Vào Môn học"`) -> `"Giáo trình"`.
7. Nới nhẹ đệm trái (`pl-3`) của vùng đồng hồ `25:00` trong [GlobalStudyDock.tsx](file:///C:/Users/LAPTOP/.gemini/antigravity/scratch/scholaros-hq/app/client/src/components/GlobalStudyDock.tsx) để không bị chạm/cắn mép trái trong chế độ `Đêm Sao` ở `1280×800`.
8. Viết unit test cho `useSmartChatScroll` / helper tọa độ `regionCapture` và xuất `SPRINT_CHANGELOG.md` ở Bước 5.

# Sprint Changelog — UX Hỏi Em, Khoanh vùng, Không gian 3D & Z-Index (`30/30 PASS`)

- **Ngày hoàn tất:** 2026-12-13
- **Nhánh:** `dev`
- **Commits:** `92e5be9` (Bước 2 core) · `4225229` (Bước 4 QA live fixes)
- **URL Web Live:** `https://scholaros-hung2007.ai.studio/`
- **Trạng thái kiểm định:** **30/30 Test Cases PASS** (`0` console errors, `0` failed HTTP requests)

---

## 1. Hạng mục đã hoàn thành & xác minh thực tế

1. **P0 — Cuộn chat thông minh & Stream mượt (`useSmartChatScroll.ts` + `MemoizedMarkdown.tsx`)**
   - Cuộn lên / `PageUp` khi đang stream giữ nguyên vị trí đọc (`TC-11`, `TC-12` PASS).
   - Nút nổi `↓ Xuống mới nhất` hiện gọn phía trên thanh nhập liệu và cuộn về đáy khi bấm (`TC-13`, `TC-14` PASS).
   - Chống gửi đúp `Enter`, cô lập luồng theo `threadId + requestId`, chuyển thread abort sạch không rò chunk/lỗi cũ (`TC-15..TC-17` PASS).

2. **P0 — Khoanh vùng chụp ảnh chính xác (`regionCapture.ts` + `Khoanh lại`)**
   - Bật `restoreScrollPosition: true` + `computeViewportCropBox` chuẩn hóa kéo ngược & tỷ lệ `bitmap / container`.
   - Khoanh ở trang `Giáo trình` đã cuộn sâu (`scrollTop > 400`) khớp chính xác nội dung vùng chọn, không tự động gửi lên AI, có đủ nút 1-chạm `Khoanh lại` & `×` (`TC-18..TC-23` PASS).

3. **P1 — Giao diện `Hỏi Em` gọn, êm mắt (`GlobalTutorDrawer.tsx` + `TutorWorkspace.tsx`)**
   - Drawer mặc định `520px`, mở rộng 1 chạm lên `680px` (`TC-01`, `TC-02` PASS).
   - Menu `+ Công cụ` gom 9 công cụ: Desktop popover & Mobile `390×844` bottom sheet với `min-h-[44px]` (`TC-05..TC-09` PASS).
   - Sửa lỗi `TC-10` ở `862px` & `390×844` bằng `flex-wrap` + `min-w-[118px]` cho `<select>` chế độ gia sư và `shrink-0` cho nút gửi.

4. **P1/P2 — `Không gian 3D` Fullscreen, thang `z-index` & `GlobalStudyDock`**
   - `.tab-view-enter` đổi sang `backwards` + `Math3DViewerCanvas` `z-[90]` không remount `<canvas>`: giữ nguyên góc xoay `yaw/pitch`, không bị Sidebar/Header/Dock đè, `Esc` trả focus về nút Toàn màn hình (`TC-24..TC-27` PASS).
   - Sửa `TC-28`: đổi `md:justify-center` -> `md:justify-start` trong `GlobalStudyDock` giúp đồng hồ `25:00` trong Dark Mode hiển thị đầy đủ (`timerBox.x >= dockBox.x`).
   - Sửa `AIModelPicker` (`z-[110]/z-[111]`) & `AIModelAdvisorModal` (`z-[115]`) nổi đúng phía trên Drawer `Hỏi Em` (`z-[100]`).
   - Toast `z-[140] pointer-events-none` nổi trên mọi lớp và không chặn click vùng xung quanh (`TC-29`, `TC-30` PASS).

## 2. Kiểm thử tự động
- `npm.cmd run lint` (`tsc --noEmit`): 0 lỗi
- `npm.cmd run build` (`vite build`): thành công
- `npx.cmd tsx --test src/utils/math3dEngine.test.ts src/utils/step2Ux.test.ts`: 9/9 PASS
- `node --test app/shared/smoke.test.mjs`: 2/2 PASS

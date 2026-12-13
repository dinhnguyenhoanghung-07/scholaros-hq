# Phản hồi Bước 1 — Gemini Pro (`ScholarOS Hub — Gemini Pro (Học liệu & Kiến trúc)`)

- **Notebook URL:** `https://gemini.google.com/notebook/38394051-4d74-4c65-9e1a-d9c76b43aad3`
- **Conversation URL:** `https://gemini.google.com/app/5fc6c11f59175890`

## 1. Đánh giá Quy trình 5 bước & Phân công 3 AI
- **Lệch ngữ cảnh sau mỗi Sprint (`Context Drift`):** Nên thêm đầu ra bắt buộc cuối Bước 5 là `SPRINT_CHANGELOG.md` để nạp lại vào Notebook & Project của ChatGPT Plus sau mỗi lượt cập nhật.
- **Giới hạn Bước 3 khi ChatGPT chạy web Published:** Trình duyệt của ChatGPT kiểm tra tốt DOM, luồng chữ, responsive và nghiệp vụ; riêng thao tác Canvas 3D/khoanh vùng/quán tính cuộn mobile nên kèm ảnh chụp hoặc console log do Antigravity/Anh gửi hỗ trợ.
- **Chuẩn định dạng đầu ra Gemini 4:** Gemini Pro chốt quy ước Markdown/KaTeX & chip trạng thái công cụ ngay từ Bước 1 để tránh vỡ khi stream.

## 2. Phản biện 4 hạng mục sửa lỗi & UX (Điểm mù cần bổ sung)
1. **Hỏi Em scroll & streaming:**
   - Phải tách riêng tín hiệu cuộn chủ động (`wheel`, `touchmove`, kéo scrollbar) với gán `scrollTop` bằng code để `isPinnedToBottom` không bị chập chờn trên trackpad/Safari.
   - Thêm `ResizeObserver` vào vùng tin nhắn mới nhất vì công thức KaTeX hoặc ảnh Nano Banana 3 vừa tải xong sẽ làm chiều cao nở đột ngột.
   - Nếu đang đọc tin cũ mà bấm **Gửi** tin mới, phải tự ép `isPinnedToBottom = true` để nhảy xuống theo dõi câu trả lời mới.
   - Trên Mobile `390×844`, nút `Xuống mới nhất` phải neo phía trên khung nhập (không neo đáy kẻo bị bàn phím che).
2. **Tối giản giao diện Hỏi Em:**
   - Gom công cụ phụ vào `+ Công cụ` nhưng phải hiện **chip trạng thái đang bật (kèm nút `×` tắt nhanh)** trên ô nhập nếu người dùng đang chọn Nano Banana 3 / Lyria / Omni, tránh quên tắt và gửi câu chữ thường sang model ảnh/nhạc.
   - Độ rộng mặc định Drawer giữ mức `480–520px` (dạng phủ nổi có nút mở rộng `600px+`/Toàn trang) để ở `1280×800` không bóp nghẹt tài liệu/3D bên dưới; trên Mobile `390×844` dùng Bottom Sheet gọn thay cho menu nổi dễ tràn viền.
3. **Sửa lỗi Khoanh vùng (`regionCapture.ts`):**
   - Chú ý WebGL/Canvas 3D bị đen nếu không đọc trực tiếp buffer vẽ đang hiển thị; xử lý **cuộn lồng nhau (Nested Scroll)** + **zoom trình duyệt (`110%`, `125%`)** theo tọa độ viewport thật; nén ảnh xem trước tối ưu dung lượng trước khi lưu IndexedDB.
4. **Không gian 3D (React Portal) & Dọn lỗi QA:**
   - Khi Toàn màn hình 3D chạy qua Portal `z-[90]`, phải giữ Drawer / Toast / `RegionCaptureOverlay` nổi cao hơn `z-[90]` (hoặc chủ động thu nhỏ/tắt hợp lý khi bấm `Chèn vào Em` / `Khoanh vùng`).
   - Giữ nguyên góc camera (`yaw/pitch/zoom`) khi chuyển giữa thường và Toàn màn hình (không hủy/tạo lại Canvas).
   - Quét toàn bộ file Hướng dẫn và tooltip để đổi sạch `"Môn học"` -> `"Giáo trình"`.

## 3. Dàn ý Triển khai Thống nhất (P0 -> P1 -> P2)
- **P0.1:** Sửa streaming & cuộn `Hỏi Em` (`TutorWorkspace`, `GlobalTutorDrawer`).
- **P0.2:** Sửa cắt ảnh chuẩn xác `regionCapture.ts` + ảnh xem trước & nút `"Khoanh lại"`.
- **P1.3:** Tối giản giao diện `Hỏi Em` (`+ Công cụ`, chip trạng thái, Drawer thoáng + Mobile Bottom Sheet).
- **P1.4:** Toàn màn hình 3D qua Portal giữ nguyên góc nhìn + dọn bố cục đáy `1280×800`.
- **P2.5:** Sửa sạch `"Môn học"` -> `"Giáo trình"`, đệm `25:00` trên Focus Dock (`Đêm Sao`), sao lưu `.scholaros.json` trước Publish & xuất `SPRINT_CHANGELOG.md`.

## 4. Cam kết Vai trò Gemini Pro
- Không viết code đè Antigravity; giữ vai trò kiến trúc học liệu dài `1M+`, chuẩn hóa Markdown/KaTeX, tối ưu hệ sinh thái Google & cập nhật bộ nhớ NotebookLM theo `SPRINT_CHANGELOG.md`.

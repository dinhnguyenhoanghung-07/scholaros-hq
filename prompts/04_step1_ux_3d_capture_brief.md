Chào bạn, chúng ta đang thiết lập **dự án làm việc lâu dài giữa 3 hệ thống cho ScholarOS** (ứng dụng học tập cá nhân chạy trên React + Vite + Node + Google AI Studio / Gemini 4):
- **Antigravity**: Đầu não Kỹ thuật & Kiểm định cuối (giữ repo code, chạy build/test, đồng bộ Google AI Studio & Publish).
- **Google AI Pro (Gemini Pro + NotebookLM + Workspace + AI Studio)**: Kho học liệu dài `1M+` token, bóc tách giáo trình từ PDF/Docs, đồng bộ hệ Google & host AI Studio.
- **ChatGPT Plus (Projects, Canvas, Codex, Dot, Deep Research, Voice, Python Data Analysis)**: Phản biện Red-Team, tạo ngân hàng Quiz bẫy & Kỹ năng, test case biên C++, gửi gói ôn ngày (`Dot`), và trực tiếp chạy thử URL web đã **Publish** ở Bước 3 để soi lỗi.

### QUY TRÌNH 5 BƯỚC DỰ KIẾN:
1. **Bước 1 (Hiện tại):** Anh (Chủ sản phẩm) + Antigravity gom đầu việc -> **Cả Gemini Pro lẫn ChatGPT Plus cùng góp ý bổ sung thiếu sót** -> Lập dàn ý thống nhất trình anh duyệt.
2. **Bước 2:** Antigravity code + test cục bộ + sync Google AI Studio + **Publish** URL công khai ổn định.
3. **Bước 3:** Đưa URL **Publish** cho ChatGPT Plus trực tiếp chạy kiểm tra trên web thật, báo lại lỗi & điểm cần cải thiện/bổ sung.
4. **Bước 4:** Antigravity kiểm chứng lại tất cả phản hồi đó trên code/trình duyệt thật, sửa lại cho hợp & lọc phần thừa, rồi cập nhật lại bản Publish.
5. **Bước 5:** Bàn giao bản sạch hoàn chỉnh cho Anh sử dụng.

*(Đội ngũ cũng đã bổ sung 5 lớp bảo vệ: Một nguồn chân lý chống lệch bản; Sao lưu JSON trước khi chuyển link ais-dev -> Publish do IndexedDB gắn theo origin; Bắt buộc test tương tác thật trên Desktop 1280×800 & Mobile 390×844; Giới hạn độ gọn giao diện; và Chuẩn định dạng báo lỗi / thẻ SM-2).*

---

### ĐẦU VIỆC SPRINT NÀY CẦN HAI BÊN THẢO LUẬN & LẬP DÀN Ý THỐNG NHẤT:
1. **Sửa lỗi "Hỏi Em" bị giật/không mượt khi cuộn lên xem tin cũ lúc đang trả lời:**
   - Hiện `TutorWorkspace` và `GlobalTutorDrawer` tự động kéo `scrollTop = scrollHeight` mỗi khi có chữ streaming mới mà không kiểm tra anh có đang cuộn ngược lên hay không, đồng thời render lại toàn bộ bong bóng tin cũ mỗi nhịp chữ.
   - Đề xuất: Khóa thông minh `isPinnedToBottom` (người dùng cuộn lên > 80px khỏi đáy là ngưng auto-scroll ngay và hiện nút `↓ Xuống mới nhất`), gom nhịp cập nhật streaming theo `requestAnimationFrame` (~40ms) và `React.memo` cho tin nhắn cũ.
2. **Làm lại giao diện "Hỏi Em" (cả bảng nổi Drawer lẫn trang đầy đủ) cho thoáng, bớt rối và thoải mái:**
   - Hiện khung nổi `460–500px` chật, phần đầu có nhiều thanh xếp chồng và ô nhập bên dưới bị nhồi >10 nút pill tràn 3–4 hàng (`Tệp`, `Ctrl+V`, `Code`, `Mic`, `Tra cứu web`, `Nano Banana 3`, `Omni 1.2`, `Lyria`, `4 chế độ gia sư`).
   - Đề xuất: Thiết kế tối giản theo kiểu ChatGPT/Claude (khung nổi rộng thoáng `540–600px`, có thể mở rộng), gộp đầu khung thành 1 hàng gọn, gom các công cụ đa phương tiện phụ vào **1 nút `+ Công cụ`** (chỉ lộ `+`, chế độ gia sư gọn, Mic/Web và Gửi), tăng khoảng thở bong bóng hội thoại.
3. **Sửa lỗi "Khoanh vùng gửi ảnh" bị cắt lệch, không đúng hình mong muốn (`regionCapture.ts`):**
   - Hiện cắt theo `rect.top - containerRect.top` chưa cộng độ cuộn `scrollTop/scrollLeft` của `<main>` và container cuộn, và dễ lệch tỷ lệ pixel khi `domToCanvas` render lại container đang cuộn.
   - Đề xuất: Đọc chính xác độ cuộn + tỷ lệ pixel thật của container (hoặc dựng ảnh vùng nhìn viewport theo `scrollTop/scrollLeft` hiện tại + xử lý riêng Canvas 3D/Bảng trắng), kèm **ảnh xem trước vùng vừa cắt** với nút 1 chạm **"Khoanh lại"** trước khi bấm gửi.
4. **Cải thiện thêm giao diện "Không gian 3D" + Dọn các lỗi QA còn sót trên bản live:**
   - Đưa chế độ **Toàn màn hình 3D** qua `React Portal` (`document.body`, `z-[90]`) để không bị CSS `transform` của tab giam dưới Sidebar/Header/Focus Dock; tinh chỉnh chiều cao & bố cục `Không gian 3D` ở `1280×800` để thanh công cụ đáy (`Lưu hình 3D / Tải PNG / Chụp góc 3D / Chèn vào Em`) hiện trọn vẹn phía trên Focus Dock mà không cần cuộn.
   - Sửa nốt 1 chữ `"Vào Môn học"` trong `Hướng dẫn` (Quy trình 2) -> `"Vào Giáo trình"`, và nới nhẹ đệm trái của đồng hồ `25:00` trong `GlobalStudyDock` ở chế độ `Đêm Sao` để không bao giờ bị cắn chữ số `2`.

---

### HÃY TRẢ LỜI GỌN RÕ BẰNG TIẾNG VIỆT THEO ĐÚNG 4 MỤC SAU:
1. **Đánh giá Quy trình 5 bước & Phân công 3 AI:** Với 5 lớp bảo vệ trên, còn thiếu sót hoặc rủi ro nào khi phối hợp `Antigravity + Gemini Pro + ChatGPT Plus` không? (Đặc biệt lưu ý giới hạn kỹ thuật khi ChatGPT chạy thử web Published ở Bước 3 và quỹ token chung của Codex + ChatGPT Plus).
2. **Phản biện 5 hạng mục sửa lỗi/UX trên:** Mỗi hạng mục (`Hỏi Em scroll + UI`, `Khoanh vùng chính xác`, `Không gian 3D`, `Focus Dock/Hướng dẫn`) có điểm mù hoặc trường hợp biên nào cần bổ sung?
3. **Đề xuất Dàn ý Triển khai Thống nhất (Bước 1 -> Bước 2):** Đưa ra cấu trúc dàn ý rõ ràng, thứ tự ưu tiên `P0 → P1 → P2` và tiêu chí nghiệm thu (`Acceptance Criteria`) cho từng hạng mục.
4. **Chốt Cam kết Vai trò của bạn trong Project này** cho các lượt thảo luận và kiểm tra tiếp theo.

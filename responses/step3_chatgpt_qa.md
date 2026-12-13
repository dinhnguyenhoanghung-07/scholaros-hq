# Bước 3 — Phiếu QA Độc Lập từ ChatGPT Plus (`ScholarOS Red-Team`)

- **Ngày kiểm tra:** 2026-12-13
- **Project:** `https://chatgpt.com/g/g-p-6b1e3429f7348191b6651709ee70e729-scholaros-red-team-chatgpt-plus/project`
- **Chat URL:** `https://chatgpt.com/g/g-p-6b1e3429f7348191b6651709ee70e729-scholaros-red-team-chatgpt-plus/c/6b1e3ef2-dc0c-83ec-b5fa-7cbf7149ed63`
- **Mức suy luận:** `Medium`
- **URL Web Live:** `https://scholaros-hung2007.ai.studio/`
- **Commit SHA đối chiếu (`dev`):** `92e5be9`
- **Verdict:** `QA BLOCKED / HOLD — QA NOT VERIFIED` (Environment Blocker `QA-ENV-001` từ sandbox của ChatGPT)

---

## Nguyên văn báo cáo từ ChatGPT Plus

PHIẾU QA ĐỘC LẬP — SCHOLAROS
BƯỚC 3 | Liên minh 3 AI V2 — Maker / Checker / Gatekeeper

- Đơn vị kiểm định: ChatGPT Plus — Red-Team & QA
- Web Live: https://scholaros-hung2007.ai.studio/
- Commit SHA được cung cấp: `92e5be9` (Nhánh `dev`)
- Phạm vi: 4 nhóm tính năng Bước 2
- Trạng thái: **QA BLOCKED** (`0 PASS / 0 FAIL / 30 BLOCKED`)
- Lỗi xác nhận: P0 = 0, P1 = 0, P2 = 0 (chưa đủ dữ liệu kiểm thử trực tiếp)

### I. Kết quả truy cập thực tế
1. **Công cụ Web:** Nhận diện được tài liệu HTML và tiêu đề chính xác (`ScholarOS — Hệ điều hành học tập cá nhân`), nhưng không trích xuất được nội dung giao diện (SPA client-rendered).
2. **HTTP Request trực tiếp:** `NameResolutionError: Failed to resolve 'scholaros-hung2007.ai.studio'`.
3. **Chromium Headless + Playwright (1280×800):** `Page.goto: net::ERR_BLOCKED_BY_ADMINISTRATOR`.
- **Biên bản trở ngại (`QA-ENV-001`):** Environment Blocker — không tính là lỗi sản phẩm P0/P1/P2; cần **Antigravity (Bước 4 Gatekeeper)** chạy kiểm thử trên trình duyệt thực có quyền truy cập Web Live.

### II. Ma trận 30 Test Case chuyển giao Bước 4
1. **`Hỏi Em` Drawer & `TutorWorkspace`:** `TC-01..TC-10` (mặc định 500–520px, mở rộng 680px, header 1 hàng + chip gọn, thanh nhập liệu không tràn, Desktop popover đủ 9 công cụ, Mobile 390px bottom sheet `min-h-[44px]`, pill trạng thái + `×`, menu tự đóng, Workspace toàn màn hình).
2. **Smart Scroll & Streaming:** `TC-11..TC-17` (giữ vị trí đọc khi lăn chuột lên / `PageUp`, nút `↓ Xuống mới nhất`, khôi phục auto-scroll ở đáy, chống gửi đúp, chuyển luồng không rò chunk/error cũ).
3. **Region Capture:** `TC-18..TC-23` (khoanh chính xác khi trang cuộn sâu, khoanh ngược dưới-phải -> trên-trái, preview khớp, không tự gửi lên AI, `Khoanh lại`, nút `×`).
4. **`Không gian 3D` & Focus Dock:** `TC-24..TC-30` (toolbar 3D không bị Dock che ở 1280×800, Fullscreen không bị Sidebar/Header/Dock đè, giữ nguyên `yaw/pitch`, `Esc` trả focus, Dark Mode đồng hồ không cắt, Toast nổi trên các lớp và không chặn click xung quanh).

### III. Red-Team — Rủi ro kỹ thuật & Đề xuất bổ sung Bước 4
- Kiểm tra race condition gửi đúp (`useRef` lock), rò chunk giữa luồng (`AbortController`, `requestId`, `conversationId`), sai lệch tọa độ khi cuộn + DPR, tách biệt capture/preview/submit, stacking context `transform` khi Fullscreen 3D, giữ góc xoay `yaw/pitch`, Profiler re-render Markdown, Mobile `100dvh` & bàn phím ảo.
- **Đề xuất kiểm tra bổ sung:** Thử `regionCapture` ở các mức zoom trình duyệt **100%, 125% và 150%** để bắt lệch tọa độ tiềm ẩn.

### IV. Phán quyết hội đồng Bước 3
- **HOLD — QA NOT VERIFIED (Commit `92e5be9`)** -> Cho phép chuyển giao **Bước 4 (Antigravity Gatekeeper)** chạy kiểm thử thật toàn bộ `TC-01..TC-30` + zoom 100%/125%/150% trước khi đóng Sprint Bước 5.

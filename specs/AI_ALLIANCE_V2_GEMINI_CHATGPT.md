# Hiến chương Liên minh 3 AI V2 — ScholarOS (`Antigravity · Google AI Pro · ChatGPT Plus`)

> *Mô hình **Maker – Checker – Gatekeeper** thống nhất bởi cả 3 bên (`2026-12-13`): không giẫm chân nhau, tiết kiệm hạn mức riêng của từng gói, có `12` lớp bảo vệ an toàn dữ liệu & chất lượng.*

---

## 1. Phân công Đầy đủ Tính năng 2 Hệ sinh thái + Đầu não Kỹ thuật

| Thành viên | Vai trò chính | Tính năng sử dụng thực tế | Trách nhiệm cốt lõi | Giới hạn / Cấm |
| :--- | :--- | :--- | :--- | :--- |
| **Anh (User)** | **Product Owner** | Trình duyệt & ScholarOS thật | Chốt mục tiêu học, duyệt Dàn ý Bước 1, chốt cuối nếu 2 AI bất đồng | Không tự sửa tay cấu trúc code |
| **Antigravity** | **Đầu não Kỹ thuật duy nhất & Gatekeeper** | Repo [scholaros-hq](file:///C:/Users/LAPTOP/.gemini/antigravity/scratch/scholaros-hq), Git `dev`, `tsc`/`vite`/unit tests, Browser QA thật, Google AI Studio & Publish | Quản lý toàn bộ mã nguồn; hợp nhất góp ý; triển khai Bước 2 & Publish kèm Commit SHA; kiểm chứng QA Bước 3 tại Bước 4; xuất `SPRINT_CHANGELOG.md` | Không tự ý chạy thay đổi chưa qua test |
| **Google AI Pro** *(Gemini Pro + Google Apps)* | **Maker Học liệu Dài, Hệ Google & Host** | **Gemini Pro (`1M+` token, Thinking, Guided Learning)**, **NotebookLM (+ Audio & Mind Map)**, **Gems (gắn Drive)**, **Gemini Deep Research (Web + Drive/Docs/Gmail)**, **Workspace (Docs/Docs Live/Sheets Master/Slides)**, **Vids/Flow/Whisk/Nano Banana 3**, **Google AI Studio** | Đọc PDF/Slide dày; dựng khung giáo trình chuẩn sách gốc; biến **Google Sheets** thành kho dự phòng/CSV SM-2 & tiến độ; chuẩn hóa KaTeX/Markdown & tối ưu Gemini 4 trong ScholarOS | Tạm tắt **Jules** chạm repo chính; hạn chế tạo media dày gây nặng IndexedDB |
| **ChatGPT Plus** | **Checker (Red-Team), Xưởng Đề Bẫy, Kỹ năng & QA Web** | **Projects**, **Study Mode** (hỏi xoáy áp lực), **Writing Blocks / Code Blocks / Work** *(thay Canvas cũ)*, **Instant Chat** *(không tốn quỹ dùng chung)*, **ChatGPT Deep Research**, **Python Data Analysis**, **Codex** *(chung pool Plus với Work)*, **Dot**, **Voice** | Phản biện kiến trúc/UX trước khi code; đẻ Quiz bẫy TOEIC/C++; sinh test case biên (`Python` / `Codex g++`); lập bài tập **Phát triển kỹ năng**; đóng gói thẻ `Dot` cho SM-2; luyện Speaking qua **Voice**; chạy QA web **Publish** ở Bước 3 | Không sửa đè code ScholarOS song song với Antigravity; dùng **Instant Chat** cho việc nhẹ, dành **Work/Codex** cho tác vụ thật sự cần |

---

## 2. Năm Kịch bản Phối hợp / Dùng chung Tính năng Tương đồng

1. **Học liệu Chuẩn -> Học Chủ động -> Ôn Tập (`NotebookLM + Guided Learning + Study Mode + Dot + Voice`)**:
   - *Gemini Guided Learning & NotebookLM*: đọc PDF gốc, xuất Audio/Mind Map, xây nền kiến thức đúng mạch giáo trình -> *ChatGPT Study Mode*: hỏi xoáy áp lực tìm điểm mù -> câu trả lời sai được *Dot* đóng gói `Mặt trước | Mặt sau | Gợi ý` (mỗi thẻ 1 đơn vị kiến thức) dán về `Thẻ nhớ SM-2` + luyện nói thêm qua *ChatGPT Voice*.
2. **Sản xuất & Gọt Giáo trình (`Google Docs / Gemini Pro ↔ ChatGPT Writing/Code Blocks`)**:
   - *Gemini Pro* soạn khung bài dài đẩy vào Google Docs -> đưa riêng phần dễ nhầm / ngữ pháp bẫy sang *ChatGPT Writing/Code Blocks* gọt đề bẫy & sửa ví dụ ngắn -> *Antigravity* kiểm chứng nạp vào ScholarOS.
3. **Nghiên cứu Chéo (`Gemini Deep Research ↔ ChatGPT Deep Research`)**:
   - *Gemini Deep Research* quét Drive/Docs/Gmail cá nhân + Web -> rút câu hỏi mở đưa sang *ChatGPT Deep Research* đào sâu kỹ thuật/chuẩn ngành ngoài Web (chỉ chạy cả 2 cho bài toán kiến trúc/môn mới quan trọng).
4. **Xưởng Thuật toán & Test C++ (`Gemini Pro + Python Data Analysis + Codex g++`)**:
   - *Gemini Pro* đọc đề lớn vạch hướng -> *Python Sandbox* sinh bộ test biên lớn -> *Codex (`g++`)* biên dịch kiểm chứng test khó -> *Antigravity* đưa vào `CPP_ARENA_PROBLEMS`.
5. **Kho Backup Dữ liệu Chung (`Google Sheets Master + .scholaros.json`)**:
   - Lưu bản sao SM-2 & tiến độ dạng CSV trên *Google Sheets* để vừa phân tích điểm yếu bằng *Python Data Analysis*, vừa dễ khôi phục khi đổi origin `ais-dev -> Publish`.

---

## 3. Mười Hai Lớp Bảo Vệ Quy trình (12 Safeguards)

1. **Single Source of Truth & Anti-Drift:** Mọi bản Publish gắn Commit SHA + Build ID + Acceptance Checklist khớp Git `dev`.
2. **Data Safety & Backup-Restore Verified:** Bắt buộc xuất `.scholaros.json` **và test khôi phục (import)** trên origin mới trước khi chuyển từ `ais-dev` sang URL `Publish`, kiểm tra chống trùng bản ghi.
3. **Full Interactive & Responsive Matrix:** Kiểm chứng thật trên Desktop (`1280×800`, `1920×1080`), Mobile (`390×844` Safari iOS/Chrome Android + touch + bàn phím ảo), xoay ngang (`844×390`) & Zoom (`80%–150%`).
4. **UI Complexity Budget:** Khống chế độ rộng/chiều cao thanh công cụ & số thao tác (tối giản `+ Công cụ`, không nhồi nút); duy trì `BACKLOG.md` tách P0/P1 khỏi tính năng mới.
5. **Shared Data Contracts:** Chuẩn dòng thẻ SM-2 (`Mặt trước | Mặt sau | Gợi ý`) & Chuẩn phiếu lỗi QA (`QA-XXX · [P0/P1/P2] · CONFIRMED/BLOCKED/NOT TESTED`).
6. **Reverse Context Sync (`SPRINT_CHANGELOG.md`):** Sau Bước 5 luôn xuất `SPRINT_CHANGELOG.md` (gồm cả quyết định bị bác bỏ & lỗi tồn đọng) nạp lại cho cả Gemini & ChatGPT.
7. **Bước 3 Web QA Boundaries:** Phân biệt lỗi quan sát trực tiếp vs suy luận; nếu trình duyệt ChatGPT không thao tác được WebGL 3D/touch/khoanh vùng thì ghi rõ `BLOCKED`/`NOT TESTED` để Antigravity/Anh gửi ảnh & log bổ sung.
8. **Evidence-First Arbitration Gate:** Khi 2 AI bất đồng, Antigravity đối chiếu mã nguồn & test thực nghiệm làm trọng tài trình Anh chốt cuối.
9. **Rollback Gate:** Luôn chốt commit ổn định (`fb0cd73`, `d6a6f99`...) để quay lui ngay nếu bản Publish có lỗi nặng.
10. **Security & Cost Gate:** Không lộ API key ra bundle/log; chặn double-click gửi trùng request; tách biệt ngân sách quota Google AI Pro / API Studio / ChatGPT Plus+Codex.
11. **Regression Gate:** Mọi lỗi P0/P1 đã sửa đều kèm unit test / smoke test hồi quy tương ứng.
12. **Evidence Gate:** Chỉ báo `PASS` khi đã chạy build/test hoặc mở kiểm tra trực tiếp có bằng chứng thật.
13. **Reasoning-Effort Standard (Mức suy luận chuẩn):**
    - **Mặc định `Medium` (Trung bình):** Dùng cho hầu hết các phiên làm việc, phân tích, viết code, sửa lỗi và thảo luận giữa Gemini Pro / ChatGPT Plus / Codex để giữ tốc độ mượt và tiết kiệm quota.
    - **`Instant / Hydrogen` (Nhanh):** Chỉ dùng cho câu hỏi ngắn, tra cứu nhanh, giải thích tức thì không cần lập luận sâu.
    - **`High / Carbon / Thinking` (Cao):** Chỉ bật khi gặp lỗi hóc búa (race condition, stacking context, kiến trúc phức tạp) hoặc cần phản biện sâu.

---

## 4. Quy trình 5 Bước Chính thức

1. **Bước 1 — Đồng bộ & Phản biện:** Anh + Antigravity gom đầu việc → Gemini Pro & ChatGPT Plus phản biện độc lập → Antigravity lập **Dàn ý Thống nhất** trình Anh duyệt.
2. **Bước 2 — Triển khai & Publish:** Antigravity code, chạy test/Profiler, backup kiểm chứng, commit `dev`, sync Google AI Studio và bấm **Publish** kèm Commit SHA.
3. **Bước 3 — ChatGPT QA Độc lập:** Bàn giao URL Publish + Checklist thay đổi + Bước tái hiện cho ChatGPT Plus chạy kiểm tra thật, trả Phiếu QA `[P0/P1/P2]`.
4. **Bước 4 — Antigravity Kiểm định Cuối (Gatekeeper):** Tái hiện từng phiếu lỗi trên code/trình duyệt thật, sửa lỗi thật & lọc phần thừa, chạy test hồi quy & cập nhật Publish.
5. **Bước 5 — Nghiệm thu & Đóng Sprint:** Bàn giao cho Anh kèm `SPRINT_CHANGELOG.md` nạp ngược cho Gemini & ChatGPT.

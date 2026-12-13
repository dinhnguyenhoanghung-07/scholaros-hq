# Hiến chương Liên minh 3 AI V2.1 — ScholarOS (`Antigravity · Google AI Pro · ChatGPT Plus`)

> *Mô hình **Maker – Checker – Gatekeeper** thống nhất bởi cả 3 bên (`V2` -> nâng cấp `V2.1`, `2026-12-13`): không giẫm chân nhau, tiết kiệm hạn mức từng gói, có **Data Pipeline 1 chạm**, **Bước 3 Kép (Vision Red-Team)**, **Vòng lặp Học thật Hàng tuần**, **Backup Gate bắt buộc**, và `13` lớp bảo vệ an toàn dữ liệu & chất lượng.*

---

## 1. Phân công Đầy đủ Tính năng 2 Hệ sinh thái + Đầu não Kỹ thuật

| Thành viên | Vai trò chính | Tính năng sử dụng thực tế | Trách nhiệm cốt lõi | Giới hạn / Cấm |
| :--- | :--- | :--- | :--- | :--- |
| **Anh (User)** | **Product Owner** | Trình duyệt & ScholarOS thật | Chốt mục tiêu học, duyệt Dàn ý Bước 1, chốt cuối nếu 2 AI bất đồng | Không tự sửa tay cấu trúc code |
| **Antigravity** | **Đầu não Kỹ thuật duy nhất, Gatekeeper & Chủ trì Data Pipeline** | Repo [scholaros-hq](file:///C:/Users/LAPTOP/.gemini/antigravity/scratch/scholaros-hq), Git `dev`, `tsc`/`vite`/unit tests, Browser QA thật (`1280×800` & `390px`), Data Import Schema 1 chạm, Google AI Studio & Publish | Quản lý toàn bộ mã nguồn; chuẩn hóa schema JSON/CSV nạp 1 chạm vào `Giáo trình`/`Quiz`/`Thẻ nhớ SM-2`/`Kỹ năng`; chạy **Bước 3 Kép** chụp bộ ảnh + thông số DOM thật gửi ChatGPT Plus; triển khai Bước 2 & Publish kèm Commit SHA; kiểm chứng Bước 4; xuất `SPRINT_CHANGELOG.md` | Không tự ý đẩy thay đổi chưa qua test; không để mất dữ liệu người dùng khi đổi origin |
| **Google AI Pro** *(Gemini Pro + Google Apps)* | **Maker Học liệu Dài, Video/Lịch Google & Host** | **Gemini Pro (`1M+` token, Thinking, Guided Learning)**, **NotebookLM (+ Audio & Mind Map)**, **Gems (Drive)**, **YouTube / Video Study** (tóm tắt bài giảng video dài), **Google Calendar & Tasks** (đồng bộ lịch học), **Gemini Deep Research** (Web + Drive/Docs/Gmail), **Workspace (Docs/Docs Live/Sheets Master/Slides)**, **Vids/Flow/Whisk/Nano Banana 3**, **Google AI Studio** | Đọc PDF/Slide/Video dày; dựng khung giáo trình chuẩn sách gốc xuất theo schema chuẩn; đồng bộ lịch học Calendar/Tasks với `Kế hoạch`; dùng **Google Sheets** làm kho CSV SM-2 & tiến độ; chuẩn hóa KaTeX/Markdown & tối ưu Gemini 4 trong ScholarOS | Tạm tắt **Jules** chạm repo chính; hạn chế tạo media nặng gây phình IndexedDB |
| **ChatGPT Plus** | **Checker (Red-Team + Vision QA), Xưởng Đề Bẫy, Kỹ năng & Ôn tập Hàng ngày** | **Projects**, **Custom Instructions & Project Memory riêng theo môn**, **Study Mode** (hỏi xoáy áp lực), **Writing/Code Blocks / Work**, **Instant Chat** *(không tốn quỹ chung)*, **Vision Red-Team** (soi ảnh thật Desktop/Mobile + DOM metrics từ Antigravity), **ChatGPT Deep Research**, **Python Data Analysis**, **Codex** *(chung pool với Work)*, **Dot**, **Voice**, **Scheduled Tasks** | Phản biện kiến trúc/UX trước khi code; soi ảnh thật & DOM trong **Bước 3 Kép** để bắt lỗi thẩm mỹ/UX không bị kẹt sandbox; đẻ Quiz bẫy TOEIC/C++; sinh test biên (`Python`/`Codex g++`); lập bài tập **Phát triển kỹ năng**; đóng gói thẻ `Dot` cho SM-2; luyện Speaking qua **Voice** & nhắc ôn định kỳ qua **Tasks** | Không sửa đè code ScholarOS song song với Antigravity; việc nhẹ dùng **Instant Chat**, dành **Work/Codex** cho việc cần thiết |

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

## 4. Quy trình 5 Bước Chính thức (Nâng cấp V2.1)

0. **Backup Gate (Cổng bắt buộc trước Bước 2 & Publish):** Xuất sẵn `.scholaros.json` từ `Cài đặt`, và sau khi Publish phải kiểm chứng **Import khôi phục nguyên vẹn 100%** (không mất lịch sử chat, thẻ SM-2, tiến độ hay ghi chú).
1. **Bước 1 — Đồng bộ & Phản biện:** Anh + Antigravity gom đầu việc → Gemini Pro & ChatGPT Plus phản biện độc lập theo đúng sở trường (học liệu/hệ Google vs tâm lý học tập/đề bẫy/Red-Team) → Antigravity lập **Dàn ý Thống nhất** trình Anh duyệt.
2. **Bước 2 — Triển khai & Publish:** Antigravity code, chạy `tsc`/build/unit tests, commit `dev`, sync Google AI Studio và bấm **Publish** kèm Commit SHA.
3. **Bước 3 Kép — Antigravity Capture + ChatGPT Plus Vision/Logic Red-Team:** Thay vì để sandbox ChatGPT tự đụng mạng ngoài bị chặn, Antigravity chạy trước ma trận trình duyệt thật (`1280×800`, `390×844`, Zoom) thu **ảnh chụp màn hình + chỉ số DOM + console logs**, rồi gửi kèm URL Publish sang ChatGPT Plus soi chéo (`[P0/P1/P2]`).
4. **Bước 4 — Antigravity Kiểm định Cuối (Gatekeeper):** Tái hiện từng phiếu lỗi trên code/trình duyệt thật, sửa lỗi thật & lọc phần thừa, chạy test hồi quy & cập nhật Publish.
5. **Bước 5 — Nghiệm thu Thực tế & Đóng Sprint:** Thực hiện **1 phiên học thử 5 phút**end-to-end trên bản Publish (Pomodoro + Bài học/Quiz + `Hỏi Em` + Lưu SM-2) để chốt trải nghiệm học thật mượt mà, sau đó xuất `SPRINT_CHANGELOG.md` nạp ngược cho cả Gemini Pro & ChatGPT Plus.

---

## 5. Vòng lặp Học thật Hàng tuần (Weekly Study Loop)

- **Thứ 2 (Lập nhịp tuần):** Gemini Pro + Calendar/Tasks đồng bộ mục tiêu tuần vào `Kế hoạch` của ScholarOS.
- **Thứ 3 – Thứ 6 (Học vi mô 15–25 phút/ngày):** Học 1 chặng nhỏ C++ / TOEIC / Kỹ năng bằng Pomodoro Dock + làm Quiz/Code tại chỗ; câu sai tự đẩy thành thẻ `Dot` vào `Thẻ nhớ SM-2`; luyện Speaking nhanh qua ChatGPT Voice / ScholarOS Voice; cuối ngày check Quest để giữ Streak.
- **Cuối tuần (Soi điểm yếu & Chỉnh lộ trình):** Xuất thống kê lỗi/tiến độ đưa *Python Data Analysis* / *Google Sheets* phân tích lỗ hổng kiến thức, nhờ *ChatGPT Study Mode* hỏi xoáy chốt lại phần yếu và điều chỉnh tuần tới.

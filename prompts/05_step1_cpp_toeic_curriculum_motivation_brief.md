# BƯỚC 1 — ĐỒNG BỘ HOÀN TẤT SPRINT TRƯỚC & THIẾT KẾ GIÁO TRÌNH C++ + TOEIC (0 → 800+) V3, TIẾN ĐỘ & ĐỘNG LỰC HỌC TẬP

- **Mức suy luận chuẩn:** `Medium` (theo Quy tắc Liên minh V2.1)
- **URL Web Live hiện tại:** `https://scholaros-hung2007.ai.studio/`
- **Nhánh & Commits mới nhất:** `dev` (`92e5be9` · `4225229` · `c37e134`)

---

## I. Reverse Sync: Những gì vừa chốt xong ở Sprint UX/3D/Capture & Hiến chương V2.1

1. **Sprint trước đã đạt `30/30 test cases PASS`** trên `https://scholaros-hung2007.ai.studio/`:
   - `Hỏi Em` có Smart Scroll (`useSmartChatScroll.ts` + `↓ Xuống mới nhất`), `MemoizedMarkdown`, menu **`+ Công cụ`** (Desktop popover & Mobile bottom sheet `min-h-[44px]`), pill trạng thái có nút `×`, hộp thoại `AIModelPicker` nổi đúng tầng trên Drawer.
   - `Khoanh vùng` (`regionCapture.ts`) chụp khớp tọa độ ngay cả khi cuộn sâu (`restoreScrollPosition: true` + `computeViewportCropBox`), nén `<= 1.8 MB`, có nút **`Khoanh lại`**, không auto-gửi.
   - `Không gian 3D` Fullscreen dùng `z-[90]` không remount canvas (giữ nguyên góc xoay `yaw/pitch`), `Esc` trả focus; Focus Dock `25:00` hết bị cắt mép trái ở Dark Mode (`md:justify-start`).
2. **Nâng cấp Hiến chương Liên minh lên `V2.1`**:
   - Khóa **Backup Gate** bắt buộc trước mỗi đợt sửa lớn/Publish.
   - Bổ sung **Data Pipeline 1 chạm** (chuẩn JSON/CSV để đầu ra của Gemini & ChatGPT nạp thẳng vào ScholarOS).
   - Chuyển sang **Bước 3 Kép**: Antigravity chụp bộ ảnh thật Desktop/Mobile + DOM metrics gửi kèm URL để ChatGPT Plus soi chéo bằng Vision + Logic (tránh kẹt sandbox mạng).
   - Thêm **Vòng lặp Học thật Hàng tuần** & **Phiên học thử 5 phút** tại Bước 5.

---

## II. Hiện trạng ScholarOS trước khi thiết kế V3

Anh Hưng vừa đặt mục tiêu mới rất rõ:
> *"Nhờ Gemini và ChatGPT thảo luận và thiết kế giáo trình **C++** và **Tiếng Anh TOEIC từ mất gốc đến 800+** — đầy đủ các phần để học tập một cách suôn sẻ, mang lại cảm giác giúp anh **thích học và kiên trì hơn**, thêm **thanh tiến độ** với những cái khác và thêm cả **tính năng** vào."*

Hiện trạng đang có sẵn trong mã nguồn:
1. **Giáo trình C++ hiện tại (V2):**
   - 12 bài (`cpp-1` → `cpp-12`) theo 6 chặng: I/O & Fast I/O, Biến/Kiểu dữ liệu, Toán tử, Rẽ nhánh, Vòng lặp, Hàm & Đệ quy, Mảng 1D, Mảng 2D, Chuỗi, Con trỏ & STL cơ bản, Hash (`unordered_map`), Quay lui / Memo / DP.
   - Có `CppPracticeArena` (`36` bài chấm `g++ -O2` + `38` quiz bẫy) và `AlgorithmVisualizer`.
   - **Khoảng trống với người mất gốc muốn đi đường dài:** chưa có **Chặng 0 (Cài môi trường, Tư duy đọc đề & Debug/Trace lỗi từng dòng)**; thiếu bài nối **Struct, File I/O & OOP nền tảng** trước khi nhảy lên DP; chưa có **Mini-Project cuối chặng** để thấy làm được phần mềm thật; gợi ý bài tập còn dễ lộ đáp án thay vì gợi ý từng nấc; chưa gắn Trace/Visualizer tương tác trực tiếp ngay trong từng bài.
2. **Giáo trình TOEIC 0 → 800+ hiện tại (V2):**
   - 12 bài (`toeic-01` → `toeic-12`) + 4 Checkpoint (`450 / 650 / 750 / 800+`) = 111 câu trắc nghiệm đọc chữ (`CurriculumMcqExercise`).
   - **Khoảng trống lớn nhất để học suôn sẻ từ mất gốc:** chưa có **Chặng 0 — Mất gốc tuyệt đối (`0 → 250`)** (bảng IPA phát âm cốt lõi, phản xạ ghép câu S-V-O, ~400 từ vựng sinh tồn trước khi học 12 thì); **chưa có TOEIC Listening Player thật** (phát giọng đọc đa ngữ điệu Mỹ/Anh/Úc, tốc độ `0.8x/1.0x/1.2x`, ẩn/hiện Transcript, tô đậm từ bẫy, chế độ **Dictation chép chính tả** cho Part 1–4); chưa có **luyện từ vựng 10–15 từ/ngày + đẩy 1 chạm sang `Thẻ nhớ SM-2`**; chưa có **Mini-Test bấm giờ (Part 5 10 phút / Half-Test 30–60 phút) + Bộ ước lượng điểm TOEIC `0 → 990` + Radar 7 Part (`P1..P7`)**.
3. **Thanh tiến độ & Động lực hiện tại:**
   - Mới có `SubjectGoalRoadmapCard` (tiến độ % tổng môn + chặng) và `LessonMilestoneEntry` (`theoryRead`, `examplesDone`, `mindmapDone`, `passedExerciseIds`).
   - **Khoảng trống giữ lửa & chống bỏ cuộc:** mở 1 bài dài dễ ngợp vì thiếu **Micro-Stepper 3–5 phút/chặng** + nút **"Tiếp tục ngay chỗ đang học dở"**; thiếu **Daily Quest 15–25 phút**, **Chuỗi Streak + Khiên bảo vệ Streak (Streak Freeze)** khi bận, **Biểu đồ Radar / Mục tiêu ngày dự kiến về đích**, **Kho Bẫy Lỗi cá nhân (Mistake Bank → SM-2)**, và hiệu ứng ăn mừng nhẹ nhàng giúp học thấy sướng nhưng không rườm rà.

---

## III. Yêu cầu thảo luận cho Gemini Pro & ChatGPT Plus

Mỗi bên trả lời sâu đúng theo sở trường Liên minh V2.1 (giữ mức suy luận `Medium`):

1. **Phần A — Giáo trình C++ V3 (Mất gốc → Thực chiến vững):**
   - Nên bổ sung/chia lại chặng & bài học nào (Chặng 0 làm quen & Debug, Struct/File/OOP nhập môn, Mini-Project cuối chặng, hệ thống Gợi ý 3 tầng, Trace tương tác trong bài)?
   - Bài nào cần giữ, bài nào nên làm mượt chuyển tiếp (tránh "sốc độ khó" từ Mảng/STL lên Hash/DP)?

2. **Phần B — Giáo trình TOEIC V3 (Mất gốc tuyệt đối 0 → 800+):**
   - Khung **Chặng 0 (0 → 250)** cụ thể gồm những bài nào?
   - Thiết kế **TOEIC Listening Studio** (Audio/TTS `0.8x/1.0x/1.2x`, ẩn Transcript, Dictation Part 1–4) & **Mini-Test bấm giờ + Ước lượng điểm `0–990` + Radar 7 Part** sao cho sát phòng thi thật mà chạy mượt hoàn toàn trên trình duyệt?
   - Luồng học từ vựng chủ đề TOEIC mỗi ngày (kèm IPA, nghĩa, collocation, audio) nạp sang SM-2?

3. **Phần C — Thanh tiến độ đa tầng, Tâm lý Thích học & Kiên trì (Anti-Burnout Motivation):**
   - Cấu trúc **4 tầng tiến độ** (Mục tiêu cuối → Chặng → Bài học → Bước vi mô `3–5 phút` + *Tiếp tục ngay chỗ dở*).
   - Cơ chế giữ thói quen lành mạnh (**Daily Quest**, **Streak + Streak Freeze**, **XP/Huy hiệu gắn với chất lượng thật thay vì cày ảo**, **Lỗi sai → Thẻ SM-2**, **Dự báo ngày cán mốc 800+ / hoàn thành C++**). Đâu là bẫy tâm lý khiến người mới học nản và bỏ ở tuần 2–3, và UX phải xử lý ra sao?

4. **Phần D — Kênh Data Pipeline 1 chạm & Lộ trình chia Pha (Sprint A / Sprint B):**
   - Đề xuất cấu trúc **1 file JSON/CSV chuẩn** để Gemini & ChatGPT xuất bài học / Quiz / Từ vựng SM-2 dán 1 chạm là chạy trên ScholarOS (giữ tương thích ngược 100% với `.scholaros.json`).
   - Chia làm **Pha A (Sprint cốt lõi — ship ngay để anh dùng học mỗi ngày mượt nhất)** và **Pha B (Mở rộng nâng cao)** để không bị phình code hay quá tải giao diện.

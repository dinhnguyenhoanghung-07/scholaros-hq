# Bước 1 V3 — Phản hồi Red-Team & Thiết kế từ ChatGPT Plus (`ScholarOS Red-Team`)

- **Project URL:** `https://chatgpt.com/g/g-p-6b1e3429f7348191b6651709ee70e729-scholaros-red-team-chatgpt-plus/project`
- **Chat URL:** `https://chatgpt.com/g/g-p-6b1e3429f7348191b6651709ee70e729-scholaros-red-team-chatgpt-plus/c/6b1e481c-09a0-83ec-993f-752ae6d42043`
- **Model / Effort:** `Medium`
- **Screenshot:** `C:\Users\LAPTOP\.gemini\antigravity\brain\4cd2ac0b-e227-4c54-b253-be3580b7963f\browser_evidence\c82f2e8b-69df-4796-843c-f004f5b50551\final_step_114.png`
- **Verdict:** **CONDITIONAL APPROVAL — Đồng ý có điều kiện**

---

## Tóm tắt đầy đủ phản biện của ChatGPT Plus

### A. Phản biện Giáo trình C++ & TOEIC V3
1. **C++ V3 (8 chặng 0→7, GIỮ NGUYÊN 12 ID bài V2 để bảo toàn tiến độ):**
   - Xác định các điểm gãy Rất cao: `Vòng lặp lồng nhau → Mảng`, `Hàm → Tham chiếu → Con trỏ`, `Đệ quy & Backtracking`, `DP`; Cao: `Cài môi trường & lỗi biên dịch`, `Struct → File I/O → OOP`.
   - **6 bài đệm bắt buộc** (nhúng `AlgorithmVisualizer` trực tiếp vào bài thay vì để rời ngoài): *Mô phỏng index/off-by-one*, *Tách chương trình thành hàm nhỏ*, *Địa chỉ/bản sao/tham chiếu/vòng đời*, *Gom dữ liệu & hành vi (Struct→OOP)*, *Call stack/base case*, *Cây lời gọi -> Memoization*.
   - **Hint Ladder 3 nấc:** Mở gợi ý không trừ XP/Streak nhưng tách rõ *Giải độc lập* vs *Giải có hỗ trợ*; Đáp án hoàn chỉnh là thao tác riêng, không tự mở ở nấc 3.
   - **Bộ đề bẫy C++:** Integer division, `=` vs `==`, Off-by-one, Shadowing, Value vs Ref, UB (tuyệt đối không lấy 1 output ngẫu nhiên của `g++ -O2` làm đáp án duy nhất!), Recursion base case, Iterator invalidation.
2. **TOEIC V3 (`0 → 250 → 450 → 650 → 750 → 800+`):**
   - **Phản biện quan trọng:** Không bắt người mất gốc học thuộc hết bảng IPA rồi mới qua từ vựng/ngữ pháp — phải học **IPA + ~400 từ nền + S–V–O + Nghe câu ngắn song song ngay từ ngày đầu tiên**.
   - **TOEIC Listening Studio bắt buộc tách 3 chế độ:** `Learn Mode` (nghe lại, chỉnh tốc độ, xem transcript), `Dictation Mode` (nghe -> viết -> soi transcript & âm rơi; chấm dung sai dấu chấm/viết hoa/khoảng trắng thừa), `Exam Mode` (1.0x chuẩn, khóa tua & khóa transcript).
   - Mỗi câu quiz bẫy gắn `skillId`, `trapType`, `explanation`, lý do từng đáp án sai & link bài ôn.

### B. Động lực & Thanh tiến độ chống "Gamification rỗng"
- **Tách rạch ròi `Completion` (đã học qua) vs `Mastery` (làm độc lập không hint đạt >= 4/5 câu + qua kiểm tra lại sau >= 24h).**
- **5 tầng tiến độ:** Toàn môn -> Chặng -> Bài học -> Micro-Step đang làm (lưu nháp code/bài dở khi reload!) -> Mức làm chủ từng kỹ năng.
- **Daily Quest 3 mức độ:** `Ngày bận (5p)` / `Bình thường (20p)` / `Tăng tốc`; giữ Streak chỉ cần 1 nhiệm vụ thực chất; **Streak Freeze** (không tính là ngày học thực, múi giờ `Asia/Ho_Chi_Minh`) + **Recovery Mode 5p** khi nghỉ nhiều ngày thay vì chất đống tồn đọng gây nản.
- **Mistake Bank → SM-2 → Dot:** Deduplicate theo `questionId + skillId + trapType` (sai 10 lần không sinh 10 thẻ trùng), tuyệt đối không ghi đè `easeFactor`/`interval`/`dueAt` đang có trong ScholarOS.
- **Cảnh báo Red-Team [P1] về Score Estimator:** Thang điểm TOEIC L&R chính thức là **`10–990`** (`5–495` mỗi kỹ năng), **KHÔNG dùng công thức tuyến tính `% đúng × 990`**. Quiz ngắn chỉ hiện `% đúng` + kỹ năng yếu; Radar 7 Part chỉ tính câu làm độc lập, Part thiếu dữ liệu ghi **`N/A`** (không mặc định `0%`); Dự báo ngày về đích tính sau >= 2 tuần dữ liệu và hiển thị **khoảng thời gian**, không hứa 1 ngày cứng.

### C. Guardrails Kỹ thuật & Data Pipeline
- **Web Speech TTS Guardrails:** Feature detection, xử lý `getVoices()` + `voiceschanged`, chọn & nghe thử giọng, **Single Audio Controller** (không phát 2 audio chồng nhau, cleanup `cancel()` khi unmount), dùng Audio chuẩn (`audioUrl`) cho Exam/Mock Test chứ không thay hoàn toàn bằng TTS.
- **C++ Sandbox Guardrails [P0]:** Xác minh compiler `local-judge` cách ly tiến trình, giới hạn CPU/RAM/timeout/output, không ghép chuỗi thô vào shell command, chống vòng lặp vô hạn.
- **Bundle & Import Gate:** Tách Content Pack JSON theo chặng (lazy-load), không nhúng audio Base64 vào main bundle; Backup Gate + Schema/Zod validation + Deduplicate/Idempotency + Atomic commit + Chống XSS từ học liệu import.

### D. Chia Pha & Mở rộng Bộ Test (`TC-31..TC-60`)
- **Pha A (`A0..A5`):** `A0` Data Foundation & Backup Gate -> `A1` Learning Engine (Micro-Stepper, resume, Completion vs Mastery, lưu nháp) -> `A2` C++ Foundation -> `A3` TOEIC Foundation -> `A4` Habit Engine -> `A5` Assessment Mini-Test.
- **Pha B:** Advanced C++, Advanced Listening multi-voice, Full Mock 200 câu, Calibrated Score Estimator & Radar 7 Part, Adaptive Learning, Forecast, Weekly Study Loop.
- Bổ sung 30 Test Case mới (**`TC-31..TC-60`**) nâng tổng Acceptance Suite lên **`60/60 PASS`**.

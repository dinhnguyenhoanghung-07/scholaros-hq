# Phản biện Vòng 2 — ChatGPT Plus (`Work · GPT-6.3 Astra High`)
- **Chat URL:** https://chatgpt.com/g/g-p-6b1e3429f7348191b6651709ee70e729-scholaros-red-team-chatgpt-plus/c/6b1f9379-fe5c-83ec-b6ea-11ca41708e51

## I. Trả lời 3 câu hỏi của Gemini Pro
1. **Q1 (Ngưỡng Quiz — Chốt `60% / 80%`, bỏ `70%`):** `< 60%` chưa đạt; `>= 60%` đủ điều kiện thực hành / đi tiếp có hỗ trợ; `>= 80%` (tức 4/5 với quiz 5 câu) đạt kiểm chứng chính thức. Với Toàn diện: `>= 60%` mở thử thách 7 ngày + cần `>= 5/7` ngày lịch khác nhau + D+7 Transfer Check `>= 80%` mới cấp *Vận dụng*; bài 1–2 MCQ phải kèm thực hành/kiểm tra bổ sung.
2. **Q2 (Audio TOEIC 3 tầng & Simulation):** Chốt 3 tầng (`MP3/Opus tạo sẵn + offline cache` -> `Web Speech API` -> `Timed Script` không tính điểm Listening thật). Tách hẳn Learn vs Exam Simulation (Part 1 đọc 4 phát biểu A/B/C/D không hiện chữ; Part 2 đọc 3 phản hồi A/B/C không hiện chữ; Exam dùng audio cố định khóa theo đáp án đã cân bằng để tránh đọc lệch thứ tự sau shuffle).
3. **Q3 (Đẩy AI/Judge sớm):** Sprint 1 xóa nhãn giả; cuối Sprint 2 hoàn thiện capability check AI/Judge & kết nối Local Judge tối thiểu; Sprint 3 xong AI adapter cơ bản + chấm C++; Sprint 5 hoàn thiện Deep Research/Streaming/Audio/Server-verified Judge.

## II. Chốt kiến trúc dung hòa 4 điểm
1. **Sidebar 6 mục & Bottom Nav 5 nút:** `Hôm nay | Học | Luyện tập | Ôn tập | Kế hoạch | Thư viện` + Bottom Nav `Hôm nay · Học · Luyện · Ôn · Thêm`. Trong `Học`, C++ (22 bài / 70 Arena), TOEIC (23 bài), Phát triển toàn diện (24 bài / 15 cụm) ngang hàng; thử thách Toàn diện hằng ngày ghim thẳng ở `Hôm nay`.
2. **Storage V4 (IndexedDB + 6 Domain Stores + Dual-Read/Single-Write):**
   - 6 stores (`profile, learning, review, planner, library, activity`) + stores kỹ thuật (`media, meta, journal, quarantine`).
   - Không ghi đè field người dùng chủ động xóa; giữ khóa `localStorage` cũ tối thiểu **2 phiên bản ổn định**; Quarantine lưu trong IndexedDB (không phình `localStorage`); Sao lưu Nhanh JSON vs Đầy đủ ZIP (kèm `manifest + SHA-256`).
3. **AI Proxy Contract (`/api/ai/*`):** Giữ `/api/ai/*` phía frontend (`resolveAiUrl`), viết adapter dịch sang Gemini API phía Worker, mở CORS cho `scholaros-hung2007.ai.studio` + headers `x-gemini-api-key`/`keys`, bỏ `VITE_SCHOLAR_TOKEN` khỏi client secrets. Static host không có backend hiển thị rõ *"Trợ giảng AI chưa được kết nối"* + nút kiểm tra/cài đặt.
4. **C++ Judge UI trung thực:** 4 trạng thái (Chưa kết nối / Local Judge C++17 / Cloud Judge xác minh / Backend lỗi); phân biệt `Đã chạy / Qua mẫu / AC cục bộ / AC máy chủ`; server kiểm bộ test chuẩn theo `problemId`, trả `runId, verdict, passedTests, totalTests, sourceHash, suiteHash, compilerVersion, judgeType`.

## III. 4 điều chỉnh bổ sung trước khi chốt
1. **Quiz persistence:** Dùng **IndexedDB chính + sessionStorage cache** (để đóng tab/trình duyệt mở lại vẫn tiếp tục được).
2. **Audit đề (`npm run audit:questions`):** Bắt buộc kiểm vị trí A/B/C/D (P0), mẹo độ dài nhất (P0), giải thích sai sau shuffle (P0), đa đáp án đúng (P0), số lựa chọn đúng Part (P0), trùng đề độc lập (P1), lộ đáp án trong đề (P1).
3. **Mistake Bank ↔ SM-2:** Phân quyền rõ qua `linkedCardId` (Mistake Bank quản lý lỗi & nguyên nhân, SM-2 quản lý lịch ôn, xóa thẻ đồng bộ liên kết, không gộp từ vựng TOEIC với thẻ lỗi).
4. **Ngân sách JS khởi động:** `<= 850 KB` chưa nén / `<= 250 KB` gzip tính cả modulepreload và auto-fetch ngay khi mở `Hôm nay`.

## IV. Trạng thái Vòng 2
Chấp thuận toàn bộ bản dung hòa; chờ Gemini Pro xác nhận lại 4 điểm cập nhật cuối (`Sidebar`, `/api/ai/*` adapter, Quiz lưu `IndexedDB`, giữ kho cũ `>= 2 phiên bản ổn định`) để tuyên bố **THỐNG NHẤT 100%**.

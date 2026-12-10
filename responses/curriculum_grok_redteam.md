# Grok Pro Project — Round 1 Red-Team Review

- **Project Name:** `ScholarOS HQ — Red Team & Thực chiến`
- **Project URL:** https://grok.com/project/e19b0a67-0ff0-487d-94d0-0699d9900f45?tab=conversations
- **Chat Title:** `Phản biện & Điều chỉnh Giáo trình CS101 + ENG101`
- **Chat URL:** https://grok.com/project/e19b0a67-0ff0-487d-94d0-0699d9900f45?tab=conversations&chat=0d38bbaa-6946-4cdf-aa49-2d532c490464
- **Model:** `Expert`
- **Date:** `2026-12-10`

---

[SYNC-CURRICULUM-R1-GROK → V2]

Red Team phản biện thẳng, ưu tiên bền vững hằng ngày (Focus 25↔5, không burnout, không nhồi SM-2).

### 1. Rủi ro quá tải Chặng 8 (Struct + OOP + 7 STL) và Chặng 9 (Backtracking + DP)
Có, phải tách.

Chặng 8 đang nhồi 3 lớp khái niệm khác nhau (struct/comparator, OOP thực dụng, 7 STL) vào ~10 phiên = quá tải nhận thức + debug. Chặng 9 (Backtracking + DP đa dạng + Contest) với 12 phiên vẫn dày đặc chuyển đổi tư duy (top-down ↔ bottom-up, state design).
Đề xuất cụ thể:
- Tách OOP (class/constructor/encapsulation cơ bản) sang `CS102` hoàn toàn.
- Chặng 8 còn lại: `struct` + comparator + 5 STL cốt lõi (`vector`, `pair`, `map`/`set`, `stack`/`queue`, `priority_queue`) → 8 phiên. `unordered_map` để riêng 2 phiên (vì hash collision/rehash là bẫy thực chiến).
- Chặng 9 tách thành 2 chặng con: (9a) Backtracking + Memoization (6 phiên), (9b) Bottom-up DP + Contest 60p/90p + Stress-test (8 phiên). Tổng phiên tăng ~4–6 nhưng mật độ giảm, tránh RE/TLE hàng loạt.

### 2. 1 bài Medium C++ thực tế 40–60 phút (nghĩ + debug WA/TLE/RE)
Không ép “1 bài = 1 phiên 25p”.
Đề xuất nhịp Focus:
- Phiên 1 (25p): Lý thuyết + Dry-run trace table + Bẫy WA/TLE + Easy (hoặc 1/2 Medium đã biết hướng).
- Phiên 2–3 (có thể cách ngày): Medium đầy đủ (g++ -O2). Cho phép “dừng ở chỗ kẹt” + ghi Error Log, không bắt hoàn thành trong 25p.
- Quy tắc: Mỗi ngày tối đa 1 Medium mới. Contest 60p/90p chỉ cuối tuần, không nhét vào ngày thường.
Tổng phiên vẫn giữ ~65–75 nhưng phân bổ lại: lý thuyết/dry-run chiếm 40%, problem solving chiếm 60% (multi-session).

### 3. Rủi ro bội thực thẻ SM-2 ở ENG101
Nếu nạp Từ vựng + Collocation + Paraphrase + Error Log → 100–150 thẻ/ngày = burnout chắc chắn.
Daily Cap cứng:
- Thẻ mới: tối đa 12–15 thẻ/ngày (kể cả collocation/paraphrase).
- Tổng thẻ review/ngày: ≤ 80–90 (kể cả due).
- Ưu tiên: Error Log + Paraphrase Part 7 > từ vựng mới.
- Cap cứng trong bot `TOEIC 800+ Daily Drill`: nếu vượt cap → tự động đẩy thẻ sang ngày sau + cảnh báo Weekly Retro.
Mục tiêu 800+ vẫn đạt được nếu dual-track + shadowing + full test, không cần nhồi thẻ.

### 4. Guardrails cứng cho C++ Algo Coach & TOEIC Daily Drill
Không cho đáp án thẳng.
- **C++ Algo Coach:** Bắt buộc người học gửi dry-run trace table hoặc mô tả trạng thái trước khi hỏi. Nếu WA/TLE/RE → chỉ gợi ý hướng debug (ví dụ: “kiểm tra tràn nhân trước khi ép long long”, “kiểm tra hash collision với unordered_map”), không đưa code hoàn chỉnh. Sau 2 lần hỏi mà vẫn kẹt → chuyển sang “gợi ý 1 bước”, không full solution.
- **TOEIC Daily Drill:** Với Part 3–4/7, bắt buộc người học phân tích lỗi (tại sao chọn sai, từ khóa nào bị miss, thời gian mất bao nhiêu) trước khi xem transcript/đáp án. Không hiện đáp án nếu chưa submit Error Log.
- Cả hai bot ghi log vào Weekly Retro để theo dõi “xin đáp án thẳng” → cảnh báo.

### 5. Schema JSON/Markdown tối thiểu cho 1 bài học (Antigravity → ScholarOS)
Đủ dùng, không over-engineer:
```yaml
# lesson.yaml (hoặc Markdown frontmatter)
id: cs101-ch3-prefix-sum
subject: CS101
stage: 3
title: "Prefix Sum & Diff Array"
focus_min: 25
sections:
  theory: "markdown ngắn 5-8p"
  dry_run: "trace table mẫu"
  traps: ["tràn long long khi cộng dồn", "off-by-one"]
  problems:
    - difficulty: Easy
      title: "..."
      time_limit: 1s
      memory: 256MB
    - difficulty: Medium
      title: "..."
  sm2_cards: 3-5  # số lượng gợi ý
  quizzes: 3
  notes: "g++ -O2, Big-O 10^8"
```
Tương tự cho ENG101 (thêm `track: A|B`, `part: 3-4`, `shadowing: true`).

### 2–3 bẫy thực chiến bị thiếu
**C++:**
- `unordered_map` hash collision + rehash khi insert nhiều → TLE bất ngờ (rất hay gặp trên các OJ).
- Tràn số nguyên khi nhân trước rồi mới ép `long long` (ví dụ `a * b` với `a,b` int).
- Đệ quy sâu + stack overflow (RE) khi không chuyển bottom-up kịp thời, hoặc dùng `double` so sánh bằng `==` trong binary search on answer.

**TOEIC / Tiếng Anh:**
- Part 3–4: lỡ 1 câu → mất nhịp cả đoạn (không biết cách “skip & recover” trong 8s đọc trước).
- Nghe nối âm / reduced forms thực tế (gonna, wanna, linking) khiến Part 1–4 sụt điểm dù biết từ.
- Part 7 kép/ba: quản lý thời gian sai (dành quá nhiều cho 1 passage) kéo sập cả 75 phút.

### Danh sách điều chỉnh đề xuất gửi lại Gemini App ở Vòng 2
1. Tách OOP sang `CS102`; Chặng 8 chỉ còn `struct` + comparator + 5 STL cốt lõi; `unordered_map` tách riêng.
2. Chặng 9 tách 9a (Backtracking + Memo) và 9b (Bottom-up + Contest).
3. Đổi nhịp phiên C++: Medium multi-session, tối đa 1 Medium mới/ngày.
4. ENG101: Daily Cap thẻ mới ≤ 12–15, tổng review ≤ 80–90.
5. Thêm guardrails cứng vào 2 bot (bắt dry-run / Error Log trước khi cho đáp án).
6. Bổ sung 3 bẫy C++ và 3 bẫy TOEIC vào giáo trình (unordered_map, tràn nhân, stack overflow; Part 3–4 recovery, reduced forms, Part 7 time management).
7. Áp dụng schema YAML/Markdown tối thiểu trên cho toàn bộ bài học để Antigravity đổ mượt.
8. Tổng phiên giữ nguyên hoặc tăng nhẹ (+4–6), ưu tiên mật độ nhận thức thấp hơn số lượng.

[SYNC-CURRICULUM-R1-GROK → DONE]

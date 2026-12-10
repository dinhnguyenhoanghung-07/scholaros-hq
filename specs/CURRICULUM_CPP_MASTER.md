# Master Curriculum Spec — C++ (`CS101` · Đồng thuận V2 Locked)

- **Mã hiệu đồng bộ:** `[SYNC-CURRICULUM-V2-FINAL → LOCKED]` (`10/12/2026`)
- **Kiến trúc & Sư phạm:** Gemini App Notebook — *ScholarOS HQ — Kiến trúc & Giáo trình*
- **Phản biện Thực chiến:** Grok Pro Project — *ScholarOS HQ — Red Team & Thực chiến*
- **Trạng thái tích hợp:** Spec chuẩn hóa sẵn sàng cho ScholarOS (`scholaros-hq`) & Phòng luyện `g++ -O2`; **chưa tự động ghi đè code dữ liệu môn học cho đến khi anh xác nhận triển khai.**

---

## 1. Phạm vi & Triết lý Đào tạo

- **Mục tiêu khóa chặt:** Đi từ mất gốc hoàn toàn đến giải thành thạo thuật toán thực chiến, tự viết **Dry-run Trace Table**, đọc hiểu lỗi **WA / TLE / RE / MLE**, và đạt **45+ bài AC** trên trình chấm `g++ -O2 -std=c++17`.
- **Cắt tải nhận thức (theo đề xuất Grok Red Team):** Toàn bộ phần Lập trình Hướng đối tượng (OOP: `class`, constructor, encapsulation, kế thừa, đa hình) **tách hoàn toàn sang `CS102`**. Chặng 8 và Chặng 9 được chia nhỏ để giảm sốc khi học.

---

## 2. Nhịp học Multi-Session (Chuẩn Focus 25↔5)

Không ép giải trọn vẹn 1 bài Medium trong đúng 1 phiên 25 phút (vì thực tế cần 40–60 phút gồm suy nghĩ + debug `WA/TLE/RE`):

| Loại phiên | Thời lượng | Hoạt động cốt lõi | Kỷ luật chống Burnout |
|---|---|---|---|
| **Phiên 1 (Nền & Easy)** | `25p` + `5p nghỉ` | Lý thuyết cô đọng (KaTeX + code mẫu) + Dry-run Trace Table + Phân tích bẫy thực chiến + 1 bài **Easy** (`g++ -O2`). | Bắt buộc tự chạy tay Trace Table trước khi bấm Chạy code. |
| **Phiên 2–3 (Medium Multi-Session)** | `25p/phiên` (có thể cách ngày) | Đọc hiểu đề, thiết kế thuật toán, code & debug trọn vẹn 1 bài **Medium** (`g++ -O2`). | **Tối đa 1 bài Medium mới/ngày.** Được phép dừng tại điểm kẹt & ghi Error Log, không gò ép xong trong 1 phiên. |
| **Contest cuối tuần** | `60p` / `90p` | Mô phỏng phòng thi sau các mốc Chặng 3, 6, 8b, 9b + thực hành Stress-testing. | Chỉ tổ chức cuối tuần, không nhồi vào ngày học thường. |

---

## 3. Lộ trình 11 Tiểu Chặng (`Chặng 1 → 9b`, 69 phiên + 3–6 phiên Contest = 72–75 phiên)

| Chặng | Nội dung cốt lõi (Khớp 45+ bài ScholarOS) | Phiên Focus (25↔5) | Bẫy thực chiến bắt buộc học | Tiêu chí qua chặng (Rubric 10) |
|---|---|---:|---|---|
| **Chặng 1 · Biến, I/O & Rẽ nhánh** | Kiểu dữ liệu (`int`, `long long`, `double`), Fast I/O (`sync_with_stdio(0); cin.tie(0)`), `if/else`, `switch`. | 5 | `endl` gây TLE; tràn nhân `int * int` trước khi ép `long long` (`1LL * a * b`); chia nguyên mất phần thập phân. | **≥ 8/10:** AC 100% bài Easy; không dính lỗi tràn số trong Quiz trace. |
| **Chặng 2 · Vòng lặp, Hàm & Bộ nhớ** | `for/while`, hàm, phạm vi biến (Stack vs Global), tham chiếu `&`, đọc hiểu địa chỉ con trỏ `*` cơ bản. | 6 | Khai báo mảng `> 10^6` trong `main()` gây Stack Overflow; truyền `vector`/`string` theo giá trị gây copy O(N) dẫn đến TLE. | **≥ 8/10:** Viết hàm sạch dùng `&`; giải thích đúng Stack vs Global. |
| **Chặng 3 · Mảng 1D, Big-O & Prefix Sum** | Mảng 1D, Frequency Array, Big-O thực chiến (quy tắc `10^8` phép tính/s), Prefix Sum 1D & Difference Array. | 7 | Truy cập ngoài biên `a[-1]` / `a[n]` gây RE/WA ngầm; quên 1-based indexing khi tính `P[R] - P[L-1]`. | **≥ 8/10:** Đoán đúng Big-O từ giới hạn N; AC bài Prefix Sum Medium. |
| **Chặng 4 · Ma trận, Chuỗi & Binary Search** | Mảng 2D (`dx, dy`), Prefix Sum 2D, `std::string`, Binary Search chuẩn & Binary Search on Answer. | 8 | Quên `cin.ignore()` trước `getline`; lặp vô hạn `l = mid` trong BS; so sánh `double ==` trong BS on Answer (phải dùng 60–100 vòng lặp cố định hoặc `epsilon = 1e-9`). | **≥ 8/10:** AC tối thiểu 2 bài BS on Answer; không lỗi lặp vô hạn. |
| **Chặng 5 · Bitwise & Đệ quy** | Phép toán bit (`&`, `\|`, `^`, `<<`, `>>`), bitmask tập con (`N ≤ 20`), đệ quy, cây đệ quy & đọc lỗi RE. | 6 | Thứ tự ưu tiên toán tử bit thấp hơn `==` (phải ngoặc `(mask & (1 << i))`); Stack Overflow khi đệ quy sâu (`> 10^5` tầng); quên Base Case. | **≥ 8/10:** Vẽ cây đệ quy & tránh lỗi Stack Overflow / ưu tiên toán tử bit. |
| **Chặng 6 · Two Pointers & Sliding Window** | 2 con trỏ ngược chiều/cùng chiều, cửa sổ trượt cố định & co giãn, tối ưu `O(N^2) → O(N)`. | 7 | Áp dụng Sliding Window lên mảng có số âm (phá vỡ tính đơn điệu); sai điều kiện co cửa sổ khiến bỏ sót đáp án. | **≥ 8/10:** Chứng minh được bất biến vòng lặp & AC 2 bài Medium. |
| **Chặng 7 · Chuỗi nâng cao** | Chuẩn hóa chuỗi, `stringstream`, Polynomial Rolling Hash (chọn Base/Mod chuẩn). | 6 | Ký tự `\r\n` cuối dòng trên file test gây WA; trùng Hash (Collision) khi dùng 1 Mod nhỏ; quên xử lý số âm khi trừ modulo `(a - b + MOD) % MOD`. | **≥ 8/10:** Cài đặt sạch Rolling Hash so khớp chuỗi con O(1). |
| **Chặng 8a · `struct` & 5 STL cốt lõi** | `struct` + lambda comparator; 5 STL lõi: `vector`, `pair`, `map`/`set`, `stack`/`queue`, `priority_queue`. | 8 | Comparator không thỏa Strict Weak Ordering (dùng `<=` thay vì `<`) gây RE; gọi `pq.top()` / `st.top()` khi rỗng. | **≥ 8/10:** Chọn đúng container + Big-O trong 15s; AC 3 bài dùng STL. |
| **Chặng 8b · Hash Table & `unordered_map`** | Cơ chế băm, `unordered_map` / `unordered_set`, `reserve()`, `max_load_factor()`, Custom Hash (`splitmix64`) chống hack. | 2 | `unordered_map` dính Hash Collision / Rehash gây TLE `O(N^2)` trên test ác ý; quên dùng `std::map` khi cần thứ tự. | **≥ 8/10:** Phân biệt rõ khi nào dùng `map` vs `unordered_map` + gắn Custom Hash. |
| **Chặng 9a · Backtracking & Memoization** | Sinh hoán vị/tổ hợp, N-Queens, nhánh cận cơ bản, chuyển Đệ quy sang Đệ quy có nhớ (Top-down DP). | 6 | Quên hoàn tác trạng thái (unmark `visited`) sau lời gọi đệ quy; khởi tạo `memo` bằng `0` trùng giá trị hợp lệ (phải dùng `-1`). | **≥ 8/10:** Vẽ cây tìm kiếm + chuyển thành công 2 bài sang Memoization. |
| **Chặng 9b · Bottom-up DP, Stress-test & Contest** | State / Transition / Base Case (Knapsack 0/1, LIS, LCS, Grid DP); Stress-testing sinh test ngẫu nhiên; Contest 60p/90p. | 8 | Sai thứ tự duyệt vòng lặp (Knapsack 1D duyệt xuôi thành Unbounded); tràn bộ nhớ bảng 2D khi N, W lớn; không tách được code trâu để stress-test. | **≥ 8/10:** Tự định nghĩa `dp[]` bằng lời trước khi code; hoàn thành 1 Contest 90p đạt `≥ 70%` điểm. |
| **TỔNG CS101** | **11 tiểu chặng (1 → 9b)** | **69 (+3–6 Contest)** | Bao phủ trọn bộ bẫy `WA / TLE / RE / MLE` thực chiến `g++ -O2`. | Trung bình Rubric `≥ 8.0/10` & `≥ 45` bài AC. |

---

## 4. Guardrails Chống Lệ Thuộc AI (`C++ Algo Coach · strict_v2`)

1. **Entry Gate bắt buộc:** Trước khi hỏi gợi ý/debug, người học phải gửi kèm:
   - Bảng Dry-run Trace Table với 1 test nhỏ, **HOẶC**
   - Mã lỗi (`WA`/`TLE`/`RE`) + giả thuyết tự đoán nguyên nhân.
2. **Thang gợi ý 3 nấc (Hint Ladder):**
   - *Nấc 1:* Hỏi ngược kiểu Socratic hoặc chỉ vùng nghi vấn (tràn nhân, thiếu `reserve()`, sai bất biến...).
   - *Nấc 2 (còn kẹt):* Đưa đúng 1 test case biên nhỏ làm sập code hiện tại để tự chạy tay.
   - *Nấc 3 (sau 2 lần vẫn kẹt):* Mở đúng 1 bước logic kế tiếp bằng 3–5 dòng mã giả.
3. **Cấm tuyệt đối:** Không đưa full solution hay sửa hộ toàn bộ file trước khi người học báo **AC** trên `g++ -O2`. Chỉ mở khóa **Code Review & Tối ưu** sau khi đã AC.

---

## 5. Schema Dữ liệu Chuẩn Hóa (`lesson.yaml` V2)

```yaml
schema_version: "2.0"
id: "CS101-S08B-L01"                  # Quy ước: {SUBJECT}-S{STAGE}-L{NUM}
subject: "CS101"
stage: "8b"                           # "1".."9b"
title: "Hash Table & Bẫy unordered_map trong g++ -O2"
lesson_type: "theory_easy"            # "theory_easy" | "medium_drill" | "contest"
prerequisite_ids: ["CS101-S08A-L04"]
focus_min: 25
session_count: 2
daily_cap_tag: "core"                 # "error_log" | "core"
eng_meta: null
sections:
  theory: "Markdown + KaTeX + Code chuẩn C++17/20"
  dry_run: "Trace table chạy tay từng bước"
  traps:
    - "unordered_map hash collision gây TLE O(N^2)"
    - "Quên reserve() gây rehash liên tục"
  problems:
    - problem_id: "CPP-HASH-01"
      difficulty: "easy"              # "easy" | "medium" | "contest"
      judge_flags: "g++ -O2 -std=c++17"
  sm2_cards:
    - front: "Khi nào unordered_map bị TLE O(N^2) và cách chống?"
      back: "Khi test gây trùng bucket (hash collision). Chống bằng Custom Hash (splitmix64) hoặc chuyển sang std::map."
      tag: "core"
  quizzes:
    - question: "Đoạn code dùng unordered_map<int,int> với N = 2e5 bị TLE, nguyên nhân khả dĩ nhất?"
      options: ["A. Tràn int", "B. Hash collision / Rehash", "C. Thiếu fast I/O", "D. Stack overflow"]
      answer: "B"
  notes: "Liên kết Khoanh vùng 3D / Hỏi Em (Alt+S)"
pass_rubric_10:
  min_score: 8.0
  criteria: ["Dry-run đúng", "AC không dính bẫy", ">=80% Quiz"]
bot_handoff:
  target_bot: "cpp_algo_coach"
  guardrail_mode: "strict_v2"
```

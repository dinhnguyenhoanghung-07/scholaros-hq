# Gemini App Notebook — Round 2 Final Consensus (`[SYNC-CURRICULUM-V2-FINAL → LOCKED]`)

- **Notebook Name:** `ScholarOS HQ — Kiến trúc & Giáo trình`
- **Notebook URL:** https://gemini.google.com/notebook/dd4de890-177d-4d2c-8894-edcefcd6e1d9
- **Chat URL:** https://gemini.google.com/app/db49f1fb9b925c24
- **Model / Mode:** `Gemini · Neon`
- **Date:** `2026-12-10`

---

[SYNC-CURRICULUM-R2-FINAL] — ĐỐI CHIẾU PHẢN BIỆN & CHỐT MASTER CURRICULUM V2

**Phản hồi nhanh tới Grok Pro (Red Team & Thực chiến):**
- **Đồng thuận 100% với cả 6 điểm phản biện:** tách OOP sang `CS102`, tách `unordered_map` và tách Chặng 9a/9b giúp giảm tải nhận thức rõ rệt; nhịp multi-session (tối đa 1 Medium mới/ngày) và Daily Cap SM-2 (12–15 mới / $\le 90$ review) thực tế với quỹ thời gian sinh viên.
- **Bổ sung tinh chỉnh nhẹ từ góc độ Sư phạm (Gemini):**
  1. Trong `C++ Algo Coach`, bổ sung **Thang gợi ý 3 nấc (Hint Ladder)** thay vì chặn cứng vô thời hạn để tránh sinh viên kẹt quá 45 phút gây nản bỏ cuộc (nhưng vẫn giữ nguyên luật cấm đưa full code trước khi AC).
  2. Trong Schema bài học, bổ sung `prerequisite_ids`, `lesson_type`, `session_count`, `daily_cap_tag` và `pass_rubric_10` để Antigravity IDE tự động khóa/mở chặng và tính tải SM-2 mà không cần hard-code.

---

#### 1. BẢNG CẤU TRÚC GIÁO TRÌNH CUỐI CÙNG — C++ (`CS101`)
**Phạm vi khóa chặt:** Mất gốc $\rightarrow$ Thuật toán thực chiến & chấm `g++ -O2` (45+ bài). Cắt toàn bộ OOP (`class`, kế thừa, đa hình) chuyển sang `CS102`.

**Nhịp học chuẩn (Multi-Session Rhythm)**
- **Phiên 1 (25p):** Lý thuyết cô đọng (KaTeX/Code) + Dry-run Trace Table + Bẫy WA/TLE/RE + 1 bài Easy (`g++ -O2`).
- **Phiên 2–3 (25p/phiên, có thể cách ngày):** Giải trọn vẹn 1 bài Medium (`g++ -O2`), **tối đa 1 bài Medium mới/ngày**.
- **Cuối tuần (60p / 90p):** Contest mô phỏng phòng thi (sau các mốc Chặng 3, 6, 8b, 9b).

| Chặng | Nội dung cốt lõi (Khớp 45+ bài ScholarOS) | Phiên Focus (25↔5) | Bẫy thực chiến bắt buộc học | Tiêu chí qua chặng (Rubric 10) |
|---|---|---|---|---|
| **Chặng 1 · Biến, I/O & Rẽ nhánh** | Kiểu dữ liệu (`int`, `long long`, `double`), Fast I/O (`sync_with_stdio(0); cin.tie(0)`), `if/else`, `switch`. | 5 | `endl` gây TLE; tràn nhân `int * int` trước khi ép `long long` (`1LL * a * b`); chia nguyên mất phần thập phân. | $\ge 8/10$: AC 100% bài Easy; không dính lỗi tràn số trong Quiz trace. |
| **Chặng 2 · Vòng lặp, Hàm & Bộ nhớ** | `for/while`, hàm, phạm vi biến (Stack vs Global), tham chiếu `&`, đọc hiểu địa chỉ con trỏ `*` cơ bản. | 6 | Khai báo mảng $> 10^6$ trong `main()` gây Stack Overflow; truyền `vector`/`string` theo giá trị gây copy $O(N)$ dẫn đến TLE. | $\ge 8/10$: Viết hàm sạch dùng `&`; giải thích đúng Stack vs Global. |
| **Chặng 3 · Mảng 1D, Big-O & Prefix Sum** | Mảng 1D, Frequency Array, Big-O thực chiến (quy tắc $10^8$ phép tính/s), Prefix Sum 1D & Difference Array. | 7 | Truy cập ngoài biên `a[-1]` / `a[n]` gây RE/WA ngầm; quên 1-based indexing khi tính $P[R] - P[L-1]$. | $\ge 8/10$: Đoán đúng Big-O từ giới hạn $N$; AC bài Prefix Sum Medium. |
| **Chặng 4 · Ma trận, Chuỗi & Binary Search** | Mảng 2D (`dx, dy`), Prefix Sum 2D, `std::string`, Binary Search chuẩn & BS on Answer. | 8 | Quên `cin.ignore()` trước `getline`; lặp vô hạn `l = mid` trong BS; so sánh `double ==` trong BS on Answer (phải dùng số vòng lặp cố định 60–100 hoặc $\epsilon = 10^{-9}$). | $\ge 8/10$: AC tối thiểu 2 bài BS on Answer; không bị lỗi vòng lặp vô hạn. |
| **Chặng 5 · Bitwise & Đệ quy** | Phép toán bit (`& \| ^ << >>`), bitmask tập con ($N \le 20$), đệ quy, cây đệ quy & đọc lỗi RE. | 6 | Thứ tự ưu tiên toán tử bit thấp hơn `==` (phải ngoặc `(mask & (1 << i))`); Stack Overflow khi đệ quy sâu ($> 10^5$ tầng); quên Base Case. | $\ge 8/10$: Vẽ cây đệ quy & tránh lỗi Stack Overflow / toán tử bit. |
| **Chặng 6 · Two Pointers & Sliding Window** | 2 con trỏ ngược chiều/cùng chiều, cửa sổ trượt cố định & co giãn, tối ưu $O(N^2) \rightarrow O(N)$. | 7 | Áp dụng Sliding Window lên mảng có số âm (phá vỡ tính đơn điệu); sai điều kiện co cửa sổ khiến bỏ sót đáp án. | $\ge 8/10$: Chứng minh được bất biến vòng lặp & AC 2 bài Medium. |
| **Chặng 7 · Chuỗi nâng cao** | Chuẩn hóa chuỗi, `stringstream`, Polynomial Rolling Hash (chọn Base/Mod chuẩn). | 6 | Ký tự `\r\n` cuối dòng trên file test gây WA; trùng Hash (Collision) khi dùng 1 Mod nhỏ; quên xử lý số âm khi trừ modulo `(a - b + MOD) % MOD`. | $\ge 8/10$: Cài đặt sạch Rolling Hash so khớp chuỗi con $O(1)$. |
| **Chặng 8a · `struct` & 5 STL cốt lõi** | `struct` + lambda comparator, 5 STL lõi: `vector`, `pair`, `map`/`set`, `stack`/`queue`, `priority_queue`. | 8 | Comparator không thỏa Strict Weak Ordering (dùng `<=` thay vì `<`) gây RE; gọi `pq.top()` / `st.top()` khi rỗng. | $\ge 8/10$: Chọn đúng container + Big-O trong 15s; AC 3 bài dùng STL. |
| **Chặng 8b · Hash Table & `unordered_map`** | Cơ chế băm, `unordered_map` / `unordered_set`, `reserve()`, `max_load_factor()`, Custom Hash chống hack. | 2 | `unordered_map` dính Hash Collision / Rehash gây TLE $O(N^2)$ trên bộ test ác ý; quên dùng `map` khi cần thứ tự. | $\ge 8/10$: Biết khi nào dùng `map` vs `unordered_map` + gắn Custom Hash. |
| **Chặng 9a · Backtracking & Memoization** | Sinh hoán vị/tổ hợp, N-Queens, nhánh cận cơ bản, chuyển Đệ quy sang Đệ quy có nhớ (Top-down DP). | 6 | Quên hoàn tác trạng thái (unmark `visited`) sau lời gọi đệ quy; khởi tạo mảng `memo` bằng `0` trùng với giá trị hợp lệ (phải dùng `-1`). | $\ge 8/10$: Vẽ cây tìm kiếm + chuyển thành công 2 bài sang Memoization. |
| **Chặng 9b · Bottom-up DP, Stress-test & Contest** | Tư duy State/Transition/Base Case (Knapsack 0/1, LIS, LCS, Grid DP); Stress-testing sinh test ngẫu nhiên; Contest 60p/90p. | 8 | Sai thứ tự duyệt vòng lặp (Knapsack 1D duyệt xuôi thành Unbounded); tràn bộ nhớ bảng 2D khi $N, W$ lớn; không tách được code trâu để stress-test. | $\ge 8/10$: Tự định nghĩa `dp[]` bằng lời trước khi code; hoàn thành 1 Contest 90p đạt $\ge 70\%$ điểm. |
| **TỔNG CS101** | **11 tiểu chặng (1 $\rightarrow$ 9b)** | **69 phiên (+3–6 phiên Contest cuối tuần = 72–75 phiên)** | Bao phủ trọn bộ lỗi WA / TLE / RE / MLE thực chiến `g++ -O2`. | Đạt chứng nhận nội bộ CS101: Trung bình Rubric $\ge 8.0/10$ & $\ge 45$ bài AC. |

---

#### 2. BẢNG CẤU TRÚC GIÁO TRÌNH CUỐI CÙNG — TIẾNG ANH & TOEIC (`ENG101`)
**Cơ chế khóa cứng SM-2 (Anti-Burnout Daily Cap):**
- **Thẻ mới tối đa:** **12–15 thẻ/ngày** (tính gộp Từ vựng + Collocation + Paraphrase).
- **Tổng thẻ ôn (Review) tối đa:** **$\le 80$–$90$ thẻ/ngày**.
- **Thứ tự ưu tiên hàng đợi:** Error Log (sai đề thật) $>$ Paraphrase Part 7 $>$ Collocation Part 5–6 $>$ Từ vựng mới. Nếu vượt trần, hệ thống tự động đẩy phần dư sang ngày hôm sau.

| Chặng & Mục tiêu | Track A: Nền tảng & Phản xạ (Rubric 10) | Track B: Chiến thuật TOEIC 0 → 800+ | Phiên Focus (25↔5) | Chiến thuật Nghe/Đọc & Tiêu chí lên chặng |
|---|---|---|---|---|
| **Chặng 1 · 0 $\rightarrow$ 450 (Phá băng mất gốc)** | • 44 âm IPA, âm cuối `-s/-ed`, nối âm cơ bản.<br>• Cấu trúc câu đơn S-V-O, 6 thì cốt lõi.<br>• **Nói:** Read a text aloud (trọng âm & ngắt nghỉ). | • 300 từ vựng sinh hoạt & công sở lõi.<br>• Part 1 (tranh người/vật) & Part 2 (câu hỏi Wh- thẳng).<br>• Nhận diện từ loại (N/V/Adj/Adv) Part 5. | 20 | **Chiến thuật:** Nghe lặp 3 bước (Nghe mù $\rightarrow$ Đọc script $\rightarrow$ Shadowing 0.9x).<br>**Lên chặng:** Mock Test $\ge 450$ + Nói Rubric $\ge 7.0/10$. |
| **Chặng 2 · 450 $\rightarrow$ 650 (Khung ngữ pháp & Phản xạ)** | • Câu phức, mệnh đề quan hệ, bị động, so sánh.<br>• Nghe thực tế: Nối âm & Reduced forms (*gonna, wanna, should've, didja*).<br>• **Nói:** Describe a picture (từ vựng + câu hoàn chỉnh). | • 600 từ vựng TOEIC theo 12 chủ đề công sở.<br>• Bẫy Part 5 (liên từ vs giới từ, chia thì).<br>• Part 2 (câu trả lời gián tiếp) & Part 3–4 (đọc trước câu hỏi trong 8 giây). | 25 | **Chiến thuật:** Bắt đầu áp dụng **"Skip & Recover"** ở Part 3–4 (lỡ 1 câu lập tức bỏ qua, dồn mắt sang nhóm câu kế để không sập domino).<br>**Lên chặng:** Mock Test $\ge 650$ + Nói Rubric $\ge 7.5/10$. |
| **Chặng 3 · 650 $\rightarrow$ 750 (Tăng tốc Paraphrase)** | • Làm quen giọng Anh–Úc–Canada.<br>• Shadowing tốc độ 1.0x–1.1x hội thoại công sở.<br>• **Nói:** Respond to questions (chuỗi 3 câu hỏi ứng dụng/phỏng vấn). | • Vốn từ 800+ & bảng Paraphrase cốt lõi.<br>• Part 6 (điền câu theo mạch văn).<br>• Part 7 (Skimming/Scanning đoạn đơn + đoạn kép, xử lý NOT/TRUE & suy luận Imply). | 25 | **Chiến thuật:** Đọc câu hỏi trước $\rightarrow$ quét từ khóa chuyển nghĩa (Paraphrase), tuyệt đối không dịch từng từ sang tiếng Việt.<br>**Lên chặng:** Mock Test $\ge 750$ + Nói Rubric $\ge 8.0/10$. |
| **Chặng 4 · 750 $\rightarrow$ 800+ (Phòng thi & Giao tiếp tự tin)** | • Phản xạ trình bày quan điểm (*Express an opinion*) & đề xuất giải pháp (*Propose a solution*) trong 60s.<br>• Full bài TOEIC Speaking mô phỏng. | • Quản lý 75 phút Reading phòng thi: Part 5 (10p) $\rightarrow$ Part 6 (8p) $\rightarrow$ Part 7 đơn (25p) $\rightarrow$ Part 7 kép/ba (30p) $\rightarrow$ Kiểm tra/tô (2p).<br>• Giải Full Test 120p + nạp Error Log vào SM-2. | 20 | **Chiến thuật:** Cắt lỗ thời gian ở câu Part 7 quá khó (khoanh tạm, không để cháy 15 câu cuối); nạp 100% lỗi sai vào SM-2 ưu tiên cao nhất.<br>**Tốt nghiệp:** 2 Full Test liên tiếp $\ge 800$ (L $\ge 420$, R $\ge 380$) + Nói Rubric $\ge 8.5/10$. |

---

#### 3. SCHEMA DỮ LIỆU CHUẨN CUỐI CÙNG (`lesson.yaml` / Markdown Frontmatter)

```yaml
schema_version: "2.0"
id: "CS101-S08B-L01"                  # Quy ước: {SUBJECT}-S{STAGE}-L{NUM}
subject: "CS101"                      # "CS101" | "ENG101"
stage: "8b"                           # "1".."9b" (CS101) | "1".."4" (ENG101)
title: "Hash Table & Bẫy unordered_map trong g++ -O2"
lesson_type: "theory_easy"            # "theory_easy" | "medium_drill" | "contest" | "speaking_rubric" | "mock_test"
prerequisite_ids: ["CS101-S08A-L04"]  # Tự động mở khóa bài học trên ScholarOS
focus_min: 25                         # Luôn chuẩn hóa theo nhịp 25<->5
session_count: 2                      # Số phiên Focus dự kiến (1 cho Easy, 2-3 cho Medium)
daily_cap_tag: "core"                 # SM-2 priority: "error_log" | "paraphrase" | "collocation" | "core"

eng_meta:
  track: null                         # "A" | "B" | "AB"
  part: null                          # "P1".."P7" | "SPEAKING" | "IPA"
  shadowing:
    enabled: false
    speed_target: "1.0x"
    accent: "US/UK/AU"

sections:
  theory: "Nội dung Markdown + KaTeX + Code mẫu chuẩn C++17/20"
  dry_run: "Bảng Trace Table chạy tay từng bước (hoặc Transcript phân tích cho ENG101)"
  traps:
    - "unordered_map bị hack hash collision gây TLE O(N^2)"
    - "Quên reserve() gây rehash liên tục tốn bộ nhớ và thời gian"
  problems:
    - problem_id: "CPP-HASH-01"
      difficulty: "easy"
      judge_flags: "g++ -O2 -std=c++17"
  sm2_cards:
    - front: "Khi nào unordered_map bị TLE O(N^2) và cách chống?"
      back: "Khi test sinh khóa trùng bucket (hash collision). Cách chống: dùng Custom Hash (splitmix64) hoặc chuyển sang std::map."
      tag: "core"
  quizzes:
    - question: "Đoạn code dùng unordered_map<int,int> với N = 2e5 chạy TLE, nguyên nhân khả dĩ nhất là gì?"
      options: ["A. Tràn int", "B. Hash collision / Rehash", "C. Thiếu fast I/O", "D. Stack overflow"]
      answer: "B"
  notes: "Ghi chú cá nhân / liên kết Khoanh vùng Hỏi Em (Alt+S)"

pass_rubric_10:
  min_score: 8.0
  criteria: ["Dry-run đúng", "AC bài tập không dính bẫy", "Đạt >=80% Quiz"]
bot_handoff:
  target_bot: "cpp_algo_coach"        # "cpp_algo_coach" | "toeic_daily_drill"
  guardrail_mode: "strict_v2"
```

---

#### 4. LUẬT GUARDRAILS CỨNG CHO 2 GROK BOTS (`SYSTEM PROMPT LOCK`)
**A. C++ Algo Coach (`guardrail_mode: strict_v2`)**
1. **Cổng vào bắt buộc (Entry Gate):** Trước khi trả lời bất kỳ câu hỏi debug/gợi ý nào, sinh viên PHẢI gửi kèm 1 trong 2: (a) Bảng Dry-run Trace Table với 1 test nhỏ, HOẶC (b) Mã lỗi (`WA`/`TLE`/`RE`) + giả thuyết của bản thân về nguyên nhân lỗi. Nếu thiếu $\rightarrow$ Bot từ chối giải đáp và yêu cầu điền đủ.
2. **Thang gợi ý 3 nấc (Hint Ladder — Cấm đưa Full Code):**
   - **Lần hỏi 1:** Chỉ hỏi ngược theo phương pháp Socratic hoặc chỉ ra vùng nghi vấn (vd: *"Kiểm tra lại độ phức tạp vòng lặp trong cùng hoặc giới hạn int khi nhân"*).
   - **Lần hỏi 2 (khi vẫn kẹt):** Đưa ra 1 test case biên nhỏ làm sập code sinh viên để tự chạy tay.
   - **Lần hỏi 3 (sau 2 lần kẹt vẫn chưa ra):** Gợi ý đúng 1 bước logic tiếp theo bằng mã giả ngắn (tối đa 3–5 dòng).
3. **Cấm tuyệt đối:** Không viết full solution, không sửa hộ toàn bộ file code trước khi sinh viên báo đã AC trên `g++ -O2`. Chỉ mở khóa chế độ **Code Review & Tối ưu** SAU KHI bài đã AC.

**B. TOEIC 800+ Daily Drill (`06:30 sáng — guardrail_mode: strict_v2`)**
1. **Khóa đáp án & Transcript (Error Log Gate):** Với mọi câu sai ở Part 3–4 (Listening) và Part 7 (Reading), Bot KHÔNG mở đáp án chi tiết hay Transcript ngay. Sinh viên bắt buộc nộp 1 dòng Error Log theo mẫu: `[Câu sai] - [Lý do chọn nhầm: nghe sót nối âm / không biết từ / dính bẫy paraphrase / thiếu giờ]`.
2. **Kỷ luật Skip & Recover:** Khi sinh viên báo lỡ nhịp nghe ở Part 3–4, Bot đánh giá riêng kỹ năng hồi phục ở cụm 3 câu tiếp theo, không chấm gộp làm mất tinh thần.
3. **Đồng bộ Daily Cap SM-2:** Cuối mỗi phiên 06:30, Bot xuất tối đa 3–5 thẻ lỗi sai ưu tiên cao (`tag: error_log` hoặc `paraphrase`) đúng định dạng Schema V2 để nhập vào hàng đợi SM-2 mà không làm vỡ trần 12–15 thẻ mới/ngày.

---

> `[SYNC-CURRICULUM-V2-FINAL → LOCKED]`
> Sẵn sàng cho bước tiếp theo: `[SYNC-ANTIGRAVITY-IMPORT-R1]` — chuyển Schema V2 sang Antigravity IDE để dựng bộ bài học mẫu đầu tiên cho `CS101` (Chặng 1 & 8b) và `ENG101` (Chặng 1 & 3).

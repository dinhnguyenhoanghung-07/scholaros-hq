import type { CurriculumLesson } from './curriculumData';

export const TOEIC_CURRICULUM_LESSONS: CurriculumLesson[] = [
  // =========================================================================
  // CHẶNG 1 — LẤY LẠI GỐC & XÂY NỀN (Mục tiêu 0 → 450, 3 bài)
  // =========================================================================
  {
    id: 'toeic-01-tenses-svo',
    trackId: 'toeic',
    order: 1,
    title: 'Bài 1: 12 Thì cốt lõi & Cấu trúc câu S-V-O chuẩn đề TOEIC',
    summary:
      'Làm chủ khung câu S-V-O, hòa hợp Chủ ngữ–Động từ và 6 thì xuất hiện 90% trong đề TOEIC Part 5–6.',
    quickSummary:
      'Xác định nhanh Chủ ngữ thật (bỏ cụm giới từ gây nhiễu), nhận diện dấu hiệu thời gian để chọn đúng 1 trong 6 thì trọng tâm (Hiện tại đơn, Quá khứ đơn, Tương lai đơn, Hiện tại hoàn thành, Hiện tại tiếp diễn, Quá khứ hoàn thành) và tránh bẫy hòa hợp S–V.',
    estimatedMinutes: 30,
    chapterId: 'toeic-ch1',
    chapterTitle: 'Chặng 1 — Lấy lại gốc & Xây nền (Mục tiêu 0 → 450)',
    chapterLabel: 'Chặng 1 · Mục tiêu 0 → 450',
    chapterAccent: 'teal',
    difficulty: 'Cơ bản',
    theoryMarkdown: `# 12 Thì cốt lõi & Cấu trúc câu S-V-O chuẩn đề TOEIC

## 1. Khung xương câu chuẩn TOEIC: \`S + V + O + (M)\`
Mọi câu tiếng Anh chuẩn đề thi đều xoay quanh **Chủ ngữ (S)** và **Động từ chia thì (V)**. Sai lầm lớn nhất của người mất gốc là nhìn nhầm danh từ đứng ngay trước chỗ trống làm chủ ngữ, trong khi chủ ngữ thật nằm **trước giới từ** (\`of, in, on, for, with, from\`).

> **Công thức tách chủ ngữ thật:** \`[Danh từ chính] + giới từ + cụm bổ ngữ + V(chia theo Danh từ chính)\`
> Ví dụ: *The **quality** of our new software products **is** (không phải are) outstanding.*

## 2. Bảng 6 thì chiếm 90% tần suất ra thi TOEIC

| Thì (Tense) | Công thức Chủ động | Dấu hiệu nhận diện kinh điển trong TOEIC |
| --- | --- | --- |
| **Hiện tại đơn** | \`S + V(s/es)\` | \`every day, regularly, routinely, annually, always\`, lịch trình cố định |
| **Quá khứ đơn** | \`S + V2/ed\` | \`yesterday, last week/month, ... ago, in 2023, previously, recently\` (có mốc rõ) |
| **Tương lai đơn** | \`S + will + V0\` | \`tomorrow, next month, soon, shortly, by next week, upcoming\` |
| **Hiện tại hoàn thành** | \`S + have/has + V3/ed\` | \`since + mốc, for + khoảng, over the past/last + thời gian, already, yet, recently\` |
| **Hiện tại tiếp diễn** | \`S + am/is/are + V-ing\` | \`currently, at the moment, right now, temporarily, this week\` |
| **Quá khứ hoàn thành** | \`S + had + V3/ed\` | \`by the time + S + V2, before + S + V2\` (hành động xảy ra **trước** 1 mốc quá khứ) |

## 3. Quy tắc vàng Hòa hợp Chủ ngữ – Động từ (S–V Agreement)
- **Số ít bắt buộc (\`V-s/es, is, was, has\`)**: \`Each / Every + N số ít\`, \`The number of + N số nhiều\`, \`V-ing / To-V\` làm chủ ngữ, danh từ không đếm được (\`information, equipment, luggage, research, staff (tùy ngữ cảnh), news\`).
- **Số nhiều bắt buộc (\`V0, are, were, have\`)**: \`A number of + N số nhiều\` (= nhiều), \`Both A and B\`, \`Several / Many / Various + N số nhiều\`.
- **Chia theo chủ ngữ gần động từ nhất**: \`Either A or B\`, \`Neither A nor B\`, \`Not only A but also B\`.

## 4. Mẹo 3 bước giải nhanh câu chia thì Part 5
1. **Bước 1**: Tìm dấu hiệu thời gian ở đầu hoặc cuối câu (\`since, by next Friday, last quarter, currently\`).
2. **Bước 2**: Kiểm tra xem chủ ngữ là số ít hay số nhiều (gạch bỏ cụm giới từ đứng giữa S và V).
3. **Bước 3**: Xét Chủ động (có tân ngữ phía sau) hay Bị động (không có tân ngữ, hoặc có \`by + tác nhân\`).
`,
    workedExamples: [
      {
        title: 'Ví dụ 1 — Bẫy hòa hợp chủ ngữ qua cụm giới từ (Part 5)',
        scenario: 'Câu hỏi: "The list of approved travel expenses ______ been forwarded to the accounting department." (A) have  (B) has  (C) are  (D) were',
        code: `Chủ ngữ đầy đủ: The list [of approved travel expenses]\n                  ▲ (Danh từ chính: SỐ ÍT)   ▲ (Cụm giới từ gây nhiễu: số nhiều)\nĐộng từ sau chỗ trống: "been forwarded" -> Cần trợ động từ have/has`,
        output: 'Đáp án đúng: (B) has',
        explanation:
          'Bẫy kinh điển là danh từ số nhiều "expenses" đứng sát chỗ trống khiến thí sinh chọn (A) have. Khi gạch bỏ cụm giới từ "of approved travel expenses", chủ ngữ thật là "The list" (số ít) kết hợp "been forwarded" (hiện tại hoàn thành bị động) nên chỉ có (B) has chính xác.',
      },
      {
        title: 'Ví dụ 2 — Bẫy dấu hiệu "Over the past five years" (Part 5)',
        scenario: 'Câu hỏi: "Over the past five years, Apex Logistics ______ its distribution network across Southeast Asia." (A) expands  (B) expanded  (C) has expanded  (D) will expand',
        code: `Dấu hiệu: "Over the past five years" = Trong suốt 5 năm qua (từ quá khứ kéo dài đến hiện tại)\n-> Loại Quá khứ đơn (B), Hiện tại đơn (A), Tương lai đơn (D)\n-> Chọn Hiện tại hoàn thành: has expanded`,
        output: 'Đáp án đúng: (C) has expanded',
        explanation:
          'Nhiều thí sinh thấy từ "past" liền chọn ngay Quá khứ đơn (B) expanded. Trong TOEIC, cụm "over/in/during the past/last + khoảng thời gian" luôn đi với thì Hiện tại hoàn thành (have/has + V3/ed).',
      },
      {
        title: 'Ví dụ 3 — Bẫy mệnh đề thời gian "When / Once / As soon as" (Part 5)',
        scenario: 'Câu hỏi: "Once the client ______ the final contract, our team will begin production immediately." (A) signs  (B) will sign  (C) signed  (D) signing',
        code: `Mệnh đề chính: "will begin" (Tương lai đơn)\nMệnh đề trạng ngữ thời gian: "Once the client ____" -> KHÔNG dùng "will"!\nQuy tắc: [When/Once/Before/After/As soon as + Hiện tại đơn], [S + will + V0]`,
        output: 'Đáp án đúng: (A) signs',
        explanation:
          'Dịch sang tiếng Việt là "Một khi khách hàng sẽ ký..." nên nhiều bạn chọn (B) will sign. Nhưng quy tắc cứng của ngữ pháp Anh/TOEIC: mệnh đề chỉ thời gian/điều kiện (when, once, until, before, if) KHÔNG BAO GIỜ chia thì tương lai, phải lùi về Hiện tại đơn (signs).',
      },
    ],
    commonPitfalls: [
      'Nhìn nhầm danh từ số nhiều ngay sát chỗ trống làm chủ ngữ thay vì danh từ chính đứng trước giới từ (`of`, `in`, `for`).',
      'Thấy chữ `past` trong `over the past 3 years` liền chọn Quá khứ đơn thay vì Hiện tại hoàn thành (`has/have + V3`).',
      'Chia `will + V` bên trong mệnh đề thời gian (`when, once, before, after, until, as soon as`).',
      'Nhầm `The number of + N(s)` (chia số ít) với `A number of + N(s)` (chia số nhiều).',
    ],
    mindmapNodes: [
      {
        label: 'Khung câu S-V-O & Tách chủ ngữ thật',
        children: [
          'Gạch bỏ cụm giới từ (of / in / with / for) đứng giữa S và V',
          'Mỗi câu đơn chỉ có 1 động từ chính chia thì',
          'V-ing / To-V / Danh từ không đếm được -> chia động từ số ít',
        ],
      },
      {
        label: '6 Thì trọng tâm TOEIC',
        children: [
          'HTĐ (routinely, annually) · QKĐ (last year, ago)',
          'TLĐ (shortly, upcoming) · HTTD (currently, temporarily)',
          'HTHT (since, for, over the past...) · QKHT (by the time + V2)',
        ],
      },
      {
        label: 'Bẫy hòa hợp S–V & Mệnh đề thời gian',
        children: [
          'The number of -> số ít · A number of -> số nhiều',
          'Neither A nor B -> chia theo B (chủ ngữ gần nhất)',
          'Once / When / Before / Until -> không dùng WILL, chia HTĐ',
        ],
      },
    ],
    exercises: [
      {
        id: 'toeic-01-q1',
        difficulty: 'easy',
        title: 'Câu 1 (Part 5 · Dấu hiệu thì Hiện tại hoàn thành)',
        prompt:
          'Since joining the marketing division in 2022, Ms. Linh ______ three award-winning digital campaigns.',
        hint: 'Chú ý giới từ "Since + mốc thời gian trong quá khứ" ở đầu câu.',
        solutionMarkdown:
          'Có dấu hiệu `Since + mốc quá khứ (2022)` chỉ hành động kéo dài từ quá khứ đến hiện tại nên chọn thì Hiện tại hoàn thành `(C) has led`.',
        mcqExercise: {
          partLabel: 'Part 5 · Chia thì động từ',
          options: ['leads', 'led', 'has led', 'will lead'],
          correctIndex: 2,
          optionExplanations: [
            '(A) leads — Sai: Hiện tại đơn chỉ thói quen/sự thật chung, không đi với "Since + mốc quá khứ".',
            '(B) led — Sai: Quá khứ đơn chỉ hành động đã chấm dứt hoàn toàn trong quá khứ, không dùng với "Since".',
            '(C) has led — ĐÚNG: "Since + 2022" là dấu hiệu kinh điển của Hiện tại hoàn thành (has/have + V3).',
            '(D) will lead — Sai: Tương lai đơn không phù hợp với mốc bắt đầu từ năm 2022.',
          ],
          takeaway: 'Cứ thấy "Since + mốc thời gian" hoặc "Over the past + khoảng thời gian" -> ưu tiên Hiện tại hoàn thành.',
        },
      },
      {
        id: 'toeic-01-q2',
        difficulty: 'easy',
        title: 'Câu 2 (Part 5 · Bẫy Hòa hợp Chủ ngữ – Động từ)',
        prompt:
          'The number of remote employees using the company portal ______ increased sharply this quarter.',
        hint: 'Phân biệt "The number of" (số lượng của...) với "A number of" (nhiều...).',
        solutionMarkdown:
          'Cấu trúc `The number of + N số nhiều` luôn chia động từ SỐ ÍT, kết hợp với `increased` (V3) -> `(B) has`.',
        mcqExercise: {
          partLabel: 'Part 5 · Hòa hợp S–V',
          options: ['have', 'has', 'are', 'were'],
          correctIndex: 1,
          optionExplanations: [
            '(A) have — Sai (bẫy số nhiều): Nhiều bạn nhìn "employees" (số nhiều) nên chọn have, nhưng chủ ngữ thật là "The number" (số ít).',
            '(B) has — ĐÚNG: "The number of + N(s)" luôn chia động từ số ít; "has increased" là Hiện tại hoàn thành chủ động.',
            '(C) are — Sai: Vừa sai số nhiều, vừa tạo câu bị động vô nghĩa ("số lượng bị tăng").',
            '(D) were — Sai: Tương tự, sai cả số nhiều lẫn thể bị động.',
          ],
          takeaway: 'The number of + N(s) -> V số ít | A number of + N(s) -> V số nhiều.',
        },
      },
      {
        id: 'toeic-01-q3',
        difficulty: 'medium',
        title: 'Câu 3 (Part 5 · Mệnh đề trạng ngữ thời gian)',
        prompt:
          'As soon as the updated budget report ______ ready, Mr. Park will email a copy to all branch managers.',
        hint: 'Mệnh đề sau "As soon as" (ngay khi) tuyệt đối không chia thì tương lai dù nghĩa ở tương lai.',
        solutionMarkdown:
          'Trong mệnh đề thời gian `As soon as ...`, ta dùng Hiện tại đơn thay cho Tương lai đơn. Chủ ngữ `the updated budget report` số ít -> `(A) is`.',
        mcqExercise: {
          partLabel: 'Part 5 · Mệnh đề thời gian',
          options: ['is', 'will be', 'was', 'has been being'],
          correctIndex: 0,
          optionExplanations: [
            '(A) is — ĐÚNG: Mệnh đề thời gian "As soon as" dùng Hiện tại đơn để diễn tả ý tương lai khi mệnh đề chính dùng "will email".',
            '(B) will be — Sai (bẫy dịch word-by-word): Không bao giờ dùng "will" sau when, once, before, after, as soon as.',
            '(C) was — Sai: Lệch thì quá khứ với mệnh đề chính "will email" ở tương lai.',
            '(D) has been being — Sai: Không tồn tại cách chia thừa thãi này trong tiếng Anh chuẩn.',
          ],
          takeaway: 'Mệnh đề thời gian (when, once, as soon as, before, until) + Hiện tại đơn, mệnh đề chính + will V0.',
        },
      },
      {
        id: 'toeic-01-q4',
        difficulty: 'medium',
        title: 'Câu 4 (Part 5 · Quá khứ hoàn thành với "By the time")',
        prompt:
          'By the time the keynote speaker arrived at the auditorium, most attendees ______ their seats.',
        hint: 'Hành động "đã ổn định chỗ ngồi" xảy ra TRƯỚC thời điểm diễn giả tới trong quá khứ (`arrived`).',
        solutionMarkdown:
          'Cấu trúc chuẩn: `By the time + S + V2 (arrived), S + had + V3/ed (had taken)` -> `(D) had already taken`.',
        mcqExercise: {
          partLabel: 'Part 5 · Quá khứ hoàn thành',
          options: ['take', 'will have taken', 'are taking', 'had already taken'],
          correctIndex: 3,
          optionExplanations: [
            '(A) take — Sai: Hiện tại đơn lệch thì với "arrived" (quá khứ).',
            '(B) will have taken — Sai: Tương lai hoàn thành chỉ dùng khi "By the time + Hiện tại đơn".',
            '(C) are taking — Sai: Hiện tại tiếp diễn không khớp bối cảnh quá khứ.',
            '(D) had already taken — ĐÚNG: "By the time + V2" đi cặp chuẩn với Quá khứ hoàn thành (had + V3).',
          ],
          takeaway: 'By the time + V2 -> had + V3 | By the time + V(HTĐ) -> will have + V3.',
        },
      },
    ],
  },

  {
    id: 'toeic-02-parts-of-speech-part5',
    trackId: 'toeic',
    order: 2,
    title: 'Bài 2: Từ loại (Danh–Động–Tính–Trạng) & Quy tắc giải nhanh Part 5 trong 5 giây',
    summary:
      'Thuộc bảng hậu tố nhận diện N–V–Adj–Adv và 8 công thức vị trí từ loại giúp khoanh đúng câu Part 5 không cần dịch hết câu.',
    quickSummary:
      'Gần 35% câu hỏi Part 5 là câu hỏi Từ loại (Word Forms). Chỉ cần nhìn 1–2 từ đứng ngay trước và ngay sau chỗ trống, kết hợp bảng hậu tố, bạn có thể chốt đáp án chính xác trong 5 giây để dồn thời gian cho Part 7.',
    estimatedMinutes: 30,
    chapterId: 'toeic-ch1',
    chapterTitle: 'Chặng 1 — Lấy lại gốc & Xây nền (Mục tiêu 0 → 450)',
    chapterLabel: 'Chặng 1 · Mục tiêu 0 → 450',
    chapterAccent: 'teal',
    difficulty: 'Cơ bản',
    theoryMarkdown: `# Từ loại (N–V–Adj–Adv) & Quy tắc 5 giây Part 5

## 1. Bảng nhận diện nhanh hậu tố (Suffixes) chuẩn TOEIC

| Từ loại | Hậu tố điển hình | Từ vựng TOEIC hay gặp (dễ bẫy) |
| --- | --- | --- |
| **Danh từ (Noun)** | \`-tion/-sion, -ment, -ness, -ity, -ance/-ence, -ship, -er/-or/-ee/-ist\` | \`proposal, approval, renewal, arrival, representative, initiative\` *(đuôi -al/-ive nhưng là N!)* |
| **Tính từ (Adj)** | \`-able/-ible, -al, -ful, -less, -ive, -ous, -ic, -ant/-ent, -ed/-ing\` | \`timely, costly, friendly, likely\` *(đuôi -ly nhưng là Tính từ!)* |
| **Động từ (Verb)** | \`-ize/-ise, -ify, -ate, -en\` | \`authorize, finalize, clarify, simplify, strengthen\` |
| **Trạng từ (Adv)** | \`Adj + -ly\` | \`promptly, significantly, thoroughly, competitively\` |

## 2. 8 Công thức "nhìn là khoanh" trong 5 giây (Part 5)

| Vị trí chỗ trống | Cần điền | Ví dụ thực chiến |
| --- | --- | --- |
| \`a / an / the / sở hữu (our, its) + ____ + giới từ/dấu câu\` | **Danh từ (N)** | *our **expansion** into Asia* |
| \`a / an / the + ____ + Danh từ\` | **Tính từ (Adj)** (hoặc N ghép) | *a **reliable** supplier* |
| \`a / an / the + ____ + Tính từ + Danh từ\` | **Trạng từ (Adv)** | *a **highly** skilled engineer* |
| \`be / become / remain / seem / look / feel + ____\` | **Tính từ (Adj)** | *remain **competitive*** |
| \`Trợ ĐT (will/can/has/is) + ____ + Động từ chính\` | **Trạng từ (Adv)** | *will **carefully** review* |
| \`Động từ thường + ____\` (hoặc \`____ + V\`) | **Trạng từ (Adv)** | *responded **promptly*** |
| \`make / keep / find / consider + O + ____\` | **Tính từ (Adj)** | *make the process **efficient*** |
| \`____ , S + V + O\` (đầu câu, trước dấu phẩy) | **Trạng từ (Adv)** | ***Fortunately**, sales grew.* |

## 3. Phân biệt 2 bẫy kinh điển: Tính từ đuôi \`-ing\` vs \`-ed\` & Danh từ chỉ người vs vật
- **V-ing (gây ra cảm giác / mang tính chất)**: *an **exciting** project, a **demanding** job, **promising** results*.
- **V-ed (bị tác động / cảm thấy)**: ***satisfied** customers, **updated** guidelines, **enclosed** documents*.
- **Danh từ chỉ người vs vật**: Luôn kiểm tra ngữ nghĩa nếu 2 đáp án đều là Danh từ! Ví dụ: \`applicant\` (người nộp đơn) vs \`application\` (đơn đăng ký); \`accountant\` (kế toán viên) vs \`accounting\` (ngành kế toán).
`,
    workedExamples: [
      {
        title: 'Ví dụ 1 — Công thức "the + Adv + Adj + N" (Part 5 · 5 giây)',
        scenario: 'Câu hỏi: "The newly renovated conference hall features a ______ designed lighting system." (A) custom  (B) customize  (C) customizer  (D) customly / carefully -> thay bằng (A) special (B) specialize (C) specially (D) specialty',
        code: `Cấu trúc: a + [____] + designed (Adj/PII) + lighting system (N)\nPhía trước: mạo từ "a" | Phía sau: phân từ tính từ "designed"\n-> Bổ nghĩa cho Tính từ PHẢI LÀ TRẠNG TỪ (Adv)!`,
        output: 'Đáp án đúng: (C) specially',
        explanation:
          'Không cần dịch cả câu! Thấy "a + ____ + designed (Adj) + N", chỉ có Trạng từ mới đứng trước bổ nghĩa cho Tính từ. Loại (A) Adj, (B) V, (D) N.',
      },
      {
        title: 'Ví dụ 2 — Bẫy động từ "remain / make + O + Adj" (Part 5)',
        scenario: 'Câu hỏi: "Regular maintenance keeps factory machinery ______ even during peak production months." (A) operate  (B) operational  (C) operationally  (D) operation',
        code: `Công thức: keep / make / find / consider + Object + ADJECTIVE\nkeep + factory machinery (O) + [____]\n-> Cần Tính từ (Adj), KHÔNG điền Trạng từ!`,
        output: 'Đáp án đúng: (B) operational',
        explanation:
          'Rất nhiều thí sinh thấy động từ "keeps" liền chọn Trạng từ (C) operationally. Hãy nhớ bộ 4 động từ vàng `make / keep / find / consider + O + Adj` luôn nhận Tính từ làm bổ ngữ tân ngữ.',
      },
      {
        title: 'Ví dụ 3 — Bẫy 2 danh từ cùng xuất hiện (Người vs Vật)',
        scenario: 'Câu hỏi: "Every ______ for the senior analyst role must submit two letters of recommendation." (A) apply  (B) application  (C) applicant  (D) applicable',
        code: `Sau "Every" cần Danh từ số ít -> còn (B) application và (C) applicant\nĐộng từ phía sau: "must submit" (phải nộp) -> chủ thể phải là NGƯỜI!`,
        output: 'Đáp án đúng: (C) applicant',
        explanation:
          'Cả (B) và (C) đều là danh từ số ít, nhưng chỉ "người nộp đơn" (applicant) mới có thể thực hiện hành động "submit two letters". Đề TOEIC cực thích bẫy cặp N-người / N-vật như thế này.',
      },
    ],
    commonPitfalls: [
      'Nhầm các danh từ đuôi `-al` (`proposal, approval, renewal, arrival`) và `-ive` (`representative, executive, initiative`) là tính từ.',
      'Nhầm các tính từ đuôi `-ly` (`timely, costly, friendly, weekly`) là trạng từ.',
      'Điền trạng từ sau `make / keep / find / consider + O + ____` thay vì tính từ.',
      'Chọn bừa đáp án đầu tiên có đuôi danh từ mà quên phân biệt Danh từ chỉ người (`applicant, employee`) và chỉ vật (`application, employment`).',
    ],
    mindmapNodes: [
      {
        label: 'Nhận diện nhanh Hậu tố & Ngoại lệ',
        children: [
          'N: -tion, -ment, -ity, -ance + ngoại lệ (-al: proposal, approval)',
          'Adj: -able, -ive, -ous, -al + ngoại lệ (-ly: timely, costly)',
          'Adv: Adj + -ly (bổ nghĩa cho V, Adj, Adv khác hoặc cả câu)',
        ],
      },
      {
        label: 'Công thức vị trí 5 giây',
        children: [
          'a/an/the/our + (Adv) + (Adj) + N',
          'be / remain / become / seem + Adj',
          'make / keep / find / consider + O + Adj',
          'Trợ ĐT + Adv + V chính',
        ],
      },
      {
        label: 'Bẫy Part 5 hay gặp',
        children: [
          'Phân biệt N chỉ người vs N chỉ vật (applicant vs application)',
          'Tính từ V-ing (bản chất) vs V-ed (bị động/cảm giác)',
          'Cụm danh từ ghép (N + N): safety regulations, customer feedback',
        ],
      },
    ],
    exercises: [
      {
        id: 'toeic-02-q1',
        difficulty: 'easy',
        title: 'Câu 1 (Part 5 · Vị trí Trạng từ bổ nghĩa Tính từ)',
        prompt:
          'The logistics team proposed a ______ cost-effective route for delivering fragile medical supplies.',
        hint: 'Nhìn trước chỗ trống có mạo từ "a", sau chỗ trống có tính từ ghép "cost-effective".',
        solutionMarkdown:
          'Cấu trúc `a + Adv + Adj (cost-effective) + N (route)` -> cần trạng từ `(C) remarkably`.',
        mcqExercise: {
          partLabel: 'Part 5 · Từ loại (5 giây)',
          options: ['remark', 'remarkable', 'remarkably', 'remarked'],
          correctIndex: 2,
          optionExplanations: [
            '(A) remark — Sai: Danh từ / Động từ, không bổ nghĩa được cho tính từ "cost-effective".',
            '(B) remarkable — Sai: Tính từ không đứng để bổ nghĩa mức độ cho tính từ khác.',
            '(C) remarkably — ĐÚNG: Trạng từ bổ nghĩa trực tiếp cho tính từ "cost-effective" (tiết kiệm chi phí một cách đáng kể).',
            '(D) remarked — Sai: Động từ quá khứ / phân từ không phù hợp cấu trúc.',
          ],
          takeaway: 'Cấu trúc mạo từ + ____ + Tính từ + Danh từ => 99% điền Trạng từ (-ly).',
        },
      },
      {
        id: 'toeic-02-q2',
        difficulty: 'easy',
        title: 'Câu 2 (Part 5 · Ngoại lệ danh từ đuôi -al)',
        prompt:
          'Final ______ from the regional director is required before any overtime hours can be paid.',
        hint: 'Sau tính từ "Final" và trước giới từ "from" cần một Danh từ làm chủ ngữ chính.',
        solutionMarkdown:
          'Cần danh từ làm chủ ngữ đứng sau tính từ `Final`: `approval` (sự phê duyệt — danh từ đuôi `-al`) -> `(B) approval`.',
        mcqExercise: {
          partLabel: 'Part 5 · Ngoại lệ hậu tố',
          options: ['approve', 'approval', 'approved', 'approvingly'],
          correctIndex: 1,
          optionExplanations: [
            '(A) approve — Sai: Động từ nguyên mẫu không làm chủ ngữ sau tính từ "Final".',
            '(B) approval — ĐÚNG: Danh từ (đuôi -al ngoại lệ) có nghĩa "sự phê duyệt cuối cùng".',
            '(C) approved — Sai: Tính từ/V-ed, câu sẽ thiếu danh từ chính làm chủ ngữ.',
            '(D) approvingly — Sai: Trạng từ không thể làm chủ ngữ.',
          ],
          takeaway: 'Ghi nhớ nhóm danh từ đuôi -al hay thi nhất: approval, proposal, renewal, arrival, removal.',
        },
      },
      {
        id: 'toeic-02-q3',
        difficulty: 'medium',
        title: 'Câu 3 (Part 5 · Động từ "find / keep / make + O + Adj")',
        prompt:
          'Most participants found the hands-on workshop ______ for improving their presentation skills.',
        hint: 'Gặp động từ `find + O (the hands-on workshop) + ____`, hãy nhớ công thức bổ ngữ tân ngữ.',
        solutionMarkdown:
          'Cấu trúc `find + O + Adj` (nhận thấy cái gì như thế nào) -> chọn tính từ `(A) beneficial`.',
        mcqExercise: {
          partLabel: 'Part 5 · Bổ ngữ tân ngữ',
          options: ['beneficial', 'beneficially', 'benefit', 'beneficiary'],
          correctIndex: 0,
          optionExplanations: [
            '(A) beneficial — ĐÚNG: Sau "find + O" cần Tính từ ("nhận thấy buổi workshop rất hữu ích").',
            '(B) beneficially — Sai (bẫy): Thí sinh dễ chọn trạng từ vì thấy động từ "found".',
            '(C) benefit — Sai: Danh từ / Động từ không khớp cấu trúc "find + O + Adj".',
            '(D) beneficiary — Sai: Danh từ chỉ người thụ hưởng.',
          ],
          takeaway: 'Bộ 4 vàng: make / keep / find / consider + O + Adj.',
        },
      },
      {
        id: 'toeic-02-q4',
        difficulty: 'medium',
        title: 'Câu 4 (Part 5 · Bẫy Danh từ chỉ người vs vật)',
        prompt:
          'A customer service ______ will contact you within 24 hours to confirm your warranty claim.',
        hint: 'Chủ ngữ của hành động "will contact you" phải là người hay sự vật?',
        solutionMarkdown:
          'Cần danh từ chỉ người đứng sau cụm danh từ `customer service`: `representative` (nhân viên đại diện) -> `(D) representative`.',
        mcqExercise: {
          partLabel: 'Part 5 · Danh từ người vs vật',
          options: ['represent', 'representation', 'represented', 'representative'],
          correctIndex: 3,
          optionExplanations: [
            '(A) represent — Sai: Động từ nguyên mẫu.',
            '(B) representation — Sai: Danh từ chỉ sự đại diện (trừu tượng), không thể "gọi điện liên hệ bạn".',
            '(C) represented — Sai: Động từ quá khứ / phân từ.',
            '(D) representative — ĐÚNG: Danh từ chỉ người (đuôi -ive ngoại lệ), "customer service representative" = nhân viên CSKH.',
          ],
          takeaway: 'Gặp 2 đáp án đều là Danh từ -> kiểm tra ngay xem động từ phía sau cần NGƯỜI hay VẬT.',
        },
      },
    ],
  },

  {
    id: 'toeic-03-phonetics-part1-part2',
    trackId: 'toeic',
    order: 3,
    title: 'Bài 3: Ngữ âm nền tảng, Nối âm & Chiến thuật tránh bẫy Part 1 (Tranh) + Part 2 (Hỏi–Đáp)',
    summary:
      'Làm chủ quy tắc nối âm, phân biệt Anh–Mỹ–Úc, công thức quét tranh Part 1 và kỹ thuật loại bẫy đồng âm / trả lời gián tiếp Part 2.',
    quickSummary:
      'Part 1 (6 câu) và Part 2 (25 câu) là 31 câu "mỏ điểm" dễ kéo lên 28–30/31 nếu bạn luyện phản xạ nhận diện từ khóa câu hỏi Wh-, phân biệt đang diễn ra (is being V3) vs trạng thái (is V3) và tuyệt đối né bẫy lặp từ.',
    estimatedMinutes: 30,
    chapterId: 'toeic-ch1',
    chapterTitle: 'Chặng 1 — Lấy lại gốc & Xây nền (Mục tiêu 0 → 450)',
    chapterLabel: 'Chặng 1 · Mục tiêu 0 → 450',
    chapterAccent: 'teal',
    difficulty: 'Cơ bản',
    theoryMarkdown: `# Ngữ âm nền tảng & Chiến thuật ăn trọn Part 1 + Part 2

## 1. 3 Quy tắc Ngữ âm & Nối âm khiến người nghe "tưởng là từ lạ"
1. **Nối phụ âm cuối + nguyên âm đầu**: \`pick it up\` → */pɪ-kɪ-tʌp/*; \`check out\` → */tʃe-kaʊt/*; \`turn it off\` → */tɜː-nɪ-tɒf/*.
2. **Âm /t/ biến thành /d/ nhẹ (Flap T — Giọng Mỹ)**: \`water, meeting, better, later, write it\` nghe như *meeding, lader, wridit*.
3. **Nuốt âm cuối /t/, /d/, /k/ khi đứng trước phụ âm**: \`next week\` → *neks week*; \`ask them\` → *as them*; \`handbag\` → *hambag*.

## 2. Chiến thuật Part 1 (6 câu tả tranh) — Quét tranh trong 5 giây trước khi băng đọc
- **Tranh có người**: Quét theo thứ tự **Hành động tay/mắt → Tư thế → Đồ vật đang cầm → Bối cảnh**.
- **Tranh chỉ có vật (không người)**: **LOẠI NGAY** mọi đáp án có cấu trúc **\`is/are being + V3\`** (vì \`being\` đòi hỏi phải có người đang tác động trong ảnh!).
  - *Sai cho tranh không người*: \`Chairs are being arranged.\` (Ghế đang được ai đó xếp -> không thấy người -> SAI).
  - *Đúng cho tranh không người*: \`Chairs have been arranged in rows.\` / \`Chairs are arranged around a table.\`

## 3. Bảng giải mã Part 2 (25 câu Hỏi–Đáp) & 4 Bẫy kinh điển

| Loại câu hỏi Part 2 | Tín hiệu 3 từ đầu tiên | Đáp án ĐÚNG thường gặp (kể cả gián tiếp) | Bẫy SAI phải gạch ngay |
| --- | --- | --- | --- |
| **Who / When / Where** | \`Who..., When..., Where...\` | Tên người/Chức danh/Phòng ban; Mốc thời gian; Địa điểm; Hoặc **"I'm not sure / Ask Sarah"** | Trả lời bắt đầu bằng **Yes / No** |
| **Why / How** | \`Why..., How long/much/often...\` | \`Because / To + V / For + khoảng thời gian / By + phương tiện\` | Bẫy lặp từ giống hệt câu hỏi |
| **Yes/No & Câu hỏi đuôi** | \`Do/Did/Have/Is/Can..., isn't it?\` | Có thể có \`Yes/No\` HOẶC trả lời thẳng thông tin không cần Yes/No | Từ phát âm gần giống (*copy / coffee*, *file / flight*) |
| **Câu hỏi lựa chọn (Or)** | \`A or B?\` | Chọn A, chọn B, **Neither**, **Either one**, hoặc phương án C | Trả lời **Yes / No** (Sai 99%!) |

> **Quy tắc vàng Part 2 cho mốc 600–800+:** Đáp án có chứa **từ lặp lại y hệt hoặc từ phát âm gần giống (similar-sounding trap)** có xác suất **SAI tới 85%**. Ngược lại, câu trả lời **gián tiếp / chuyển hướng sang người khác / giải thích lý do** (*"Let me check the schedule"*, *"Ms. Chen handles that"*) có xác suất **ĐÚNG rất cao**!
`,
    workedExamples: [
      {
        title: 'Ví dụ 1 — Bẫy "being + V3" trong Part 1 (Tranh vật không có người)',
        scenario: 'Bức tranh: Một phòng họp trống với máy chiếu trên bàn và nhiều ghế xếp gọn quanh bàn. (A) A projector is being repaired.  (B) Chairs are arranged around a conference table.  (C) People are gathering in a hallway.  (D) Some papers are scattered on the floor.',
        code: `Ảnh KHÔNG CÓ NGƯỜI:\n(A) "is being repaired" -> Loại ngay vì có "being"!\n(C) "People are gathering" -> Loại vì không có người!\n(D) "scattered on the floor" -> Sai chi tiết ảnh!\n(B) "Chairs are arranged around a conference table" -> Mô tả trạng thái tĩnh chính xác!`,
        output: 'Đáp án đúng: (B)',
        explanation:
          'Phản xạ mạnh nhất ở Part 1 là nghe thấy `is/are being + V3` trong ảnh không người là loại tức thì, không cần cố dịch động từ phía sau.',
      },
      {
        title: 'Ví dụ 2 — Bẫy lặp từ & câu trả lời gián tiếp trong Part 2',
        scenario: 'Câu hỏi: "Where should I store the extra printer toner cartridges?" (A) Next to the stationery store.  (B) We already printed the brochure.  (C) Ask David—he manages office supplies.',
        code: `Phân tích bẫy:\n(A) Bẫy đồng âm/lặp từ: câu hỏi "store" (động từ: cất giữ) -> bẫy "stationery store" (danh từ: cửa hàng).\n(B) Bẫy liên tưởng từ: "printer" -> "printed".\n(C) Câu trả lời gián tiếp chuyển trách nhiệm -> ĐÚNG CHUẨN ETS!`,
        output: 'Đáp án đúng: (C)',
        explanation:
          'Từ câu 18–31 của Part 2, đề thi rất ít khi trả lời thẳng địa điểm mà hay dùng dạng "Ask [Tên] / Check with [Phòng ban] / Let me look it up". Loại (A) và (B) nhờ nhận diện bẫy lặp từ.',
      },
      {
        title: 'Ví dụ 3 — Bẫy câu hỏi lựa chọn "Or" (Part 2)',
        scenario: 'Câu hỏi: "Would you prefer to meet on Tuesday morning or Wednesday afternoon?" (A) Yes, I\'ll bring the agenda.  (B) Either time works for me.  (C) In the main conference room.',
        code: `Câu hỏi có "or" (Tuesday or Wednesday):\n(A) Bắt đầu bằng "Yes" -> LOẠI NGAY (câu hỏi lựa chọn không trả lời Yes/No).\n(C) Trả lời "Where" (địa điểm), sai từ hỏi thời gian.\n(B) "Either time works for me" (Lúc nào cũng được) -> ĐÚNG!`,
        output: 'Đáp án đúng: (B)',
        explanation:
          'Với câu hỏi A or B, 4 mẫu đáp án ăn điểm hay gặp nhất là: chọn A, chọn B, `Either is fine`, `Neither, let\'s do C`, hoặc `Whichever you prefer`.',
      },
    ],
    commonPitfalls: [
      'Không loại ngay đáp án có `is/are being + V3` khi bức tranh Part 1 hoàn toàn không có người.',
      'Chọn bừa đáp án có chứa từ nghe quen tai giống câu hỏi Part 2 (bẫy lặp từ / từ đồng âm như `store` động từ vs `store` cửa hàng, `check` kiểm tra vs `check` séc tiền).',
      'Bỏ qua 2 từ đầu tiên của câu hỏi Part 2 (`Who / When / Where / Why / How`), dẫn đến mất phương hướng cả 3 phương án A-B-C.',
      'Chọn đáp án bắt đầu bằng `Yes/No` cho câu hỏi `Wh-` hoặc câu hỏi lựa chọn `A or B`.',
    ],
    mindmapNodes: [
      {
        label: 'Ngữ âm & Nối âm cần bắt được',
        children: [
          'Nối phụ âm + nguyên âm (pick it up, turn it off)',
          'Flap T giọng Mỹ (meeting -> meeding, later -> lader)',
          'Nuốt âm cuối /t, d, k/ trước phụ âm khác',
        ],
      },
      {
        label: 'Chiến thuật Part 1 (6 câu Tranh)',
        children: [
          'Tranh có người: Hành động -> Tư thế -> Đồ vật -> Nền',
          'Tranh không người: LOẠI NGAY "is/are being + V3"',
          'Ưu tiên mô tả trạng thái: is placed / are lined up / have been stacked',
        ],
      },
      {
        label: 'Chiến thuật Part 2 (25 câu Hỏi–Đáp)',
        children: [
          'Bắt chặt 2–3 từ đầu câu hỏi (Wh- / Trợ ĐT / Or)',
          'Né bẫy lặp từ & từ gần âm (sai ~85%)',
          'Ưu tiên câu trả lời gián tiếp ("Ask...", "I haven\'t checked yet")',
        ],
      },
    ],
    exercises: [
      {
        id: 'toeic-03-q1',
        difficulty: 'easy',
        title: 'Câu 1 (Mô phỏng Part 1 · Tranh vật không có người)',
        prompt:
          'Quan sát mô tả bức ảnh: "Một quầy cà phê gọn gàng không có nhân viên hay khách hàng; các chiếc cốc sứ được xếp ngay ngắn trên kệ gỗ." Câu mô tả nào đúng chuẩn TOEIC Part 1?',
        hint: 'Ảnh không có người -> loại ngay câu có `being + V3` hoặc chủ ngữ chỉ người.',
        solutionMarkdown:
          'Tranh không có người nên loại các câu dùng `being` hoặc nhắc tới `barista/customers`. Đáp án `(B) Ceramic mugs have been neatly arranged on wooden shelves.` mô tả đúng trạng thái tĩnh.',
        mcqExercise: {
          partLabel: 'Part 1 · Chiến thuật tranh vật',
          options: [
            'Ceramic mugs are being washed behind the counter.',
            'Ceramic mugs have been neatly arranged on wooden shelves.',
            'A barista is pouring coffee into a paper cup.',
            'Customers are seated around a wooden table.',
          ],
          correctIndex: 1,
          optionExplanations: [
            '(A) Sai: Chứa "are being washed" (đang được rửa) -> bắt buộc phải thấy người thực hiện trong ảnh.',
            '(B) ĐÚNG: "have been neatly arranged" mô tả kết quả/trạng thái hoàn chỉnh, chuẩn tuyệt đối cho tranh không người.',
            '(C) Sai: Có người ("A barista") trong khi ảnh trống.',
            '(D) Sai: Có người ("Customers") trong khi ảnh không có khách.',
          ],
          takeaway: 'Tranh không người: gạch tức thì "is/are being + V3", chọn "is/are + V3" hoặc "have/has been + V3".',
        },
      },
      {
        id: 'toeic-03-q2',
        difficulty: 'easy',
        title: 'Câu 2 (Mô phỏng Part 2 · Bẫy lặp từ & Trả lời gián tiếp)',
        prompt:
          'Nghe câu hỏi: "Who is going to pick up the visiting clients from the airport tomorrow?" — Chọn câu trả lời chuẩn TOEIC nhất:',
        hint: 'Câu hỏi bắt đầu bằng "Who", cảnh giác bẫy lặp từ "pick", "airport" hoặc trả lời Yes/No.',
        solutionMarkdown:
          'Câu hỏi `Who` nhưng đáp án không nhất thiết là tên người trực tiếp mà có thể là phòng ban / câu trả lời gián tiếp `(C) The reception desk is arranging a shuttle for them.`',
        mcqExercise: {
          partLabel: 'Part 2 · Câu hỏi Who',
          options: [
            'Yes, their flight lands at 9:00 A.M.',
            'I picked the blue folder instead.',
            'The reception desk is arranging a shuttle for them.',
            'At Terminal 2 near the exit.',
          ],
          correctIndex: 2,
          optionExplanations: [
            '(A) Sai: Bắt đầu bằng "Yes" cho câu hỏi Wh- (Who).',
            '(B) Sai: Bẫy lặp từ "pick up" (đón) -> "picked" (chọn).',
            '(C) ĐÚNG: Chỉ ra bộ phận phụ trách ("The reception desk") giải quyết việc đón khách.',
            '(D) Sai: Trả lời cho câu hỏi "Where", không phải "Who".',
          ],
          takeaway: 'Câu hỏi "Who" có thể trả lời bằng Tên người, Chức danh, Phòng ban, hoặc "I don\'t know yet".',
        },
      },
      {
        id: 'toeic-03-q3',
        difficulty: 'medium',
        title: 'Câu 3 (Mô phỏng Part 2 · Câu hỏi lựa chọn A or B)',
        prompt:
          'Nghe câu hỏi: "Should we print the training manual in color or in black and white?" — Đáp án nào đúng chuẩn phòng thi?',
        hint: 'Gạch ngay đáp án có Yes/No hoặc bẫy đồng âm; tìm câu chọn phương án hoặc đề xuất hợp lý.',
        solutionMarkdown:
          'Câu hỏi `A or B` -> `(D) Black and white will save on printing costs.` chọn trực tiếp một phương án kèm lý do tự nhiên.',
        mcqExercise: {
          partLabel: 'Part 2 · Câu hỏi lựa chọn',
          options: [
            'Yes, it is a very helpful manual.',
            'The train arrives on platform three.',
            'No, I haven\'t met the trainer yet.',
            'Black and white will save on printing costs.',
          ],
          correctIndex: 3,
          optionExplanations: [
            '(A) Sai: Bắt đầu bằng "Yes" + bẫy lặp từ "manual".',
            '(B) Sai: Bẫy đồng âm "training" (đào tạo) -> "train" (tàu hỏa).',
            '(C) Sai: Bắt đầu bằng "No" + bẫy từ gốc "training" -> "trainer".',
            '(D) ĐÚNG: Chọn phương án thứ hai ("Black and white") và giải thích ngắn gọn.',
          ],
          takeaway: 'Gặp câu hỏi "A or B" -> gạch ngay mọi câu trả lời mở đầu bằng Yes/No.',
        },
      },
    ],
  },

  // =========================================================================
  // CHẶNG 2 — TĂNG TỐC NGỮ PHÁP & ĐỌC HIỂU (Mục tiêu 450 → 650, 3 bài)
  // =========================================================================
  {
    id: 'toeic-04-relative-passive',
    trackId: 'toeic',
    order: 4,
    title: 'Bài 4: Mệnh đề quan hệ, Rút gọn mệnh đề & Câu bị động trọng tâm Part 5–6',
    summary:
      'Phân biệt who/whom/whose/which/that/where, rút gọn V-ing vs V-ed trong 3 giây và xử lý mượt câu bị động có 2 tân ngữ.',
    quickSummary:
      'Để bứt từ 450 lên 650, bạn phải làm chủ 3 chủ điểm xuất hiện đều đặn 5–7 câu mỗi đề: Đại từ quan hệ (đặc biệt `whose + N` và giới từ + `which`), Rút gọn mệnh đề quan hệ (V-ing chủ động vs V-ed bị động), và Câu bị động chuẩn TOEIC.',
    estimatedMinutes: 35,
    chapterId: 'toeic-ch2',
    chapterTitle: 'Chặng 2 — Tăng tốc Ngữ pháp & Đọc hiểu (Mục tiêu 450 → 650)',
    chapterLabel: 'Chặng 2 · Mục tiêu 450 → 650',
    chapterAccent: 'indigo',
    difficulty: 'Trung bình',
    theoryMarkdown: `# Mệnh đề quan hệ, Rút gọn & Câu bị động (Part 5–6)

## 1. Bảng chọn Đại từ quan hệ trong 3 giây

| Đại từ | Thay thế cho | Cấu trúc ngay sau chỗ trống | Lưu ý tránh bẫy |
| --- | --- | --- | --- |
| **who** | Người (Chủ ngữ) | \`who + V\` | Không dùng cho vật |
| **whom** | Người (Tân ngữ) | \`whom + S + V\` | Bắt buộc dùng sau giới từ (\`with whom, to whom\`) |
| **whose** | Sở hữu (Người & Vật) | \`whose + Danh từ + V\` | Sau \`whose\` là Danh từ **không có mạo từ a/an/the** |
| **which** | Vật (Chủ ngữ / Tân ngữ) | \`which + V\` hoặc \`which + S + V\` | Dùng được sau dấu phẩy và sau giới từ (\`in which\`) |
| **that** | Người hoặc Vật | \`that + V / S+V\` | **CẤM** dùng sau dấu phẩy (\`,\`) và sau giới từ |
| **where / when** | Nơi chốn / Thời gian | \`where/when + Mệnh đề ĐỦ S-V-O\` | Nếu thiếu S hoặc O -> dùng \`which\`, KHÔNG dùng \`where\`! |

## 2. Rút gọn Mệnh đề quan hệ (Chủ điểm "tủ" của Part 5)
Khi câu **ĐÃ CÓ ĐỘNG TỪ CHÍNH**, động từ nằm trong chỗ trống bổ nghĩa cho danh từ đứng trước phải ở dạng **Rút gọn**:
- **Chủ động (thường có tân ngữ đi sau)** → **\`V-ing\`**: *Employees **attending** (= who attend) the seminar must sign in.*
- **Bị động (thường theo sau bởi giới từ / dấu câu / trạng từ)** → **\`V3/ed\`**: *The report **submitted** (= which was submitted) yesterday was approved.*
- **Mục đích / Thứ tự (\`the first, the only, the next\`)** → **\`To V\`**: *Ms. Tran was the first engineer **to complete** the migration.*

## 3. Câu bị động (Passive Voice) & Nội động từ không chia bị động
- **Công thức chung**: \`S + be (chia thì) + V3/ed (+ by O)\`.
- **Mẹo phân biệt nhanh Chủ động vs Bị động**: Nhìn **phía sau chỗ trống**:
  - Có Danh từ/Đại từ làm tân ngữ trực tiếp → ưu tiên **Chủ động**.
  - Gặp Giới từ (\`in, on, by, to, for, with\`), Trạng từ, \`to V\`, hoặc dấu chấm → ưu tiên **Bị động**.
- **Nhóm NỘI ĐỘNG TỪ tuyệt đối KHÔNG chia bị động**: \`occur, happen, take place, rise, increase, decline, arrive, remain, exist, last, expire\`.
  - *Sai*: ~~The meeting was occurred yesterday.~~ → *Đúng*: \`The meeting occurred yesterday.\`
`,
    workedExamples: [
      {
        title: 'Ví dụ 1 — Phân biệt "where" và "which" (Bẫy cực hay sai)',
        scenario: 'Câu hỏi: "The factory ______ produces electric batteries will open next spring." (A) where  (B) which  (C) whom  (D) whose',
        code: `Danh từ phía trước: "The factory" (địa điểm -> bẫy chọn "where"!)\nPhía sau chỗ trống: "produces electric batteries" -> THIẾU CHỦ NGỮ!\n-> "where" cần mệnh đề ĐỦ S + V; thiếu S phải dùng "which"!`,
        output: 'Đáp án đúng: (B) which',
        explanation:
          'Đừng bao giờ thấy từ chỉ nơi chốn (factory, office, building) là chọn ngay `where`. Hãy kiểm tra phía sau: nếu thấy ngay động từ (`produces`), mệnh đề đang thiếu Chủ ngữ nên bắt buộc dùng `which` (hoặc `that`).',
      },
      {
        title: 'Ví dụ 2 — Rút gọn mệnh đề quan hệ V-ing vs V-ed',
        scenario: 'Câu hỏi: "All reimbursement forms ______ after the Friday deadline will be processed in the next pay cycle." (A) receive  (B) receiving  (C) received  (D) are received',
        code: `Động từ chính của câu: "will be processed" (đã có rồi -> loại A và D!)\nSau chỗ trống: giới từ "after" (không có tân ngữ) + nghĩa bị động (mẫu đơn ĐƯỢC nhận)\n-> Rút gọn bị động: V3/ed -> received`,
        output: 'Đáp án đúng: (C) received',
        explanation:
          'Câu đã có động từ chia thì chính là `will be processed`, nên tuyệt đối loại các động từ chia thì (A) receive và (D) are received. Mẫu đơn không tự nhận mà "được nhận" (bị động) nên chọn (C) received.',
      },
      {
        title: 'Ví dụ 3 — Bẫy sở hữu "whose + Noun"',
        scenario: 'Câu hỏi: "We are looking for a graphic designer ______ portfolio demonstrates strong typography skills." (A) who  (B) whom  (C) whose  (D) which',
        code: `Cấu trúc: a graphic designer [____] portfolio (Danh từ không mạo từ) + demonstrates (V)\nÝ nghĩa: nhà thiết kế CÓ HỒ SƠ NĂNG LỰC (his/her portfolio)\n-> Chỉ có "whose" nối được Danh từ sở hữu!`,
        output: 'Đáp án đúng: (C) whose',
        explanation:
          'Dấu hiệu nhận diện `whose` trong 2 giây: ngay sau chỗ trống là một Danh từ đứng trơ không có mạo từ (`a/an/the`) và có quan hệ sở hữu với danh từ phía trước.',
      },
    ],
    commonPitfalls: [
      'Thấy danh từ chỉ địa điểm (`office, city, branch`) là khoanh ngay `where` dù phía sau thiếu chủ ngữ hoặc tân ngữ (lẽ ra phải dùng `which`).',
      'Dùng `that` ngay sau dấu phẩy (`,`) trong mệnh đề quan hệ không xác định hoặc ngay sau giới từ (`in that` sai, phải là `in which`).',
      'Chọn động từ chia thì (`is submitted / submits`) cho vị trí rút gọn mệnh đề quan hệ trong khi câu đã có động từ chính ở phía sau.',
      'Chia bị động cho các nội động từ kinh điển (`was occurred`, `is happened`, `was arrived`, `is expired`).',
    ],
    mindmapNodes: [
      {
        label: 'Đại từ & Trạng từ quan hệ',
        children: [
          'who + V | whom + S + V | whose + N (không mạo từ)',
          'CẤM dùng "that" sau dấu phẩy hoặc sau giới từ',
          'where / when + mệnh đề ĐỦ S-V-O (thiếu S/O -> dùng which)',
        ],
      },
      {
        label: 'Rút gọn mệnh đề quan hệ',
        children: [
          'Kiểm tra câu đã có Động từ chính chưa -> loại V chia thì',
          'Chủ động (thường có O sau) -> V-ing',
          'Bị động (thường có giới từ sau) -> V3/ed',
        ],
      },
      {
        label: 'Câu bị động & Nội động từ',
        children: [
          'Nhìn sau chỗ trống: không có O / có giới từ -> Bị động (be + V3)',
          'Nội động từ KHÔNG bị động: occur, happen, rise, arrive, expire, remain',
        ],
      },
    ],
    exercises: [
      {
        id: 'toeic-04-q1',
        difficulty: 'easy',
        title: 'Câu 1 (Part 5 · Rút gọn mệnh đề quan hệ bị động)',
        prompt:
          'The safety guidelines ______ in the employee handbook must be followed by all warehouse staff.',
        hint: 'Câu đã có động từ chính là "must be followed". Phía sau chỗ trống là giới từ "in".',
        solutionMarkdown:
          'Câu đã có động từ chính `must be followed`, nên chỗ trống là rút gọn mệnh đề quan hệ mang nghĩa bị động (các hướng dẫn ĐƯỢC nêu ra) -> `(C) outlined`.',
        mcqExercise: {
          partLabel: 'Part 5 · Rút gọn mệnh đề',
          options: ['outline', 'outlining', 'outlined', 'are outlined'],
          correctIndex: 2,
          optionExplanations: [
            '(A) outline — Sai: Động từ chia thì, khiến câu có 2 động từ chính không nối bằng liên từ.',
            '(B) outlining — Sai: Rút gọn chủ động, vô nghĩa vì "hướng dẫn" không tự phác thảo.',
            '(C) outlined — ĐÚNG: Rút gọn bị động (= which are outlined in the handbook).',
            '(D) are outlined — Sai: Thừa động từ chia thì vì câu đã có "must be followed".',
          ],
          takeaway: 'Câu đã có V chính -> gạch hết đáp án chia thì, xét V-ing (chủ động) vs V3/ed (bị động).',
        },
      },
      {
        id: 'toeic-04-q2',
        difficulty: 'medium',
        title: 'Câu 2 (Part 5 · Bẫy dấu phẩy & Đại từ quan hệ)',
        prompt:
          'The renovated downtown library, ______ attracts over 5,000 visitors weekly, will host a free tech fair this Saturday.',
        hint: 'Có dấu phẩy ngay trước chỗ trống — đại từ nào bị CẤM tuyệt đối?',
        solutionMarkdown:
          'Mệnh đề quan hệ không xác định (có dấu phẩy) thay cho danh từ chỉ vật `library` -> CẤM `that`, chọn `(B) which`.',
        mcqExercise: {
          partLabel: 'Part 5 · Đại từ quan hệ',
          options: ['that', 'which', 'where', 'what'],
          correctIndex: 1,
          optionExplanations: [
            '(A) that — Sai: Tuyệt đối không dùng "that" sau dấu phẩy.',
            '(B) which — ĐÚNG: Thay thế cho danh từ chỉ vật "library" làm chủ ngữ của động từ "attracts".',
            '(C) where — Sai (bẫy địa điểm): Phía sau là động từ "attracts" (thiếu chủ ngữ), không dùng được "where".',
            '(D) what — Sai: "what" không dùng làm đại từ quan hệ đứng sau danh từ.',
          ],
          takeaway: 'Sau dấu phẩy: chỉ dùng who / whom / whose / which / where / when — CẤM "that"!',
        },
      },
      {
        id: 'toeic-04-q3',
        difficulty: 'medium',
        title: 'Câu 3 (Part 5 · Đại từ sở hữu "whose")',
        prompt:
          'Customers ______ orders exceed $150 automatically qualify for complimentary express shipping.',
        hint: 'Ngay sau chỗ trống là danh từ "orders" (không có mạo từ) mang nghĩa "đơn hàng của khách hàng".',
        solutionMarkdown:
          'Danh từ `orders` thuộc sở hữu của `Customers` -> dùng đại từ quan hệ sở hữu `(D) whose`.',
        mcqExercise: {
          partLabel: 'Part 5 · Sở hữu whose',
          options: ['who', 'whom', 'which', 'whose'],
          correctIndex: 3,
          optionExplanations: [
            '(A) who — Sai: Sau "who" phải là động từ, không ghép trực tiếp "who orders exceed".',
            '(B) whom — Sai: Không diễn đạt quan hệ sở hữu giữa "Customers" và "orders".',
            '(C) which — Sai: Không dùng cho người ("Customers").',
            '(D) whose — ĐÚNG: "Customers whose orders exceed $150" = Khách hàng có đơn hàng vượt $150.',
          ],
          takeaway: 'N1 + whose + N2 (không mạo từ) + V = N1 có N2...',
        },
      },
      {
        id: 'toeic-04-q4',
        difficulty: 'hard',
        title: 'Câu 4 (Part 5 · Bẫy Nội động từ không chia bị động)',
        prompt:
          'Due to unexpected supply shortages, a slight delay in shipping ______ earlier this week.',
        hint: 'Động từ "occur" (xảy ra) là nội động từ — có bao giờ chia bị động không?',
        solutionMarkdown:
          '`occur` là nội động từ không bao giờ chia bị động (`was occurred` luôn sai). Có dấu hiệu `earlier this week` (quá khứ) -> `(A) occurred`.',
        mcqExercise: {
          partLabel: 'Part 5 · Bẫy nội động từ',
          options: ['occurred', 'was occurred', 'is occurring', 'has been occurred'],
          correctIndex: 0,
          optionExplanations: [
            '(A) occurred — ĐÚNG: Nội động từ chia Quá khứ đơn chủ động phù hợp với "earlier this week".',
            '(B) was occurred — Sai (bẫy): "occur" là nội động từ, không bao giờ có dạng bị động.',
            '(C) is occurring — Sai: Lệch thì với "earlier this week".',
            '(D) has been occurred — Sai: Lỗi chia bị động với nội động từ.',
          ],
          takeaway: 'Không bao giờ chia bị động cho: occur, happen, take place, arrive, rise, expire, remain.',
        },
      },
    ],
  },

  {
    id: 'toeic-05-conjunctions-part6',
    trackId: 'toeic',
    order: 5,
    title: 'Bài 5: Liên từ, Giới từ & Chiến thuật điền đoạn Email/Thông báo (Part 6)',
    summary:
      'Phân biệt cặp Liên từ (+ S+V) vs Giới từ (+ N/V-ing) vs Trạng từ liên kết và bí quyết giải nhanh 16 câu Part 6 trong 10 phút.',
    quickSummary:
      'Part 5 & Part 6 cực kỳ hay kiểm tra cặp đối lập `Although vs Despite`, `Because vs Because of`, `While vs During`. Nắm chắc bảng phân loại cấu trúc + quy trình đọc ngữ cảnh liền kề giúp bạn xử lý gọn cả câu điền câu (Sentence Insertion) ở Part 6.',
    estimatedMinutes: 35,
    chapterId: 'toeic-ch2',
    chapterTitle: 'Chặng 2 — Tăng tốc Ngữ pháp & Đọc hiểu (Mục tiêu 450 → 650)',
    chapterLabel: 'Chặng 2 · Mục tiêu 450 → 650',
    chapterAccent: 'indigo',
    difficulty: 'Trung bình',
    theoryMarkdown: `# Liên từ, Giới từ & Chiến thuật chinh phục Part 6

## 1. Bảng đối chiếu vàng: Liên từ (+ Mệnh đề) vs Giới từ (+ Cụm N/V-ing) vs Trạng từ nối

| Quan hệ nghĩa | Liên từ (\`+ S + V\`) | Giới từ (\`+ N / V-ing\`) | Trạng từ nối (\`; ___, S + V\`) |
| --- | --- | --- | --- |
| **Tương phản** | \`although, though, even though, whereas, while\` | \`despite, in spite of, regardless of\` | \`however, nevertheless, nonetheless\` |
| **Nguyên nhân** | \`because, since, as, now that\` | \`because of, due to, owing to, thanks to\` | \`therefore, consequently, thus, hence\` |
| **Thời gian** | \`while, when, before, after, until, once\` | \`during, throughout, prior to, following, upon\` | \`meanwhile, subsequently, afterwards\` |
| **Điều kiện** | \`if, unless, provided (that), as long as\` | \`in case of, without, barring\` | \`otherwise\` |
| **Bổ sung** | \`and, as well as\` (nối song song) | \`in addition to, besides, along with\` | \`furthermore, moreover, in addition\` |

## 2. 4 Cặp từ "sát thủ" hay nhầm nhất trong TOEIC
- **\`Although / Even though\` (+ S + V)** ≠ **\`Despite / In spite of\` (+ N/V-ing)** — *Tuyệt đối không viết \`Despite of\`!*
- **\`While\` (+ S + V / V-ing)** ≠ **\`During\` (+ Danh từ chỉ khoảng thời gian)** — *During the conference* (Đúng), ~~During we attended~~ (Sai).
- **\`Until\` (hành động liên tục cho tới mốc)** ≠ **\`By\` (hạn chót hoàn thành 1 lần)** — *Submit the form **by** Friday* (Hạn chót nộp), *The office stays open **until** 6 P.M.* (Mở liên tục tới 6 giờ).
- **\`Except (for)\` (ngoại trừ)** ≠ **\`Besides / In addition to\` (bên cạnh, cộng thêm)**.

## 3. Chiến thuật giải Part 6 (4 đoạn · 16 câu trong 10 phút)
Mỗi đoạn Part 6 (Email, Memo, Thông báo, Bài báo ngắn) gồm 4 câu: **1–2 câu Ngữ pháp/Từ loại** (làm nhanh 10 giây), **1 câu Từ vựng ngữ cảnh**, và **1 câu Điền cả câu (Sentence Insertion)**.
- **Quy tắc giải câu Điền cả câu**: Đọc kỹ **câu đứng ngay trước** và **câu đứng ngay sau** chỗ trống để tìm **từ nối mạch (Cohesive Devices)**:
  1. Đại từ thay thế: \`this, these, such, it, they\` (ám chỉ danh từ vừa nhắc ở câu trước).
  2. Mạch logic: \`However, Therefore, As a result, For this reason, In addition\`.
  3. Sự đồng nhất về **thì động từ** và **ngôi xưng** (\`we / our company\` vs \`you / customers\`).
`,
    workedExamples: [
      {
        title: 'Ví dụ 1 — Phân biệt Liên từ vs Giới từ trong 3 giây (Part 5)',
        scenario: 'Câu hỏi: "______ the heavy rain, the outdoor product launch attracted more than 400 attendees." (A) Although  (B) Despite  (C) However  (D) Even though',
        code: `Phía sau chỗ trống: "the heavy rain" -> CỤM DANH TỪ (không có động từ!)\n(A) Although + S + V -> Loại\n(D) Even though + S + V -> Loại\n(C) However + dấu phẩy + S + V -> Loại\n(B) Despite + Cụm Danh từ -> ĐÚNG!`,
        output: 'Đáp án đúng: (B) Despite',
        explanation:
          'Nhìn dấu phẩy ở giữa câu: cụm trước dấu phẩy chỉ có `the heavy rain` (không có động từ chia thì) -> chỉ có Giới từ (B) Despite đứng trước cụm danh từ.',
      },
      {
        title: 'Ví dụ 2 — Bẫy "By" (Hạn chót) vs "Until" (Liên tục)',
        scenario: 'Câu hỏi: "Please submit your revised travel itinerary to the HR coordinator ______ 5:00 P.M. this Thursday." (A) until  (B) by  (C) during  (D) since',
        code: `Động từ chính: "submit" (nộp -> hành động chốt 1 lần, có hạn chót)\n"submit ... BY 5:00 P.M." = nộp TRƯỚC / CHẬM NHẤT lúc 5 giờ chiều\n(Nếu là "stay open / wait / work" mới dùng "until")`,
        output: 'Đáp án đúng: (B) by',
        explanation:
          'Đây là câu bẫy giới từ thời gian xuất hiện dày đặc ở Part 5–6. Động từ chỉ hạn chót (`submit, complete, finish, return, register`) đi với `by`; động từ kéo dài liên tục (`remain open, continue, stay, wait`) đi với `until`.',
      },
      {
        title: 'Ví dụ 3 — Kỹ thuật bắt từ nối cho câu Điền câu (Part 6)',
        scenario: 'Đoạn Email: "Our main elevator will undergo routine maintenance this Friday from 8 A.M. to 2 P.M. [____]. We apologize for any inconvenience this may cause." (A) The new cafeteria menu was very popular.  (B) During this time, staff are advised to use the east stairwell.  (C) Maintenance costs fell by 10 percent last year.  (D) Please send your resume to our director.',
        code: `Câu trước: bảo trì thang máy từ 8 A.M. đến 2 P.M. (tương lai)\nTìm từ khóa nối mạch: "During this time" (= trong khung giờ 8 A.M. – 2 P.M.) + giải pháp thay thế ("use the east stairwell")\nCâu sau: "We apologize for any inconvenience" -> khớp hoàn toàn mạch thông báo!`,
        output: 'Đáp án đúng: (B)',
        explanation:
          'Không cần dịch hết bức email từ đầu! Cụm chỉ định `During this time` ở phương án (B) móc trực tiếp vào khung giờ ở câu ngay trước và dẫn mượt sang câu xin lỗi ở ngay sau.',
      },
    ],
    commonPitfalls: [
      'Nhầm lẫn giữa `Although / Because / While` (cần S + V) với `Despite / Due to / During` (chỉ cần Cụm N / V-ing).',
      'Chọn `However` để nối 2 mệnh đề chỉ cách nhau bằng dấu phẩy mà không có dấu chấm phẩy (`; however,`) — trong tiếng Anh chuẩn đây là lỗi comma splice.',
      'Nhầm `until` với `by` khi gặp các động từ hạn chót (`submit, register, pay, complete`).',
      'Làm câu điền câu Part 6 chỉ bằng cách đọc câu trước mà quên đọc **câu ngay phía sau chỗ trống**.',
    ],
    mindmapNodes: [
      {
        label: 'Phân loại cấu trúc theo phía sau chỗ trống',
        children: [
          'Sau là S + V -> Liên từ (Although, Because, While, Unless)',
          'Sau là N / V-ing -> Giới từ (Despite, Due to, During, Prior to)',
          'Sau có dấu phẩy -> Trạng từ nối (However, Therefore, Meanwhile)',
        ],
      },
      {
        label: 'Cặp giới từ dễ mất điểm',
        children: [
          'By (hạn chót: submit by) vs Until (kéo dài: open until)',
          'During + N sự kiện vs For + khoảng thời gian (for 3 days)',
          'Prior to (= before + N) · Following (= after + N)',
        ],
      },
      {
        label: 'Quy trình 10 phút cho Part 6',
        children: [
          'Câu ngữ pháp/từ loại -> giải nhanh 10 giây như Part 5',
          'Câu điền cả câu -> đọc câu TRƯỚC + câu SAU, bắt đại từ (this, such, they)',
          'Kiểm tra sự nhất quán thì động từ toàn đoạn',
        ],
      },
    ],
    exercises: [
      {
        id: 'toeic-05-q1',
        difficulty: 'easy',
        title: 'Câu 1 (Part 5 · Liên từ vs Giới từ chỉ nguyên nhân)',
        prompt:
          '______ a technical glitch in the billing server, several invoices were sent out one day late.',
        hint: 'Phía sau chỗ trống là cụm danh từ "a technical glitch..." (không có động từ).',
        solutionMarkdown:
          'Sau chỗ trống là cụm danh từ -> cần giới từ chỉ nguyên nhân `(B) Due to`.',
        mcqExercise: {
          partLabel: 'Part 5 · Liên từ vs Giới từ',
          options: ['Because', 'Due to', 'Since', 'Therefore'],
          correctIndex: 1,
          optionExplanations: [
            '(A) Because — Sai: Là liên từ, đòi hỏi mệnh đề đầy đủ S + V phía sau.',
            '(B) Due to — ĐÚNG: Giới từ (= Because of) đứng trước cụm danh từ "a technical glitch".',
            '(C) Since — Sai: Liên từ chỉ nguyên nhân cũng cần S + V.',
            '(D) Therefore — Sai: Trạng từ nối chỉ kết quả, thường đứng đầu câu sau dấu chấm/chấm phẩy và có dấu phẩy theo sau.',
          ],
          takeaway: 'Cụm danh từ (không có V) -> chọn Giới từ: Due to / Because of / Despite / During.',
        },
      },
      {
        id: 'toeic-05-q2',
        difficulty: 'medium',
        title: 'Câu 2 (Part 5 · Bẫy While vs During)',
        prompt:
          'All mobile phones should be switched to silent mode ______ the annual shareholders meeting.',
        hint: 'Phía sau là cụm danh từ chỉ sự kiện "the annual shareholders meeting".',
        solutionMarkdown:
          'Trước cụm danh từ chỉ sự kiện/khoảng thời gian có tên gọi cụ thể dùng giới từ `(C) during`.',
        mcqExercise: {
          partLabel: 'Part 5 · Giới từ thời gian',
          options: ['while', 'when', 'during', 'meanwhile'],
          correctIndex: 2,
          optionExplanations: [
            '(A) while — Sai: Liên từ cần mệnh đề S + V hoặc V-ing (không đi trực tiếp với cụm danh từ).',
            '(B) when — Sai: Liên từ cần S + V.',
            '(C) during — ĐÚNG: Giới từ đứng trước cụm danh từ sự kiện ("during the meeting").',
            '(D) meanwhile — Sai: Trạng từ nối đứng độc lập với dấu phẩy ("Meanwhile, ...").',
          ],
          takeaway: 'While + S+V / V-ing | During + Danh từ sự kiện | Meanwhile, S + V.',
        },
      },
      {
        id: 'toeic-05-q3',
        difficulty: 'medium',
        title: 'Câu 3 (Part 6 · Điền từ vào đoạn Thông báo)',
        prompt: 'Chọn đáp án phù hợp nhất để điền vào chỗ trống [1] trong thông báo dưới đây:',
        hint: 'Đọc câu trước ("will be closed for repaving") để xác định quan hệ logic với việc đổi bãi đỗ xe.',
        solutionMarkdown:
          'Câu trước nêu nguyên nhân (bãi đỗ xe phía Bắc đóng cửa để trải nhựa), câu sau nêu kết quả/hướng dẫn (nhân viên được yêu cầu đỗ ở khu phía Nam) -> `(A) Therefore`.',
        mcqExercise: {
          partLabel: 'Part 6 · Điền trạng từ nối',
          passage:
            'MEMO — To: All Staff | Subject: Parking Lot Maintenance\nStarting Monday, May 12, the North Parking Lot will be closed for repaving for three days. [1], employees who normally park in the North Lot are asked to use the South Garage at no extra charge.',
          options: ['Therefore', 'However', 'Otherwise', 'Nevertheless'],
          correctIndex: 0,
          optionExplanations: [
            '(A) Therefore — ĐÚNG: Chỉ hệ quả trực tiếp ("Vì vậy, nhân viên được yêu cầu dùng bãi Nam").',
            '(B) However — Sai: Chỉ sự tương phản, không khớp mạch nhân–quả.',
            '(C) Otherwise — Sai: Mang nghĩa "nếu không thì", không có câu điều kiện/yêu cầu trước đó.',
            '(D) Nevertheless — Sai: Mang nghĩa "tuy nhiên", cùng nhóm tương phản với However.',
          ],
          takeaway: 'Part 6 có dấu phẩy ngay sau chỗ trống đầu câu -> chọn Trạng từ liên kết và đối chiếu mạch nghĩa 2 câu liền kề.',
        },
      },
      {
        id: 'toeic-05-q4',
        difficulty: 'hard',
        title: 'Câu 4 (Part 6 · Điền cả câu — Sentence Insertion)',
        prompt: 'Chọn câu phù hợp nhất điền vào vị trí [2] để hoàn chỉnh email gửi khách hàng:',
        hint: 'Chú ý cụm "this voucher" ở câu đứng ngay SAU chỗ trống [2]!',
        solutionMarkdown:
          'Câu sau nhắc trực tiếp `this voucher` (phiếu giảm giá này) -> câu ở vị trí [2] bắt buộc phải giới thiệu về phiếu giảm giá đó -> `(C) To thank you for your patience, we have enclosed a $20 discount voucher.`',
        mcqExercise: {
          partLabel: 'Part 6 · Sentence Insertion',
          passage:
            'Dear Ms. Nguyen,\nWe sincerely regret the delay in delivering your recent kitchenware order. Your package has now left our warehouse and is scheduled to arrive this Friday. [2] Simply enter the code printed on this voucher at checkout on your next visit to our website.',
          options: [
            'Our warehouse was relocated to Da Nang last autumn.',
            'Please return any damaged items within seven days.',
            'To thank you for your patience, we have enclosed a $20 discount voucher.',
            'We plan to launch a new line of cookware next summer.',
          ],
          correctIndex: 2,
          optionExplanations: [
            '(A) Sai: Nói chuyện chuyển kho năm ngoái, đứt mạch và không giải thích "this voucher" ở câu sau.',
            '(B) Sai: Nói về đổi trả hàng hỏng, không liên quan đến "this voucher".',
            '(C) ĐÚNG: Giới thiệu "a $20 discount voucher", khớp khít với "this voucher" ngay câu phía sau.',
            '(D) Sai: Thông tin quảng cáo sản phẩm mới lạc đề.',
          ],
          takeaway: 'Gặp câu điền câu Part 6: soi ngay các từ chỉ định ("this, these, such, it") ở câu ĐỨNG SAU chỗ trống!',
        },
      },
    ],
  },

  {
    id: 'toeic-06-part7-single-passage',
    trackId: 'toeic',
    order: 6,
    title: 'Bài 6: Kỹ thuật Skimming, Scanning & Paraphrasing chinh phục Part 7 Đoạn đơn',
    summary:
      'Làm chủ quy trình đọc ngược (đọc câu hỏi trước), xác định từ khóa định vị (Scanning) và bảng 20 cặp từ đồng nghĩa (Paraphrasing) kinh điển của Part 7.',
    quickSummary:
      'Part 7 Đoạn đơn (29 câu) không kiểm tra khả năng dịch văn hay mà kiểm tra tốc độ định vị thông tin (Scanning) và nhận diện diễn đạt tương đương (Paraphrasing). Đáp án đúng của ETS hiếm khi chép y nguyên từ trong bài mà luôn thay bằng từ đồng nghĩa!',
    estimatedMinutes: 35,
    chapterId: 'toeic-ch2',
    chapterTitle: 'Chặng 2 — Tăng tốc Ngữ pháp & Đọc hiểu (Mục tiêu 450 → 650)',
    chapterLabel: 'Chặng 2 · Mục tiêu 450 → 650',
    chapterAccent: 'indigo',
    difficulty: 'Trung bình',
    theoryMarkdown: `# Skimming, Scanning & Paraphrasing — Part 7 Đoạn đơn

## 1. Quy trình 4 bước đọc Part 7 không bị "quá tải chữ"
1. **Nhìn vỏ văn bản (3 giây)**: Email / Thông báo / Quảng cáo / Tin nhắn? Ai gửi – Ai nhận – Tiêu đề (\`Subject\`) là gì?
2. **Đọc câu hỏi trước (chưa đọc 4 đáp án A-B-C-D ngay để đỡ nhiễu)**: Gạch chân **Từ khóa định vị** (Tên riêng, ngày giờ, con số, danh từ chuyên biệt).
3. **Skim & Scan theo thứ tự câu hỏi**: Câu hỏi Part 7 thường đi **từ trên xuống dưới** theo mạch đoạn văn:
   - Câu 1 (Mục đích chính: *What is the purpose of the email?*) → Đọc **Subject + 2 câu đầu tiên**.
   - Câu chi tiết (*When / What is mentioned about...*) → Scan đúng đoạn chứa từ khóa.
   - Câu cuối / Yêu cầu hành động (*What are recipients asked to do?*) → Đọc **đoạn cuối + P.S. / Lưu ý dưới cùng**.
4. **Đối chiếu Paraphrasing**: Đáp án đúng hầu như luôn **diễn đạt lại bằng từ đồng nghĩa**, còn đáp án cóp nguyên văn từ trong bài hay bị đổi 1 chi tiết nhỏ để làm bẫy!

## 2. Bảng 12 cặp Paraphrasing "ruột" xuất hiện liên tục trong Part 7

| Trong bài đọc (Passage) | Trong đáp án đúng (Answer Choice) | Nghĩa tương đương |
| --- | --- | --- |
| \`at no cost / complimentary\` | \`free of charge\` | Miễn phí |
| \`prior to / in advance\` | \`before / ahead of time\` | Trước thời hạn |
| \`postpone / reschedule\` | \`delay / move to a later date\` | Hoãn / dời lịch |
| \`mandatory / required\` | \`compulsory / must be completed\` | Bắt buộc |
| \`notify / inform\` | \`let someone know / alert\` | Thông báo |
| \`reimburse / refund\` | \`pay back / return money\` | Hoàn tiền |
| \`renovate / refurbish\` | \`remodel / modernize / upgrade\` | Cải tạo / nâng cấp |
| \`eligible / qualified\` | \`meet the requirements\` | Đủ điều kiện |
| \`submit / turn in\` | \`hand in / send in\` | Nộp hồ sơ/tài liệu |
| \`annually / once a year\` | \`every year / yearly\` | Hằng năm |
| \`out of stock / unavailable\` | \`sold out / currently depleted\` | Hết hàng |
| \`reduce / cut down on\` | \`lower / decrease / minimize\` | Cắt giảm |

## 3. Xử lý 2 dạng câu hỏi đặc trưng của Đoạn đơn
- **Câu hỏi từ vựng trong ngữ cảnh** (*The word "run" in paragraph 2 is closest in meaning to...*): Thay lần lượt 4 đáp án vào đúng câu gốc trong bài — tuyệt đối không chọn theo nghĩa phổ biến nhất ngoài ngữ cảnh! (VD: \`run a business\` = \`operate / manage\`, không phải \`jog\`).
- **Câu hỏi tin nhắn nhóm (Text Message Chain) — "What does Mr. Lee mean when he writes '...'?"**: Luôn đọc **1–2 tin nhắn ngay phía trước** để hiểu câu đó là đồng ý, từ chối khéo, hay nhờ làm hộ.
`,
    workedExamples: [
      {
        title: 'Ví dụ 1 — Nhận diện Paraphrasing trong câu hỏi Mục đích (Email)',
        scenario: 'Tiêu đề: "Revisions to Annual Leave Policy". Câu đầu: "Beginning July 1, employees must submit vacation requests at least two weeks in advance through the HR portal." Câu hỏi: What is the purpose of the memo? (A) To announce a new vacation destination  (B) To explain an updated time-off procedure  (C) To hire a new HR coordinator  (D) To cancel all summer vacations',
        code: `Paraphrase chuỗi:\n• "Revisions" = "updated"\n• "Annual Leave Policy" = "time-off procedure"\n• "Beginning July 1, employees must submit..." = giải thích quy trình mới`,
        output: 'Đáp án đúng: (B) To explain an updated time-off procedure',
        explanation:
          'Từ "Annual Leave" được paraphrase thành "time-off", "Revisions" thành "updated". Phương án (A) và (D) bẫy lặp chữ "vacation" nhưng sai hoàn toàn ý chính.',
      },
      {
        title: 'Ví dụ 2 — Bẫy từ vựng đa nghĩa trong ngữ cảnh (Vocabulary-in-Context)',
        scenario: 'Câu gốc: "The workshop will cover essential strategies for retaining loyal clients." Câu hỏi: The word "cover" is closest in meaning to: (A) hide  (B) wrap  (C) address  (D) insure',
        code: `Thay vào câu gốc: "The workshop will [____] essential strategies..."\n• hide strategies (giấu) -> vô nghĩa\n• wrap strategies (gói) -> vô nghĩa\n• address strategies (đề cập / bàn luận) -> KHỚP NGỮ CẢNH!\n• insure strategies (bảo hiểm) -> vô nghĩa`,
        output: 'Đáp án đúng: (C) address',
        explanation:
          'Nghĩa phổ biến nhất của "cover" là che phủ/bọc, nhưng trong ngữ cảnh hội thảo/tài liệu, `cover a topic` đồng nghĩa với `address / discuss / include`.',
      },
    ],
    commonPitfalls: [
      'Đọc dịch từ đầu tới cuối bài văn rồi mới xem câu hỏi, khiến mất quá nhiều thời gian và quên sạch chi tiết khi sang câu thứ 3.',
      'Chọn đáp án chỉ vì thấy lặp lại y nguyên một vài từ trong bài đọc mà không kiểm tra xem động từ/phủ định có bị đảo nghĩa không.',
      'Chọn nghĩa quen thuộc nhất của từ trong câu hỏi Vocabulary-in-Context mà không đặt lại vào câu gốc để thử.',
      'Bỏ sót phần chú thích nhỏ (`Note:`, `P.S.`, `*Valid until...`) ở cuối quảng cáo hoặc email — đây là nơi ETS giấu đáp án rất nhiều!',
    ],
    mindmapNodes: [
      {
        label: 'Quy trình 4 bước Đoạn đơn',
        children: [
          '1. Quét tiêu đề & loại văn bản (3 giây)',
          '2. Đọc câu hỏi & gạch chân từ khóa định vị',
          '3. Scan đúng vùng (Đầu = mục đích, Giữa = chi tiết, Cuối = hành động)',
          '4. Chốt đáp án qua Paraphrasing',
        ],
      },
      {
        label: 'Paraphrasing cốt lõi',
        children: [
          'complimentary = free of charge · prior to = before',
          'postpone = delay · mandatory = required',
          'reimburse = pay back · renovate = upgrade',
        ],
      },
      {
        label: 'Dạng câu hỏi đặc biệt',
        children: [
          'Từ vựng ngữ cảnh: thay từng phương án vào câu gốc',
          'Tin nhắn hàm ý: đọc 1–2 tin ngay trước đó',
          'Luôn kiểm tra dòng Note / P.S. cuối bài',
        ],
      },
    ],
    exercises: [
      {
        id: 'toeic-06-q1',
        difficulty: 'easy',
        title: 'Câu 1 (Part 7 Đoạn đơn · Câu hỏi Mục đích & Paraphrasing)',
        prompt: 'Đọc thông báo ngắn dưới đây và cho biết mục đích chính của thông báo là gì:',
        hint: 'Đọc câu đầu tiên và đối chiếu cặp đồng nghĩa: "refurbishing" = ? ; "temporarily relocated" = ?',
        solutionMarkdown:
          'Thông báo cho biết chi nhánh trung tâm đóng cửa tạm thời để nâng cấp (`refurbishing`) và chuyển dịch vụ tạm sang địa điểm khác (`temporarily moved`) -> `(B) To inform customers of a temporary branch closure and relocation.`',
        mcqExercise: {
          partLabel: 'Part 7 · Đoạn đơn (Mục đích)',
          passage:
            'NOTICE TO VALUED CLIENTS — GreenLeaf Bank\nFrom June 3 to June 14, our Main Street branch will be closed while we refurbish the customer lounge and install new self-service kiosks. During this period, all teller services will be temporarily relocated to our Riverview branch, just two blocks east. Online banking remains available 24/7 at no extra fee.',
          options: [
            'To announce the permanent closing of GreenLeaf Bank',
            'To inform customers of a temporary branch closure and relocation',
            'To advertise a new credit card with lower fees',
            'To recruit tellers for the Riverview branch',
          ],
          correctIndex: 1,
          optionExplanations: [
            '(A) Sai (bẫy đổi mức độ): Bài nói "From June 3 to June 14" (tạm thời), không phải đóng vĩnh viễn ("permanent").',
            '(B) ĐÚNG: Paraphrase trọn vẹn ý đóng cửa tạm để nâng cấp và chuyển địa điểm giao dịch tạm thời.',
            '(C) Sai: Không đề cập thẻ tín dụng; chỉ nhắc "at no extra fee" cho dịch vụ ngân hàng trực tuyến.',
            '(D) Sai: Không phải thông báo tuyển dụng.',
          ],
          takeaway: 'Cảnh giác tuyệt đối với bẫy thay đổi mức độ: "temporarily" bị tráo thành "permanently", "some" bị tráo thành "all".',
        },
      },
      {
        id: 'toeic-06-q2',
        difficulty: 'medium',
        title: 'Câu 2 (Part 7 Đoạn đơn · Từ vựng trong ngữ cảnh)',
        prompt: 'Trong thông báo của GreenLeaf Bank ở câu 1, từ "refurbish" gần nghĩa nhất với từ nào?',
        hint: 'Gắn vào ngữ cảnh: đóng cửa chi nhánh để "refurbish the customer lounge and install new kiosks".',
        solutionMarkdown:
          '`refurbish` trong bối cảnh phòng chờ / tòa nhà đồng nghĩa với `renovate / upgrade` (cải tạo, làm mới) -> `(C) renovate`.',
        mcqExercise: {
          partLabel: 'Part 7 · Từ vựng ngữ cảnh',
          passage:
            '"From June 3 to June 14, our Main Street branch will be closed while we refurbish the customer lounge and install new self-service kiosks."',
          options: ['purchase', 'demolish', 'renovate', 'inspect'],
          correctIndex: 2,
          optionExplanations: [
            '(A) purchase — Sai: Mua mới, không khớp ngữ cảnh nâng cấp phòng chờ sẵn có.',
            '(B) demolish — Sai: Phá dỡ hoàn toàn, mâu thuẫn với việc mở lại sau 11 ngày.',
            '(C) renovate — ĐÚNG: Cải tạo, tân trang lại không gian (cặp paraphrase kinh điển của TOEIC).',
            '(D) inspect — Sai: Kiểm tra/thanh tra, không bao hàm việc tân trang lắp thiết bị mới.',
          ],
          takeaway: 'Bộ 3 đồng nghĩa nâng cấp cơ sở vật chất cực hay thi: refurbish = renovate = remodel.',
        },
      },
      {
        id: 'toeic-06-q3',
        difficulty: 'medium',
        title: 'Câu 3 (Part 7 Đoạn đơn · Câu hỏi Hàm ý tin nhắn)',
        prompt:
          'Đọc đoạn tin nhắn nhóm sau. Ý của Minh là gì khi nhắn "I can take care of the slides tonight"?',
        hint: 'Đọc tin nhắn ngay trước đó của Linh về việc thiếu thời gian chuẩn bị bài thuyết trình.',
        solutionMarkdown:
          'Linh nói kẹt sửa báo cáo ngân sách không kịp hoàn thiện slide; Minh trả lời `I can take care of the slides tonight` = đề nghị làm thay phần slide -> `(A) He is offering to complete the presentation file for Linh.`',
        mcqExercise: {
          partLabel: 'Part 7 · Hàm ý tin nhắn',
          passage:
            'Linh (4:12 PM): Our client pitch was moved up to 9 AM tomorrow, and I\'m still finalizing the Q3 budget numbers. I\'m worried I won\'t finish the slide deck in time.\nMinh (4:14 PM): Don\'t stress. I can take care of the slides tonight if you send me your outline.',
          options: [
            'He is offering to complete the presentation file for Linh.',
            'He wants to postpone the client pitch until next week.',
            'He needs Linh to finish the Q3 budget tonight.',
            'He is asking to borrow a projector for tomorrow.',
          ],
          correctIndex: 0,
          optionExplanations: [
            '(A) ĐÚNG: "take care of the slides" = đảm nhận hoàn thiện file thuyết trình giúp Linh.',
            '(B) Sai: Không đề cập dời lịch họp.',
            '(C) Sai: Ngược vai — Minh đang hỗ trợ phần slide, không thúc ép phần ngân sách.',
            '(D) Sai: Không nhắc đến máy chiếu.',
          ],
          takeaway: 'Cụm "take care of / handle / look into" trong tin nhắn Part 7 thường diễn đạt việc nhận làm hộ hoặc giải quyết sự cố.',
        },
      },
    ],
  },

  // =========================================================================
  // CHẶNG 3 — BỨT PHÁ NGHE SÂU & ĐỌC ĐA ĐOẠN (Mục tiêu 650 → 750, 3 bài)
  // =========================================================================
  {
    id: 'toeic-07-part3-part4-traps',
    trackId: 'toeic',
    order: 7,
    title: 'Bài 7: Chiến thuật Part 3 (Hội thoại) & Part 4 (Bài nói ngắn) — Bẫy đổi ý, Hàm ý & Biểu đồ',
    summary:
      'Làm chủ nhịp đọc trước 3 câu hỏi, bắt bẫy "đổi ý phút chót" (but/actually/instead), câu hỏi hàm ý (implied meaning) và nối nhanh câu hỏi Biểu đồ/Bảng biểu.',
    quickSummary:
      'Part 3 (39 câu) và Part 4 (30 câu) chiếm 69/100 câu Listening. Bí quyết để vượt 400+ Listening nằm ở **kỷ luật đọc trước 3 câu hỏi** trong lúc băng đọc phần hướng dẫn/chuyển đoạn, kết hợp phản xạ bắt 3 loại câu ăn điểm phân hóa: Đổi ý, Hàm ý, và Biểu đồ (Graphic).',
    estimatedMinutes: 35,
    chapterId: 'toeic-ch3',
    chapterTitle: 'Chặng 3 — Bứt phá Nghe sâu & Đọc đa đoạn (Mục tiêu 650 → 750)',
    chapterLabel: 'Chặng 3 · Mục tiêu 650 → 750',
    chapterAccent: 'violet',
    difficulty: 'Trung bình',
    theoryMarkdown: `# Chiến thuật Part 3 & Part 4 — Đổi ý, Hàm ý & Biểu đồ

## 1. Nhịp vàng "3–3–3" không bao giờ bị hụt băng ở Part 3 & 4
- **Trước khi đoạn băng phát (8–10 giây)**: Đọc lướt **chỉ 3 câu hỏi** (gạch thầm từ khóa: *Who, Problem, Next*, và xác định câu nào hỏi **Man** hay **Woman**). Không cố đọc hết 12 phương án A-B-C-D nếu chưa kịp.
- **Trong lúc nghe**: Bám sát tiến trình **Đầu đoạn (Câu 1: Bối cảnh/Chủ đề) → Giữa đoạn (Câu 2: Vấn đề/Chi tiết) → Cuối đoạn (Câu 3: Hành động tiếp theo)**.
- **Ngay khi băng kết thúc đoạn nói**: Tô dứt khoát 3 đáp án trong 5 giây rồi **LẬP TỨC nhảy sang đọc 3 câu hỏi của đoạn kế tiếp** (câu nào lỡ thì đoán nhanh rồi bỏ qua — tuyệt đối không tiếc nuối làm hỏng cả đoạn sau!).

## 2. Giải mã 3 dạng bẫy quyết định mốc 700–800+

| Dạng câu hỏi | Tín hiệu trong băng nghe | Chiến thuật xử lý |
| --- | --- | --- |
| **Bẫy đổi ý (Self-correction)** | \`actually, wait, on second thought, instead, originally... but now, unfortunately...\` | Thông tin nhắc **đầu tiên thường là BẪY**; đáp án đúng nằm **ngay sau từ chuyển hướng** (\`but / instead / actually\`). |
| **Câu hỏi Hàm ý (Implied Meaning)** | *"What does the woman mean when she says, 'I have a meeting at two'?"* | Không dịch nghĩa đen! Nghe câu **ngay trước câu trích dẫn** để xem người nói đang **từ chối lời mời**, **giục nhanh lên**, hay **đồng ý một phần**. |
| **Câu hỏi Biểu đồ / Lịch trình (Graphic)** | *"Look at the graphic. Which room / flight / price...?"* | **Luôn nhìn tiêu đề 2 cột trong hình TRƯỚC khi nghe**. Băng sẽ đọc cột A (VD: tên phòng/giờ) -> bạn gióng sang cột B để lấy đáp án (tư duy nối 2 bước). |

## 3. Phân biệt nhanh người nói (Man vs Woman) ở Part 3
- Nếu câu hỏi là *"What will **the man** do next?"*, hãy dựng ăng-ten nghe kỹ câu nói **cuối cùng của giọng Nam**, hoặc câu giọng Nữ nhờ vả và giọng Nam đáp *"Sure, I\'ll do that right away"*.
`,
    workedExamples: [
      {
        title: 'Ví dụ 1 — Bẫy đổi ý với "actually / instead" (Part 3)',
        scenario: 'Transcript: Woman: "Should we book the Harbor View Room for Friday\'s workshop?" Man: "We originally reserved that room, but we have 80 attendees now. Let\'s move it to the Grand Ballroom instead." Câu hỏi: Where will the workshop take place? (A) Harbor View Room  (B) Grand Ballroom  (C) Room 80  (D) Training Center',
        code: `Thông tin 1 (BẪY): "Harbor View Room" (originally reserved)\nTừ tín hiệu đổi ý: "but ... Let's move it to ... instead"\nThông tin chốt (ĐÚNG): "Grand Ballroom"`,
        output: 'Đáp án đúng: (B) Grand Ballroom',
        explanation:
          'Người nghe mất tập trung thường nghe rõ "Harbor View Room" ở đầu rồi khoanh ngay (A). Luôn nghe hết lượt đối đáp để bắt từ chuyển hướng `but / instead / actually`.',
      },
      {
        title: 'Ví dụ 2 — Câu hỏi Biểu đồ nối 2 cột (Part 4 Graphic)',
        scenario: 'Bảng giá gói giao hàng: Standard ($8 · 5 days) | Express ($15 · 2 days) | Overnight ($28 · Next morning). Audio: "Since the printed brochures must arrive before our booth opens in two days, please choose the option that guarantees delivery within 48 hours." Câu hỏi: Look at the graphic. How much will the speaker pay? (A) $8  (B) $15  (C) $28  (D) $48',
        code: `Bước 1 (Băng đọc): "within 48 hours" / "in two days" -> khớp dòng "2 days" (Express)\nBước 2 (Gióng sang cột Giá): Express -> $15!\n(Lưu ý bẫy (D) $48 lặp số 48 hours!)`,
        output: 'Đáp án đúng: (B) $15',
        explanation:
          'Băng KHÔNG BAO GIỜ đọc thẳng đáp án "$15"! Băng đọc thông tin ở cột Thời gian ("48 hours / 2 days") để bạn tự gióng ngang sang cột Chi phí lấy "$15".',
      },
    ],
    commonPitfalls: [
      'Cố đọc cả 12 đáp án A-B-C-D trước khi băng chạy khiến không kịp hiểu 3 câu hỏi và rối ngay từ câu đầu.',
      'Mất bình tĩnh tiếc 1 câu nghe hụt làm trượt dây chuyền sang 3 câu của đoạn tiếp theo.',
      'Khoanh ngay thông tin đầu tiên nghe được mà bỏ lỡ tín hiệu đổi ý (`actually, instead, however, originally... but`).',
      'Nhìn câu hỏi Biểu đồ rồi đợi băng đọc chính xác chữ trong đáp án — thực tế băng luôn đọc **cột còn lại** để bạn đối chiếu!',
    ],
    mindmapNodes: [
      {
        label: 'Kỷ luật nhịp nghe 3–3–3',
        children: [
          'Đọc trước 3 câu hỏi + xác định Man/Woman',
          'Nghe theo trình tự: Đầu (chủ đề) -> Giữa (vấn đề) -> Cuối (hành động)',
          'Lỡ 1 câu -> đoán nhanh và sang ngay đoạn kế',
        ],
      },
      {
        label: 'Bẫy đổi ý & Câu hỏi Hàm ý',
        children: [
          'Tín hiệu đổi ý: actually, instead, on second thought, unfortunately',
          'Câu hàm ý: bám câu TRƯỚC câu trích dẫn để hiểu thái độ (từ chối/gợi ý)',
        ],
      },
      {
        label: 'Câu hỏi Biểu đồ (Graphic)',
        children: [
          'Soi tên các cột / trục TRƯỚC khi nghe',
          'Băng đọc cột A -> mắt gióng sang cột B chốt đáp án',
          'Cẩn thận bẫy lặp số ở cột A (48 hours ≠ $48)',
        ],
      },
    ],
    exercises: [
      {
        id: 'toeic-07-q1',
        difficulty: 'easy',
        title: 'Câu 1 (Mô phỏng Part 3 · Bẫy đổi ý)',
        prompt:
          'Đọc đoạn hội thoại sau và cho biết khách hàng sẽ nhận lại số tiền bằng hình thức nào:',
        hint: 'Chú ý cụm chuyển hướng "Actually, ..." ở lời thoại thứ hai của người mua hàng.',
        solutionMarkdown:
          'Ban đầu khách nhắc đến `original credit card`, nhưng ngay sau đó đổi ý (`Actually, ... instead`) sang nhận phiếu mua hàng (`store credit`) -> `(C) As store credit`.',
        mcqExercise: {
          partLabel: 'Part 3 · Bẫy đổi ý',
          passage:
            'Clerk: Would you like the refund put back onto your original credit card?\nCustomer: Yes, please—oh, actually, I\'m planning to buy a larger jacket here today anyway. Could you just issue it as store credit instead?\nClerk: Certainly, I\'ll process that right now.',
          options: [
            'In cash at the service counter',
            'Refunded to a credit card',
            'As store credit',
            'By mailed check',
          ],
          correctIndex: 2,
          optionExplanations: [
            '(A) Sai: Không đề cập tiền mặt.',
            '(B) Sai (bẫy): Đây là phương án ban đầu nhưng khách đã đổi ý sau từ "actually".',
            '(C) ĐÚNG: Khách chọn "store credit instead" để mua áo khoác cỡ lớn hơn ngay hôm nay.',
            '(D) Sai: Không nhắc đến séc gửi thư.',
          ],
          takeaway: 'Luôn cảnh giác với "actually / wait / instead" — câu trả lời thật nằm phía sau chúng.',
        },
      },
      {
        id: 'toeic-07-q2',
        difficulty: 'medium',
        title: 'Câu 2 (Mô phỏng Part 3 · Câu hỏi Hàm ý)',
        prompt:
          'Người đàn ông muốn hàm ý điều gì khi nói: "The printer on the third floor is jammed again"?',
        hint: 'Đọc lời đề nghị của người phụ nữ ngay trước câu nói đó.',
        solutionMarkdown:
          'Người phụ nữ nhờ in 40 bộ tài liệu trước 10 giờ; người đàn ông đáp máy in tầng 3 lại kẹt -> hàm ý giải thích lý do anh ấy chưa thể in ngay / có thể bị trễ -> `(B) He explains why there may be a delay in printing the handouts.`',
        mcqExercise: {
          partLabel: 'Part 3 · Câu hỏi Hàm ý',
          passage:
            'Woman: Could you print forty copies of the quarterly report before our 10 A.M. briefing?\nMan: The printer on the third floor is jammed again. I\'ll see if the second-floor machine is free.',
          options: [
            'He wants the woman to repair the broken printer.',
            'He explains why there may be a delay in printing the handouts.',
            'He thinks forty copies are too many for the briefing.',
            'He already finished printing on the second floor.',
          ],
          correctIndex: 1,
          optionExplanations: [
            '(A) Sai: Anh không nhờ người phụ nữ đi sửa máy mà tự sang tầng 2 kiểm tra.',
            '(B) ĐÚNG: Nêu trở ngại trực tiếp giải thích vì sao việc in có thể chậm/gặp khó khăn.',
            '(C) Sai: Không phàn nàn về số lượng 40 bản.',
            '(D) Sai: "I\'ll see if..." là chưa làm (tương lai), không phải đã xong.',
          ],
          takeaway: 'Với câu hỏi Hàm ý, luôn nối câu trích dẫn với lời nói ngay trước để xác định mục đích giao tiếp.',
        },
      },
      {
        id: 'toeic-07-q3',
        difficulty: 'hard',
        title: 'Câu 3 (Mô phỏng Part 4 · Câu hỏi Biểu đồ nối 2 cột)',
        prompt:
          'Xem bảng lịch hội thảo và đoạn thông báo của người điều phối. Người nghe muốn tham dự buổi hướng dẫn về "Database Security" cần đi tới phòng nào?',
        hint: 'Chú ý thông báo thay đổi phòng cho phiên lúc 2:00 P.M.!',
        solutionMarkdown:
          'Bảng gốc ghi `Database Security` diễn ra lúc `2:00 P.M.` tại `Room B`. Thông báo đổi phiên 2:00 P.M. sang `Main Hall` -> `(D) Main Hall`.',
        mcqExercise: {
          partLabel: 'Part 4 · Biểu đồ + Đổi thông tin',
          passage:
            '[Bảng lịch gốc]\n• 10:00 A.M. — Cloud Architecture (Room A)\n• 2:00 P.M. — Database Security (Room B)\n• 4:00 P.M. — Frontend Performance (Room C)\n\n[Audio Announcement]: "Attention conference guests. Because attendance for our two o\'clock workshop exceeded expectations, we have moved that session out of its originally scheduled room into the Main Hall on the first floor."',
          options: ['Room A', 'Room B', 'Room C', 'Main Hall'],
          correctIndex: 3,
          optionExplanations: [
            '(A) Room A — Sai: Là phòng của phiên 10:00 A.M.',
            '(B) Room B — Sai (bẫy cực mạnh): Là phòng cũ trong bảng trước khi được thông báo chuyển đi.',
            '(C) Room C — Sai: Là phòng của phiên 4:00 P.M.',
            '(D) Main Hall — ĐÚNG: Kết hợp bảng (2:00 P.M. = Database Security) + thông báo (chuyển phiên 2 giờ sang Main Hall).',
          ],
          takeaway: 'Câu hỏi Biểu đồ điểm cao hay lồng thêm bẫy đổi thông tin — gióng đúng dòng rồi cập nhật theo lời băng!',
        },
      },
    ],
  },

  {
    id: 'toeic-08-part7-double-triple',
    trackId: 'toeic',
    order: 8,
    title: 'Bài 8: Part 7 Đoạn kép & Đoạn ba (Double & Triple Passages) — Nối thông tin & Câu NOT/TRUE',
    summary:
      'Chiến thuật liên kết dữ liệu giữa 2–3 văn bản (Email + Hóa đơn + Lịch trình), xử lý nhanh câu hỏi NOT/TRUE không mất quá 60 giây/câu.',
    quickSummary:
      '25 câu cuối của đề thi (2 Đoạn kép + 3 Đoạn ba) là rào cản quyết định mốc 750–800+. Điểm mấu chốt không phải đọc nhanh một lèo cả 3 văn bản, mà là nhận diện **1–2 câu Nối thông tin (Cross-referencing)** và giải theo kiểu "tìm mắt xích chung".',
    estimatedMinutes: 40,
    chapterId: 'toeic-ch3',
    chapterTitle: 'Chặng 3 — Bứt phá Nghe sâu & Đọc đa đoạn (Mục tiêu 650 → 750)',
    chapterLabel: 'Chặng 3 · Mục tiêu 650 → 750',
    chapterAccent: 'violet',
    difficulty: 'Nâng cao',
    theoryMarkdown: `# Part 7 Đoạn kép & Đoạn ba — Nối thông tin & Câu NOT/TRUE

## 1. Chiến thuật đọc cuốn chiếu cho 25 câu cuối (25 phút ≈ 5 phút / bộ 5 câu)
Đừng đọc hết 3 đoạn rồi mới làm câu 1! Hãy áp dụng **Đọc cuốn chiếu từng đoạn**:
1. **Đọc nhanh Đoạn 1** (tiêu đề + ý chính) → làm ngay **Câu 1 & Câu 2** (thường nằm hoàn toàn ở Đoạn 1).
2. **Đọc Đoạn 2** → làm **Câu 3 & Câu 4** (và để ý thông tin móc nối với Đoạn 1: mã đơn hàng, tên nhân vật, ngày tháng, giá tiền).
3. **Đọc Đoạn 3** (với Triple Passage) → chốt **Câu 5** và câu **Nối thông tin đa đoạn**.

## 2. Nhận diện "Mắt xích chung" (Cross-referencing Bridge)
Trong mỗi bộ Đoạn kép / Đoạn ba luôn có **1–2 câu hỏi buộc phải kết hợp 2 văn bản**. Các mắt xích kinh điển của ETS:

| Văn bản 1 | Mắt xích nối | Văn bản 2 / 3 | Câu hỏi thường gặp |
| --- | --- | --- | --- |
| **Bảng giá / Lịch trình** | Tên gói / Ngày giờ | **Email đặt chỗ / Phàn nàn** | *"Khách phải trả bao nhiêu tiền?"* hoặc *"Buổi nào bị hủy?"* |
| **Tin tuyển dụng (Job Ad)** | Yêu cầu bằng cấp / hạn nộp | **Thư xin việc / Email HR** | *"Ứng viên có đáp ứng yêu cầu nào?"* |
| **Đơn hàng / Hóa đơn** | Mã sản phẩm (SKU) / Số lượng | **Email phản hồi / Chính sách đổi trả** | *"Món hàng nào bị giao thiếu / không được hoàn tiền?"* |

## 3. Chiến thuật xử lý câu hỏi NOT / TRUE trong 45 giây
- **Câu hỏi NOT** (*Which of the following is NOT mentioned...?*):
  - Tìm **đoạn liệt kê** (dấu chấm đầu dòng, danh sách dịch vụ, quyền lợi).
  - Dùng phương pháp **Loại trừ nhanh 3 phương án ĐÚNG có trong bài** (lưu ý chúng sẽ được paraphrase!). Phương án duy nhất không xuất hiện hoặc bị nói ngược lại là đáp án.
- **Câu hỏi TRUE / Suggested / Implied**:
  - Đọc kỹ các chi tiết dễ bị bỏ qua: **Ngày gửi email (Date)** so với hạn chót, **chức danh người ký tên (Signature)**, và **dòng chú thích nhỏ có dấu hoa thị (*)**!
`,
    workedExamples: [
      {
        title: 'Ví dụ 1 — Nối thông tin Email + Bảng giá dịch vụ (Double Passage)',
        scenario: 'Đoạn 1 (Bảng giá gói bảo trì): Basic ($200/yr · 1 visit) | Plus ($350/yr · 2 visits + parts 10% off) | Pro ($500/yr · 4 visits + free parts). Đoạn 2 (Email khách hàng): "We signed up for the plan that includes two annual inspections, and we\'d like to schedule our first visit next Tuesday." Câu hỏi: How much did the customer pay for their annual plan? (A) $200  (B) $350  (C) $500  (D) $315',
        code: `Mắt xích chung: "two annual inspections" (Đoạn 2) == "2 visits" (Đoạn 1 -> gói Plus)\nGióng sang giá của gói Plus: $350/yr!\n(Cẩn thận bẫy (D) $315 = giảm 10% nhầm vào giá gói thay vì giảm 10% linh kiện!)`,
        output: 'Đáp án đúng: (B) $350',
        explanation:
          'Mắt xích nằm ở cụm `two annual inspections` = `2 visits` của gói Plus. Nhiều thí sinh bị bẫy trừ 10% vào $350 ra $315, nhưng thực tế 10% chỉ áp dụng cho linh kiện (parts).',
      },
      {
        title: 'Ví dụ 2 — Bẫy ngày tháng & hạn chót giữa 2 văn bản',
        scenario: 'Đoạn 1 (Chính sách): "Conference registrations canceled at least 14 days prior to the May 20 event receive a full refund. Cancellations made later receive a 50% credit." Đoạn 2 (Email gửi ngày May 10): "Unfortunately, I must cancel my registration for the May 20 conference." Câu hỏi: What is true about the sender? (A) They will receive a full refund.  (B) They will receive a partial credit.  (C) They must attend online.  (D) They registered on May 10.',
        code: `Tính mốc thời gian:\nSự kiện: May 20 | Hạn hoàn 100%: trước 14 ngày = trước May 6\nNgày gửi email (Date): May 10 -> đã quá May 6!\n-> Chỉ được "50% credit" = "partial credit"!`,
        output: 'Đáp án đúng: (B) They will receive a partial credit.',
        explanation:
          'Chi tiết ngày gửi email (`May 10`) là mắt xích ẩn cực hay gặp ở mốc 750+. Luôn so sánh ngày gửi ở tiêu đề Email với hạn chót ở văn bản trước!',
      },
    ],
    commonPitfalls: [
      'Đọc hết cả 3 văn bản một lượt trước khi nhìn câu hỏi dẫn đến quên chi tiết và hết giờ ở 10 câu cuối.',
      'Bỏ qua phần tiêu đề **Date / From / To / Subject** và **chức danh dưới chữ ký** của Email — nơi chứa tới 30% mắt xích nối thông tin.',
      'Tính sai khoảng ngày giữa ngày gửi email và hạn chót (ví dụ "within 14 days", "at least 7 business days prior").',
      'Sa vào câu hỏi NOT quá 2 phút: nếu sau 60 giây chỉ loại được 2 phương án, hãy đánh dấu chọn phương án khả nghi nhất để bảo toàn thời gian cho các bộ dễ hơn.',
    ],
    mindmapNodes: [
      {
        label: 'Đọc cuốn chiếu 25 câu cuối',
        children: [
          'Ngân sách thời gian: ~5 phút / bộ 5 câu',
          'Đọc Đoạn 1 -> giải câu 1–2 ngay',
          'Đọc Đoạn 2–3 -> giải câu nối & câu cuối',
        ],
      },
      {
        label: '4 Mắt xích nối thông tin (Cross-ref)',
        children: [
          'Ngày gửi Email (Date) vs Hạn chót chính sách',
          'Tên gói / Mã hàng (SKU) trong Hóa đơn vs Bảng giá',
          'Chức danh người ký tên (Signature) vs Sơ đồ phòng ban',
          'Số lượng / Điều kiện có dấu hoa thị (*)',
        ],
      },
      {
        label: 'Kỹ thuật câu NOT / TRUE',
        children: [
          'Câu NOT: tìm vùng liệt kê & gạch 3 ý ĐÚNG (đã paraphrase)',
          'Câu TRUE: kiểm tra phủ định & mức độ (all/only/never)',
        ],
      },
    ],
    exercises: [
      {
        id: 'toeic-08-q1',
        difficulty: 'medium',
        title: 'Câu 1 (Part 7 Đoạn kép · Nối thông tin Đơn hàng & Chính sách)',
        prompt: 'Kết hợp 2 văn bản dưới đây để xác định phí giao hàng mà bà Hana phải trả:',
        hint: 'Tính tổng giá trị đơn hàng ở Văn bản 2 rồi đối chiếu với khung mức giá ở Văn bản 1 (chú ý ngày đặt hàng).',
        solutionMarkdown:
          'Đơn hàng gồm 2 ghế ($45 x 2 = $90) + 1 đèn bàn ($35) = **$125**. Theo Văn bản 1, đơn từ $100 trở lên được miễn phí vận chuyển tiêu chuẩn (`Free`), nhưng bà Hana chọn `Next-Day Delivery` có phụ phí cố định `$18` -> `(C) $18`.',
        mcqExercise: {
          partLabel: 'Part 7 · Double Passage (Nối thông tin)',
          passage:
            '[Văn bản 1 — Chính sách giao hàng NovaHome]\n• Standard Shipping (3–5 business days): $10 (FREE on orders of $100 or more)\n• Next-Day Delivery: Flat fee of $18 (exempt from free-shipping promotions)\n\n[Văn bản 2 — Xác nhận đơn hàng của Ms. Hana]\nItems: 2 × Desk Chairs ($45 each), 1 × LED Desk Lamp ($35)\nSelected Method: Next-Day Delivery',
          options: ['$0', '$10', '$18', '$28'],
          correctIndex: 2,
          optionExplanations: [
            '(A) $0 — Sai (bẫy): Tổng đơn $125 > $100 nhưng dòng chú thích ghi rõ Next-Day Delivery KHÔNG áp dụng miễn phí ship ("exempt from free-shipping promotions").',
            '(B) $10 — Sai: Là mức phí Standard cho đơn dưới $100.',
            '(C) $18 — ĐÚNG: Khách chọn Next-Day Delivery với mức phí cố định $18.',
            '(D) $28 — Sai: Cộng dồn vô lý cả 2 mức phí.',
          ],
          takeaway: 'Luôn đọc nội dung trong ngoặc đơn và chú thích miễn trừ ("exempt from...", "excluding...") khi nối bảng giá!',
        },
      },
      {
        id: 'toeic-08-q2',
        difficulty: 'medium',
        title: 'Câu 2 (Part 7 · Câu hỏi NOT trên danh sách quyền lợi)',
        prompt:
          'Đọc thông báo chương trình thành viên sau. Quyền lợi nào KHÔNG được nhắc tới cho thành viên hạng Gold?',
        hint: 'Gạch lần lượt 3 quyền lợi CÓ xuất hiện (dưới dạng paraphrase) trong đoạn văn.',
        solutionMarkdown:
          'Bài nhắc tới: phòng chờ ưu tiên (`priority lounge`), giảm 15% ăn uống (`15% off dining`), nhận phòng sớm (`early check-in`). Không có quyền lợi `free airport limousine` (chỉ nói miễn phí đậu xe `complimentary parking`) -> `(D) Free airport limousine transfer`.',
        mcqExercise: {
          partLabel: 'Part 7 · Câu hỏi NOT',
          passage:
            'Harbor Grand Hotel — Gold Member Benefits:\nGold tier guests enjoy complimentary overnight parking, early check-in starting at 11 A.M. (subject to availability), access to our rooftop priority lounge, and a 15 percent discount at all hotel restaurants.',
          options: [
            'No-cost overnight vehicle parking',
            'Reduced prices on hotel meals',
            'Access to a rooftop lounge area',
            'Free airport limousine transfer',
          ],
          correctIndex: 3,
          optionExplanations: [
            '(A) Có trong bài: "complimentary overnight parking" = no-cost overnight vehicle parking.',
            '(B) Có trong bài: "15 percent discount at all hotel restaurants" = reduced prices on hotel meals.',
            '(C) Có trong bài: "access to our rooftop priority lounge".',
            '(D) ĐÚNG (KHÔNG có trong bài): Hoàn toàn không đề cập dịch vụ xe limousine đưa đón sân bay.',
          ],
          takeaway: 'Câu hỏi NOT = cuộc thi nhận diện 3 cặp Paraphrase đúng để loại trừ thật nhanh.',
        },
      },
      {
        id: 'toeic-08-q3',
        difficulty: 'hard',
        title: 'Câu 3 (Part 7 Đoạn kép · Suy luận theo Ngày gửi Email)',
        prompt:
          'Dựa vào quy định bảo hành và email của ông Kiên, nhận định nào sau đây là ĐÚNG?',
        hint: 'So sánh ngày mua hàng (March 5), thời hạn đổi mới 30 ngày, và ngày gửi email (April 18).',
        solutionMarkdown:
          'Mua ngày March 5 -> quá 30 ngày đổi mới (hạn April 4), nhưng vẫn nằm trong thời hạn bảo hành sửa chữa miễn phí 1 năm -> `(B) His laptop qualifies for free repair rather than an immediate replacement.`',
        mcqExercise: {
          partLabel: 'Part 7 · Nối mốc thời gian',
          passage:
            '[Văn bản 1 — Bảo hành TechCore]\n• Within 30 days of purchase: Eligible for an immediate replacement or full refund.\n• From day 31 to 1 year: Eligible for complimentary parts and repair service only.\n\n[Văn bản 2 — Email | Date: April 18]\nFrom: Kien Tran | Subject: Laptop Keyboard Issue\nI bought a TechCore Pro 14 laptop from your store on March 5. Yesterday, several keys stopped responding. Please let me know the next steps.',
          options: [
            'He is entitled to a full cash refund.',
            'His laptop qualifies for free repair rather than an immediate replacement.',
            'His warranty has already expired.',
            'He purchased the laptop more than one year ago.',
          ],
          correctIndex: 1,
          optionExplanations: [
            '(A) Sai: Từ March 5 đến April 18 là 44 ngày (> 30 ngày) nên không còn diện hoàn tiền/đổi mới ngay.',
            '(B) ĐÚNG: Ngày thứ 44 rơi vào khung "day 31 to 1 year" -> được sửa chữa miễn phí ("complimentary repair").',
            '(C) Sai: Chưa hết hạn 1 năm.',
            '(D) Sai: Mới mua được khoảng 6 tuần.',
          ],
          takeaway: 'Ngày gửi email (Date) ở header không bao giờ là chi tiết trang trí — luôn kiểm tra phép trừ thời gian!',
        },
      },
    ],
  },

  {
    id: 'toeic-09-business-collocations',
    trackId: 'toeic',
    order: 9,
    title: 'Bài 9: Từ vựng công sở & Collocations ăn điểm cao (Nhân sự, Hợp đồng, Logistics, Tài chính, Marketing)',
    summary:
      'Hệ thống hóa 5 nhóm từ vựng & cụm kết hợp từ (Collocations) tần suất cao nhất đề thi TOEIC mới, phân biệt các từ gần nghĩa dễ gây nhầm lẫn.',
    quickSummary:
      'Ở dải điểm 650 → 800+, ngữ pháp không còn là trở ngại chính — phần lớn điểm mất rơi vào câu Từ vựng & Collocations Part 5–6. Học từ theo **cụm đi cặp** (`comply with`, `meet a deadline`, `conduct a survey`) giúp nhớ lâu gấp 3 lần học từ đơn lẻ.',
    estimatedMinutes: 35,
    chapterId: 'toeic-ch3',
    chapterTitle: 'Chặng 3 — Bứt phá Nghe sâu & Đọc đa đoạn (Mục tiêu 650 → 750)',
    chapterLabel: 'Chặng 3 · Mục tiêu 650 → 750',
    chapterAccent: 'violet',
    difficulty: 'Trung bình',
    theoryMarkdown: `# Từ vựng công sở & Collocations ăn điểm cao TOEIC

## 1. Bảng 5 chủ điểm Collocations "tủ" của đề thi ETS

| Chủ điểm | Cụm Collocation chuẩn đề thi | Nghĩa tiếng Việt |
| --- | --- | --- |
| **Nhân sự (HR)** | \`fill a vacancy · undergo training · eligible for benefits · performance appraisal · onboard new hires\` | Lấp vị trí trống · trải qua đào tạo · đủ điều kiện phúc lợi · đánh giá năng lực · hội nhập nhân sự mới |
| **Hợp đồng & Pháp lý** | \`abide by / comply with regulations · renew a contract · binding agreement · mutual consent · terminate an agreement\` | Tuân thủ quy định · gia hạn hợp đồng · thỏa thuận ràng buộc · đồng thuận hai bên · chấm dứt hợp đồng |
| **Logistics & Sản xuất** | \`expedite a shipment · out of stock · conduct a quality inspection · streamline operations · customs clearance\` | Đẩy nhanh đơn giao · hết hàng · kiểm định chất lượng · tinh gọn vận hành · thông quan |
| **Tài chính & Kế toán** | \`allocate funds · reimburse travel expenses · exceed the budget · quarterly revenue · outstanding balance\` | Phân bổ ngân sách · hoàn chi phí công tác · vượt ngân sách · doanh thu quý · số dư chưa thanh toán |
| **Marketing & Kinh doanh** | \`launch a campaign · target demographic · boost brand awareness · gain a competitive edge · retain loyal clients\` | Khởi động chiến dịch · nhóm khách hàng mục tiêu · tăng nhận diện thương hiệu · tạo lợi thế cạnh tranh · giữ chân khách hàng |

## 2. Phân biệt 6 cặp từ gần nghĩa cực hay ra bẫy ở Part 5–6
- **\`complimentary\` (miễn phí)** ≠ **\`complementary\` (bổ sung cho nhau)**.
- **\`economic\` (thuộc kinh tế)** ≠ **\`economical\` (tiết kiệm chi phí/nhiên liệu)**.
- **\`considerable\` (đáng kể, lớn)** ≠ **\`considerate\` (chu đáo, ân cần)**.
- **\`comprehensive\` (toàn diện, đầy đủ)** ≠ **\`comprehensible\` (dễ hiểu)**.
- **\`confidential\` (bảo mật)** ≠ **\`confident\` (tự tin)**.
- **\`notify + Người + of/that\` (thông báo cho ai)** ≠ **\`announce + Sự việc + to Người\` (công bố việc gì)**.
  - *Đúng*: \`Please **notify** the supervisor **of** any absence.\` | \`The CEO **announced** the merger **to** staff.\`

## 3. Cụm Giới từ đi kèm (Prepositional Collocations) bắt buộc thuộc
- \`comply **with**\` = \`adhere **to**\` = \`abide **by**\` (tuân thủ)
- \`be responsible **for**\` = \`be in charge **of**\` (chịu trách nhiệm về)
- \`be dedicated / committed **to** + V-ing / N\` (tận tâm / cam kết với)
- \`in accordance **with**\` (theo đúng với quy định) · \`subject **to**\` (tùy thuộc vào / chịu sự chi phối của)
`,
    workedExamples: [
      {
        title: 'Ví dụ 1 — Collocation giới từ "comply with / adhere to / abide by"',
        scenario: 'Câu hỏi: "All food suppliers must strictly ______ the new municipal safety standards." (A) comply  (B) abide  (C) adhere  (D) meet',
        code: `Phía sau chỗ trống KHÔNG CÓ GIỚI TỪ ("the new municipal safety standards")\n• comply + WITH (thiếu with -> Loại!)\n• abide + BY (thiếu by -> Loại!)\n• adhere + TO (thiếu to -> Loại!)\n• meet + standards / requirements / deadlines (ngoại động từ trực tiếp -> ĐÚNG!)`,
        output: 'Đáp án đúng: (D) meet',
        explanation:
          'Bẫy kinh điển của mốc 750+! Ba động từ (A), (B), (C) đều có nghĩa "tuân thủ" nhưng đều bắt buộc đi kèm giới từ (`with/by/to`). Vì sau chỗ trống không có giới từ, chỉ có ngoại động từ `meet` (`meet standards` = đáp ứng tiêu chuẩn) mới đúng ngữ pháp.',
      },
      {
        title: 'Ví dụ 2 — Bẫy cặp từ gần mặt chữ "considerable vs considerate"',
        scenario: 'Câu hỏi: "Thanks to the automated workflow, the warehouse achieved a ______ reduction in packing errors." (A) considerate  (B) considerable  (C) considered  (D) considering',
        code: `Cụm danh từ: a [____] reduction (sự sụt giảm)\n• considerate = chu đáo (chỉ tính cách người)\n• considerable = đáng kể, lớn -> "a considerable reduction" (Collocation chuẩn!)`,
        output: 'Đáp án đúng: (B) considerable',
        explanation:
          'Cả (A) và (B) đều là tính từ nhưng khác hẳn nghĩa. `considerable` luôn đi với danh từ chỉ số lượng/mức độ (`reduction, effort, amount, cost`).',
      },
    ],
    commonPitfalls: [
      'Chọn `comply / adhere / abide` khi sau chỗ trống không hề có giới từ `with / to / by`.',
      'Nhầm `notify + người` với `announce + sự việc` (ví dụ viết sai ~~announce employees~~ thay vì `notify employees`).',
      'Nhầm các cặp tính từ na ná nhau: `considerable / considerate`, `economic / economical`, `complimentary / complementary`, `confidential / confident`.',
      'Dùng `V0` sau cụm `be committed to / look forward to / be dedicated to` (đúng phải là **`to + V-ing / Danh từ`** vì `to` ở đây là giới từ!).',
    ],
    mindmapNodes: [
      {
        label: '5 Nhóm Collocations lõi',
        children: [
          'HR: fill a vacancy, performance appraisal, eligible for',
          'Hợp đồng: renew/terminate a contract, comply with',
          'Logistics & Tài chính: expedite shipment, reimburse expenses, allocate funds',
          'Marketing: launch campaign, competitive edge, retain clients',
        ],
      },
      {
        label: 'Cặp từ gần nghĩa dễ sập bẫy',
        children: [
          'complimentary (miễn phí) ≠ complementary (bổ trợ)',
          'considerable (đáng kể) ≠ considerate (chu đáo)',
          'notify + Người ≠ announce + Sự việc',
        ],
      },
      {
        label: 'Giới từ đi kèm hay thi nhất',
        children: [
          'comply with · adhere to · abide by · meet + N (không giới từ)',
          'committed/dedicated to + V-ing · subject to + N',
        ],
      },
    ],
    exercises: [
      {
        id: 'toeic-09-q1',
        difficulty: 'easy',
        title: 'Câu 1 (Part 5 · Collocation Tài chính)',
        prompt:
          'Employees who travel for client meetings will be ______ for reasonable hotel and meal costs upon submitting receipts.',
        hint: 'Động từ công sở nào mang nghĩa "hoàn trả lại chi phí công tác" (đi với giới từ `for`)?',
        solutionMarkdown:
          'Collocation chuẩn tài chính–nhân sự: `reimburse someone for expenses` (hoàn trả chi phí cho ai) -> `(C) reimbursed`.',
        mcqExercise: {
          partLabel: 'Part 5 · Collocation Tài chính',
          options: ['allocated', 'expedited', 'reimbursed', 'terminated'],
          correctIndex: 2,
          optionExplanations: [
            '(A) allocated — Sai: "allocate funds" = phân bổ tiền (không dùng "employees will be allocated").',
            '(B) expedited — Sai: "expedite a shipment" = đẩy nhanh tiến độ giao hàng.',
            '(C) reimbursed — ĐÚNG: "be reimbursed for hotel and meal costs" = được hoàn chi phí khách sạn và ăn uống.',
            '(D) terminated — Sai: Chấm dứt hợp đồng/công việc.',
          ],
          takeaway: 'Cứ thấy "travel expenses + receipts" -> nghĩ ngay tới collocation `reimburse ... for`.',
        },
      },
      {
        id: 'toeic-09-q2',
        difficulty: 'medium',
        title: 'Câu 2 (Part 5 · Bẫy giới từ "committed to + V-ing")',
        prompt:
          'GreenGrid Energy is deeply committed to ______ carbon emissions across its manufacturing facilities.',
        hint: 'Trong cụm `be committed to`, từ `to` là giới từ nên theo sau là `V-ing` hay `V0`?',
        solutionMarkdown:
          'Cấu trúc chuẩn `be committed to + V-ing / N` -> `(B) reducing`.',
        mcqExercise: {
          partLabel: 'Part 5 · Cấu trúc "to + V-ing"',
          options: ['reduce', 'reducing', 'reduced', 'reduction'],
          correctIndex: 1,
          optionExplanations: [
            '(A) reduce — Sai (bẫy rất mạnh): Nhiều bạn thấy "to" liền chọn V0, nhưng "to" trong "committed to" là giới từ.',
            '(B) reducing — ĐÚNG: V-ing nhận tân ngữ trực tiếp "carbon emissions" phía sau.',
            '(C) reduced — Sai: Không phù hợp cấu trúc.',
            '(D) reduction — Sai: Nếu dùng danh từ "reduction" phải có giới từ "in" phía sau ("reduction in emissions").',
          ],
          takeaway: 'Nhóm "to + V-ing" kinh điển: committed to, dedicated to, look forward to, object to, contribute to.',
        },
      },
      {
        id: 'toeic-09-q3',
        difficulty: 'medium',
        title: 'Câu 3 (Part 5 · Phân biệt notify vs announce)',
        prompt:
          'Please ______ the IT help desk immediately if you notice any suspicious login activity on your account.',
        hint: 'Tân ngữ đứng ngay sau chỗ trống là "the IT help desk" (người/bộ phận nhận tin).',
        solutionMarkdown:
          'Động từ nhận trực tiếp đối tượng người/bộ phận (`someone`) là `notify` -> `(A) notify`.',
        mcqExercise: {
          partLabel: 'Part 5 · Từ gần nghĩa',
          options: ['notify', 'announce', 'explain', 'mention'],
          correctIndex: 0,
          optionExplanations: [
            '(A) notify — ĐÚNG: Cấu trúc `notify + Người/Bộ phận (+ of/if...)`.',
            '(B) announce — Sai: Phải là `announce + Sự việc + to Người` (không dùng "announce the IT help desk").',
            '(C) explain — Sai: Phải là `explain + Sự việc + to Người`.',
            '(D) mention — Sai: Phải là `mention + Sự việc + to Người`.',
          ],
          takeaway: 'notify / inform / remind + NGƯỜI | announce / explain / report + SỰ VIỆC (+ to NGƯỜI).',
        },
      },
      {
        id: 'toeic-09-q4',
        difficulty: 'hard',
        title: 'Câu 4 (Part 5 · Bẫy từ vựng gần mặt chữ)',
        prompt:
          'All registered conference attendees will receive a ______ digital copy of the keynote presentation slides.',
        hint: 'Khách đã đăng ký sẽ nhận bản mềm slide miễn phí — chọn từ đúng chính tả!',
        solutionMarkdown:
          '`complimentary` (có chữ **i**) = miễn phí; `complementary` (có chữ **e**) = bổ trợ cho nhau -> `(B) complimentary`.',
        mcqExercise: {
          partLabel: 'Part 5 · Bẫy từ gần mặt chữ',
          options: ['complementary', 'complimentary', 'confidential', 'considerate'],
          correctIndex: 1,
          optionExplanations: [
            '(A) complementary — Sai: Mang nghĩa bổ sung/bổ trợ lẫn nhau (ví dụ: complementary skills).',
            '(B) complimentary — ĐÚNG: Mang nghĩa miễn phí (= free of charge). Mẹo nhớ: chữ "i" trong "free gift".',
            '(C) confidential — Sai: Bảo mật, tối mật.',
            '(D) considerate — Sai: Chu đáo, biết nghĩ cho người khác.',
          ],
          takeaway: 'complImentary = miễn phí (nhớ chữ I trong gIft) | complEmentary = bổ sung (nhớ chữ E trong complEte).',
        },
      },
    ],
  },

  // =========================================================================
  // CHẶNG 4 — VỀ ĐÍCH 800+ & PHÒNG THI THỰC CHIẾN (Mục tiêu 750 → 800+, 3 bài)
  // =========================================================================
  {
    id: 'toeic-10-advanced-grammar-800',
    trackId: 'toeic',
    order: 10,
    title: 'Bài 10: Ngữ pháp nâng cao 800+ (Đảo ngữ, Câu điều kiện hỗn hợp, Giả định & Phân từ)',
    summary:
      'Chinh phục 4 cấu trúc ngữ pháp phân hóa điểm 800+: Đảo ngữ câu điều kiện (`Should / Had / Were`), Thức giả định (`suggest that S + V0`), Đảo ngữ phủ định và Mệnh đề phân từ.',
    quickSummary:
      'Mỗi đề TOEIC có khoảng 3–5 câu ngữ pháp khó chuyên dùng để tách nhóm 750 với nhóm 800–900+. Chỉ cần thuộc đúng 4 mẫu khuôn cố định dưới đây, bạn sẽ biến câu khó nhất thành câu lấy điểm chắc chắn trong 5 giây!',
    estimatedMinutes: 35,
    chapterId: 'toeic-ch4',
    chapterTitle: 'Chặng 4 — Về đích 800+ & Phòng thi thực chiến (Mục tiêu 750 → 800+)',
    chapterLabel: 'Chặng 4 · Mục tiêu 750 → 800+',
    chapterAccent: 'amber',
    difficulty: 'Nâng cao',
    theoryMarkdown: `# Ngữ pháp nâng cao 800+ (Chuyên trị câu phân hóa Part 5–6)

## 1. Đảo ngữ Câu điều kiện (Bỏ \`If\` — Xuất hiện gần như 100% ở mọi đề!)

| Loại điều kiện | Dạng chuẩn có \`If\` | Dạng đảo ngữ bỏ \`If\` chuẩn TOEIC |
| --- | --- | --- |
| **Loại 1 (Khả năng)** | \`If you have any questions, ...\` | **\`Should\`** \`+ S + V0, S + will/can/please V0\` *(Should you have any questions...)* |
| **Loại 2 (Trái hiện tại)** | \`If we were to expand, ...\` | **\`Were\`** \`+ S + (to V0 / N / Adj), S + would V0\` *(Were the firm to relocate...)* |
| **Loại 3 (Trái quá khứ)** | \`If they had ordered earlier, ...\` | **\`Had\`** \`+ S + V3/ed, S + would have V3\` *(Had we known sooner...)* |

> **Mẹo 3 giây**: Nhìn đầu câu thấy \`____ + Chủ ngữ + V0 / V3\` mà cuối câu có mệnh đề chính (không có dấu hỏi chấm \`?\`) → **Đảo ngữ điều kiện** (\`Should\` đi với \`V0\`, \`Had\` đi với \`V3\`, \`Were\` đi với \`to V\`).

## 2. Thức giả định (Subjunctive Mood) — Bẫy chia động từ số ít!
Sau nhóm động từ/tính từ yêu cầu, đề nghị, bắt buộc + \`that\`, động từ phía sau **LUÔN Ở DẠNG NGUYÊN MẪU (\`V0\` / \`be + V3\`)** bất kể chủ ngữ số ít hay thì quá khứ!
- **Động từ**: \`recommend, suggest, request, demand, insist, require, propose, advise\` + \`that + S + (should) + V0\`
- **Tính từ**: \`It is essential / imperative / vital / crucial / mandatory / advisable\` + \`that + S + (should) + V0\`
- *Ví dụ ăn điểm*: *The director requested that every employee **submit** (KHÔNG phải submits/submitted!) the report by noon.*
- *Dạng bị động giả định*: *It is imperative that the data **be backed up** (KHÔNG phải is backed up!) daily.*

## 3. Đảo ngữ với từ phủ định / hạn chế đứng đầu câu
Khi \`Not only, Never, Rarely, Seldom, Little, Only after / Only when\` đứng đầu câu → đảo trợ động từ lên trước chủ ngữ:
- **\`Not only + Trợ ĐT (does/did/has/can) + S + V, but S also ...\`**
- *Ví dụ*: ***Not only did** the campaign increase sales, but it also lowered acquisition costs.*

## 4. Mệnh đề phân từ rút gọn đồng chủ ngữ (Participle Clauses)
Khi 2 mệnh đề có **CÙNG CHỦ NGỮ**, rút gọn mệnh đề đầu:
- **Chủ động**: \`(While/After/Upon) + V-ing, S + V\` — ***Having reviewed** the contract, Ms. Dao signed it.*
- **Bị động**: \`(When/Once/Although) + V3/ed, S + V\` — ***Built** in 1998, the warehouse still meets safety standards.*
`,
    workedExamples: [
      {
        title: 'Ví dụ 1 — Đảo ngữ điều kiện loại 1 với "Should" (Part 5 · 800+)',
        scenario: 'Câu hỏi: "______ you require any further assistance with your booking, please contact our 24-hour support desk." (A) If  (B) Should  (C) Were  (D) Had',
        code: `Kiểm tra chủ ngữ + động từ: "you require" (V0)\nCả (A) If và (B) Should đều ghép được với "you require"?\n-> Khoan! Nếu chọn (A) If cũng đúng ngữ pháp?! Ở đề thi thật sẽ không cho cả "If" lẫn "Should" cùng đúng; thường cho (A) Unless (sai nghĩa) / (B) Should / (C) Were / (D) Had!\n-> Khi gặp chủ ngữ SỐ ÍT: "____ the client require" (require KHÔNG chia -s!) -> CHỈ CÓ "Should" đúng, LOẠI cả "If"!`,
        output: 'Đáp án đúng: (B) Should (đặc biệt khi S số ít + V nguyên mẫu!)',
        explanation:
          'Bẫy đỉnh cao của ETS: `____ the client require assistance` — nhiều bạn chọn `If` mà quên rằng sau `If + the client (số ít)` động từ phải là `requires` (có -s). Chỉ có đảo ngữ `Should + the client + require (V0)` mới không thêm -s!',
      },
      {
        title: 'Ví dụ 2 — Bẫy Thức giả định (Subjunctive) "request that S + be V3"',
        scenario: 'Câu hỏi: "The safety inspector insisted that the faulty wiring ______ replaced before the store reopens." (A) is  (B) was  (C) be  (D) being',
        code: `Tín hiệu: "insisted that" (động từ yêu cầu + that)\nCấu trúc Thức giả định bị động: S + insist/recommend/request + that + S2 + (should) + BE + V3\n-> Không chia is/was theo chủ ngữ hay thì quá khứ -> chọn nguyên mẫu "be"!`,
        output: 'Đáp án đúng: (C) be',
        explanation:
          'Dù động từ chính "insisted" ở quá khứ và chủ ngữ "the faulty wiring" ở số ít, thức giả định luôn ẩn chữ `should` trước động từ nên bắt buộc dùng nguyên mẫu `be`.',
      },
    ],
    commonPitfalls: [
      'Chọn `If` thay vì `Should` khi thấy chủ ngữ số ít đi với động từ nguyên mẫu không `-s` (`____ the shipment arrive late...` → phải là `Should`).',
      'Chia `is / was / submits` thay vì nguyên mẫu `be / submit` sau `suggest / recommend / request / essential + that`.',
      'Quên đảo trợ động từ sau `Not only` đầu câu (viết sai ~~Not only the app saves time~~ -> đúng là `Not only does the app save time`).',
      'Chọn sai `V-ing` vs `V3/ed` ở đầu câu rút gọn phân từ vì quên kiểm tra xem **Chủ ngữ đứng sau dấu phẩy** thực hiện hay chịu tác động của hành động đó.',
    ],
    mindmapNodes: [
      {
        label: 'Đảo ngữ Điều kiện (Bỏ If)',
        children: [
          'Loại 1: Should + S + V0 (cẩn thận S số ít + V0 không -s!)',
          'Loại 2: Were + S + to V0, S + would V0',
          'Loại 3: Had + S + V3/ed, S + would have V3',
        ],
      },
      {
        label: 'Thức giả định (Subjunctive)',
        children: [
          'suggest / recommend / request / insist + that + S + V0',
          'It is essential / imperative / mandatory + that + S + (be) V3',
          'Bất chấp S số ít hay V chính quá khứ -> luôn dùng V0!',
        ],
      },
      {
        label: 'Đảo ngữ phủ định & Phân từ đầu câu',
        children: [
          'Not only / Never / Rarely + Trợ ĐT + S + V',
          'Đầu câu phân từ: soi S sau dấu phẩy -> Chủ động (V-ing) / Bị động (V3/ed)',
        ],
      },
    ],
    exercises: [
      {
        id: 'toeic-10-q1',
        difficulty: 'medium',
        title: 'Câu 1 (Part 5 · Đảo ngữ điều kiện loại 1 — Bẫy S số ít)',
        prompt:
          '______ the regional manager approve the revised timeline, construction will begin next Monday.',
        hint: 'Chủ ngữ "the regional manager" là số ít nhưng động từ "approve" KHÔNG chia -s!',
        solutionMarkdown:
          'Động từ `approve` ở dạng nguyên mẫu không `-s` đi với chủ ngữ số ít `the regional manager` -> đây là đảo ngữ câu điều kiện loại 1: `(B) Should`.',
        mcqExercise: {
          partLabel: 'Part 5 · Đảo ngữ 800+',
          options: ['If', 'Should', 'Had', 'Unless'],
          correctIndex: 1,
          optionExplanations: [
            '(A) If — Sai (bẫy kinh điển): Nếu dùng "If", động từ sau chủ ngữ số ít "the regional manager" phải chia "approves".',
            '(B) Should — ĐÚNG: Đảo ngữ loại 1 `Should + S + V0` (= If the regional manager should approve).',
            '(C) Had — Sai: Đảo ngữ loại 3 đòi hỏi phân từ "approved" (V3) và mệnh đề chính "would have begun".',
            '(D) Unless — Sai cả nghĩa lẫn chia động từ (phải là "approves").',
          ],
          takeaway: 'Thấy S số ít + V nguyên mẫu ở đầu câu điều kiện => 100% chọn "Should"!',
        },
      },
      {
        id: 'toeic-10-q2',
        difficulty: 'medium',
        title: 'Câu 2 (Part 5 · Thức giả định Subjunctive)',
        prompt:
          'The legal team recommended that the revised privacy notice ______ posted on the homepage immediately.',
        hint: 'Gặp động từ `recommended that` — nhớ quy tắc ẩn `(should) + V0`.',
        solutionMarkdown:
          'Thức giả định bị động sau `recommended that`: `S + (should) + be + V3` -> `(C) be`.',
        mcqExercise: {
          partLabel: 'Part 5 · Thức giả định',
          options: ['is', 'was', 'be', 'will be'],
          correctIndex: 2,
          optionExplanations: [
            '(A) is — Sai: Không chia thì hiện tại đơn trong cấu trúc thức giả định chuẩn TOEIC.',
            '(B) was — Sai: Không lùi thì theo "recommended".',
            '(C) be — ĐÚNG: Nguyên mẫu "be" (ẩn "should be posted").',
            '(D) will be — Sai: Không dùng "will" trong mệnh đề giả định sau "recommend that".',
          ],
          takeaway: 'recommend / suggest / insist / request / imperative + that + S + V0 / be V3.',
        },
      },
      {
        id: 'toeic-10-q3',
        difficulty: 'hard',
        title: 'Câu 3 (Part 5 · Đảo ngữ điều kiện loại 3)',
        prompt:
          '______ the supplier notified us of the port strike earlier, we would have arranged air freight.',
        hint: 'Nhìn động từ "notified" (V3) và mệnh đề chính "would have arranged" (Điều kiện loại 3).',
        solutionMarkdown:
          'Đảo ngữ câu điều kiện loại 3 bỏ `If`: `Had + S + V3, S + would have + V3` -> `(D) Had`.',
        mcqExercise: {
          partLabel: 'Part 5 · Đảo ngữ loại 3',
          options: ['Should', 'Were', 'Did', 'Had'],
          correctIndex: 3,
          optionExplanations: [
            '(A) Should — Sai: Đi với V0 (loại 1), không đi với V3 + "would have arranged".',
            '(B) Were — Sai: Dùng cho đảo ngữ loại 2 (`Were S to V`).',
            '(C) Did — Sai: Không dùng "Did" để đảo ngữ câu điều kiện.',
            '(D) Had — ĐÚNG: `Had the supplier notified us` = `If the supplier had notified us`.',
          ],
          takeaway: 'Thấy "would have + V3" ở mệnh đề chính và đầu câu thiếu trợ động từ -> chọn ngay "Had".',
        },
      },
      {
        id: 'toeic-10-q4',
        difficulty: 'hard',
        title: 'Câu 4 (Part 5 · Rút gọn mệnh đề phân từ đầu câu)',
        prompt:
          '______ with the latest noise-cancellation chips, the new headphones offer up to 36 hours of battery life.',
        hint: 'Soi chủ ngữ sau dấu phẩy: "the new headphones" (tai nghe) TỰ trang bị hay ĐƯỢC trang bị chip?',
        solutionMarkdown:
          'Chủ ngữ `the new headphones` chịu tác động bị động ("được trang bị chip") + có giới từ `with` theo sau -> dùng quá khứ phân từ `(A) Equipped`.',
        mcqExercise: {
          partLabel: 'Part 5 · Mệnh đề phân từ',
          options: ['Equipped', 'Equipping', 'To equip', 'Having equipped'],
          correctIndex: 0,
          optionExplanations: [
            '(A) Equipped — ĐÚNG: Rút gọn bị động (= Because they are equipped with...).',
            '(B) Equipping — Sai: Mang nghĩa chủ động (tai nghe tự đi trang bị cho cái khác -> vô nghĩa).',
            '(C) To equip — Sai: Mang nghĩa mục đích ("để trang bị"), không khớp với "with the latest chips".',
            '(D) Having equipped — Sai: Phân từ hoàn thành chủ động.',
          ],
          takeaway: 'Chỗ trống đầu câu trước dấu phẩy: luôn kiểm tra S sau dấu phẩy để chọn V-ing (chủ động) vs V3/ed (bị động).',
        },
      },
    ],
  },

  {
    id: 'toeic-11-time-management-120min',
    trackId: 'toeic',
    order: 11,
    title: 'Bài 11: Giải mã bẫy nâng cao Part 3–4–7 & Chiến thuật chia 120 phút (45p Nghe · 10p P5 · 10p P6 · 55p P7)',
    summary:
      'Lập kế hoạch quản trị chính xác từng phút trong 120 phút phòng thi, kỹ thuật tô phiếu không mất nhịp và tránh 5 bẫy suy luận nâng cao ở mốc 800+.',
    quickSummary:
      'Rất nhiều thí sinh đủ năng lực 800+ nhưng chỉ đạt 720 vì cháy giờ 15 câu cuối Part 7. Kỷ luật phân bổ thời gian **45p Nghe · 10p Part 5 · 10p Part 6 · 55p Part 7** cùng quy tắc "Không câu nào quá 60 giây" giúp bạn hoàn thành 100% bài thi với tâm thế chủ động.',
    estimatedMinutes: 30,
    chapterId: 'toeic-ch4',
    chapterTitle: 'Chặng 4 — Về đích 800+ & Phòng thi thực chiến (Mục tiêu 750 → 800+)',
    chapterLabel: 'Chặng 4 · Mục tiêu 750 → 800+',
    chapterAccent: 'amber',
    difficulty: 'Nâng cao',
    theoryMarkdown: `# Quản trị 120 phút phòng thi & Giải mã bẫy nâng cao 800+

## 1. Bảng chia ngân sách thời gian vàng 120 phút (200 câu)

| Phần thi | Số câu | Ngân sách thời gian | Mốc đồng hồ kiểm soát | Mục tiêu số câu đúng (800+) |
| --- | --- | --- | --- | --- |
| **Listening (P1–P4)** | 100 câu | **45 phút** (theo băng) | Phút \`00 → 45\` | **≥ 82–88 / 100** (~420–455 điểm) |
| **Part 5 (Câu đơn)** | 30 câu | **10 phút** (~20 giây/câu) | Phút \`45 → 55\` | **≥ 25–27 / 30** |
| **Part 6 (Điền đoạn)** | 16 câu | **10 phút** (~2.5 phút/đoạn) | Phút \`55 → 65\` | **≥ 13–14 / 16** |
| **Part 7 Đoạn đơn** | 29 câu | **28 phút** (~55 giây/câu) | Phút \`65 → 93\` | **≥ 24–26 / 29** |
| **Part 7 Đoạn kép & Ba** | 25 câu | **25 phút** (5 phút/bộ) | Phút \`93 → 118\` | **≥ 20–22 / 25** |
| **Rà soát tô phiếu** | 200 câu | **2 phút đệm** | Phút \`118 → 120\` | Đảm bảo **0 câu bỏ trống** |

## 2. 5 Bẫy nâng cao chuyên hạ gục thí sinh mốc 750–800+
1. **Bẫy "Đúng thông tin nhưng sai đối tượng"** (Part 3–4–7): Bài nói giám đốc tài chính đi công tác ở Tokyo, câu hỏi hỏi giám đốc nhân sự đi đâu → đọc kỹ chủ ngữ trong câu hỏi!
2. **Bẫy "Quá khứ vs Tương lai / Kế hoạch"**: Bài nói *"We used to offer free delivery, but starting next month..."* → đáp án bẫy chọn thói quen cũ thay vì chính sách mới.
3. **Bẫy "Từ tuyệt đối" (Extreme Modifiers)**: Các từ \`always, never, all, every, only, completely\` trong đáp án Part 7 thường SAI nếu bài chỉ nói \`most, usually, some, primarily\`.
4. **Bẫy "Câu suy luận đi quá xa"** (Over-inference): Đáp án đúng của câu *What is implied/suggested?* luôn có **bằng chứng trực tiếp chỉ cách 1 bước suy luận** trong bài, không bao giờ đòi hỏi kiến thức ngoài đời.
5. **Bẫy "Đánh mất nhịp vì 1 câu khó"**: Quy tắc thép — câu Part 5 quá **30 giây** không ra → chọn đáp án có xác suất cao nhất, khoanh tròn nhẹ trong đầu và bước tiếp; tuyệt đối không hy sinh 3 câu dễ Part 7 vì 1 câu từ vựng lạ Part 5!

## 3. Chiến thuật xử lý câu Điền câu vào 4 vị trí [1][2][3][4] (Part 7 Sentence Insertion)
- Đọc câu cần chèn và tìm **Manh mối móc nối** (đại từ \`this, these, they, such\`, từ nối \`However, As a result, For example\`, tên riêng nhắc lần 2).
- Kiểm tra xem từ được thay thế nằm ở **câu ngay trước vị trí [1]/[2]/[3]/[4]** nào → khớp cả trước lẫn sau là chốt!
`,
    workedExamples: [
      {
        title: 'Ví dụ 1 — Bẫy đối tượng & mức độ trong câu Suy luận (Part 7)',
        scenario: 'Đoạn văn: "While most full-time engineers at KovaTech work remotely two days a week, new hires during their first 90 days are required to work on-site Monday through Friday." Câu hỏi: What is suggested about KovaTech? (A) All employees work remotely twice a week.  (B) Newly hired staff cannot work from home during probation.  (C) Engineers prefer working on-site.  (D) The office is closed on Fridays.',
        code: `(A) Bẫy "All" (bài nói "most full-time", loại trừ new hires)\n(C) Suy diễn quá xa (không nhắc tới sở thích "prefer")\n(D) Ngược thông tin ("Monday through Friday")\n(B) Suy luận đúng 1 bước: "required to work on-site first 90 days" == không làm từ xa trong giai đoạn thử việc!`,
        output: 'Đáp án đúng: (B)',
        explanation:
          'Phương án (A) là bẫy từ tuyệt đối (`All` thay cho `most`), còn (B) là suy luận chính xác chỉ cách 1 bước từ "required to work on-site".',
      },
      {
        title: 'Ví dụ 2 — Giải câu chèn vị trí [1][2][3][4] (Part 7)',
        scenario: 'Câu cần chèn: "Because of this unexpected demand, the organizer has added a second workshop session on Sunday afternoon." Đoạn văn: "Registration for our Python Data Clinic opened on Monday morning. [1] Within six hours, all 120 seats were completely booked. [2] Participants who missed the first round can now sign up online. [3] Light refreshments will be provided for all guests. [4]"',
        code: `Manh mối trong câu cần chèn: "this unexpected demand" (= nhu cầu tăng đột biến)\nSoi câu ngay trước từng vị trí:\n• Trước [1]: mới mở đăng ký (chưa có nhu cầu đột biến)\n• Trước [2]: "Within six hours, all 120 seats were completely booked" -> KHỚP "unexpected demand"!\n• Sau [2]: "missed the first round can now sign up" -> khớp "added a second session"!`,
        output: 'Đáp án đúng: Vị trí [2]',
        explanation:
          'Vị trí [2] nối hoàn hảo 2 đầu: trước nó giải thích "unexpected demand" (kín 120 chỗ trong 6 giờ), sau nó nối tiếp việc đăng ký phiên thứ hai.',
      },
    ],
    commonPitfalls: [
      'Dành tới 20–25 phút cho Part 5 khiến Part 7 chỉ còn 35 phút cho 54 câu và phải tô lụi 15 câu cuối.',
      'Tin vào các phương án chứa từ cực đoan (`all, never, only, always`) khi bài đọc chỉ dùng từ chừng mực (`most, some, typically`).',
      'Thay vì tô thẳng đáp án vào phiếu ngay sau mỗi câu Listening, lại đợi hết Part 3–4 mới tô rồi mất nhịp đọc trước câu hỏi.',
      'Để trống ô đáp án trên phiếu khi hết giờ — TOEIC KHÔNG trừ điểm câu sai, nên luôn tô kín 100% 200 câu!',
    ],
    mindmapNodes: [
      {
        label: 'Phân bổ chuẩn 120 phút',
        children: [
          'Listening: 45p (P1–P4 theo nhịp băng)',
          'Part 5: 10p (20s/câu) · Part 6: 10p (2.5p/đoạn)',
          'Part 7: 53p (28p Đoạn đơn + 25p Đoạn kép/ba) + 2p rà soát',
        ],
      },
      {
        label: '5 Bẫy điểm cao 800+',
        children: [
          'Đúng chi tiết nhưng sai đối tượng (Man vs Woman / Phòng A vs B)',
          'Từ tuyệt đối (All/Only/Never) vs Mức độ thật (Most/Some)',
          'Bẫy thói quen cũ (used to) vs chính sách mới (starting next month)',
          'Suy diễn quá xa không có căn cứ 1 bước trong bài',
        ],
      },
      {
        label: 'Chèn câu vị trí [1][2][3][4]',
        children: [
          'Bắt từ chỉ định (this, these, such) & từ nối (However, Because of this)',
          'Kiểm tra khớp cả câu TRƯỚC lẫn câu SAU vị trí chèn',
        ],
      },
    ],
    exercises: [
      {
        id: 'toeic-11-q1',
        difficulty: 'medium',
        title: 'Câu 1 (Part 7 · Chiến thuật chèn câu [1][2][3][4])',
        prompt:
          'Câu cần chèn: "However, residents living within two blocks of the station will still be able to access their driveways." — Nên đặt câu này vào vị trí [1], [2], [3] hay [4]?',
        hint: 'Có từ tương phản "However" + "still be able to access their driveways" -> phải đứng ngay SAU câu nói về việc chặn đường / cấm xe!',
        solutionMarkdown:
          'Câu ngay trước `[2]` thông báo cấm toàn bộ phương tiện lưu thông trên đường Oak Street từ 7 A.M. đến 5 P.M. -> câu tương phản cho phép cư dân địa phương vẫn vào lối xe nhà mình đặt khớp khít ở `[2]` -> `(B) [2]`.',
        mcqExercise: {
          partLabel: 'Part 7 · Chèn câu [1]-[4]',
          passage:
            'The City Transit Department will begin resurfacing Oak Street near Central Station this Saturday. [1] During work hours from 7 A.M. to 5 P.M., Oak Street will be closed to all through traffic. [2] Signage and traffic officers will be stationed at both intersections to guide local vehicles safely. [3] Normal bus routes will resume on Sunday morning. [4]',
          options: ['Vị trí [1]', 'Vị trí [2]', 'Vị trí [3]', 'Vị trí [4]'],
          correctIndex: 1,
          optionExplanations: [
            '(A) [1] — Sai: Câu trước mới thông báo trải nhựa, chưa nói chuyện đóng đường cấm xe để tạo tương phản "However".',
            '(B) [2] — ĐÚNG: Tương phản trực tiếp với câu đóng đường cấm xe trước đó và nối mượt sang "guide local vehicles" ở câu ngay sau!',
            '(C) [3] — Sai: Đứng sau câu hướng dẫn "local vehicles" thì bị ngược trình tự logic.',
            '(D) [4] — Sai: Câu trước đã chuyển sang lịch xe buýt ngày Chủ nhật.',
          ],
          takeaway: 'Cứ thấy "However / Instead / For this reason" trong câu chèn -> soi khớp đồng thời câu trước (nguyên nhân/tương phản) và câu sau (hệ quả).',
        },
      },
      {
        id: 'toeic-11-q2',
        difficulty: 'medium',
        title: 'Câu 2 (Part 7 · Nhận diện bẫy từ tuyệt đối & chính sách mới)',
        prompt:
          'Đọc đoạn thông báo nhân sự sau. Câu nào suy luận CHÍNH XÁC nhất (tránh bẫy từ tuyệt đối)?',
        hint: 'Chú ý sự khác biệt giữa quy định cũ ("Previously") và quy định mới ("Beginning October 1").',
        solutionMarkdown:
          'Trước đây nhân viên phải nộp hóa đơn giấy, nhưng từ 1/10 chỉ cần tải ảnh chụp lên ứng dụng nội bộ cho mọi khoản dưới $200 -> `(C) Receipts under $200 can be submitted digitally starting in October.`',
        mcqExercise: {
          partLabel: 'Part 7 · Bẫy quy định cũ vs mới',
          passage:
            'Previously, all employees had to submit original paper receipts for business meals. Beginning October 1, staff may simply upload a clear photo via the ExpenseApp for any single claim under $200. Paper originals are still mandatory for claims of $200 or above.',
          options: [
            'Paper receipts are no longer required for any expense claim.',
            'All staff must download ExpenseApp before September 1.',
            'Receipts under $200 can be submitted digitally starting in October.',
            'Business meals are no longer reimbursed by the company.',
          ],
          correctIndex: 2,
          optionExplanations: [
            '(A) Sai (bẫy "any"): Khoản từ $200 trở lên vẫn BẮT BUỘC nộp bản giấy gốc.',
            '(B) Sai: Không hề nhắc mốc hạn September 1.',
            '(C) ĐÚNG: Paraphrase chính xác "upload a clear photo via the ExpenseApp" = "submitted digitally" cho khoản dưới $200 từ tháng 10.',
            '(D) Sai: Không hủy chính sách hoàn tiền ăn công tác.',
          ],
          takeaway: 'Gạch ngay đáp án có "any / all / no longer" nếu bài vẫn giữ ngoại lệ đi kèm!',
        },
      },
      {
        id: 'toeic-11-q3',
        difficulty: 'easy',
        title: 'Câu 3 (Chiến thuật phòng thi · Quản trị 120 phút)',
        prompt:
          'Trong bài thi Reading 75 phút (100 câu), nếu bạn đang ở phút thứ 11 của Reading mà vẫn còn 8 câu Part 5 chưa làm xong, chiến thuật tối ưu nhất để bảo vệ mục tiêu 800+ là gì?',
        hint: 'Nhớ ngân sách chuẩn: Part 5 tối đa 10–12 phút để giữ trọn 53–55 phút cho 54 câu Part 7.',
        solutionMarkdown:
          'Tăng tốc xử lý nốt 8 câu Part 5 bằng quy tắc từ loại/ngữ pháp (không dừng quá 20–25 giây mỗi câu) để chốt Part 5 trong 2–3 phút nữa, bảo toàn tối thiểu 50+ phút cho Part 7 -> `(B)`.',
        mcqExercise: {
          partLabel: 'Chiến thuật 120 phút',
          options: [
            'Dịch kỹ từng câu Part 5 còn lại dù mất thêm 12 phút để chắc chắn 30/30.',
            'Tăng tốc áp dụng quy tắc ngữ pháp/từ loại, giới hạn ≤ 25 giây/câu để bảo toàn thời gian cho Part 7.',
            'Bỏ trống hoàn toàn 8 câu đó không tô phiếu để sang thẳng Part 7.',
            'Làm ngược từ câu 200 lên rồi mới quay lại Part 6 sau cùng.',
          ],
          correctIndex: 1,
          optionExplanations: [
            '(A) Sai: Đốt 23 phút cho Part 5 sẽ làm vỡ hoàn toàn quỹ thời gian Part 7 (mất 10–15 câu cuối).',
            '(B) ĐÚNG: Kỷ luật thời gian là yếu tố sống còn cho mốc 800+; Part 5 luôn chỉ nên chiếm 10–13 phút.',
            '(C) Sai: Tuyệt đối không bỏ trống câu nào vì TOEIC không trừ điểm khi sai.',
            '(D) Sai: Dễ gây lệch dòng tô phiếu và gián đoạn nhịp đọc.',
          ],
          takeaway: 'Giữ chặt mốc đồng hồ: Phút 55 xong Part 5 · Phút 65 xong Part 6 · Còn trọn 55 phút chinh phục Part 7.',
        },
      },
    ],
  },

  {
    id: 'toeic-12-final-sprint-800-mock',
    trackId: 'toeic',
    order: 12,
    title: 'Bài 12: Tổng ôn chiến lược & Mô phỏng phòng thi chinh phục 800+ TOEIC',
    summary:
      'Bảng quy đổi điểm mục tiêu 800+, lộ trình luyện đề 4 tuần cuối theo vòng lặp "Thi thật – Chữa sâu – Ghi sổ lỗi" và mini-test tổng hợp 4 kỹ năng cốt lõi.',
    quickSummary:
      'Bài chốt hạ lộ trình 0 → 800+: Biết chính xác mình cần đúng bao nhiêu câu Nghe & Đọc để vượt ngưỡng 800+, áp dụng quy trình chữa đề 3 lớp (thay vì chỉ đếm điểm rồi bỏ) và hoàn thành bài kiểm tra tổng hợp cuối khóa.',
    estimatedMinutes: 40,
    chapterId: 'toeic-ch4',
    chapterTitle: 'Chặng 4 — Về đích 800+ & Phòng thi thực chiến (Mục tiêu 750 → 800+)',
    chapterLabel: 'Chặng 4 · Mục tiêu 750 → 800+',
    chapterAccent: 'amber',
    difficulty: 'Nâng cao',
    theoryMarkdown: `# Tổng ôn chiến lược & Về đích 800+ TOEIC

## 1. Bản đồ quy đổi điểm mục tiêu 800+ (Nghe kéo Đọc thông minh)
Trong bài thi TOEIC chuẩn ETS, **Listening thường dễ kéo điểm cao hơn Reading từ 30–60 điểm** nếu luyện đúng phương pháp. Công thức thực chiến an toàn nhất để vượt 800+:

| Chặng điểm | Listening (Số câu đúng / 100) | Reading (Số câu đúng / 100) | Tổng điểm ước tính |
| --- | --- | --- | --- |
| **Chặng 1 (450)** | 48 – 55 câu (~235đ) | 45 – 52 câu (~215đ) | **450+** |
| **Chặng 2 (650)** | 68 – 74 câu (~355đ) | 62 – 68 câu (~305đ) | **650+** |
| **Chặng 3 (750)** | 78 – 83 câu (~405đ) | 72 – 77 câu (~355đ) | **750+** |
| **Chặng 4 (800+)** | **84 – 90 câu (~435–465đ)** | **76 – 82 câu (~375–405đ)** | **810 – 870** |

## 2. Quy trình "Chữa đề 3 lớp" (1 đề chữa sâu = 5 đề làm ẩu)
Mỗi tuần chỉ cần giải **2 Full Test bấm giờ đúng 120 phút** (ngồi nghiêm túc, không dừng băng, dùng phiếu tô), sau đó chữa theo 3 bước:
1. **Lớp 1 — Phân loại nguyên nhân sai**: Ghi vào tab *Sổ lỗi* xem câu đó sai vì **(a) Mất tập trung/Hụt nhịp**, **(b) Ngữ pháp/Từ loại**, **(c) Thiếu từ vựng/Paraphrase**, hay **(d) Sập bẫy ETS**.
2. **Lớp 2 — Shadowing lại các đoạn nghe sai ở Part 2–3–4**: Mở transcript, nghe và nhại lại tốc độ 1.0x đúng nối âm & ngữ điệu để tai "mở khóa" hoàn toàn cụm từ vừa trượt.
3. **Lớp 3 — Nạp Flashcard SM-2 theo cụm**: Mỗi đề chỉ trích **15–20 collocations & cặp paraphrase đắt giá nhất** vào bộ Flashcard để hệ thống nhắc ôn đúng điểm rơi quên.

## 3. Checklist 7 ngày trước giờ G
- **Ngày 7 → Ngày 3**: Giải 2–3 đề chuẩn ETS mới nhất đúng khung giờ thi thật (sáng 8h hoặc chiều 13h30) để đồng hồ sinh học quen độ tập trung 120 phút liên tục.
- **Ngày 2**: Dừng làm đề mới! Chỉ ôn lại **Sổ lỗi sai**, bảng 12 cặp Paraphrase, bảng Liên từ/Giới từ và 4 cấu trúc ngữ pháp 800+.
- **Ngày 1**: Nghe nhẹ 15 phút tiếng Anh công sở giữ phản xạ tai, kiểm tra giấy tờ tùy thân, ngủ đủ 7.5–8 tiếng.
`,
    workedExamples: [
      {
        title: 'Tổng ôn 1 — Bài kiểm tra tốc độ Part 5 (Ngữ pháp nâng cao + Collocation)',
        scenario: 'Câu hỏi: "Not only ______ the new inventory software reduce counting errors, but it also cuts restocking time in half." (A) the new inventory software does -> (A) does  (B) is  (C) has  (D) did (với "cuts" ở hiện tại đơn)',
        code: `Đầu câu có "Not only" -> ĐẢO NGỮ!\nVế sau: "but it also cuts" (Hiện tại đơn)\nĐộng từ chính vế đầu: "reduce" (V0) + chủ ngữ số ít "the new inventory software"\n-> Cần trợ động từ Hiện tại đơn số ít: DOES!`,
        output: 'Đáp án đúng: (A) does',
        explanation:
          'Kết hợp 2 kỹ năng: nhận diện đảo ngữ `Not only + trợ ĐT + S + V0` và đồng bộ thì Hiện tại đơn với động từ `cuts` ở mệnh đề sau.',
      },
      {
        title: 'Tổng ôn 2 — Phản xạ nối đa kỹ năng (Part 6 + Part 7)',
        scenario: 'Tình huống phòng thi: Khi gặp đoạn Part 7 có 3 văn bản (Quảng cáo sự kiện + Email đăng ký + Email đổi lịch), bạn nhìn vào 5 câu hỏi trước rồi phân bổ 5 phút như thế nào?',
        code: `Phút 0–1.5: Đọc Văn bản 1 (Quảng cáo) -> chốt Câu 1 & 2\nPhút 1.5–3: Đọc Văn bản 2 (Email đăng ký) -> chốt Câu 3 (và kiểm tra mắt xích giá/gói)\nPhút 3–5: Đọc Văn bản 3 (Email đổi lịch) -> chốt Câu 4 & 5 (cập nhật thay đổi cuối cùng!)`,
        output: 'Hoàn tất trọn 5 câu Triple Passage trong đúng 5 phút, độ chính xác ≥ 4/5',
        explanation:
          'Đọc cuốn chiếu theo từng văn bản giúp bộ nhớ ngắn hạn không bị tràn thông tin và bắt trúng mọi chi tiết thay đổi ở văn bản cuối cùng.',
      },
    ],
    commonPitfalls: [
      'Làm tràn lan 15–20 đề nhưng không chữa lỗi sai — dẫn đến điểm kẹt mãi ở mức 600–650 vì lặp lại cùng một lỗi.',
      'Luyện Listening bằng tai nghe chất lượng phòng thu quá êm, không làm quen cảm giác nghe loa ngoài liên tục 45 phút không được tua lại.',
      'Cày đề thức khuya ngay sát ngày thi khiến phản xạ nghe Part 3–4 giảm sút rõ rệt trong phòng thi.',
    ],
    mindmapNodes: [
      {
        label: 'Bản đồ điểm 800+ thực tế',
        children: [
          'Listening mục tiêu: 84–90/100 câu (~435–465đ)',
          'Reading mục tiêu: 76–82/100 câu (~375–405đ)',
          'Tổng điểm vùng an toàn: 810 – 870 TOEIC',
        ],
      },
      {
        label: 'Vòng lặp Chữa đề 3 lớp',
        children: [
          'Lớp 1: Phân loại nguyên nhân sai vào Sổ lỗi',
          'Lớp 2: Shadowing lại đoạn nghe trượt ở Part 2–3–4',
          'Lớp 3: Trích 15–20 Collocations/Paraphrase vào Flashcard SM-2',
        ],
      },
      {
        label: 'Chuẩn bị 7 ngày cuối',
        children: [
          'Thi thử đúng khung giờ thật 120 phút (2–3 đề)',
          '2 ngày cuối chỉ ôn Sổ lỗi + Công thức, không nhồi đề mới',
          'Không bỏ trống bất kỳ ô đáp án nào trong 200 câu',
        ],
      },
    ],
    exercises: [
      {
        id: 'toeic-12-q1',
        difficulty: 'medium',
        title: 'Mini-Test Câu 1 (Part 5 · Đảo ngữ kết hợp Hòa hợp thì)',
        prompt:
          'Rarely ______ such unanimous positive feedback from both enterprise clients and independent reviewers.',
        hint: 'Từ phủ định/hạn chế "Rarely" đứng đầu câu -> bắt buộc đảo ngữ Trợ ĐT + S + V!',
        solutionMarkdown:
          'Đảo ngữ với `Rarely` ở đầu câu: `Rarely + have/has + S + V3`. Chủ ngữ `a product launch` là số ít -> `(B) has a product launch received`.',
        mcqExercise: {
          partLabel: 'Mini-Test · Part 5 (800+)',
          options: [
            'a product launch has received',
            'has a product launch received',
            'have a product launch received',
            'did a product launch received',
          ],
          correctIndex: 1,
          optionExplanations: [
            '(A) Sai: Chưa đảo trợ động từ "has" lên trước chủ ngữ.',
            '(B) ĐÚNG: Đảo ngữ chuẩn `Rarely + has + S (số ít) + V3 (received)`.',
            '(C) Sai: Sai hòa hợp chủ ngữ ("a product launch" số ít phải dùng "has").',
            '(D) Sai ngữ pháp: Sau "did" phải là V0 ("receive"), không dùng "received".',
          ],
          takeaway: 'Never / Rarely / Seldom / Not only ở đầu câu -> kiểm tra ngay cả Đảo ngữ lẫn Hòa hợp S–V!',
        },
      },
      {
        id: 'toeic-12-q2',
        difficulty: 'medium',
        title: 'Mini-Test Câu 2 (Part 5 · Từ loại + Collocation công sở)',
        prompt:
          'To ensure a smooth transition, the outgoing manager will work ______ with her successor throughout the final two weeks.',
        hint: 'Cần từ loại nào bổ nghĩa cho động từ "work" và ghép tự nhiên với "with"?',
        solutionMarkdown:
          'Collocation chuẩn công sở: `work closely with someone` (phối hợp chặt chẽ với ai) -> `(C) closely`.',
        mcqExercise: {
          partLabel: 'Mini-Test · Part 5 Collocation',
          options: ['close', 'closed', 'closely', 'closeness'],
          correctIndex: 2,
          optionExplanations: [
            '(A) close — Sai: Khi chỉ khoảng cách vật lý mới dùng trạng từ "close"; nghĩa "chặt chẽ" bắt buộc là "closely".',
            '(B) closed — Sai: Tính từ/V-ed ("đóng cửa").',
            '(C) closely — ĐÚNG: Collocation chuẩn `work closely with` = phối hợp chặt chẽ.',
            '(D) closeness — Sai: Danh từ.',
          ],
          takeaway: 'Phân biệt nhanh: close (gần về khoảng cách) vs closely (chặt chẽ, kỹ lưỡng: work closely, monitor closely).',
        },
      },
      {
        id: 'toeic-12-q3',
        difficulty: 'hard',
        title: 'Mini-Test Câu 3 (Part 6 · Chọn câu hoàn chỉnh ngữ cảnh Email)',
        prompt: 'Chọn câu điền vào [1] phù hợp nhất với giọng văn và mạch logic của email:',
        hint: 'Chú ý cụm "these adjustments" ở câu ngay sau [1]!',
        solutionMarkdown:
          'Câu sau nói `these adjustments` (những điều chỉnh này) -> câu tại `[1]` phải nhắc đến các điều chỉnh cụ thể về thiết kế/lịch trình -> `(A) Specifically, we have shortened the checkout form and added two local payment gateways.`',
        mcqExercise: {
          partLabel: 'Mini-Test · Part 6',
          passage:
            'Dear Partners,\nBased on usability feedback from last month\'s beta test, our engineering team has made several key improvements to the merchant dashboard. [1] We expect these adjustments to boost mobile conversion rates by at least 15 percent.',
          options: [
            'Specifically, we have shortened the checkout form and added two local payment gateways.',
            'Our headquarters will be closed next Monday for a national holiday.',
            'Please submit your travel expense reports before Friday.',
            'The beta test was canceled due to low participation.',
          ],
          correctIndex: 0,
          optionExplanations: [
            '(A) ĐÚNG: Liệt kê rõ 2 cải tiến cụ thể, khớp hoàn hảo với "several key improvements" (câu trước) và "these adjustments" (câu sau).',
            '(B) Sai: Lạc đề sang lịch nghỉ lễ.',
            '(C) Sai: Lạc đề sang báo cáo công tác.',
            '(D) Sai: Mâu thuẫn trực tiếp với câu đầu (beta test đã diễn ra tháng trước).',
          ],
          takeaway: 'Chìa khóa Part 6: Móc 2 đầu câu trước & câu sau bằng danh từ thay thế ("these adjustments").',
        },
      },
      {
        id: 'toeic-12-q4',
        difficulty: 'hard',
        title: 'Mini-Test Câu 4 (Part 7 · Nối 2 văn bản chốt mốc 800+)',
        prompt:
          'Kết hợp Lịch họp và Email cập nhật bên dưới: Ai là người sẽ trình bày báo cáo vào lúc 10:30 A.M.?',
        hint: 'Đối chiếu phiên 10:30 A.M. trên lịch gốc với thông báo đổi người trình bày ở Email.',
        solutionMarkdown:
          'Lịch gốc ghi phiên `10:30 A.M. — Q4 Marketing Forecast` do `Ms. Trang` trình bày. Email thông báo `Ms. Trang` bị hoãn chuyến bay nên đồng nghiệp cấp phó `Mr. Nam` sẽ thay mặt trình bày -> `(D) Mr. Nam`.',
        mcqExercise: {
          partLabel: 'Mini-Test · Part 7 Double Passage',
          passage:
            '[Văn bản 1 — Lịch họp quý]\n• 09:00 A.M. — Financial Audit (Mr. Huy)\n• 10:30 A.M. — Q4 Marketing Forecast (Ms. Trang)\n• 01:30 P.M. — Product Roadmap (Ms. Linh)\n\n[Văn bản 2 — Email gửi toàn phòng sáng thứ Sáu]\nDue to a delayed flight from Singapore, Ms. Trang will not arrive in time for her morning presentation. Her deputy, Mr. Nam, has kindly agreed to step in and deliver the forecast on her behalf.',
          options: ['Mr. Huy', 'Ms. Trang', 'Ms. Linh', 'Mr. Nam'],
          correctIndex: 3,
          optionExplanations: [
            '(A) Mr. Huy — Sai: Trình bày phiên 09:00 A.M.',
            '(B) Ms. Trang — Sai (bẫy): Là người dự kiến ban đầu nhưng bị trễ chuyến bay.',
            '(C) Ms. Linh — Sai: Trình bày phiên buổi chiều 01:30 P.M.',
            '(D) Mr. Nam — ĐÚNG: "step in and deliver the forecast on her behalf" = thay mặt Ms. Trang trình bày phiên 10:30 A.M.',
          ],
          takeaway: 'Cụm "step in for / fill in for / on someone\'s behalf" là tín hiệu thay đổi nhân sự cực hay gặp ở Part 7!',
        },
      },
    ],
  },
];

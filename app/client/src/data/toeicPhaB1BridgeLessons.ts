import { CurriculumLesson, CurriculumExercise } from './curriculumData';

function mcq(
  id: string,
  difficulty: 'easy' | 'medium' | 'hard',
  partLabel: string,
  title: string,
  prompt: string,
  options: [string, string, string, string],
  correctIndex: number,
  optionExplanations: [string, string, string, string],
  takeaway: string,
  passage?: string
): CurriculumExercise {
  return {
    id,
    difficulty,
    title,
    prompt,
    hint: takeaway,
    solutionMarkdown: optionExplanations[correctIndex],
    mcqExercise: {
      partLabel,
      passage,
      options,
      correctIndex,
      optionExplanations,
      takeaway,
    },
  };
}

const CHAPTER_META = {
  trackId: 'toeic' as const,
  chapterId: 'toeic-ch0',
  chapterTitle: 'Chặng 0 — Mất gốc tuyệt đối (Mục tiêu 0 → 250)',
  chapterLabel: 'Chặng 0 · Khởi động 0 → 250',
  chapterAccent: 'teal' as const,
  difficulty: 'Cơ bản' as const,
};

export const TOEIC_B1_BRIDGE_LESSONS: CurriculumLesson[] = [
  {
    ...CHAPTER_META,
    id: 'toeic-00-04-part5-suffixes-pos',
    order: 0.4,
    title: 'Bài 0.4: Hậu tố từ loại Part 5 (-tion / -ment / -ity / -ive / -ly)',
    summary:
      'Làm đúng tới 80% câu từ loại Part 5 trong dưới 10 giây chỉ bằng cách nhìn vị trí trước/sau chỗ trống và đuôi từ — không cần dịch hết cả câu dài.',
    estimatedMinutes: 20,
    quickSummary: 'Nhìn mạo từ/giới từ/động từ nối để đoán Danh – Tính – Trạng – Động từ trong 5 giây.',
    theoryMarkdown: `### 1. Bảng đuôi "vàng" hay gặp nhất trong Part 5
- **Danh từ (Noun):** \`-tion / -sion\`, \`-ment\`, \`-ness\`, \`-ity\`, \`-ance / -ence\`, \`-er / -or / -ist\`.
  - Đứng sau: *a / an / the / this / my / sở hữu cách 's / tính từ / giới từ (of, in, for, on)*.
- **Tính từ (Adjective):** \`-ive\`, \`-ous\`, \`-ful / -less\`, \`-able / -ible\`, \`-al\`, \`-ic\`.
  - Đứng: ngay trước danh từ (*a reliable supplier*), hoặc sau *be / become / remain / seem*.
- **Trạng từ (Adverb):** \`tính từ + -ly\` (*promptly, carefully, significantly*).
  - Bổ nghĩa cho: động từ thường (*checked carefully*), tính từ (*highly effective*), hoặc đứng đầu câu trước dấu phẩy.
- **Bẫy kinh điển:** Đuôi \`-ly\` nhưng là **tính từ** (*friendly, timely, costly, weekly, monthly*) và **danh từ đuôi -al** (*approval, arrival, proposal, renewal*).`,
    commonPitfalls: [
      'Thấy đuôi `-al` vội chọn tính từ: cẩn thận các danh từ `approval`, `proposal`, `arrival`, `renewal`!',
      'Thấy `a / the + ___ + Noun`: giữa mạo từ và danh từ là TÍNH TỪ bổ nghĩa (trừ khi đã có tính từ khác chen vào thì chọn trạng từ).',
      'Thấy `be + ___ + V3/ed`: kẹp giữa trợ động từ và động từ chính phải là TRẠNG TỪ.',
    ],
    exercises: [
      mcq(
        't00-04-q01',
        'easy',
        'Part 5 · Danh từ sau mạo từ',
        'Nhận diện đuôi Danh từ (-ment)',
        'The board reviewed the _____ of the new overtime policy before voting.',
        ['improve', 'improvement', 'improved', 'improving'],
        1,
        [
          'Sai: `improve` là động từ nguyên mẫu, không đứng sau `the` + trước `of`.',
          'Chính xác! Sau mạo từ `the` và trước giới từ `of` cần danh từ `improvement`.',
          'Sai: tính từ/quá khứ phân từ không làm danh từ chính sau `the` ở đây.',
          'Sai: danh động từ không tự nhiên bằng danh từ gốc `improvement` khi đi với `the ... of`.',
        ],
        'Cấu trúc `the + Noun + of` gần như chắc chắn chọn đuôi danh từ (`-tion/-ment/-ity`).'
      ),
      mcq(
        't00-04-q02',
        'easy',
        'Part 5 · Trạng từ kẹp giữa',
        'Trạng từ bổ nghĩa cụm bị động',
        'All quarterly financial reports must be _____ checked by an independent auditor.',
        ['care', 'careful', 'carefully', 'carefulness'],
        2,
        [
          'Sai: `care` là danh/động từ, không bổ nghĩa cho phân từ `checked`.',
          'Sai: `careful` là tính từ.',
          'Chính xác! Kẹp giữa `must be` và động từ chính `checked` cần trạng từ `carefully`.',
          'Sai: `carefulness` là danh từ.',
        ],
        'Công thức Part 5: `be / modal + [ADV] + V-ed/V3`.'
      ),
      mcq(
        't00-04-q03',
        'easy',
        'Part 5 · Tính từ trước danh từ',
        'Đuôi tính từ -ive trước danh từ',
        'Our marketing team designed a highly _____ campaign for university students.',
        ['effect', 'effective', 'effectively', 'effectiveness'],
        1,
        [
          'Sai: `effect` là danh từ.',
          'Chính xác! Sau trạng từ `highly` và trước danh từ `campaign` cần tính từ `effective`.',
          'Sai: trạng từ không đứng một mình trực tiếp bổ nghĩa cho danh từ `campaign`.',
          'Sai: `effectiveness` là danh từ.',
        ],
        'Khung `a + [ADV] + [ADJ] + [NOUN]`: nhìn thấy `highly ___ campaign` chọn ngay tính từ!'
      ),
      mcq(
        't00-04-q04',
        'medium',
        'Part 5 · Bẫy danh từ đuôi -al',
        'Tránh bẫy approval / proposal',
        'Any budget modification requires final _____ from the regional finance director.',
        ['approve', 'approved', 'approval', 'approvingly'],
        2,
        [
          'Sai: `approve` là động từ.',
          'Sai: `approved` là tính từ, thiếu danh từ đứng sau `final`.',
          'Chính xác! `approval` là danh từ ("sự phê duyệt") đi sau tính từ `final`.',
          'Sai: `approvingly` là trạng từ.',
        ],
        'Ghi nhớ bộ 4 danh từ đuôi `-al`: `approval, arrival, proposal, renewal`.'
      ),
      mcq(
        't00-04-q05',
        'medium',
        'Part 5 · Trạng từ trước tính từ',
        'Bổ nghĩa cho tính từ competitive',
        'Apex Logistics offers _____ competitive shipping rates for bulk orders.',
        ['remark', 'remarkable', 'remarkably', 'remarked'],
        2,
        [
          'Sai: `remark` là danh/động từ.',
          'Sai: `remarkable` là tính từ, không đứng bổ nghĩa cho tính từ `competitive`.',
          'Chính xác! Trạng từ `remarkably` bổ nghĩa mức độ cho tính từ `competitive`.',
          'Sai: `remarked` là động từ chia quá khứ.',
        ],
        'Khi thấy ngay sau chỗ trống đã có sẵn TÍNH TỪ + DANH TỪ -> 95% điền TRẠNG TỪ.'
      ),
      mcq(
        't00-04-q06',
        'medium',
        'Part 5 · Sau giới từ + tính từ',
        'Danh từ sau giới từ for + tính từ',
        'Employees praised the new software for its _____ and clean interface.',
        ['reliable', 'reliably', 'reliability', 'rely'],
        2,
        [
          'Sai: `reliable` là tính từ, không song song với danh từ `clean interface` sau `its`.',
          'Sai: trạng từ không đi trực tiếp sau tính từ sở hữu `its`.',
          'Chính xác! Sau tính từ sở hữu `its` (và song song với `clean interface`) phải là danh từ `reliability`.',
          'Sai: `rely` là động từ.',
        ],
        'Mẹo song song với `and`: phía sau là danh từ (`interface`) thì phía trước cũng ưu tiên danh từ.'
      ),
      mcq(
        't00-04-q07',
        'easy',
        'Part 5 · Động từ nguyên mẫu sau to',
        'Phân biệt -ize (động từ) và -tion',
        'We hired an external consultant to _____ our customer onboarding workflow.',
        ['modern', 'modernize', 'modernization', 'modernly'],
        1,
        [
          'Sai: `modern` là tính từ.',
          'Chính xác! Đuôi `-ize` là động từ nguyên mẫu sau `to` để chỉ mục đích.',
          'Sai: `-tion` là danh từ.',
          'Sai: `-ly` là trạng từ.',
        ],
        'Đuôi `-ize / -ate / -ify / -en` thường là dấu hiệu nhận biết ĐỘNG TỪ.'
      ),
      mcq(
        't00-04-q08',
        'medium',
        'Part 5 · Bẫy tính từ đuôi -ly',
        'timely là tính từ',
        'Thanks to the technician’s _____ intervention, server downtime lasted under five minutes.',
        ['time', 'timely', 'timing', 'timed'],
        1,
        [
          'Sai: `time` ít dùng như tính từ mang nghĩa "kịp thời" trước `intervention`.',
          'Chính xác! `timely` tuy có `-ly` nhưng là TÍNH TỪ ("kịp thời"), bổ nghĩa cho danh từ `intervention`.',
          'Sai: `timing` là danh từ ("thời điểm"), không hợp collocation `timely intervention`.',
          'Sai: `timed` mang nghĩa bị bấm giờ.',
        ],
        'Các từ `-ly` nhưng là TÍNH TỪ trong TOEIC: `timely, costly, friendly, weekly, monthly, quarterly`.'
      ),
      mcq(
        't00-04-q09',
        'medium',
        'Part 5 · Sau liên động từ remain',
        'remain + Tính từ',
        'Despite supply disruptions, spare parts for legacy models remain _____ in both depots.',
        ['avail', 'availability', 'available', 'availably'],
        2,
        [
          'Sai: `avail` là danh/động từ trang trọng.',
          'Sai: `availability` là danh từ, sai sau `remain` khi mô tả trạng thái.',
          'Chính xác! Sau động từ nối `remain` dùng tính từ `available` ("còn sẵn hàng").',
          'Sai: trạng từ không đi với `remain` để mô tả tính chất chủ ngữ.',
        ],
        'Nhóm động từ nối + TÍNH TỪ: `be, become, remain, stay, seem, feel, look`.'
      ),
      mcq(
        't00-04-q10',
        'hard',
        'Part 5 · Bẫy -ing / -ed miêu tả vật vs người',
        'Tính từ -able / -ful',
        'The museum’s audio guide provides _____ background stories for first-time visitors.',
        ['inform', 'information', 'informative', 'informatively'],
        2,
        [
          'Sai: `inform` là động từ.',
          'Sai: `information` là danh từ không đếm được, không ghép thành cụm tự nhiên trước `background stories`.',
          'Chính xác! `informative` (adj = giàu thông tin, bổ ích) bổ nghĩa trực tiếp cho `background stories`.',
          'Sai: trạng từ.',
        ],
        'Chú ý phân biệt `information` (N) vs `informative` (ADJ).'
      ),
    ],
  },
  {
    ...CHAPTER_META,
    id: 'toeic-00-05-ending-s-es',
    order: 0.5,
    title: 'Bài 0.5: Đuôi -s / -es (Phát âm 3 nhóm & Hòa hợp Chủ-Vị)',
    summary:
      'Làm chủ quy tắc phát âm /s/, /z/, /ɪz/ để bắt chuẩn số nhiều trong Part 1–2, đồng thời né sạch bẫy chủ ngữ giả có giới từ ở Part 5.',
    estimatedMinutes: 18,
    quickSummary: '3 cách đọc -s/-es và nguyên tắc cốt lõi: bỏ cụm giới từ để tìm chủ ngữ thật.',
    theoryMarkdown: `### 1. Phát âm đuôi \`-s / -es\` khi nghe Part 1–2–3
- **Nhóm \`/s/\`:** Sau âm vô thanh \`/p/, /t/, /k/, /f/, /θ/\` (*reports, checks, laptops, months*).
- **Nhóm \`/ɪz/\` (thêm 1 âm tiết!):** Sau âm rít \`/s, z, ʃ, tʃ, dʒ/\` (*notices, offices, budgets? không, watches, packages, branches*).
- **Nhóm \`/z/\`:** Các âm hữu thanh & nguyên âm còn lại (*schedules, deliveries, managers, stays*).

### 2. Ngữ pháp Chủ ngữ – Động từ số ít có \`-s / -es\`
- Chủ ngữ **số ít** hoặc **danh từ không đếm được** (*equipment, luggage, information, furniture, mail*) đi với động từ thêm \`-s/-es\` ở Hiện tại đơn.
- **Cụm giới từ đánh lừa:** *The manager **of all three branches** **has / works*** (Chủ ngữ thật là \`The manager\`, KHÔNG phải \`branches\`).`,
    commonPitfalls: [
      'Thấy `branches` đứng ngay trước chỗ trống vội chọn `are / have`, quên mất chủ ngữ chính là `The price / The list / The quality`!',
      '`Every + Danh từ số ít` và `Each + Danh từ số ít` luôn chia động từ SỐ ÍT.',
      '`equipment`, `luggage`, `furniture`, `information` KHÔNG BAO GIỜ có `s` và luôn chia số ít.',
    ],
    exercises: [
      mcq(
        't00-05-q01',
        'easy',
        'Chặng 0 · Phát âm -s/-es',
        'Nhận diện đuôi /ɪz/ thêm âm tiết',
        'Từ nào sau đây có đuôi `-es/-s` phát âm thành thêm một âm tiết `/ɪz/` khi nghe băng?',
        ['reports', 'schedules', 'packages', 'receipts'],
        2,
        [
          'Sai: `reports` kết thúc bằng /t/ -> đọc `/s/` (2 âm tiết).',
          'Sai: `schedules` kết thúc bằng /l/ -> đọc `/z/` (2 âm tiết).',
          'Chính xác! `package` kết thúc bằng âm /dʒ/ nên `packages` đọc thành `/ˈpæk.ɪ.dʒɪz/` (thêm âm tiết /ɪz/).',
          'Sai: `receipts` kết thúc bằng /t/ -> đọc `/s/`.',
        ],
        'Tận cùng bằng `-s, -x, -z, -ch, -sh, -ge/-ce` khi thêm `-s/-es` sẽ đọc thành `/ɪz/` thêm 1 âm tiết.'
      ),
      mcq(
        't00-05-q02',
        'easy',
        'Part 5 · Hòa hợp Chủ-Vị qua giới từ',
        'Chủ ngữ chính số ít trước cụm giới từ',
        'A complete list of updated product prices _____ posted on the intranet.',
        ['are', 'were', 'is', 'have'],
        2,
        [
          'Sai: `prices` chỉ nằm trong cụm giới từ `of ... prices`, không phải chủ ngữ chính.',
          'Sai: `were` dùng cho số nhiều.',
          'Chính xác! Chủ ngữ thật là `A complete list` (số ít) -> dùng `is`.',
          'Sai: `have` số nhiều và sai dạng bị động `posted`.',
        ],
        'Gạch bỏ toàn bộ từ giới từ (`of / in / for / with...`) tới trước động từ để lộ chủ ngữ thật.'
      ),
      mcq(
        't00-05-q03',
        'easy',
        'Part 5 · Danh từ không đếm được',
        'Bẫy equipment luôn chia số ít',
        'All laboratory safety equipment _____ an annual inspection certificate.',
        ['require', 'requires', 'requiring', 'are requiring'],
        1,
        [
          'Sai: `equipment` là danh từ không đếm được, không dùng động từ số nhiều `require`.',
          'Chính xác! `equipment` chia động từ số ít -> `requires`.',
          'Sai: `requiring` thiếu trợ động từ, không làm vị ngữ chính.',
          'Sai: `are` sai vì `equipment` là không đếm được.',
        ],
        'Nhớ 5 danh từ không đếm được kinh điển trong TOEIC: `equipment, information, luggage, furniture, advice`.'
      ),
      mcq(
        't00-05-q04',
        'medium',
        'Part 5 · Every / Each',
        'Every applicant luôn đi với động từ số ít',
        'Every applicant who submits documents before noon _____ a confirmation email.',
        ['receive', 'receives', 'are receiving', 'have received'],
        1,
        [
          'Sai: `Every + N` luôn là chủ ngữ số ít.',
          'Chính xác! Chủ ngữ `Every applicant` chia động từ số ít `receives`.',
          'Sai: `are` dùng cho số nhiều.',
          'Sai: `have` dùng cho số nhiều.',
        ],
        '`Every / Each + Danh từ số ít` (hoặc `Each of + Danh từ số nhiều`) đều chia động từ SỐ ÍT.'
      ),
      mcq(
        't00-05-q05',
        'medium',
        'Chặng 0 · Phát âm /s/',
        'Âm vô thanh /p, t, k, f/',
        'Trong câu nghe Part 1: "The technician checks the cables." Từ `checks` kết thúc bằng âm gì?',
        ['/s/', '/z/', '/ɪz/', 'Âm câm'],
        0,
        [
          'Chính xác! `check` kết thúc bằng âm vô thanh `/k/` -> thêm `-s` đọc `/tʃeks/` (`/s/`).',
          'Sai: `/z/` chỉ đi sau âm hữu thanh hoặc nguyên âm.',
          'Sai: `/ɪz/` chỉ sau âm rít.',
          'Sai: đuôi `-s` động từ ngôi 3 số ít luôn đọc rõ.',
        ],
        'Mẹo nhớ âm vô thanh `/s/`: "Phở tái không thèm" (`/f/, /p/, /t/, /k/, /θ/`).'
      ),
      mcq(
        't00-05-q06',
        'medium',
        'Part 5 · Danh động từ V-ing làm chủ ngữ',
        'V-ing đứng đầu câu chia số ít',
        'Attending client workshops across three provinces _____ careful budget planning.',
        ['demand', 'demands', 'were demanding', 'are demanded'],
        1,
        [
          'Sai: `provinces` nằm trong cụm bổ nghĩa cho `Attending...`, chủ ngữ thật là cụm V-ing `Attending...` (số ít).',
          'Chính xác! Cụm danh động từ (`Attending...`) làm chủ ngữ luôn chia động từ số ít `demands`.',
          'Sai: `were` số nhiều.',
          'Sai: nghĩa bị động không hợp (`Attending... đòi hỏi việc lập ngân sách`).',
        ],
        'Cụm `V-ing + O` làm chủ ngữ luôn tính là MỘT hành động -> chia động từ SỐ ÍT.'
      ),
      mcq(
        't00-05-q07',
        'medium',
        'Part 5 · The number of vs A number of',
        'Phân biệt The number of (số ít)',
        'The number of international visitors at Booth 4 _____ doubled since Monday.',
        ['have', 'are', 'has', 'were'],
        2,
        [
          'Sai: `The number of + N số nhiều` nghĩa là "Số lượng..." nên chia SỐ ÍT (`A number of` = "Nhiều..." mới chia số nhiều).',
          'Sai: số nhiều.',
          'Chính xác! `The number of ... has doubled` chuẩn ngữ pháp.',
          'Sai: số nhiều.',
        ],
        '`The number of + N(nhiều) + V(số ít)` vs `A number of + N(nhiều) + V(số nhiều)`.'
      ),
      mcq(
        't00-05-q08',
        'easy',
        'Chặng 0 · Chia động từ sau Who/That',
        'Đại từ quan hệ chia theo danh từ đứng trước',
        'We need a supplier who _____ spare batteries within twenty-four hours.',
        ['deliver', 'delivers', 'delivering', 'are delivering'],
        1,
        [
          'Sai: danh từ đứng trước `who` là `a supplier` (số ít).',
          'Chính xác! `a supplier who delivers...` chia theo danh từ số ít `supplier`.',
          'Sai: thiếu trợ động từ.',
          'Sai: `are` số nhiều.',
        ],
        'Động từ sau `who / which / that` ăn theo số ít/nhiều của danh từ ngay trước đại từ quan hệ đó.'
      ),
      mcq(
        't00-05-q09',
        'medium',
        'Part 5 · Danh từ kết thúc -s nhưng là số ít',
        'news / economics / series',
        'Although the quarterly sales news _____ encouraging, management remains cautious.',
        ['sound', 'sounds', 'were sounding', 'have sounded'],
        1,
        [
          'Sai: `news` (tin tức) tuy có `s` nhưng luôn là danh từ KHÔNG ĐẾM ĐƯỢC (số ít).',
          'Chính xác! `news sounds encouraging`.',
          'Sai: số nhiều.',
          'Sai: số nhiều.',
        ],
        'Các danh từ luôn chia số ít dù có `-s`: `news, economics, mathematics, politics, series`.'
      ),
      mcq(
        't00-05-q10',
        'hard',
        'Part 5 · Đảo cụm địa điểm / Either-Or',
        'Hòa hợp với Neither... nor',
        'Neither the supervisor nor the technicians _____ informed about the schedule shift.',
        ['was', 'has', 'were', 'is'],
        2,
        [
          'Sai: với `Neither A nor B`, động từ chia theo chủ ngữ gần nhất B (`the technicians` - số nhiều).',
          'Sai: thiếu dạng bị động và số ít.',
          'Chính xác! `the technicians were informed`.',
          'Sai: số ít.',
        ],
        'Cặp `Either A or B` / `Neither A nor B` / `Not only A but also B`: chia động từ theo danh từ gần nhất `B`!'
      ),
    ],
  },
  {
    ...CHAPTER_META,
    id: 'toeic-00-06-ending-ed',
    order: 0.6,
    title: 'Bài 0.6: Đuôi -ed (/t/, /d/, /ɪd/) & Tính từ -ed vs -ing',
    summary:
      'Nghe phân biệt hành động đã hoàn thành vs bị động trong Part 1–2 và xử lý nhanh cặp tính từ `-ed` (cảm xúc/trạng thái người) vs `-ing` (tính chất sự vật).',
    estimatedMinutes: 18,
    quickSummary: '`/ɪd/` chỉ đi sau `/t/` và `/d/`; `-ed` chỉ cảm xúc của người, `-ing` mô tả bản chất vật/sự việc.',
    theoryMarkdown: `### 1. Quy tắc 3 cách đọc đuôi \`-ed\`
- **Đọc \`/ɪd/\` (thêm 1 âm tiết!):** Động từ tận cùng bằng âm \`/t/\` hoặc \`/d/\` (*updated, attended, posted, extended*).
- **Đọc \`/t/\`:** Sau âm vô thanh \`/p, k, f, s, ʃ, tʃ/\` (*worked, checked, fixed, finished, launched*).
- **Đọc \`/d/\`:** Các âm hữu thanh & nguyên âm còn lại (*confirmed, ordered, delivered, repaired*).

### 2. Tính từ đuôi \`-ed\` vs \`-ing\` trong Part 5–6
- **\`-ed\` (interested, satisfied, excited, crowded, detailed):** Cảm giác của con người (*Customers are satisfied*) hoặc trạng thái hoàn tất của vật (*detailed report, attached file*).
- **\`-ing\` (interesting, satisfying, demanding, challenging):** Tính chất gây ra cảm giác cho người khác (*challenging project, growing demand*).`,
    commonPitfalls: [
      'Không phải mọi tính từ đứng trước vật đều là `-ing`: các cụm cố định như `attached file`, `enclosed check`, `updated schedule`, `detailed plan` dùng `-ed` (mang nghĩa bị động: được đính kèm/cập nhật).',
      'Thấy `finished` hay `worked` đừng đọc thành 2 âm tiết `wor-kɪd` — chỉ `/t/` và `/d/` mới đọc `/ɪd/`!',
    ],
    exercises: [
      mcq(
        't00-06-q01',
        'easy',
        'Chặng 0 · Phát âm -ed',
        'Nhận diện âm /ɪd/ sau /t/ và /d/',
        'Động từ nào sau đây khi thêm `-ed` được phát âm thành `/ɪd/` (thêm một âm tiết)?',
        ['repaired', 'confirmed', 'updated', 'checked'],
        2,
        [
          'Sai: `repair` kết thúc bằng /r/ -> đọc `/d/`.',
          'Sai: `confirm` kết thúc bằng /m/ -> đọc `/d/`.',
          'Chính xác! `update` kết thúc bằng âm `/t/` nên `updated` đọc `/ʌpˈdeɪ.tɪd/` (`/ɪd/`).',
          'Sai: `check` kết thúc bằng /k/ -> đọc `/t/`.',
        ],
        'Chỉ động từ tận cùng bằng `/t/` hoặc `/d/` (như *want, need, update, attend, extend*) mới đọc thêm `/ɪd/`!'
      ),
      mcq(
        't00-06-q02',
        'easy',
        'Part 5 · Cảm xúc người (-ed)',
        'Phân biệt satisfied vs satisfying',
        'Hotel guests were very _____ with the complimentary airport shuttle service.',
        ['satisfy', 'satisfying', 'satisfied', 'satisfaction'],
        2,
        [
          'Sai: động từ nguyên mẫu.',
          'Sai: `-ing` dùng cho dịch vụ gây hài lòng (`satisfying service`), không dùng cho cảm nhận của khách (`guests`).',
          'Chính xác! `be satisfied with` = hài lòng với (chủ ngữ người `Hotel guests`).',
          'Sai: danh từ không đi với trạng từ `very`.',
        ],
        'Cụm cố định chắc điểm Part 5: `be satisfied with`, `be pleased with`, `be interested in`.'
      ),
      mcq(
        't00-06-q03',
        'easy',
        'Part 5 · Tính chất sự việc (-ing)',
        'Tính từ -ing mô tả tính chất công việc',
        'Coordinating a three-day international summit can be a _____ task for one assistant.',
        ['challenge', 'challenged', 'challenging', 'challenges'],
        2,
        [
          'Sai: danh/động từ.',
          'Sai: `challenged` nghĩa là bị thách thức (dùng cho người), không mô tả tính chất nhiệm vụ (`task`).',
          'Chính xác! `a challenging task` = một nhiệm vụ đầy thử thách.',
          'Sai: số nhiều.',
        ],
        'Nhiệm vụ/tình huống gây thử thách cho ta -> dùng tính từ `-ing` (`challenging, demanding, promising`).'
      ),
      mcq(
        't00-06-q04',
        'medium',
        'Part 5 · Bẫy cụm bị động -ed với danh từ vật',
        'attached / enclosed + Danh từ vật',
        'Please review the _____ budget spreadsheet before joining tomorrow’s video call.',
        ['attach', 'attaching', 'attached', 'attachment'],
        2,
        [
          'Sai: động từ.',
          'Sai: `attaching` mang nghĩa đang tự đính kèm.',
          'Chính xác! File đã ĐƯỢC đính kèm (nghĩa bị động) -> `the attached budget spreadsheet`.',
          'Sai: hai danh từ ghép dễ sai trọng tâm trong câu trắc nghiệm từ loại khi `budget spreadsheet` đã là cụm danh từ hoàn chỉnh.',
        ],
        'Đứng trước vật nhưng mang nghĩa "ĐƯỢC làm" luôn dùng V-ed: `attached file, enclosed form, updated version, detailed report`.'
      ),
      mcq(
        't00-06-q05',
        'easy',
        'Chặng 0 · Phát âm -ed /t/',
        'Đuôi -ed sau /ʃ/ và /tʃ/',
        'Trong câu nghe: "The team launched the campaign." Từ `launched` có âm cuối là gì?',
        ['/t/', '/d/', '/ɪd/', 'Không phát âm'],
        0,
        [
          'Chính xác! `launch` kết thúc bằng âm vô thanh `/tʃ/` -> thêm `-ed` đọc `/lɔːntʃt/` (`/t/`).',
          'Sai: `/tʃ/` là âm vô thanh, không đi với `/d/`.',
          'Sai: chỉ `/t, d/` mới đọc `/ɪd/`.',
          'Sai.',
        ],
        'Hàng loạt động từ Part 1–2 đọc `/t/`: `finished, launched, worked, fixed, passed, wrapped`.'
      ),
      mcq(
        't00-06-q06',
        'medium',
        'Part 5 · Tính từ interested + in',
        'Nhận diện nhanh cụm từ',
        'Candidates _____ in the internship must upload an academic transcript by May 5.',
        ['interest', 'interesting', 'interested', 'interests'],
        2,
        [
          'Sai: `Candidates interest` sai cấu trúc rút gọn mệnh đề.',
          'Sai: ứng viên quan tâm -> dùng `interested`.',
          'Chính xác! Rút gọn mệnh đề quan hệ `(who are) interested in...`.',
          'Sai.',
        ],
        'Thấy `Candidates ___ in...` -> rút gọn bị động/trạng thái người -> `interested in`.'
      ),
      mcq(
        't00-06-q07',
        'medium',
        'Part 5 · Tính chất đang tăng trưởng (-ing)',
        'growing demand / rising cost',
        'To meet _____ demand for electric scooters, the plant hired 50 technicians.',
        ['grow', 'grown', 'growing', 'growth'],
        2,
        [
          'Sai: động từ.',
          'Sai: `grown demand` không chuẩn collocation (dùng `grown-up` cho người trưởng thành).',
          'Chính xác! `growing demand` = nhu cầu ĐANG tăng lên (nghĩa chủ động tiếp diễn).',
          'Sai: `growth` là danh từ.',
        ],
        'Collocation TOEIC kinh điển: `growing demand, increasing costs, rising sales`.'
      ),
      mcq(
        't00-06-q08',
        'medium',
        'Part 1 · Phân biệt is + V-ing vs is + V-ed',
        'Bẫy Part 1 có người vs không có người',
        'Ảnh Part 1 cho thấy vài cái ghế được xếp gọn quanh bàn, KHÔNG có người. Câu nào mô tả đúng?',
        [
          'Chairs are arranging near the board.',
          'Chairs are being arranged by a worker.',
          'Chairs are arranged around the table.',
          'Someone has arrived with new chairs.',
        ],
        2,
        [
          'Sai: cái ghế không thể tự xếp (`are arranging`).',
          'Sai: `are being arranged` diễn tả hành động ĐANG có người thực hiện ngay lúc chụp — ảnh không có người là bẫy!',
          'Chính xác! `Chairs are arranged...` mô tả trạng thái đã được sắp xếp sẵn (không cần người).',
          'Sai: sai ngữ cảnh.',
        ],
        'Mẹo sống còn Part 1: Không có người trong ảnh -> loại ngay đáp án có `being + V3`!'
      ),
      mcq(
        't00-06-q09',
        'hard',
        'Part 5 · Phân biệt experienced vs experiencing',
        'experienced (giàu kinh nghiệm)',
        'Each newly hired trainee is paired with an _____ engineer during orientation week.',
        ['experience', 'experiencing', 'experienced', 'experiences'],
        2,
        [
          'Sai: danh từ không đặt trước `engineer` sau `an` theo kiểu tính từ ở đây.',
          'Sai: `experiencing` không có nghĩa "giàu kinh nghiệm".',
          'Chính xác! `an experienced engineer` = một kỹ sư giàu kinh nghiệm.',
          'Sai.',
        ],
        'Tính từ gốc phân từ chỉ trình độ: `experienced staff`, `qualified candidate`, `skilled worker`.'
      ),
      mcq(
        't00-06-q10',
        'medium',
        'Part 5 · Phân biệt detailed vs detailing',
        'detailed breakdown',
        'Accountants requested a more _____ breakdown of last quarter’s travel expenses.',
        ['detail', 'detailing', 'detailed', 'details'],
        2,
        [
          'Sai: danh từ không đứng sau trạng từ so sánh `more` để bổ nghĩa cho `breakdown`.',
          'Sai: không tự nhiên bằng tính từ `detailed`.',
          'Chính xác! `a more detailed breakdown` = bản phân tích chi tiết hơn.',
          'Sai.',
        ],
        '`more + Tính từ`: nếu danh từ đi sau đã có, chọn tính từ (`detailed`).'
      ),
    ],
  },
  {
    ...CHAPTER_META,
    id: 'toeic-00-07-linking-chunk-listening',
    order: 0.7,
    title: 'Bài 0.7: Nối âm (Linking) & Nghe theo cụm từ (Chunk Listening) Part 1–3',
    summary:
      'Lý do nghe từng từ riêng lẻ rất rõ mà ghép vào câu nhanh lại "tịt": hiện tượng nối phụ âm–nguyên âm và cách bắt đúng cụm động–tân ngữ trong Part 1, 2, 3.',
    estimatedMinutes: 20,
    quickSummary: 'Nghe theo cụm 2–3 từ (*pick it up, out of stock, check out*) thay vì dịch từng chữ đơn lẻ.',
    theoryMarkdown: `### 1. Hiện tượng Nối âm (Consonant + Vowel Linking)
- Khi từ trước kết thúc bằng **phụ âm** và từ sau bắt đầu bằng **nguyên âm**, người bản xứ đọc dính liền:
  - *pick it up* → nghe như **pi-ki-tup**
  - *check out* → nghe như **che-kaut**
  - *out of stock* → nghe như **au-təv-stock**
  - *turn it off* → nghe như **tơ-ni-toff**
- **Âm /t/ kẹp giữa nguyên âm (Giọng Mỹ Flap T):** *water, meeting, put it on* nghe nhẹ gần giống \`/d/\` (*meeding, pud-it-on*).

### 2. Nghe theo cụm từ (Chunk Listening) trong Part 2–3
- Đừng cố nhớ cả câu 12 từ! Tập bắt 2 mỏ neo:
  1. **Từ để hỏi đầu câu (0.5 giây đầu):** *Who / Where / When / Why / How / Did / Could*
  2. **Cụm Động từ – Tân ngữ trọng tâm:** *rely on, put off (hoãn), run out of (hết sạch), look forward to*.`,
    commonPitfalls: [
      'Bẫy lặp âm / đồng âm Part 2: Nghe câu hỏi có từ `copy` (bản sao) -> đáp án bẫy dùng `coffee` (cà phê) hoặc lặp lại y nguyên chữ `copy` dù sai nghĩa!',
      'Bẫy nghĩa đối nghịch/giả giọng: Câu hỏi `When...?` rất hay trả lời gián tiếp kiểu `Not until Friday` hoặc `I’ll ask the manager`.',
    ],
    exercises: [
      mcq(
        't00-07-q01',
        'easy',
        'Chặng 0 · Nối âm & Cụm từ',
        'Nhận diện cụm nối âm "out of stock"',
        'Trong hội thoại Part 3, nhân viên nói nhanh: *"Those blue folders are au-təv-stock."* Nghĩa thực tế là gì?',
        [
          'Thư mục bị xếp nhầm kệ trong tủ tài liệu',
          'Thư mục màu xanh đang được giảm giá sốc',
          'Khách hàng vừa lấy hộp hồ sơ ra ngoài sảnh',
          'Thư mục xanh tạm hết hàng',
        ],
        3,
        [
          'Sai.',
          'Sai: đoán mò theo vần "sốc".',
          'Sai.',
          'Chính xác! `out of stock` khi đọc nối âm nghe thành `au-təv-stock` = hết hàng.',
        ],
        'Ghi nhớ cụm nối âm siêu hay gặp Part 2–3: `out of stock` (hết hàng), `out of order` (hỏng máy), `out of town` (đi công tác).'
      ),
      mcq(
        't00-07-q02',
        'easy',
        'Chặng 0 · Phrasal Verb đồng nghĩa',
        'put off = postpone',
        'Người nói nói: *"Let’s put off the product launch until next week."* Cụm nào đồng nghĩa với `put off`?',
        ['postpone', 'cancel', 'confirm', 'distribute'],
        0,
        [
          'Chính xác! `put off` = `postpone` (hoãn sang lúc khác). Đây là cặp paraphrase kinh điển Part 3–4.',
          'Sai: `cancel` = `call off` (hủy hẳn, không dời lịch).',
          'Sai: `confirm` = xác nhận.',
          'Sai: `distribute` = phân phối.',
        ],
        'Phân biệt cặp vàng: `put off = postpone` (hoãn) vs `call off = cancel` (hủy bỏ).'
      ),
      mcq(
        't00-07-q03',
        'easy',
        'Part 2 · Né bẫy lặp từ',
        'Bẫy lặp từ & đồng âm Part 2',
        'Câu hỏi: "Where should I leave these signed contracts?" — Đáp án nào KHÔNG phải bẫy?',
        [
          'Yes, I signed them yesterday.',
          'On Ms. Park’s desk in Room 204.',
          'Wait, let me contact him first.',
        'At 3:00 PM sharp.',
        ],
        1,
        [
          'Sai: câu hỏi `Where` không trả lời `Yes`, lại còn bẫy lặp từ `signed`.',
          'Chính xác! Trả lời trực tiếp địa điểm `On Ms. Park’s desk in Room 204`.',
          'Sai: bẫy từ gần âm `contract` vs `contact`.',
          'Sai: trả lời thời gian cho câu hỏi `Where` (sai từ để hỏi).',
        ],
        'Nếu nghe câu trả lời lặp lại đúng từ khóa trong câu hỏi -> kiểm tra kỹ ngữ nghĩa vì 80% là bẫy.'
      ),
      mcq(
        't00-07-q04',
        'medium',
        'Chặng 0 · Nối âm cụm từ',
        'pick up / turn on / fill out',
        'Trong Part 2, câu trả lời *"I still have to fill out the expense form."* mang nghĩa gì?',
        [
          'Tôi làm rơi mất tờ hóa đơn chi phí rồi',
          'Tôi đã nộp báo cáo từ đầu sáng nay',
          'Tôi muốn hủy đơn thanh toán chi phí này',
          'Tôi phải điền đầy đủ tờ khai',
        ],
        3,
        [
          'Sai.',
          'Sai.',
          'Sai.',
          'Chính xác! `fill out` (nối âm đọc gần như *fi-laut*) = điền đầy đủ vào biểu mẫu.',
        ],
        'Bộ 4 cụm nối âm công sở: `fill out` (điền đơn), `pick up` (lấy đồ/đón ai), `drop off` (gửi lại), `hand in` (nộp bài/báo cáo).'
      ),
      mcq(
        't00-07-q05',
        'medium',
        'Part 2 · Câu hỏi lựa chọn A or B',
        'Không trả lời Yes/No cho câu hỏi A or B',
        'Câu hỏi: "Would you like to schedule the interview for Monday or Wednesday?" — Đáp án đúng nhất?',
        [
          'Yes, I will be there.',
          'Wednesday works better for me.',
          'In the conference hall.',
          'The interviewer was very polite.',
        ],
        1,
        [
          'Sai: câu hỏi lựa chọn `A or B` KHÔNG trả lời `Yes/No`.',
          'Chính xác! Chọn 1 trong 2 phương án (`Wednesday works better for me`) hoặc từ chối cả hai (`Neither, Friday if possible`).',
          'Sai: sai loại thông tin (hỏi ngày, trả lời nơi chốn).',
          'Sai: lệch thì & lệch ý.',
        ],
        'Hễ nghe thấy `... A or B?` -> loại ngay `Yes / No`, chọn 1 vế hoặc `Either is fine / Neither`.'
      ),
      mcq(
        't00-07-q06',
        'medium',
        'Part 3 · Paraphrase thời gian',
        'Every other week / Biweekly',
        'Trong băng Part 4 nói: *"Our quality inspection takes place every other Friday."* Điều này nghĩa là:',
        [
          'Kiểm tra diễn ra mọi ngày trừ thứ Sáu',
          'Kiểm tra bị tạm hoãn lại vô thời hạn',
          'Kiểm tra diễn ra 2 tuần/lần (cách tuần)',
          'Kiểm tra hai lần vào cùng ngày thứ Sáu',
        ],
        2,
        [
          'Sai.',
          'Sai.',
          'Chính xác! `every other + đơn vị thời gian` = cách một nhịp lại lặp (cách tuần = every two weeks).',
          'Sai.',
        ],
        'Cụm thời gian hay paraphrase ở Part 3–4: `every other week` = `biweekly` (2 tuần/lần).'
      ),
      mcq(
        't00-07-q07',
        'medium',
        'Chặng 0 · Cụm động từ công sở',
        'run out of (cạn kiệt / hết)',
        'Nghe nhanh Part 2: *"We’re about to run out of printer ink."* Ý chính người nói là gì?',
        [
          'Máy in đang chạy ra ngoài hành lang',
          'Mực máy in sắp hết đến nơi rồi',
          'Cần mua máy in màu tốc độ cao hơn',
          'Mực in mới vừa được giao tới kho',
        ],
        1,
        [
          'Sai: hiểu nghĩa đen từng chữ `run + out`.',
          'Chính xác! `be about to run out of X` = sắp sửa hết sạch X.',
          'Sai.',
          'Sai.',
        ],
        'Đừng dịch từng từ với phrasal verb: `run out of` = cạn kiệt/hết sạch (`paper, ink, time, supplies`).'
      ),
      mcq(
        't00-07-q08',
        'medium',
        'Part 1 · Cụm giới từ vị trí',
        'across from / next to / above',
        'Nghe Part 1: *"A whiteboard is mounted on the wall above the cabinet."* Ảnh đúng mô tả điều gì?',
        [
          'Bảng trắng được gắn trên tường trên cái tủ',
          'Bảng trắng đang đặt dưới gầm tủ đựng hồ sơ',
          'Nhân viên văn phòng đang lau sạch tủ kính lớn',
          'Cái tủ gỗ chắn hoàn toàn trước cửa ra vào phòng',
        ],
        0,
        [
          'Chính xác! `mounted on the wall above...` = được gắn trên tường phía trên.',
          'Sai: `above` là ở phía trên.',
          'Sai.',
          'Sai.',
        ],
        'Từ vựng vị trí Part 1: `mounted on` (gắn lên), `stacked in` (xếp chồng trong), `leaning against` (tựa vào).'
      ),
      mcq(
        't00-07-q09',
        'hard',
        'Part 2 · Câu trả lời gián tiếp',
        'Indirect Answer với "Ask + người khác"',
        'Câu hỏi: "Do you know when the shuttle bus to Terminal 2 leaves?" — Đáp án đúng kiểu TOEIC thực tế:',
        [
          'Yes, it is a brand-new shuttle bus.',
          'I traveled downtown by train last month.',
          'No, I already checked into the nearby hotel.',
          'Check the schedule posted at front desk.',
        ],
        3,
        [
          'Sai: hỏi giờ xe chạy (`when ... leaves`), không phải khen xe mới.',
          'Sai: lạc thì quá khứ.',
          'Sai: không trả lời giờ xe chạy.',
          'Chính xác! Trong TOEIC hiện đại, đáp án gián tiếp chỉ nơi tìm thông tin (`schedule at front desk`) rất hay đúng.',
        ],
        '4 kiểu trả lời gián tiếp chuẩn 750+ Part 2: 1) Chỉ sang bảng/người khác, 2) Chưa xác nhận (`Not yet`), 3) Hỏi ngược lại, 4) Nêu lý do.'
      ),
      mcq(
        't00-07-q10',
        'medium',
        'Chặng 0 · Từ vựng đồng nghĩa Listening',
        'free of charge = complimentary',
        'Băng nói: *"Refreshments will be provided complimentary for all attendees."* Trên câu hỏi trắc nghiệm sẽ paraphrase thành:',
        [
          'Drinks and snacks are offered free.',
          'Snacks are available here at a discounted rate.',
          'All attending guests must bring their own lunch.',
          'Only keynote speakers receive free meal coupons.',
        ],
        0,
        [
          'Chính xác! `complimentary` = `free of charge` / `at no cost`, `refreshments` = `drinks and snacks`.',
          'Sai: `discounted` là giảm giá, không phải miễn phí.',
          'Sai.',
          'Sai.',
        ],
        'Cặp paraphrase Listening -> Reading: `complimentary` <-> `free of charge` / `at no extra cost`.'
      ),
    ],
  },
];

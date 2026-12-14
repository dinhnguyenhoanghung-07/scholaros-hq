import { CurriculumLesson } from './curriculumData';

export interface ToeicVocabFoundationItem {
  id: string;
  word: string;
  ipa: string;
  meaningVi: string;
  example: string;
  topic: string;
}

export interface ToeicListeningDrillItem {
  id: string;
  part: 1 | 2 | 3 | 4;
  title: string;
  accentHint: string;
  audioText: string;
  audioUrl?: string;
  clozeKeywords: string[];
  translationVi: string;
  paraphraseTrap: string;
  question: string;
  options: string[];
  correctIndex: number;
  skillId: string;
  trapType: string;
}

export interface ToeicMiniTestQuestion {
  id: string;
  part: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  audioGroupId?: string;
  audioText?: string;
  audioOptionsEn?: [string, string, string, string];
  passage?: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  skillId: string;
  trapType: string;
}

export const TOEIC_V3_FOUNDATION_VOCAB: ToeicVocabFoundationItem[] = [
  { id: 'tv0-01', word: 'schedule', ipa: '/ˈskedʒ.uːl/', meaningVi: 'lịch trình / sắp lịch', example: 'Please check the meeting schedule.', topic: 'Lịch hẹn' },
  { id: 'tv0-02', word: 'confirm', ipa: '/kənˈfɜːrm/', meaningVi: 'xác nhận', example: 'Could you confirm the date?', topic: 'Văn phòng' },
  { id: 'tv0-03', word: 'department', ipa: '/dɪˈpɑːrt.mənt/', meaningVi: 'phòng ban', example: 'She works in the sales department.', topic: 'Công ty' },
  { id: 'tv0-04', word: 'deadline', ipa: '/ˈded.laɪn/', meaningVi: 'hạn chót', example: 'Submit the report before the deadline.', topic: 'Công việc' },
  { id: 'tv0-05', word: 'available', ipa: '/əˈveɪ.lə.bəl/', meaningVi: 'có sẵn / rảnh', example: 'Is the conference room available?', topic: 'Lịch hẹn' },
  { id: 'tv0-06', word: 'receipt', ipa: '/rɪˈsiːt/', meaningVi: 'biên lai (chú ý âm /p/ câm!)', example: 'Keep your receipt for a refund.', topic: 'Mua sắm' },
  { id: 'tv0-07', word: 'invoice', ipa: '/ˈɪn.vɔɪs/', meaningVi: 'hóa đơn thanh toán', example: 'We sent the invoice by email.', topic: 'Tài chính' },
  { id: 'tv0-08', word: 'colleague', ipa: '/ˈkɑː.liːɡ/', meaningVi: 'đồng nghiệp', example: 'My colleague will attend the workshop.', topic: 'Công ty' },
  { id: 'tv0-09', word: 'attend', ipa: '/əˈtend/', meaningVi: 'tham dự', example: 'All staff must attend the training.', topic: 'Hội họp' },
  { id: 'tv0-10', word: 'postpone', ipa: '/poʊstˈpoʊn/', meaningVi: 'hoãn lại (= put off)', example: 'They decided to postpone the launch.', topic: 'Lịch hẹn' },
  { id: 'tv0-11', word: 'register', ipa: '/ˈredʒ.ɪ.stər/', meaningVi: 'đăng ký', example: 'Register online by Friday.', topic: 'Sự kiện' },
  { id: 'tv0-12', word: 'delivery', ipa: '/dɪˈlɪv.ər.i/', meaningVi: 'việc giao hàng', example: 'The delivery arrived this morning.', topic: 'Kho vận' },
  { id: 'tv0-13', word: 'equipment', ipa: '/ɪˈkwɪp.mənt/', meaningVi: 'trang thiết bị (không đếm được!)', example: 'New office equipment was installed.', topic: 'Văn phòng' },
  { id: 'tv0-14', word: 'responsible', ipa: '/rɪˈspɑːn.sə.bəl/', meaningVi: 'chịu trách nhiệm (+ for)', example: 'He is responsible for training.', topic: 'Nhân sự' },
  { id: 'tv0-15', word: 'announce', ipa: '/əˈnaʊns/', meaningVi: 'thông báo', example: 'The CEO announced a new policy.', topic: 'Thông báo' },
  { id: 'tv0-16', word: 'repair', ipa: '/rɪˈper/', meaningVi: 'sửa chữa (= fix)', example: 'A technician will repair the printer.', topic: 'Bảo trì' },
];

export const TOEIC_LISTENING_DRILLS: ToeicListeningDrillItem[] = [
  {
    id: 'tdrill-p1-01',
    clozeKeywords: ['typing', 'documents'],
    part: 1,
    title: 'Part 1 · Mô tả hành động văn phòng',
    accentHint: 'Giọng Mỹ (EN-US)',
    audioText: 'A woman is typing on a laptop while looking at some documents.',
    translationVi: 'Một người phụ nữ đang gõ trên máy tính xách tay trong lúc nhìn vài tài liệu.',
    paraphraseTrap: 'Bẫy Part 1: dùng thì hiện tại tiếp diễn `is typing` cho hành động đang diễn ra, tránh chọn câu tả `was repaired` nếu không thấy người.',
    question: 'Hành động chính trong câu vừa nghe là gì?',
    options: [
      'Người phụ nữ đang sửa máy in',
      'Người phụ nữ đang gõ laptop và xem tài liệu',
      'Người phụ nữ đang xếp ghế trong phòng họp',
      'Người phụ nữ đang gọi điện thoại ngoài sảnh',
    ],
    correctIndex: 1,
    skillId: 'toeic.part1.action',
    trapType: 'verb-tense-action',
  },
  {
    id: 'tdrill-p2-01',
    clozeKeywords: ['printer', 'confirmed'],
    part: 2,
    title: 'Part 2 · Câu hỏi When & Bẫy Yes/No',
    accentHint: 'Giọng Anh-Mỹ',
    audioText: 'When will the new printer arrive? The supplier has not confirmed yet.',
    translationVi: 'Khi nào máy in mới tới? Nhà cung cấp vẫn chưa xác nhận.',
    paraphraseTrap: 'Câu hỏi Wh- (When) KHÔNG BAO GIỜ trả lời bằng Yes/No; câu trả lời thực tế thường là "chưa biết / chưa xác nhận".',
    question: 'Đáp án nào phù hợp nhất với câu hỏi "When will the new printer arrive?"',
    options: [
      'Yes, it is brand new.',
      'In the conference room.',
      'The supplier has not confirmed yet.',
      'At the front desk.',
    ],
    correctIndex: 2,
    skillId: 'toeic.part2.wh-question',
    trapType: 'indirect-answer',
  },
  {
    id: 'tdrill-p2-02',
    clozeKeywords: ['contract', 'desk'],
    part: 2,
    title: 'Part 2 · Lỗi nối âm & Đồng âm bẫy',
    accentHint: 'Giọng Anh',
    audioText: 'Where did you leave the signed contract? I put it on your desk this morning.',
    translationVi: 'Bạn để bản hợp đồng đã ký ở đâu? Tôi đặt nó trên bàn của bạn sáng nay.',
    paraphraseTrap: 'Để ý nối âm "put it on" (/pʊt ɪt ɒn/) và phân biệt từ gần âm `contract` vs `contact`.',
    question: 'Bản hợp đồng hiện đang ở đâu?',
    options: [
      'Trong phòng họp tầng 2',
      'Trên bàn làm việc của người hỏi',
      'Đã gửi qua đường bưu điện',
      'Chưa được ký',
    ],
    correctIndex: 1,
    skillId: 'toeic.part2.where',
    trapType: 'linking-sounds',
  },
  {
    id: 'tdrill-p3-01',
    clozeKeywords: ['Wednesday', 'afternoon'],
    part: 3,
    title: 'Part 3 · Hội thoại đổi lịch & Paraphrase',
    accentHint: 'Hội thoại ngắn',
    audioText:
      'Hi David, our budget review was moved from Tuesday morning to Wednesday afternoon because the director is traveling.',
    translationVi: 'Chào David, buổi họp ngân sách đã được dời từ sáng thứ Ba sang chiều thứ Tư vì giám đốc đang đi công tác.',
    paraphraseTrap: '`was moved to Wednesday afternoon` thường được paraphrase thành `rescheduled / postponed`. Nghe kỹ bẫy đổi ý (từ Tuesday -> Wednesday).',
    question: 'Cuộc họp ngân sách thực tế diễn ra khi nào?',
    options: ['Sáng thứ Hai', 'Sáng thứ Ba', 'Chiều thứ Tư', 'Sáng thứ Sáu'],
    correctIndex: 2,
    skillId: 'toeic.part3.schedule-change',
    trapType: 'time-change-paraphrase',
  },
  {
    id: 'tdrill-p4-01',
    clozeKeywords: ['nine', 'eleven', 'stairs'],
    part: 4,
    title: 'Part 4 · Thông báo bảo trì hệ thống',
    accentHint: 'Giọng Úc/Mỹ',
    audioText:
      'Attention all staff. The building elevator will be under maintenance this Saturday from nine to eleven A.M. Please use the stairs near the main lobby.',
    translationVi: 'Xin chú ý toàn thể nhân viên. Thang máy tòa nhà sẽ bảo trì thứ Bảy này từ 9 đến 11 giờ sáng. Vui lòng đi cầu thang bộ gần sảnh chính.',
    paraphraseTrap: 'Nghe cụm `under maintenance` = bị đóng tạm thời; chú ý chỉ dẫn thay thế (`use the stairs`).',
    question: 'Nhân viên được yêu cầu làm gì sáng thứ Bảy từ 9h–11h?',
    options: [
      'Làm việc ở nhà',
      'Dùng cầu thang bộ gần sảnh chính',
      'Đỗ xe ở cổng sau',
      'Liên hệ bộ phận bảo vệ',
    ],
    correctIndex: 1,
    skillId: 'toeic.part4.announcement',
    trapType: 'instruction-detail',
  },
];

export const TOEIC_MINI_TEST_01: TOEIC_MINI_TEST_TYPE = {
  id: 'toeic-mini-test-01',
  title: 'Mini-Test Thực chiến 7 Part (25 phút · 14 câu đại diện)',
  durationSeconds: 25 * 60,
  questions: [
    {
      id: 'tm1-p1-1',
      part: 1,
      audioText: 'Several passengers are waiting in line at the ticket counter.',
      audioOptionsEn: [
        'Station workers are mopping the main lobby floor.',
        'A passenger train is pulling away from the main platform.',
        'Carry-on bags are being loaded onto a small van.',
        'Several passengers are waiting in line at the ticket counter.',
      ],
      prompt: '[Part 1 · Nghe mô tả] Câu mô tả vừa phát nói về điều gì?',
      options: [
        'Nhân viên ga tàu đang lau dọn khu vực sàn sảnh',
        'Đoàn tàu khách vừa bắt đầu rời khỏi sân ga chính',
        'Hành lý xách tay đang được chất lên xe tải nhỏ',
        'Hành khách đang đứng xếp hàng ở tại quầy vé',
      ],
      correctIndex: 3,
      explanation: '`waiting in line at the ticket counter` = xếp hàng chờ ở quầy vé.',
      skillId: 'toeic.part1.action',
      trapType: 'vocabulary-context',
    },
    {
      id: 'tm1-p1-2',
      part: 1,
      audioText: 'Some chairs have been arranged around a round table.',
      audioOptionsEn: [
        'People are carrying all the chairs out of the meeting room.',
        'One wooden leg on the long conference table is broken.',
        'Some chairs have been arranged around a round table.',
        'All of the new chairs are being loaded onto a truck.',
      ],
      prompt: '[Part 1 · Bị động vật] Nghĩa đúng của câu mô tả là gì?',
      options: [
        'Mọi người đang khiêng hết ghế ra khỏi phòng họp',
        'Chiếc bàn họp dài đang bị gãy hỏng một chân gỗ',
        'Một số chiếc ghế đã xếp gọn quanh bàn tròn',
        'Toàn bộ ghế mới đang được chuyển lên xe tải',
      ],
      correctIndex: 2,
      explanation: 'Cấu trúc `have been arranged` mô tả trạng thái đồ vật đã được sắp đặt sẵn (Part 1 không có người).',
      skillId: 'toeic.part1.passive-state',
      trapType: 'being-vs-been',
    },
    {
      id: 'tm1-p2-1',
      part: 2,
      audioText: 'Who is leading the marketing campaign this quarter?',
      prompt: '[Part 2 · 3 đáp án] Nghe "Who is leading the marketing campaign this quarter?":',
      options: [
        'In Conference Room B next door.',
        'Ms. Tanaka took over yesterday.',
        'Yes, the budget was approved.',
      ],
      correctIndex: 1,
      explanation: 'Câu hỏi bắt đầu bằng `Who` hỏi người phụ trách (`Ms. Tanaka`).',
      skillId: 'toeic.part2.who',
      trapType: 'question-word-match',
    },
    {
      id: 'tm1-p2-2',
      part: 2,
      audioText: 'Would you like me to print the handouts for the workshop?',
      prompt: '[Part 2 · 3 đáp án] Nghe "Would you like me to print the handouts for the workshop?":',
      options: [
        'At the main reception desk.',
        'Yes, thirty workshops per year.',
        'Actually, I emailed them already.',
      ],
      correctIndex: 2,
      explanation: '`Actually, I emailed them already` là cách từ chối lịch sự (gián tiếp).',
      skillId: 'toeic.part2.indirect',
      trapType: 'indirect-refusal',
    },
    {
      id: 'tm1-p3-1',
      part: 3,
      audioText: 'We need twenty more chairs for tomorrow’s seminar, so I will call the rental company right after lunch.',
      prompt: '[Part 3 · Hội thoại] Người nói dự định làm gì ngay sau bữa trưa?',
      options: [
        'Thông báo hủy bỏ buổi hội thảo dự kiến ngày mai',
        'Gọi điện đặt thuê thêm hai mươi chiếc ghế',
        'In ấn thêm tập tài liệu phát tay cho các đại biểu',
        'Đặt thêm suất ăn trưa phục vụ cho vị diễn giả chính',
      ],
      correctIndex: 1,
      explanation: 'Nghe rõ mốc thời gian `right after lunch` + hành động `call the rental company`.',
      skillId: 'toeic.part3.future-action',
      trapType: 'next-action',
    },
    {
      id: 'tm1-p3-2',
      part: 3,
      audioText: 'Our warehouse ran out of packing boxes, so shipments to Busan will be delayed by one day.',
      prompt: '[Part 3 · Nguyên nhân] Vì sao đơn hàng đi Busan bị trễ 1 ngày?',
      options: [
        'Kho hết thùng đóng hàng',
        'Do điều kiện thời tiết biển chuyển biến quá xấu',
        'Chiếc xe tải chở hàng bị hỏng động cơ dọc đường',
        'Thiếu hụt nhân viên giao nhận tại bến cảng chính',
      ],
      correctIndex: 0,
      explanation: '`ran out of packing boxes` = hết thùng đóng hàng.',
      skillId: 'toeic.part3.reason',
      trapType: 'phrasal-verb-ran-out',
    },
    {
      id: 'tm1-p4-1',
      part: 4,
      audioText: 'Welcome to the Greenfield Museum. Photography without flash is allowed in all galleries except the Ancient Gold room.',
      prompt: '[Part 4 · Quy định] Khách tham quan được phép chụp ảnh thế nào?',
      options: [
        'Khách được tự do bật đèn flash ở mọi phòng',
        'Cấm tuyệt đối chụp ảnh trong toàn bộ khu bảo tàng',
        'Chỉ được phép chụp lưu niệm tại phòng Ancient Gold',
        'Không bật flash, trừ phòng Ancient Gold',
      ],
      correctIndex: 3,
      explanation: 'Bẫy ngoại lệ `except`: không dùng flash và loại trừ phòng Ancient Gold.',
      skillId: 'toeic.part4.exception',
      trapType: 'except-trap',
    },
    {
      id: 'tm1-p4-2',
      part: 4,
      audioText: 'Please submit your expense receipts before five P.M. this Friday to receive reimbursement next week.',
      prompt: '[Part 4 · Hạn chót] Hạn nộp biên lai chi phí là khi nào?',
      options: [
        'Thứ Hai tuần tới theo lịch phát lương chung',
        'Cuối tháng này khi khóa sổ bộ phận kế toán',
        'Trước 17h thứ Sáu tuần này',
        'Ngay trong buổi sáng thứ Năm để kiểm tra trước',
      ],
      correctIndex: 2,
      explanation: '`before five P.M. this Friday` = trước 17h thứ Sáu tuần này.',
      skillId: 'toeic.part4.deadline',
      trapType: 'time-detail',
    },
    {
      id: 'tm1-p5-1',
      part: 5,
      prompt: 'The new software runs more _____ than the previous version.',
      options: ['efficient', 'efficiency', 'efficiently', 'efficientest'],
      correctIndex: 2,
      explanation: 'Động từ thường `runs` cần trạng từ `efficiently` bổ nghĩa (tính từ đứng sau `to be` mới dùng `efficient`).',
      skillId: 'toeic.part5.word-family',
      trapType: 'adj-vs-adv',
    },
    {
      id: 'tm1-p5-2',
      part: 5,
      prompt: 'All interns are responsible _____ organizing weekly team notes.',
      options: ['to', 'for', 'with', 'of'],
      correctIndex: 1,
      explanation: 'Cụm cố định `be responsible for + V-ing/N` (chịu trách nhiệm về).',
      skillId: 'toeic.part5.preposition',
      trapType: 'collocation-preposition',
    },
    {
      id: 'tm1-p6-1',
      part: 6,
      passage: 'Dear Ms. Park, Your order #408 has been shipped today. _____ you need to change the delivery address, please contact support immediately.',
      prompt: '[Part 6 · Liên từ điều kiện] Điền từ phù hợp vào chỗ trống:',
      options: ['Should', 'Because', 'Unless', 'Despite'],
      correctIndex: 0,
      explanation: 'Đảo ngữ câu điều kiện loại 1: `Should you need...` = `If you need...`.',
      skillId: 'toeic.part6.inversion',
      trapType: 'conditional-inversion',
    },
    {
      id: 'tm1-p6-2',
      part: 6,
      passage: 'We appreciate your patience during the office renovation. _____ will be fully reopened on Monday morning.',
      prompt: '[Part 6 · Đại từ liên kết câu] Điền cụm từ hợp nghĩa nhất:',
      options: ['The lobby', 'They', 'Although', 'Promptly'],
      correctIndex: 0,
      explanation: 'Chỗ trống cần làm chủ ngữ số ít cho `will be fully reopened` (`The lobby`).',
      skillId: 'toeic.part6.subject-choice',
      trapType: 'clause-subject',
    },
    {
      id: 'tm1-p7-1',
      part: 7,
      passage:
        'MEMO — To: All Staff. Because the parking garage on 4th Street is being repaved on May 12, employees may park free of charge at the Central Plaza lot across the street by showing their company ID.',
      prompt: '[Part 7 · Đoạn đơn] Nhân viên cần mang gì để đỗ xe miễn phí tại Central Plaza ngày 12/5?',
      options: ['Vé gửi xe tháng cũ từ kỳ trước', 'Biên lai mua hàng hóa tại quầy siêu thị', 'Bản hộ chiếu gốc để đối chiếu thông tin', 'Thẻ nhân viên công ty (ID)'],
      correctIndex: 3,
      explanation: '`by showing their company ID` nêu rõ điều kiện đỗ xe miễn phí.',
      skillId: 'toeic.part7.detail',
      trapType: 'detail-scan',
    },
    {
      id: 'tm1-p7-2',
      part: 7,
      passage:
        'Notice: Customers who sign up for annual billing save 15% compared to monthly payments. Existing subscribers may switch plans anytime in Account Settings without extra fees.',
      prompt: '[Part 7 · Câu NOT/TRUE] Điều nào sau đây ĐÚNG theo thông báo?',
      options: [
        'Khách hàng cũ bị tính phí dịch vụ khi đổi gói mới',
        'Chỉ thành viên mới đăng ký được quyền đổi sang gói năm',
        'Trả theo năm tiết kiệm 15% so với từng tháng',
        'Gói thanh toán hàng tháng rẻ hơn gói cả năm đúng 15%',
      ],
      correctIndex: 2,
      explanation: '`save 15% compared to monthly payments` khớp trực tiếp nội dung gói trả theo năm tiết kiệm 15%.',
      skillId: 'toeic.part7.paraphrase',
      trapType: 'percent-comparison',
    },
  ],
};

interface TOEIC_MINI_TEST_TYPE {
  id: string;
  title: string;
  durationSeconds: number;
  questions: ToeicMiniTestQuestion[];
}

export const TOEIC_V3_FOUNDATION_LESSONS: CurriculumLesson[] = [
  {
    id: 'toeic-00-01-ipa-svo-greetings',
    trackId: 'toeic',
    order: 0.1,
    chapterId: 'toeic-ch0',
    chapterTitle: 'Chặng 0 — Mất gốc tuyệt đối (Mục tiêu 0 → 250)',
    chapterLabel: 'Chặng 0 · Khởi động 0 → 250',
    chapterAccent: 'teal',
    difficulty: 'Cơ bản',
    title: 'Bài 0.1: Phát âm nền (/iː/-/ɪ/, -ed) + Khung câu S-V-O & 40 từ sinh tồn (Nhóm 1)',
    summary:
      'Học song song ngay từ ngày đầu: 2 cặp âm hay nghe nhầm nhất, mẫu câu Chủ-Vị-Tân và cụm từ vựng công sở cốt lõi thay vì học vẹt bảng IPA khô khan.',
    estimatedMinutes: 18,
    theoryMarkdown: `### 1. Học song song ngay Ngày 1 (Không đợi học thuộc hết IPA!)
- **Cặp âm dễ bẫy:** Phân biệt \`/iː/\` kéo dài (*leave* = rời đi, *seat* = chỗ ngồi) vs \`/ɪ/\` ngắn gọn (*live* = sống, *sit* = ngồi). Trong Part 1–2, chỉ nghe nhầm 1 âm này là chọn sai bức tranh!
- **Khung xương S – V – O sống còn:** Mọi câu tiếng Anh cơ bản đều bám khung **[Chủ ngữ S] + [Động từ V] + [Tân ngữ O]**:
  - *The manager (S) confirmed (V) the schedule (O).*
- **Mẹo nhận diện câu hỏi nhanh:** *Who* (Ai) · *When* (Khi nào) · *Where* (Ở đâu).`,
    exercises: [
      {
        id: 'toeic-00-01-q1',
        difficulty: 'easy',
        title: 'Bẫy âm ngắn/dài & Nghĩa S-V-O',
        prompt: 'Chọn đáp án đúng hoàn thành câu: "Please _____ the meeting schedule before Friday."',
        hint: 'Sau `Please` cần động từ nguyên mẫu mang nghĩa "xác nhận".',
        solutionMarkdown: '`confirm` (v) = xác nhận. Danh từ `confirmation` hoặc quá khứ `confirmed` sai ngữ pháp sau `Please`.',
        mcqExercise: {
          partLabel: 'Chặng 0 · Từ vựng & Ngữ pháp S-V-O',
          options: ['confirmation', 'confirm', 'confirmed', 'confirming'],
          correctIndex: 1,
          optionExplanations: [
            'Sai: là danh từ, không đứng ngay sau câu mệnh lệnh `Please`.',
            'Chính xác! Câu mệnh lệnh lịch sự: `Please + V(nguyên mẫu)`.',
            'Sai: chia quá khứ không đi sau `Please`.',
            'Sai: V-ing không đứng làm động từ chính ở đây.',
          ],
          takeaway: 'Cấu trúc `Please + V0 + O` xuất hiện dày đặc trong Email & Thông báo TOEIC.',
        },
      },
      {
        id: 'toeic-00-01-q2',
        difficulty: 'easy',
        title: 'Phát âm từ bẫy công sở',
        prompt: 'Trong từ `receipt` (/rɪˈsiːt/ - biên lai), chữ cái nào BỊ CÂM không đọc thành tiếng?',
        hint: 'Chữ đứng ngay trước `t`.',
        solutionMarkdown: 'Chữ `p` trong `receipt` bị câm! Đọc là `/rɪˈsiːt/`, không đọc "re-xíp-pờ".',
        mcqExercise: {
          partLabel: 'Chặng 0 · IPA thực dụng',
          options: ['r', 'c', 'p', 't'],
          correctIndex: 2,
          optionExplanations: [
            'Sai: âm /r/ vẫn phát âm.',
            'Sai: chữ c đọc thành /s/.',
            'Chính xác! Chữ `p` câm hoàn toàn giống trong từ `psychology`.',
            'Sai: âm /t/ vẫn bật nhẹ cuối từ.',
          ],
          takeaway: 'Nhớ âm câm của `receipt` giúp bạn nghe ra ngay từ khóa trong Part 2–3–4.',
        },
      },
    ],
  },
  {
    id: 'toeic-00-02-present-past-nouns',
    trackId: 'toeic',
    order: 0.2,
    chapterId: 'toeic-ch0',
    chapterTitle: 'Chặng 0 — Mất gốc tuyệt đối (Mục tiêu 0 → 250)',
    chapterLabel: 'Chặng 0 · Nền tảng câu 0 → 250',
    chapterAccent: 'teal',
    difficulty: 'Cơ bản',
    title: 'Bài 0.2: Động từ To be, Thì Hiện tại/Quá khứ đơn & Đuôi -ed/-s (Nhóm 2)',
    summary:
      'Làm chủ 3 dạng câu khẳng định–phủ định–hỏi với To be & động từ thường, cách nghe phát âm đuôi -ed (/t/, /d/, /ɪd/) phân biệt việc đã làm xong hay đang làm.',
    estimatedMinutes: 18,
    theoryMarkdown: `### 1. Phân biệt câu có To be vs Động từ thường
- Không bao giờ viết \`She is work\`! Hoặc dùng **To be + Tính từ/N** (*She is available*), hoặc **S + Động từ** (*She works*).
- Quá khứ đơn (\`-ed\` / bất quy tắc): dấu hiệu *yesterday, last week, ago*.

### 2. Nghe đuôi \`-ed\` để không mất điểm Part 1 & Part 2
- Âm cuối \`/t/, /d/\` + \`ed\` → đọc thêm 1 vần \`/ɪd/\` (*visited, confirmed → /d/*). Đây là chìa khóa phân biệt hành động đã xảy ra chưa!`,
    exercises: [
      {
        id: 'toeic-00-02-q1',
        difficulty: 'easy',
        title: 'Bẫy To be + V nguyên mẫu',
        prompt: 'Chọn câu ĐÚNG ngữ pháp tiếng Anh cơ bản:',
        hint: 'Không ghép `is/are` trực tiếp với động từ nguyên mẫu không `ing` hay bị động.',
        solutionMarkdown: '`The delivery arrived this morning.` dùng động từ quá khứ đơn chuẩn.',
        mcqExercise: {
          partLabel: 'Chặng 0 · Sửa lỗi mất gốc',
          options: [
            'The delivery is arrive this morning.',
            'The delivery arrived this morning.',
            'The delivery arriving this morning.',
            'The delivery are arrived yesterday.',
          ],
          correctIndex: 1,
          optionExplanations: [
            'Sai: thừa `is` trước động từ thường `arrive`.',
            'Chính xác! Chủ ngữ + V-ed + trạng ngữ thời gian.',
            'Sai: thiếu `is` trước `V-ing`.',
            'Sai: `delivery` số ít và `arrive` là nội động từ không chia bị động.',
          ],
          takeaway: 'Kiểm tra ngay động từ chính xem có vô tình ghép `to be + V0` hay không.',
        },
      },
    ],
  },
  {
    id: 'toeic-00-03-numbers-time-listening',
    trackId: 'toeic',
    order: 0.3,
    chapterId: 'toeic-ch0',
    chapterTitle: 'Chặng 0 — Mất gốc tuyệt đối (Mục tiêu 0 → 250)',
    chapterLabel: 'Chặng 0 · Phản xạ Nghe 0 → 250',
    chapterAccent: 'teal',
    difficulty: 'Cơ bản',
    title: 'Bài 0.3: Bẫy Số đếm (-teen vs -ty), Ngày giờ & Từ nối âm trong Nghe sơ cấp',
    summary:
      'Chấm dứt nghe nhầm 15 vs 50, giờ giấc A.M./P.M. và ngày tháng trong hội thoại; sẵn sàng mở tab Listening Studio luyện Dictation ngay sau bài.',
    estimatedMinutes: 16,
    theoryMarkdown: `### 1. Phân biệt \`-teen\` (13–19) vs \`-ty\` (30–90)
- **\`-teen\`** nhấn mạnh ở **vần cuối** và kéo dài: *fif-**TEEN*** (15).
- **\`-ty\`** nhấn ở **vần đầu**, âm cuối nhẹ: ***FIF**-ty* (50).

### 2. Thực hành ngay bằng Listening Studio
Sau khi đọc xong 3 quy tắc ngắn này, anh mở tab **Listening Studio** ngay trong giáo trình TOEIC để nghe mù + chép chính tả Dictation 5 câu khởi động và lưu các từ vựng Chặng 0 sang **SM-2** nhé!`,
    exercises: [
      {
        id: 'toeic-00-03-q1',
        difficulty: 'easy',
        title: 'Danh từ không đếm được hay bẫy trong TOEIC',
        prompt: 'Chọn đáp án đúng: "The company purchased new _____ for the lab."',
        hint: '`equipment` (trang thiết bị) là danh từ không đếm được trong tiếng Anh!',
        solutionMarkdown: '`equipment` không bao giờ thêm `-s` (`equipments` luôn sai!).',
        mcqExercise: {
          partLabel: 'Chặng 0 · Từ vựng sống còn',
          options: ['equipments', 'an equipment', 'equipment', 'many equipment'],
          correctIndex: 2,
          optionExplanations: [
            'Sai: `equipment` không đếm được nên không có số nhiều `-s`.',
            'Sai: không dùng mạo từ `a/an` trước danh từ không đếm được.',
            'Chính xác! Tương tự với `information`, `furniture`, `luggage`.',
            'Sai: `many` chỉ đi với danh từ đếm được số nhiều.',
          ],
          takeaway: '4 danh từ không đếm được kinh điển hay gặp trong TOEIC: `equipment, information, furniture, luggage`.',
        },
      },
    ],
  },
];

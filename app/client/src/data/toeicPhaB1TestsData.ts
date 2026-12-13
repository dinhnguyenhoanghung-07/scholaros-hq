import {
  TOEIC_MINI_TEST_01,
  ToeicMiniTestQuestion,
} from './toeicV3FoundationData';

export interface ToeicReadingPracticeItem {
  id: string;
  part: 5 | 6 | 7;
  groupId?: string;
  passageTitle?: string;
  passage?: string;
  prompt: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
  skillId: string;
  trapType: string;
}

export interface ToeicCatalogTest {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  durationSeconds: number;
  questions: ToeicMiniTestQuestion[];
}

function rItem(
  id: string,
  part: 5 | 6 | 7,
  prompt: string,
  options: [string, string, string, string],
  correctIndex: number,
  explanation: string,
  skillId: string,
  trapType: string,
  extra?: { groupId?: string; passageTitle?: string; passage?: string }
): ToeicReadingPracticeItem {
  return {
    id,
    part,
    prompt,
    options,
    correctIndex,
    explanation,
    skillId,
    trapType,
    ...extra,
  };
}

// ======================= PART 5: 35 QUESTIONS =======================
const PART5_QUESTIONS: ToeicReadingPracticeItem[] = [
  rItem('tr5-01', 5, 'All new hires must attend a mandatory safety _____ before Friday.', ['orient', 'orientation', 'oriented', 'orienting'], 1, 'Sau `a mandatory safety` cần danh từ `orientation`.', 'toeic.part5.noun-suffix', 'pos-suffix'),
  rItem('tr5-02', 5, 'Please review the attached contract _____ before signing at the bottom.', ['care', 'careful', 'carefully', 'carefulness'], 2, 'Bổ nghĩa động từ `review` dùng trạng từ `carefully`.', 'toeic.part5.adverb', 'adv-after-object'),
  rItem('tr5-03', 5, 'Ms. Lin was _____ promoted to lead our Southeast Asia logistics desk.', ['recent', 'recently', 'recency', 'recentness'], 1, 'Kẹp giữa `was` và `promoted` cần trạng từ `recently`.', 'toeic.part5.adverb', 'be-adv-ved'),
  rItem('tr5-04', 5, 'Any expenses exceeding $200 require written _____ from your supervisor.', ['approve', 'approved', 'approval', 'approving'], 2, 'Sau tính từ `written` cần danh từ `approval`.', 'toeic.part5.noun-al', 'noun-al-trap'),
  rItem('tr5-05', 5, 'Because the main projector is broken, the workshop _____ to Room 302.', ['relocated', 'was relocated', 'relocating', 'has relocate'], 1, 'Chủ ngữ vật `the workshop` chịu tác động -> bị động `was relocated`.', 'toeic.part5.passive', 'active-vs-passive'),
  rItem('tr5-06', 5, 'Customers may request a full refund _____ 14 calendar days of purchase.', ['within', 'among', 'until', 'between'], 0, '`within 14 days` = trong vòng 14 ngày.', 'toeic.part5.preposition', 'within-vs-until'),
  rItem('tr5-07', 5, '_____ heavy morning fog, every regional train departed right on time.', ['Although', 'Despite', 'Even though', 'Because'], 1, '`heavy morning fog` là cụm danh từ nên chọn giới từ `Despite`.', 'toeic.part5.conj-prep', 'despite-vs-although'),
  rItem('tr5-08', 5, 'Each laboratory technician is responsible _____ calibrating tools weekly.', ['to', 'with', 'for', 'at'], 2, 'Collocation cố định: `be responsible for`.', 'toeic.part5.collocation', 'prep-collocation'),
  rItem('tr5-09', 5, 'The marketing team proposed a _____ pricing plan for student subscribers.', ['compete', 'competitively', 'competitive', 'competition'], 2, 'Trước cụm danh từ `pricing plan` dùng tính từ `competitive`.', 'toeic.part5.adjective', 'adj-before-noun'),
  rItem('tr5-10', 5, 'Neither the warehouse manager nor his assistants _____ the shipment code yet.', ['knows', 'has known', 'know', 'is knowing'], 2, '`Neither A nor B`: chia theo chủ ngữ gần nhất `assistants` (số nhiều) -> `know`.', 'toeic.part5.sv-agreement', 'neither-nor'),
  rItem('tr5-11', 5, 'Hotel guests are invited to enjoy _____ breakfast in the garden lounge.', ['compliment', 'complimentary', 'compliments', 'complimenting'], 1, '`complimentary breakfast` = bữa sáng miễn phí (tính từ).', 'toeic.part5.vocab-trap', 'complimentary-vs-compliment'),
  rItem('tr5-12', 5, 'Please contact technical support if you experience any software _____.', ['malfunction', 'malfunctional', 'malfunctioned', 'malfunctioning'], 0, 'Sau `any software` cần danh từ `malfunction`.', 'toeic.part5.noun', 'compound-noun'),
  rItem('tr5-13', 5, 'The updated tax guidelines take effect _____ July 1 across all branches.', ['at', 'on', 'in', 'by'], 1, 'Trước ngày tháng cụ thể (`July 1`) dùng giới từ `on`.', 'toeic.part5.preposition-time', 'on-date'),
  rItem('tr5-14', 5, 'Mr. Tan reviewed the blueprint _____ so that no measurement errors remained.', ['thorough', 'thoroughly', 'thoroughness', 'through'], 1, 'Bổ nghĩa động từ `reviewed` dùng trạng từ `thoroughly`.', 'toeic.part5.adverb', 'through-vs-thorough'),
  rItem('tr5-15', 5, 'We are looking for a bilingual assistant _____ has experience in trade law.', ['whom', 'whose', 'who', 'which'], 2, 'Thay cho danh từ chỉ người `assistant` làm chủ ngữ mệnh đề quan hệ -> `who`.', 'toeic.part5.relative', 'who-vs-whom'),
  rItem('tr5-16', 5, 'Online orders _____ before 3:00 PM will ship the very same afternoon.', ['placing', 'placed', 'place', 'were placing'], 1, 'Rút gọn mệnh đề bị động `(that are) placed before 3:00 PM`.', 'toeic.part5.participle', 'reduced-relative'),
  rItem('tr5-17', 5, 'The hotel’s airport shuttle runs _____ than the public express bus.', ['frequent', 'frequently', 'more frequently', 'most frequently'], 2, 'Thấy `than` + bổ nghĩa cho động từ `runs` -> so sánh hơn trạng từ `more frequently`.', 'toeic.part5.comparison', 'adv-comparative'),
  rItem('tr5-18', 5, 'Passengers must store carry-on luggage in the overhead bins _____ takeoff.', ['prior to', 'because', 'instead', 'unless'], 0, '`prior to + N` = trước khi (takeoff là danh từ).', 'toeic.part5.preposition', 'prior-to'),
  rItem('tr5-19', 5, 'A recent customer survey revealed high _____ with our overnight delivery speed.', ['satisfy', 'satisfied', 'satisfying', 'satisfaction'], 3, 'Sau tính từ `high` cần danh từ `satisfaction`.', 'toeic.part5.noun', 'pos-suffix'),
  rItem('tr5-20', 5, 'By the time the inspector arrived, maintenance staff _____ the elevator cables.', ['repair', 'have repaired', 'had repaired', 'will repair'], 2, '`By the time + QKĐ`, mệnh đề chính dùng Quá khứ hoàn thành `had repaired`.', 'toeic.part5.tense', 'past-perfect'),
  rItem('tr5-21', 5, 'Employees should back up project files _____ prevent accidental data loss.', ['in order to', 'so that', 'for', 'because of'], 0, '`in order to + V0` chỉ mục đích (`prevent`).', 'toeic.part5.purpose', 'to-vs-so-that'),
  rItem('tr5-22', 5, 'Several laboratory equipment items were delayed, yet the basic furniture _____ already arrived.', ['have', 'has', 'are', 'were'], 1, '`furniture` là danh từ không đếm được -> chia số ít `has`.', 'toeic.part5.uncountable', 'furniture-singular'),
  rItem('tr5-23', 5, 'Ms. Nguyen expects the quarterly sales revenue _____ by at least eight percent.', ['grow', 'growing', 'to grow', 'grew'], 2, 'Cấu trúc `expect + O + to V0`.', 'toeic.part5.verb-pattern', 'expect-to-v'),
  rItem('tr5-24', 5, 'Should you require further information, please dial _____ 412.', ['extend', 'extensive', 'extension', 'extended'], 2, '`extension 412` = số máy lẻ 412.', 'toeic.part5.vocab', 'collocation'),
  rItem('tr5-25', 5, 'All fragile ceramic bowls must be packed _____ in bubble wrap prior to dispatch.', ['secure', 'securely', 'security', 'securing'], 1, 'Bổ nghĩa phân từ `packed` dùng trạng từ `securely`.', 'toeic.part5.adverb', 'be-ved-adv'),
  rItem('tr5-26', 5, 'The keynote speaker will take questions _____ soon as her slide presentation concludes.', ['so', 'as', 'very', 'too'], 1, 'Liên từ thời gian `as soon as`.', 'toeic.part5.conjunction', 'fixed-conjunction'),
  rItem('tr5-27', 5, 'The downtown branch was renovated to make waiting areas more _____ for visitors.', ['comfort', 'comfortable', 'comfortably', 'comforted'], 1, '`make + O + ADJ` -> `more comfortable`.', 'toeic.part5.make-adj', 'make-o-adj'),
  rItem('tr5-28', 5, 'Attendance at tomorrow’s cybersecurity briefing is optional _____ specifically requested.', ['unless', 'without', 'except', 'besides'], 0, '`unless (it is) specifically requested` = trừ phi được yêu cầu đích danh.', 'toeic.part5.conjunction', 'unless-reduced'),
  rItem('tr5-29', 5, 'Management thanked workers for their _____ commitment during the peak shipping month.', ['dedicate', 'dedicated', 'dedicating', 'dedication'], 1, 'Trước danh từ `commitment` cần tính từ phân từ `dedicated` (tận tụy).', 'toeic.part5.participle-adj', 'dedicated'),
  rItem('tr5-30', 5, 'The number of applicants with fluent Japanese skills _____ risen sharply this year.', ['have', 'has', 'are', 'were'], 1, '`The number of + N(nhiều)` -> chia động từ số ít `has`.', 'toeic.part5.sv-agreement', 'the-number-of'),
  rItem('tr5-31', 5, 'Travel receipts must be submitted _____ thirty days after returning from a business trip.', ['until', 'within', 'since', 'throughout'], 1, 'Thời hạn tối đa trong vòng 30 ngày -> `within`.', 'toeic.part5.preposition', 'within-deadline'),
  rItem('tr5-32', 5, 'Our supplier guaranteed _____ delivery even during holiday weeks.', ['time', 'timely', 'timing', 'timed'], 1, '`timely` là TÍNH TỪ đuôi -ly mang nghĩa "kịp thời, đúng lúc".', 'toeic.part5.ly-adj', 'timely-trap'),
  rItem('tr5-33', 5, 'We hired a third-party firm to _____ our annual inventory records next month.', ['audit', 'auditor', 'auditing', 'audited'], 0, 'Sau `to` chỉ mục đích cần động từ nguyên mẫu `audit`.', 'toeic.part5.infinitive', 'pos-verb'),
  rItem('tr5-34', 5, 'Those who signed up early will receive priority seating, whereas late registrants _____ standing room.', ['will assign', 'will be assigned', 'assigning', 'have assign'], 1, 'Học viên đến muộn ĐƯỢC xếp chỗ đứng -> bị động tương lai `will be assigned`.', 'toeic.part5.passive', 'active-vs-passive'),
  rItem('tr5-35', 5, 'Even _____ estimates suggest the solar roof will lower electricity expenses significantly.', ['conserve', 'conservative', 'conservatively', 'conservation'], 1, 'Trước danh từ `estimates` dùng tính từ `conservative` ("ước tính thận trọng/khiêm tốn").', 'toeic.part5.vocab-adj', 'adj-before-noun'),
];

// ======================= PART 6: 5 PASSAGES x 4 BLANKS = 20 QUESTIONS =======================
const P6_1 = `MEMO — To: All Warehouse Staff
Subject: Quarterly Inventory Audit

Our annual warehouse inventory count is scheduled for this Saturday from 7:00 AM to 2:00 PM. During these hours, incoming freight deliveries will be (1) _____ suspended so teams can scan every pallet accurately. Please ensure all loose cartons are clearly (2) _____ before Friday at 5:00 PM. (3) _____. Team supervisors will distribute light lunches and beverages at noon in the (4) _____.`;

const P6_2 = `NOTICE — To: Oakwood Business Park Tenants

We are pleased to announce that elevator modernization in the North Tower is now (5) _____. Both passenger lifts returned to full service earlier this morning following final safety testing. (6) _____ waiting times during lunch hours should drop by nearly half compared to last month. We appreciate your patience throughout this (7) _____ upgrade. Should you notice any unusual noise or vibration, please notify building security (8) _____.`;

const P6_3 = `EMAIL — From: Apex Tech Training <events@apextech.example>
Subject: Confirmation for Data Analytics Workshop

Dear Ms. Le,
Thank you for registering for Friday’s Excel & SQL hands-on workshop. Seats are (9) _____ limited to 24 participants to guarantee personal guidance from the instructor. (10) _____. All digital files and sample datasets have been uploaded to the portal for you to (11) _____ ahead of time. Remember to bring a fully charged laptop, (12) _____ spare power outlets are scarce in Seminar Room B.`;

const P6_4 = `LETTER — Dear Valued Harbor Bank Cardholder,

Starting November 1, Harbor Bank is introducing zero foreign transaction fees on all Gold and Platinum accounts. This policy applies automatically whenever you make purchases abroad or pay (13) _____ international merchants online. Cardholders who already travel frequently will notice (14) _____ savings on quarterly statements. (15) _____. Simply keep using your existing card; no replacement request is (16) _____.`;

const P6_5 = `MEMO — From: Human Resources
Subject: Updated Flexible Work Guidelines

After reviewing feedback from our employee survey, management has decided to (17) _____ core collaboration hours from 10:00 AM to 3:00 PM every Tuesday through Thursday. Staff members may adjust their remaining weekly hours around those blocks with (18) _____ supervisor sign-off. (19) _____. Complete details regarding eligibility for first-quarter interns are posted on the company intranet under Policy (20) _____.`;

const PART6_QUESTIONS: ToeicReadingPracticeItem[] = [
  // Passage 1
  rItem('tr6-01', 6, '[Part 6 · Đoạn 1 (1)] Chọn từ loại hợp nghĩa:', ['temporary', 'temporarily', 'temporize', 'temporaryness'], 1, 'Kẹp giữa `will be` và phân từ `suspended` -> trạng từ `temporarily`.', 'toeic.part6.adverb', 'be-adv-ved', { groupId: 'p6-1', passageTitle: 'Memo Kiểm kê Kho hàng', passage: P6_1 }),
  rItem('tr6-02', 6, '[Part 6 · Đoạn 1 (2)] Chọn dạng đúng:', ['label', 'labeling', 'labeled', 'labels'], 2, 'Thùng hàng được dán nhãn rõ ràng (`are clearly labeled`).', 'toeic.part6.passive', 'passive-participle', { groupId: 'p6-1', passageTitle: 'Memo Kiểm kê Kho hàng', passage: P6_1 }),
  rItem('tr6-03', 6, '[Part 6 · Đoạn 1 (3)] Chọn câu chèn mạch lạc nhất:', ['Overtime wages will be paid at our standard weekend rate.', 'Yesterday’s conference was moved to Hanoi.', 'Please discard all safety helmets near Gate 1.', 'Our cafeteria closed permanently last winter.'], 0, 'Đoạn nói về làm việc thứ Bảy kiểm kê nên câu giải thích chế độ làm thêm giờ cuối tuần liên kết trực tiếp.', 'toeic.part6.sentence-insertion', 'context-coherence', { groupId: 'p6-1', passageTitle: 'Memo Kiểm kê Kho hàng', passage: P6_1 }),
  rItem('tr6-04', 6, '[Part 6 · Đoạn 1 (4)] Chọn danh từ hợp ngữ cảnh:', ['cafeteria', 'warranty', 'itinerary', 'defect'], 0, 'Phát cơm trưa và nước uống lúc trưa diễn ra tại `cafeteria` (căng-tin).', 'toeic.part6.vocab', 'context-noun', { groupId: 'p6-1', passageTitle: 'Memo Kiểm kê Kho hàng', passage: P6_1 }),

  // Passage 2
  rItem('tr6-05', 6, '[Part 6 · Đoạn 2 (5)] Chọn tính từ đúng:', ['complete', 'completely', 'completion', 'comply'], 0, '`is now complete` = nay đã hoàn tất.', 'toeic.part6.adj', 'be-adj', { groupId: 'p6-2', passageTitle: 'Thông báo Tòa nhà Oakwood', passage: P6_2 }),
  rItem('tr6-06', 6, '[Part 6 · Đoạn 2 (6)] Chọn từ nối logic:', ['Consequently', 'Otherwise', 'Nevertheless', 'Whereas'], 0, 'Thang máy hoạt động lại -> KẾT QUẢ LÀ (`Consequently`) thời gian chờ giảm gần nửa.', 'toeic.part6.connector', 'cause-result-link', { groupId: 'p6-2', passageTitle: 'Thông báo Tòa nhà Oakwood', passage: P6_2 }),
  rItem('tr6-07', 6, '[Part 6 · Đoạn 2 (7)] Chọn tính từ đúng:', ['two-week', 'two-weeks', 'two weekly', 'twice week'], 0, 'Tính từ ghép có gạch nối đứng trước danh từ `upgrade` không thêm `s`: `two-week upgrade`.', 'toeic.part6.hyphen-adj', 'plural-in-hyphen', { groupId: 'p6-2', passageTitle: 'Thông báo Tòa nhà Oakwood', passage: P6_2 }),
  rItem('tr6-08', 6, '[Part 6 · Đoạn 2 (8)] Chọn trạng từ hợp lý:', ['immediate', 'immediately', 'immediacy', 'imminent'], 1, 'Bổ nghĩa động từ `notify` -> `immediately`.', 'toeic.part6.adverb', 'adv-pos', { groupId: 'p6-2', passageTitle: 'Thông báo Tòa nhà Oakwood', passage: P6_2 }),

  // Passage 3
  rItem('tr6-09', 6, '[Part 6 · Đoạn 3 (9)] Chọn trạng từ nhấn mạnh:', ['strict', 'strictly', 'strictness', 'stricter'], 1, '`are strictly limited to` = bị giới hạn chặt chẽ ở mức.', 'toeic.part6.adverb', 'be-adv-ved', { groupId: 'p6-3', passageTitle: 'Email Xác nhận Workshop', passage: P6_3 }),
  rItem('tr6-10', 6, '[Part 6 · Đoạn 3 (10)] Chọn câu phù hợp nhất:', ['Waitlisted guests will be notified if any spots open up.', 'Snowstorms canceled every coastal flight.', 'The monthly bank statement arrived yesterday.', 'We stopped manufacturing plastic chairs.'], 0, 'Ngay sau câu giới hạn 24 chỗ, thông báo về danh sách chờ (`Waitlisted guests...`) rất logic.', 'toeic.part6.sentence-insertion', 'context-coherence', { groupId: 'p6-3', passageTitle: 'Email Xác nhận Workshop', passage: P6_3 }),
  rItem('tr6-11', 6, '[Part 6 · Đoạn 3 (11)] Chọn động từ nguyên mẫu:', ['download', 'downloaded', 'downloading', 'downloads'], 0, 'Cụm `for you to download ahead of time`.', 'toeic.part6.infinitive', 'to-v0', { groupId: 'p6-3', passageTitle: 'Email Xác nhận Workshop', passage: P6_3 }),
  rItem('tr6-12', 6, '[Part 6 · Đoạn 3 (12)] Chọn liên từ chỉ lý do:', ['as', 'though', 'until', 'nor'], 0, '`as` = bởi vì (ổ cắm dự phòng rất khan hiếm).', 'toeic.part6.conjunction', 'cause-link', { groupId: 'p6-3', passageTitle: 'Email Xác nhận Workshop', passage: P6_3 }),

  // Passage 4
  rItem('tr6-13', 6, '[Part 6 · Đoạn 4 (13)] Chọn giới từ:', ['at', 'to', 'of', 'from'], 1, '`pay to international merchants` / trả tiền cho đơn vị bán hàng.', 'toeic.part6.prep', 'collocation', { groupId: 'p6-4', passageTitle: 'Thư Thông báo Harbor Bank', passage: P6_4 }),
  rItem('tr6-14', 6, '[Part 6 · Đoạn 4 (14)] Chọn tính từ hợp nghĩa:', ['substantial', 'tentative', 'fragile', 'overdue'], 0, '`substantial savings` = khoản tiết kiệm đáng kể.', 'toeic.part6.vocab', 'collocation', { groupId: 'p6-4', passageTitle: 'Thư Thông báo Harbor Bank', passage: P6_4 }),
  rItem('tr6-15', 6, '[Part 6 · Đoạn 4 (15)] Chọn câu chuyển ý đúng:', ['Reward points earned on airfare remain unchanged under this update.', 'Our warehouse expanded to six provinces.', 'Please turn off ceiling lights after meetings.', 'Safety helmets are required on Floor 2.'], 0, 'Bổ sung thông tin quyền lợi điểm thưởng thẻ trên cùng chủ đề ngân hàng.', 'toeic.part6.sentence-insertion', 'topic-match', { groupId: 'p6-4', passageTitle: 'Thư Thông báo Harbor Bank', passage: P6_4 }),
  rItem('tr6-16', 6, '[Part 6 · Đoạn 4 (16)] Chọn tính từ đúng:', ['necessity', 'necessary', 'necessarily', 'necessitate'], 1, 'Sau `is` cần tính từ `necessary` ("không cần thiết yêu cầu đổi thẻ").', 'toeic.part6.adj', 'be-adj', { groupId: 'p6-4', passageTitle: 'Thư Thông báo Harbor Bank', passage: P6_4 }),

  // Passage 5
  rItem('tr6-17', 6, '[Part 6 · Đoạn 5 (17)] Chọn động từ hợp nghĩa:', ['establish', 'established', 'establishing', 'establishment'], 0, '`has decided to establish` = quyết định thiết lập giờ lõi.', 'toeic.part6.vocab', 'to-v0', { groupId: 'p6-5', passageTitle: 'Memo Giờ làm linh hoạt', passage: P6_5 }),
  rItem('tr6-18', 6, '[Part 6 · Đoạn 5 (18)] Chọn tính từ đúng:', ['prior', 'promptly', 'priority', 'previously'], 0, '`prior supervisor sign-off` = sự chấp thuận trước của quản lý.', 'toeic.part6.vocab', 'prior-adj', { groupId: 'p6-5', passageTitle: 'Memo Giờ làm linh hoạt', passage: P6_5 }),
  rItem('tr6-19', 6, '[Part 6 · Đoạn 5 (19)] Chọn câu bổ sung hợp lý:', ['Core meetings should never be booked outside those five hours.', 'Breakfast coupons expire at eight sharp.', 'Our printer supplier lowered bulk ink rates.', 'The hotel shuttle leaves from Terminal 1.'], 0, 'Nhấn mạnh quy tắc đặt cuộc họp nhóm bám vào 5 tiếng lõi (10:00–15:00).', 'toeic.part6.sentence-insertion', 'context-coherence', { groupId: 'p6-5', passageTitle: 'Memo Giờ làm linh hoạt', passage: P6_5 }),
  rItem('tr6-20', 6, '[Part 6 · Đoạn 5 (20)] Chọn danh từ phù hợp:', ['Manual', 'Itinerary', 'Discount', 'Customs'], 0, '`Policy Manual` = Sổ tay chính sách công ty.', 'toeic.part6.vocab', 'compound-noun', { groupId: 'p6-5', passageTitle: 'Memo Giờ làm linh hoạt', passage: P6_5 }),
];

// ======================= PART 7: 6 PASSAGES = 20 QUESTIONS =======================
const P7_1 = `MEMO — To: All Engineering & Design Staff
From: Operations Office
Date: May 4

Because the north parking lot is scheduled for asphalt repaving from May 10 through May 12, employees should park free of charge at the Central Plaza garage across Oak Street. Simply present your company ID badge to the garage attendant upon exiting. Carpool vehicles carrying three or more staff members may use reserved ground-floor bays near the west entrance. Normal north-lot access resumes Friday, May 13 at 6:00 AM.`;

const P7_2 = `EMAIL — From: orders@techgearhub.example
To: minh.pham@studio.example
Subject: Update on Order #TG-8821

Dear Mr. Pham,
Thank you for ordering four ergonomic desk chairs. Two chairs are currently in transit via SwiftCourier and are expected by Thursday. However, the charcoal model is temporarily out of stock at our central warehouse. Rather than delaying your entire shipment, we split the delivery at no extra freight cost to you. The remaining two chairs will dispatch next Tuesday once factory restocking finishes. If you prefer switching the backordered color to slate blue for immediate dispatch, reply by 5:00 PM today.`;

const P7_3 = `ADVERTISEMENT — City Career Fair 2027 (Spring Edition)
Looking for an internship or graduate engineering role? Meet recruiters from 65 regional technology, finance, and logistics employers at Metro Convention Hall on Saturday, April 18 (9:00 AM – 4:00 PM).
• Standard entry is free with online registration before April 14 ($8 at the door).
• Bring five printed copies of your resume for on-site portfolio checks.
• Free 15-minute mock interviews are offered on a first-come, first-served basis between 10:00 AM and 2:00 PM in Booth C.`;

const P7_4 = `CHAT TRANSCRIPT (Internal Team Channel)
[09:12] Linh: Has anyone seen the final slide deck for our 11:00 AM client pitch?
[09:14] Huy: I uploaded v3 to the shared drive twenty minutes ago, though Finance asked me to double-check the discount table on Slide 9.
[09:16] Linh: Great catch. I will verify those numbers with Finance now. Can you test the HDMI adapter in Meeting Room 402? Yesterday the ceiling screen flickered.
[09:18] Huy: Already on it! I will bring a spare USB-C hub just in case.`;

const P7_5 = `DOUBLE PASSAGE — Notice + Customer Reply Email
[Document 1: Notice — Maple Leaf Bookstore]
Earn double loyalty points on all hardcover books and stationery bundles between June 1 and June 7! Note that discounted clearance items and digital gift cards are excluded from the promotion. Purchases over $50 qualify for free local bike delivery.

[Document 2: Email — To: support@mapleleafbooks.example]
Hello, I placed an order (#ML-504) on June 4 for two hardcover architecture books totaling $58 plus one $20 gift card. My receipt shows standard points instead of double points on the books, and I was still charged a $4 delivery fee. Could you review this? — Best, An Vo`;

const P7_6 = `ARTICLE EXCERPT — Hybrid Offices Boost Regional Cafés
A recent study of 180 mid-sized firms shows that neighborhood cafés near suburban transit stations gained 22% more weekday morning revenue over the past year. With more employees working remotely on Mondays and Fridays, local business owners adapted by installing high-speed Wi-Fi, adding quiet power-outlet booths, and offering monthly prepaid coffee passes for regular freelancers.`;

const PART7_QUESTIONS: ToeicReadingPracticeItem[] = [
  // P7-1 (3q)
  rItem('tr7-01', 7, '[Part 7 · Đoạn 1] Vì sao nhân viên phải đỗ xe ở Central Plaza ngày 10–12/5?', ['Bãi đỗ phía Bắc đang được lát lại mặt nhựa', 'Có lễ hội ngoài trời tại đường Oak', 'Giá vé bãi cũ tăng gấp đôi', 'Bãi cũ đang xây dựng thang máy mới'], 0, '`asphalt repaving from May 10 through May 12`.', 'toeic.part7.cause', 'detail-scan', { groupId: 'p7-1', passageTitle: 'Memo Bãi đỗ xe', passage: P7_1 }),
  rItem('tr7-02', 7, '[Part 7 · Đoạn 1] Nhân viên cần xuất trình gì khi rời Central Plaza để được miễn phí?', ['Hóa đơn xăng', 'Thẻ nhân viên công ty (ID badge)', 'Email xác nhận từ HR', 'Giấy phép lái xe'], 1, '`present your company ID badge to the garage attendant upon exiting`.', 'toeic.part7.detail', 'detail-scan', { groupId: 'p7-1', passageTitle: 'Memo Bãi đỗ xe', passage: P7_1 }),
  rItem('tr7-03', 7, '[Part 7 · Đoạn 1] Ai được phép đỗ ở khu vực tầng trệt lối vào phía Tây?', ['Tất cả khách tham quan', 'Xe đi chung chở từ 3 nhân viên trở lên', 'Xe máy giao hàng', 'Chỉ ban giám đốc'], 1, '`Carpool vehicles carrying three or more staff members`.', 'toeic.part7.condition', 'number-threshold', { groupId: 'p7-1', passageTitle: 'Memo Bãi đỗ xe', passage: P7_1 }),

  // P7-2 (3q)
  rItem('tr7-04', 7, '[Part 7 · Đoạn 2] Tại sao đơn hàng #TG-8821 được tách làm 2 đợt giao?', ['Khách yêu cầu giao sang 2 địa chỉ', 'Màu charcoal tạm hết hàng ở kho trung tâm', 'Xe tải SwiftCourier bị hỏng trục', 'Khách chỉ mới thanh toán một nửa'], 1, '`the charcoal model is temporarily out of stock`.', 'toeic.part7.cause', 'reason-scan', { groupId: 'p7-2', passageTitle: 'Email Cập nhật Đơn hàng', passage: P7_2 }),
  rItem('tr7-05', 7, '[Part 7 · Đoạn 2] Anh Phạm có phải trả thêm phí vận chuyển cho lần giao thứ hai không?', ['Có, trả thêm 15% phí kho vận', 'Không, công ty tách đơn miễn phí vận chuyển thêm', 'Chỉ miễn phí nếu mua thêm bàn làm việc', 'Chưa rõ vì chờ báo giá'], 1, '`split the delivery at no extra freight cost to you`.', 'toeic.part7.paraphrase', 'negative-fee', { groupId: 'p7-2', passageTitle: 'Email Cập nhật Đơn hàng', passage: P7_2 }),
  rItem('tr7-06', 7, '[Part 7 · Đoạn 2] Trước 5:00 chiều nay anh Phạm có thể làm gì nếu muốn nhận đủ hàng ngay?', ['Hủy toàn bộ đơn hàng cũ', 'Trả lời email để đổi 2 ghế còn thiếu sang màu slate blue', 'Tới trực tiếp kho trung tâm lấy hàng', 'Gọi tổng đài SwiftCourier'], 1, '`reply by 5:00 PM today` nếu muốn `switching the backordered color to slate blue`.', 'toeic.part7.next-action', 'conditional-offer', { groupId: 'p7-2', passageTitle: 'Email Cập nhật Đơn hàng', passage: P7_2 }),

  // P7-3 (3q)
  rItem('tr7-07', 7, '[Part 7 · Đoạn 3] Làm sao để vào cửa miễn phí tại City Career Fair?', ['Đăng ký trực tuyến trước ngày 14/4', 'Mang theo thẻ sinh viên khi tới cửa', 'Nộp lệ phí $8 lấy hoàn tiền sau', 'Đến sau 2:00 chiều'], 0, '`Standard entry is free with online registration before April 14`.', 'toeic.part7.detail', 'free-condition', { groupId: 'p7-3', passageTitle: 'Thông báo Ngày hội Việc làm', passage: P7_3 }),
  rItem('tr7-08', 7, '[Part 7 · Đoạn 3] Người tham dự được khuyên mang theo thứ gì?', ['Laptop đã cài đặt phần mềm', 'Năm bản in sơ yếu lý lịch (resume)', 'Thư giới thiệu của giảng viên', 'Hộ chiếu gốc'], 1, '`Bring five printed copies of your resume`.', 'toeic.part7.detail', 'detail-scan', { groupId: 'p7-3', passageTitle: 'Thông báo Ngày hội Việc làm', passage: P7_3 }),
  rItem('tr7-09', 7, '[Part 7 · Đoạn 3] Hoạt động nào diễn ra từ 10:00 đến 14:00 ở Gian C?', ['Lễ trao chứng chỉ hoàn thành', 'Phỏng vấn thử miễn phí 15 phút theo thứ tự đến trước', 'Hội thảo thiết kế slide thuyết trình', 'Ký hợp đồng tuyển dụng chính thức'], 1, '`Free 15-minute mock interviews... between 10:00 AM and 2:00 PM in Booth C`.', 'toeic.part7.detail', 'time-window', { groupId: 'p7-3', passageTitle: 'Thông báo Ngày hội Việc làm', passage: P7_3 }),

  // P7-4 (3q)
  rItem('tr7-10', 7, '[Part 7 · Đoạn 4] Buổi thuyết trình khách hàng (client pitch) bắt đầu lúc mấy giờ?', ['09:12 sáng', '09:30 sáng', '11:00 sáng', '04:02 chiều'], 2, '`for our 11:00 AM client pitch`. (402 là số phòng họp!).', 'toeic.part7.time-vs-room', 'number-distractor', { groupId: 'p7-4', passageTitle: 'Tin nhắn Nội bộ Trước giờ Họp', passage: P7_4 }),
  rItem('tr7-11', 7, '[Part 7 · Đoạn 4] Bạn Linh nhận làm việc gì sau tin nhắn lúc 09:14?', ['Upload bản v4 lên thư mục chung', 'Kiểm tra lại số liệu bảng giảm giá với Phòng Tài chính', 'Mang cáp HDMI dự phòng tới phòng 402', 'Sửa màn hình trần bị chập chờn'], 1, '`I will verify those numbers with Finance now`.', 'toeic.part7.detail', 'speaker-swap', { groupId: 'p7-4', passageTitle: 'Tin nhắn Nội bộ Trước giờ Họp', passage: P7_4 }),
  rItem('tr7-12', 7, '[Part 7 · Đoạn 4] Tại sao bạn Huy lại mang theo thêm một USB-C hub dự phòng?', ['Vì màn hình phòng 402 hôm qua bị nhấp nháy', 'Vì slide số 9 chưa được duyệt', 'Vì khách hàng yêu cầu quay video', 'Vì phòng họp đổi từ 402 sang 405'], 0, 'Linh nhắc `Yesterday the ceiling screen flickered` nên Huy chủ động chuẩn bị thiết bị dự phòng.', 'toeic.part7.inference', 'chat-context', { groupId: 'p7-4', passageTitle: 'Tin nhắn Nội bộ Trước giờ Họp', passage: P7_4 }),

  // P7-5 Double Passage (4q)
  rItem('tr7-13', 7, '[Part 7 · Đoạn kép (1)] Món hàng nào KHÔNG được nhân đôi điểm thưởng trong tuần 1–7/6?', ['Sách bìa cứng (hardcover)', 'Bộ văn phòng phẩm', 'Thẻ quà tặng điện tử và hàng giảm giá thanh lý', 'Đơn hàng giao xe đạp nội thành'], 2, '`discounted clearance items and digital gift cards are excluded`.', 'toeic.part7.not-true', 'exclusion-clause', { groupId: 'p7-5', passageTitle: 'Đoạn kép · Thông báo Nhà sách & Email Phản hồi', passage: P7_5 }),
  rItem('tr7-14', 7, '[Part 7 · Đoạn kép (2)] Tại sao đơn #ML-504 của An Võ đáng lẽ phải được miễn phí giao hàng?', ['Vì An là khách hàng VIP lâu năm', 'Vì chỉ riêng 2 cuốn sách đã tổng $58 (trên ngưỡng $50 miễn phí giao xe đạp)', 'Vì An đặt hàng trong khung giờ vàng buổi sáng', 'Vì thẻ quà tặng luôn đi kèm freeship'], 1, 'Thông báo ghi `Purchases over $50 qualify for free local bike delivery`, mà An mua 2 sách hết $58!', 'toeic.part7.cross-reference', 'two-doc-synthesis', { groupId: 'p7-5', passageTitle: 'Đoạn kép · Thông báo Nhà sách & Email Phản hồi', passage: P7_5 }),
  rItem('tr7-15', 7, '[Part 7 · Đoạn kép (3)] Trong đơn #ML-504, món nào không đủ điều kiện nhân đôi điểm?', ['Hai cuốn sách bìa cứng', 'Thẻ quà tặng $20 (gift card)', 'Toàn bộ đơn hàng ngày 4/6', 'Phí giao hàng $4'], 1, 'Sách bìa cứng được nhân đôi điểm (cần cửa hàng cộng bù), còn `gift card` bị loại trừ theo chính sách.', 'toeic.part7.cross-reference', 'two-doc-synthesis', { groupId: 'p7-5', passageTitle: 'Đoạn kép · Thông báo Nhà sách & Email Phản hồi', passage: P7_5 }),
  rItem('tr7-16', 7, '[Part 7 · Đoạn kép (4)] Khả năng cao nhân viên hỗ trợ sẽ phản hồi email của An như thế nào?', ['Yêu cầu An trả lại sách vì hết khuyến mãi', 'Xin lỗi, điều chỉnh điểm thưởng sách bìa cứng và hoàn lại phí ship $4', 'Thông báo ngày 4/6 nằm ngoài thời gian khuyến mãi', 'Giảm giá 50% cho thẻ quà tặng tiếp theo'], 1, 'Đặt ngày 4/6 (nằm trong 1–7/6) với $58 sách bìa cứng -> đúng điều kiện được nhân đôi điểm + freeship.', 'toeic.part7.inference', 'logical-resolution', { groupId: 'p7-5', passageTitle: 'Đoạn kép · Thông báo Nhà sách & Email Phản hồi', passage: P7_5 }),

  // P7-6 (4q)
  rItem('tr7-17', 7, '[Part 7 · Đoạn 6] Nghiên cứu cho thấy các quán cà phê gần ga vùng ngoại ô đạt kết quả gì?', ['Doanh thu sáng ngày thường tăng 22%', 'Phải đóng cửa sớm vào thứ Sáu', 'Giảm giá vé tàu cho người đi làm', 'Chuyển đổi thành thư viện công cộng'], 0, '`gained 22% more weekday morning revenue over the past year`.', 'toeic.part7.detail', 'percent-scan', { groupId: 'p7-6', passageTitle: 'Bài báo · Mô hình Làm việc Hybrid', passage: P7_6 }),
  rItem('tr7-18', 7, '[Part 7 · Đoạn 6] Nhân viên văn phòng thường làm việc từ xa vào những ngày nào?', ['Thứ Ba và thứ Năm', 'Thứ Hai và thứ Sáu', 'Cuối tuần thứ Bảy', 'Giữa tuần thứ Tư'], 1, '`working remotely on Mondays and Fridays`.', 'toeic.part7.detail', 'days-match', { groupId: 'p7-6', passageTitle: 'Bài báo · Mô hình Làm việc Hybrid', passage: P7_6 }),
  rItem('tr7-19', 7, '[Part 7 · Đoạn 6] Chủ quán KHÔNG thực hiện giải pháp nào sau đây để hút khách làm việc từ xa?', ['Lắp Wi-Fi tốc độ cao', 'Bố trí góc ngồi yên tĩnh có ổ cắm điện', 'Cung cấp thẻ cà phê trả trước theo tháng', 'Phát miễn phí laptop cho sinh viên'], 3, 'Ba ý đầu đều có trong bài; ý D không được nhắc tới.', 'toeic.part7.not', 'not-exception', { groupId: 'p7-6', passageTitle: 'Bài báo · Mô hình Làm việc Hybrid', passage: P7_6 }),
  rItem('tr7-20', 7, '[Part 7 · Đoạn 6] Từ `adapted` trong bài gần nghĩa nhất với:', ['chống đối', 'thích nghi / điều chỉnh để phù hợp', 'đóng cửa tạm thời', 'từ bỏ mô hình cũ'], 1, '`adapted` = thích nghi, điều chỉnh mô hình quán theo thói quen khách hàng mới.', 'toeic.part7.vocab-context', 'synonym-in-context', { groupId: 'p7-6', passageTitle: 'Bài báo · Mô hình Làm việc Hybrid', passage: P7_6 }),
];

export const TOEIC_B1_READING_BANK: ToeicReadingPracticeItem[] = [
  ...PART5_QUESTIONS,
  ...PART6_QUESTIONS,
  ...PART7_QUESTIONS,
];

// ======================= MINI-TEST & CHECKPOINT CATALOG (4 TESTS) =======================
function toMiniQ(item: ToeicReadingPracticeItem, idOverride?: string): ToeicMiniTestQuestion {
  return {
    id: idOverride ?? item.id,
    part: item.part,
    passage: item.passage,
    prompt: item.prompt,
    options: item.options,
    correctIndex: item.correctIndex,
    explanation: item.explanation,
    skillId: item.skillId,
    trapType: item.trapType,
  };
}

const MT1_QUESTIONS: ToeicMiniTestQuestion[] = [
  // P1 (2q)
  {
    id: 'mt1-p1-1', part: 1, audioText: 'Two engineers are examining blueprints spread out on a desk.',
    prompt: '[Part 1] Nghe và chọn mô tả đúng:',
    options: ['Hai kỹ sư đang xem bản thiết kế trải trên bàn.', 'Công nhân đang sơn lại khung cửa sổ.', 'Bản vẽ đang được cất vào ngăn kéo.', 'Mọi người đang xếp hàng trước máy in.'],
    correctIndex: 0, explanation: '`examining blueprints spread out on a desk`.', skillId: 'toeic.part1.action', trapType: 'verb-object',
  },
  {
    id: 'mt1-p1-2', part: 1, audioText: 'Empty coffee cups have been cleared from the meeting table.',
    prompt: '[Part 1] Nghe và chọn câu đúng (ảnh không người):',
    options: ['Tách cà phê đầy đang được rót.', 'Những tách cà phê rỗng đã được dọn khỏi bàn họp.', 'Nhân viên đang bưng khay vào phòng.', 'Chiếc bàn họp bị di chuyển ra hành lang.'],
    correctIndex: 1, explanation: '`have been cleared` mô tả trạng thái đã dọn sạch.', skillId: 'toeic.part1.state-passive', trapType: 'being-vs-state',
  },
  // P2 (6q, STRICTLY 3 OPTIONS!)
  {
    id: 'mt1-p2-1', part: 2, audioText: 'Who is in charge of ordering new office badges?',
    prompt: '[Part 2 · 3 đáp án] Nghe "Who is in charge of ordering new office badges?":',
    options: ['Ask Ms. Tran in Security.', 'About two hundred badges.', 'Yes, wear it near the lobby.'],
    correctIndex: 0, explanation: 'Câu hỏi `Who` trả lời bằng người/bộ phận phụ trách (`Ask Ms. Tran`).', skillId: 'toeic.part2.who', trapType: 'indirect-answer',
  },
  {
    id: 'mt1-p2-2', part: 2, audioText: 'When should we send the quarterly invoice to Nexa Corp?',
    prompt: '[Part 2 · 3 đáp án] Nghe "When should we send the quarterly invoice to Nexa Corp?":',
    options: ['By Tuesday afternoon at the latest.', 'Yes, it was quite expensive.', 'On the fourth floor.'],
    correctIndex: 0, explanation: '`When` trả lời bằng mốc hạn `By Tuesday afternoon`.', skillId: 'toeic.part2.when', trapType: 'wh-type-mismatch',
  },
  {
    id: 'mt1-p2-3', part: 2, audioText: 'Would you rather attend the morning workshop or the afternoon webinar?',
    prompt: '[Part 2 · 3 đáp án] Nghe "Would you rather attend the morning workshop or the afternoon webinar?":',
    options: ['Yes, I love workshops.', 'Morning sounds more convenient.', 'In Conference Hall A.'],
    correctIndex: 1, explanation: 'Câu hỏi lựa chọn `A or B` chọn 1 vế (`Morning...`), cấm Yes/No.', skillId: 'toeic.part2.choice', trapType: 'yes-no-on-choice',
  },
  {
    id: 'mt1-p2-4', part: 2, audioText: 'Have you backed up the shared client database yet?',
    prompt: '[Part 2 · 3 đáp án] Nghe "Have you backed up the shared client database yet?":',
    options: ['It backed into a parking spot.', 'I’ll run the backup script after lunch.', 'Twenty-five new clients.'],
    correctIndex: 1, explanation: 'Trả lời gián tiếp chưa xong nhưng nêu rõ kế hoạch (`after lunch`).', skillId: 'toeic.part2.yes-no', trapType: 'homonym-back-up',
  },
  {
    id: 'mt1-p2-5', part: 2, audioText: 'Why was the team lunch relocated to the garden patio?',
    prompt: '[Part 2 · 3 đáp án] Nghe "Why was the team lunch relocated to the garden patio?":',
    options: ['The indoor cafeteria is being painted today.', 'At 12:15 PM sharp.', 'Wait, let me locate the menu.'],
    correctIndex: 0, explanation: 'Nêu lý do thực tế không cần chữ `Because`.', skillId: 'toeic.part2.why', trapType: 'no-because-reason',
  },
  {
    id: 'mt1-p2-6', part: 2, audioText: 'The printer tray is out of letter-size paper again.',
    prompt: '[Part 2 · 3 đáp án] Nghe "The printer tray is out of letter-size paper again.":',
    options: ['I will fetch a fresh pack from Supply.', 'The letter arrived yesterday.', 'No, I prefer black ink.'],
    correctIndex: 0, explanation: 'Câu trần thuật nêu vấn đề -> giải pháp xử lý (`fetch a fresh pack`).', skillId: 'toeic.part2.statement', trapType: 'word-repeat',
  },
  // P3 (1 group x 3q)
  {
    id: 'mt1-p3-1', part: 3, audioGroupId: 'mt1-g3',
    audioText: 'Woman: Hi Ken, did you reserve the shuttle van for Thursday’s client visit? Man: Yes, it seats ten guests and picks everyone up outside Terminal 2 at 8:15 AM. Woman: Perfect, I will email the itinerary to our finance team before noon.',
    prompt: '[Part 3 · Câu 1/3] Phương tiện nào được đặt cho chuyến đón khách?',
    options: ['Xe buýt công cộng', 'Xe shuttle 10 chỗ', 'Tàu cao tốc sân bay', 'Taxi riêng'],
    correctIndex: 1, explanation: '`shuttle van... seats ten guests`.', skillId: 'toeic.part3.detail', trapType: 'detail-scan',
  },
  {
    id: 'mt1-p3-2', part: 3, audioGroupId: 'mt1-g3',
    audioText: 'Woman: Hi Ken, did you reserve the shuttle van for Thursday’s client visit? Man: Yes, it seats ten guests and picks everyone up outside Terminal 2 at 8:15 AM. Woman: Perfect, I will email the itinerary to our finance team before noon.',
    prompt: '[Part 3 · Câu 2/3] Xe đón khách tại đâu và lúc mấy giờ?',
    options: ['Ngoài Nhà ga 2 lúc 8:15 sáng', 'Trong hầm bãi đỗ lúc 9:00', 'Tại sảnh khách sạn lúc 10:15', 'Ở Nhà ga 1 lúc 12:00 trưa'],
    correctIndex: 0, explanation: '`outside Terminal 2 at 8:15 AM`.', skillId: 'toeic.part3.time-location', trapType: 'number-swap',
  },
  {
    id: 'mt1-p3-3', part: 3, audioGroupId: 'mt1-g3',
    audioText: 'Woman: Hi Ken, did you reserve the shuttle van for Thursday’s client visit? Man: Yes, it seats ten guests and picks everyone up outside Terminal 2 at 8:15 AM. Woman: Perfect, I will email the itinerary to our finance team before noon.',
    prompt: '[Part 3 · Câu 3/3] Người phụ nữ sẽ làm gì trước buổi trưa?',
    options: ['Xác nhận đặt phòng khách sạn', 'Gửi email lịch trình chuyến đi cho nhóm tài chính', 'Lái xe ra sân bay đón khách', 'Hủy buổi họp phòng 302'],
    correctIndex: 1, explanation: '`email the itinerary to our finance team before noon`.', skillId: 'toeic.part3.next-action', trapType: 'department-swap',
  },
  // P4 (1 group x 3q)
  {
    id: 'mt1-p4-1', part: 4, audioGroupId: 'mt1-g4',
    audioText: 'Attention applicants attending today’s engineering interviews. Check in at Desk B in the main lobby with your photo ID. While waiting, feel free to pick up a company benefits pamphlet and water bottle near the window lounge.',
    prompt: '[Part 4 · Câu 1/3] Thông báo này dành cho đối tượng nào?',
    options: ['Nhân viên bảo trì tòa nhà', 'Ứng viên tham dự phỏng vấn vị trí kỹ sư', 'Khách hàng khiếu nại sản phẩm', 'Nhà cung cấp thiết bị văn phòng'],
    correctIndex: 1, explanation: '`Attention applicants attending today’s engineering interviews`.', skillId: 'toeic.part4.audience', trapType: 'audience-scan',
  },
  {
    id: 'mt1-p4-2', part: 4, audioGroupId: 'mt1-g4',
    audioText: 'Attention applicants attending today’s engineering interviews. Check in at Desk B in the main lobby with your photo ID. While waiting, feel free to pick up a company benefits pamphlet and water bottle near the window lounge.',
    prompt: '[Part 4 · Câu 2/3] Ứng viên cần mang theo giấy tờ gì khi làm thủ tục ở Quầy B?',
    options: ['Giấy tờ tùy thân có ảnh (photo ID)', 'Thẻ ngân hàng công ty', 'Hóa đơn taxi', 'Sổ bảo hành máy tính'],
    correctIndex: 0, explanation: '`with your photo ID`.', skillId: 'toeic.part4.detail', trapType: 'detail-scan',
  },
  {
    id: 'mt1-p4-3', part: 4, audioGroupId: 'mt1-g4',
    audioText: 'Attention applicants attending today’s engineering interviews. Check in at Desk B in the main lobby with your photo ID. While waiting, feel free to pick up a company benefits pamphlet and water bottle near the window lounge.',
    prompt: '[Part 4 · Câu 3/3] Ứng viên có thể lấy gì miễn phí tại khu vực chờ cạnh cửa sổ?',
    options: ['Tờ gấp phúc lợi công ty và chai nước', 'Thẻ ra vào bãi đỗ xe tháng', 'Bữa trưa miễn phí từ căng-tin', 'Áo đồng phục kỹ sư'],
    correctIndex: 0, explanation: '`pick up a company benefits pamphlet and water bottle`.', skillId: 'toeic.part4.detail', trapType: 'detail-scan',
  },
  // P5 (6q)
  ...PART5_QUESTIONS.slice(0, 6).map((q, idx) => toMiniQ(q, `mt1-p5-${idx + 1}`)),
  // P6 (4q - Passage 1)
  ...PART6_QUESTIONS.slice(0, 4).map((q, idx) => toMiniQ(q, `mt1-p6-${idx + 1}`)),
  // P7 (4q - Passage 1 + 1 extra)
  ...PART7_QUESTIONS.slice(0, 4).map((q, idx) => toMiniQ(q, `mt1-p7-${idx + 1}`)),
];

const MT2_QUESTIONS: ToeicMiniTestQuestion[] = [
  // P1 (2q)
  {
    id: 'mt2-p1-1', part: 1, audioText: 'A technician is inspecting cables inside an open electrical panel.',
    prompt: '[Part 1] Nghe và chọn mô tả chính xác nhất:',
    options: ['Kỹ thuật viên đang kiểm tra dây cáp trong tủ điện mở.', 'Kỹ thuật viên đang khóa cửa phòng máy chủ.', 'Các cuộn dây được đóng gói trong thùng giấy.', 'Nhân viên văn phòng đang gọi điện đặt hàng.'],
    correctIndex: 0, explanation: '`inspecting cables inside an open electrical panel`.', skillId: 'toeic.part1.action', trapType: 'verb-action',
  },
  {
    id: 'mt2-p1-2', part: 1, audioText: 'Boxes of printed brochures are stacked neatly beside a glass display case.',
    prompt: '[Part 1] Nghe và chọn câu đúng trạng thái:',
    options: ['Khách hàng đang cầm tập tờ rơi đọc.', 'Các thùng tờ rơi in sẵn được xếp chồng gọn cạnh tủ trưng bày kính.', 'Tủ kính đang được thợ lắp ráp ngoài sân.', 'Một nhân viên đang lau sạch sàn gạch.'],
    correctIndex: 1, explanation: '`stacked neatly beside a glass display case`.', skillId: 'toeic.part1.position', trapType: 'passive-state',
  },
  // P2 (6q, STRICTLY 3 OPTIONS!)
  {
    id: 'mt2-p2-1', part: 2, audioText: 'How much did we save by switching to annual cloud billing?',
    prompt: '[Part 2 · 3 đáp án] Nghe "How much did we save by switching to annual cloud billing?":',
    options: ['Roughly fifteen percent overall.', 'Yes, it happens every March.', 'At the downtown bank branch.'],
    correctIndex: 0, explanation: '`How much` hỏi số tiền/tỷ lệ tiết kiệm -> `Roughly fifteen percent`.', skillId: 'toeic.part2.how-much', trapType: 'wh-type-mismatch',
  },
  {
    id: 'mt2-p2-2', part: 2, audioText: 'Where can visitors park during Saturday’s garage repaving?',
    prompt: '[Part 2 · 3 đáp án] Nghe "Where can visitors park during Saturday’s garage repaving?":',
    options: ['Use the Central Plaza lot across Oak Street.', 'Only between eight and noon.', 'Yes, I saw the maintenance crew.'],
    correctIndex: 0, explanation: '`Where` -> `Central Plaza lot across Oak Street`.', skillId: 'toeic.part2.where', trapType: 'wh-type-mismatch',
  },
  {
    id: 'mt2-p2-3', part: 2, audioText: 'Didn’t Finance already reimburse your hotel receipts?',
    prompt: '[Part 2 · 3 đáp án] Nghe "Didn’t Finance already reimburse your hotel receipts?":',
    options: ['They said the deposit posts Friday.', 'Keep the receipt in your suitcase.', 'Three nights near Terminal 1.'],
    correctIndex: 0, explanation: 'Câu hỏi phủ định về thanh toán -> cập nhật lịch tiền về thứ Sáu.', skillId: 'toeic.part2.negative-q', trapType: 'word-repeat',
  },
  {
    id: 'mt2-p2-4', part: 2, audioText: 'You ordered extra fragile stickers for the ceramic bowls, right?',
    prompt: '[Part 2 · 3 đáp án] Nghe "You ordered extra fragile stickers for the ceramic bowls, right?":',
    options: ['Five rolls just arrived at Shipping Desk A.', 'The bowls are made of blue glass.', 'Yes, stick around until five.'],
    correctIndex: 0, explanation: 'Tag question xác nhận đặt hàng -> báo đã giao 5 cuộn ở quầy vận chuyển.', skillId: 'toeic.part2.tag-question', trapType: 'homonym-stick',
  },
  {
    id: 'mt2-p2-5', part: 2, audioText: 'Could you share the link to next week’s seminar handout?',
    prompt: '[Part 2 · 3 đáp án] Nghe "Could you share the link to next week’s seminar handout?":',
    options: ['Certainly—let me post it in the team chat.', 'No, I did not hand it in yesterday.', 'Twenty-four chairs in total.'],
    correctIndex: 0, explanation: 'Lời nhờ vả -> đồng ý gửi ngay vào chat nhóm.', skillId: 'toeic.part2.request', trapType: 'phrasal-trap-hand-in',
  },
  {
    id: 'mt2-p2-6', part: 2, audioText: 'Let’s double-check the late-payment fee clause before signing.',
    prompt: '[Part 2 · 3 đáp án] Nghe "Let’s double-check the late-payment fee clause before signing.":',
    options: ['Good idea, especially Section 4.', 'I signed up for gym membership.', 'By express overnight courier.'],
    correctIndex: 0, explanation: 'Câu đề xuất (`Let’s...`) -> đồng ý kèm chi tiết `Section 4`.', skillId: 'toeic.part2.suggestion', trapType: 'word-repeat-sign',
  },
  // P3 (1 group x 3q)
  {
    id: 'mt2-p3-1', part: 3, audioGroupId: 'mt2-g3',
    audioText: 'Man: Ms. Vo, the customs office cleared our textile shipment early this morning. Woman: Wonderful news! Do we have space in the east warehouse to store all forty pallets? Man: Half fits in East Bay, and drivers can distribute the rest directly to retail stores this afternoon.',
    prompt: '[Part 3 · Câu 1/3] Lô hàng dệt may vừa hoàn thành thủ tục gì sáng nay?',
    options: ['Đóng gói lại nhãn hàng dễ vỡ', 'Thông quan hải quan (cleared customs)', 'Bán thanh lý tại hội chợ', 'Hoàn trả về nhà cung cấp'],
    correctIndex: 1, explanation: '`customs office cleared our textile shipment early this morning`.', skillId: 'toeic.part3.detail', trapType: 'vocab-customs',
  },
  {
    id: 'mt2-p3-2', part: 3, audioGroupId: 'mt2-g3',
    audioText: 'Man: Ms. Vo, the customs office cleared our textile shipment early this morning. Woman: Wonderful news! Do we have space in the east warehouse to store all forty pallets? Man: Half fits in East Bay, and drivers can distribute the rest directly to retail stores this afternoon.',
    prompt: '[Part 3 · Câu 2/3] Cô Võ băn khoăn điều gì về 40 kiện pallet hàng?',
    options: ['Liệu kho phía Đông có đủ chỗ chứa tất cả không', 'Tài xế có bằng lái xe nâng chưa', 'Hóa đơn thuế có bị ghi sai số lượng không', 'Trời mưa có làm ướt bao bì không'],
    correctIndex: 0, explanation: '`Do we have space in the east warehouse to store all forty pallets?`', skillId: 'toeic.part3.concern', trapType: 'question-focus',
  },
  {
    id: 'mt2-p3-3', part: 3, audioGroupId: 'mt2-g3',
    audioText: 'Man: Ms. Vo, the customs office cleared our textile shipment early this morning. Woman: Wonderful news! Do we have space in the east warehouse to store all forty pallets? Man: Half fits in East Bay, and drivers can distribute the rest directly to retail stores this afternoon.',
    prompt: '[Part 3 · Câu 3/3] Một nửa số hàng còn lại sẽ được xử lý thế nào chiều nay?',
    options: ['Thuê kho lạnh bên ngoài để chứa', 'Tài xế phân phối thẳng tới các cửa hàng bán lẻ', 'Giữ nguyên trên tàu biển thêm 2 ngày', 'Gửi trả bớt cho nhà sản xuất'],
    correctIndex: 1, explanation: '`drivers can distribute the rest directly to retail stores this afternoon`.', skillId: 'toeic.part3.plan', trapType: 'detail-split',
  },
  // P4 (1 group x 3q)
  {
    id: 'mt2-p4-1', part: 4, audioGroupId: 'mt2-g4',
    audioText: 'Welcome to NorthBridge Financial’s quarterly webcast. Today we review how lower fuel expenses improved net profit by twelve percent, even though overseas shipping delays briefly disrupted our spring rollout. Please submit audience questions in the chat window.',
    prompt: '[Part 4 · Câu 1/3] Đây là loại sự kiện gì?',
    options: ['Buổi webcast báo cáo tài chính quý của NorthBridge', 'Lớp học lập trình Web nội bộ', 'Cuộc họp bảo trì nhà máy điện', 'Lễ tổng kết giải thể thao công ty'],
    correctIndex: 0, explanation: '`NorthBridge Financial’s quarterly webcast`.', skillId: 'toeic.part4.context', trapType: 'topic-scan',
  },
  {
    id: 'mt2-p4-2', part: 4, audioGroupId: 'mt2-g4',
    audioText: 'Welcome to NorthBridge Financial’s quarterly webcast. Today we review how lower fuel expenses improved net profit by twelve percent, even though overseas shipping delays briefly disrupted our spring rollout. Please submit audience questions in the chat window.',
    prompt: '[Part 4 · Câu 2/3] Điều gì giúp lợi nhuận ròng tăng 12%?',
    options: ['Cắt giảm toàn bộ thưởng quý', 'Chi phí nhiên liệu giảm thấp hơn', 'Tăng giá bán sản phẩm lên gấp đôi', 'Bán bớt kho hàng phía Tây'],
    correctIndex: 1, explanation: '`lower fuel expenses improved net profit by twelve percent`.', skillId: 'toeic.part4.cause', trapType: 'cause-effect',
  },
  {
    id: 'mt2-p4-3', part: 4, audioGroupId: 'mt2-g4',
    audioText: 'Welcome to NorthBridge Financial’s quarterly webcast. Today we review how lower fuel expenses improved net profit by twelve percent, even though overseas shipping delays briefly disrupted our spring rollout. Please submit audience questions in the chat window.',
    prompt: '[Part 4 · Câu 3/3] Người nghe được hướng dẫn gửi câu hỏi bằng cách nào?',
    options: ['Gửi vào khung chat của webcast', 'Gọi số máy lẻ 308 sau buổi nói chuyện', 'Gửi thư tay về trụ sở chính', 'Bấm phím 1 trên điện thoại bàn'],
    correctIndex: 0, explanation: '`submit audience questions in the chat window`.', skillId: 'toeic.part4.instruction', trapType: 'instruction-detail',
  },
  // P5 (6q)
  ...PART5_QUESTIONS.slice(10, 16).map((q, idx) => toMiniQ(q, `mt2-p5-${idx + 1}`)),
  // P6 (4q - Passage 4 Finance)
  ...PART6_QUESTIONS.slice(12, 16).map((q, idx) => toMiniQ(q, `mt2-p6-${idx + 1}`)),
  // P7 (4q - Double passage #5)
  ...PART7_QUESTIONS.slice(12, 16).map((q, idx) => toMiniQ(q, `mt2-p7-${idx + 1}`)),
];

const CP_B1_QUESTIONS: ToeicMiniTestQuestion[] = [
  // P1 (3q)
  {
    id: 'cp1-p1-1', part: 1, audioText: 'A woman is typing on a laptop while looking at some documents.',
    prompt: '[Part 1 · 1/3] Chọn câu khớp nhất:',
    options: ['Cô ấy đang gõ laptop và xem tài liệu.', 'Cô ấy đang sửa máy in kẹt giấy.', 'Cô ấy đang rời khỏi tòa nhà.', 'Cô ấy đang tắt máy chiếu.'],
    correctIndex: 0, explanation: '`typing on a laptop while looking at some documents`.', skillId: 'toeic.part1.action', trapType: 'verb-tense',
  },
  {
    id: 'cp1-p1-2', part: 1, audioText: 'Several chairs are arranged neatly around an oval conference table.',
    prompt: '[Part 1 · 2/3] Chọn câu khớp trạng thái:',
    options: ['Nhân viên đang khiêng bàn ra ngoài.', 'Ghế được xếp ngay ngắn quanh bàn họp bầu dục.', 'Cửa sổ đang được thợ sơn sửa.', 'Tài liệu nằm rải rác trên sàn.'],
    correctIndex: 1, explanation: '`arranged neatly around an oval conference table`.', skillId: 'toeic.part1.state-passive', trapType: 'being-vs-state',
  },
  {
    id: 'cp1-p1-3', part: 1, audioText: 'A delivery worker is loading cardboard boxes onto a parked truck.',
    prompt: '[Part 1 · 3/3] Chọn câu mô tả đúng:',
    options: ['Người giao hàng đang chất thùng các-tông lên xe tải đỗ.', 'Chiếc xe tải đang chạy trên đường cao tốc.', 'Thùng hàng đang bị dỡ xuống vỉa hè.', 'Kho hàng đang đóng cửa bảo trì.'],
    correctIndex: 0, explanation: '`loading cardboard boxes onto a parked truck`.', skillId: 'toeic.part1.action', trapType: 'opposite-preposition',
  },
  // P2 (9q, STRICTLY 3 OPTIONS!)
  { id: 'cp1-p2-1', part: 2, audioText: 'When will the annual budget audit conclude?', prompt: '[Part 2 · 3 đáp án] Nghe "When will the annual budget audit conclude?":', options: ['By the end of next Friday.', 'Yes, the auditor arrived.', 'In Accounting Room 501.'], correctIndex: 0, explanation: '`When` -> `By the end of next Friday`.', skillId: 'toeic.part2.when', trapType: 'wh-type-mismatch' },
  { id: 'cp1-p2-2', part: 2, audioText: 'Who is responsible for updating the client portal?', prompt: '[Part 2 · 3 đáp án] Nghe "Who is responsible for updating the client portal?":', options: ['Our two summer IT interns.', 'Yes, I logged in yesterday.', 'At nine-thirty AM.'], correctIndex: 0, explanation: '`Who` -> chỉ người phụ trách `Our two summer IT interns`.', skillId: 'toeic.part2.who', trapType: 'yes-no-on-wh' },
  { id: 'cp1-p2-3', part: 2, audioText: 'Where should I place the newly signed supply agreements?', prompt: '[Part 2 · 3 đáp án] Nghe "Where should I place the newly signed supply agreements?":', options: ['In the locked cabinet beside Ms. Lin’s desk.', 'They agreed on a 10% discount.', 'Yes, sign at the bottom line.'], correctIndex: 0, explanation: '`Where` -> vị trí cụ thể `In the locked cabinet...`.', skillId: 'toeic.part2.where', trapType: 'word-repeat' },
  { id: 'cp1-p2-4', part: 2, audioText: 'Would you prefer express courier or standard parcel delivery?', prompt: '[Part 2 · 3 đáp án] Nghe "Would you prefer express courier or standard parcel delivery?":', options: ['Standard is fine—there is no rush.', 'Yes, it was delivered this morning.', 'Two kilograms of brochures.'], correctIndex: 0, explanation: 'Câu hỏi lựa chọn `A or B` -> chọn vế `Standard is fine`.', skillId: 'toeic.part2.choice', trapType: 'yes-no-on-choice' },
  { id: 'cp1-p2-5', part: 2, audioText: 'Why did Dr. Sato postpone Thursday’s keynote demonstration?', prompt: '[Part 2 · 3 đáp án] Nghe "Why did Dr. Sato postpone Thursday’s keynote demonstration?":', options: ['Her return flight from Osaka was delayed.', 'In Auditorium B with 400 seats.', 'Yes, every Thursday morning.'], correctIndex: 0, explanation: 'Nêu lý do trực tiếp chuyến bay trễ.', skillId: 'toeic.part2.why', trapType: 'no-because-reason' },
  { id: 'cp1-p2-6', part: 2, audioText: 'Isn’t the complimentary hotel breakfast included in our rate?', prompt: '[Part 2 · 3 đáp án] Nghe "Isn’t the complimentary hotel breakfast included in our rate?":', options: ['Yes, just show your room key at the café.', 'At eight o’clock last Sunday.', 'The chef wore a white coat.'], correctIndex: 0, explanation: 'Câu hỏi phủ định xác nhận -> `Yes, just show your room key...`.', skillId: 'toeic.part2.negative-q', trapType: 'neg-q-polarity' },
  { id: 'cp1-p2-7', part: 2, audioText: 'How long has the west wing elevator been out of order?', prompt: '[Part 2 · 3 đáp án] Nghe "How long has the west wing elevator been out of order?":', options: ['Since early yesterday morning.', 'Take the stairs to the left.', 'Yes, I ordered spare parts.'], correctIndex: 0, explanation: '`How long` -> `Since early yesterday morning`.', skillId: 'toeic.part2.how-long', trapType: 'homonym-order' },
  { id: 'cp1-p2-8', part: 2, audioText: 'Could you verify whether the invoice totals match the estimate?', prompt: '[Part 2 · 3 đáp án] Nghe "Could you verify whether the invoice totals match the estimate?":', options: ['Sure, I’ll cross-check both spreadsheets right now.', 'Matches are kept in the kitchen.', 'Next Tuesday at three.'], correctIndex: 0, explanation: 'Nhờ vả -> đồng ý thực hiện ngay.', skillId: 'toeic.part2.request', trapType: 'homonym-match' },
  { id: 'cp1-p2-9', part: 2, audioText: 'We’re running low on visitor badges for the afternoon seminar.', prompt: '[Part 2 · 3 đáp án] Nghe "We’re running low on visitor badges for the afternoon seminar.":', options: ['Let’s print thirty temporary paper ones.', 'No, I ran five kilometers today.', 'Because the hallway was dark.'], correctIndex: 0, explanation: 'Trần thuật thiếu thẻ tên -> đề xuất in 30 thẻ giấy tạm.', skillId: 'toeic.part2.statement', trapType: 'homonym-run' },
  // P3 (2 groups x 3q = 6q)
  ...MT1_QUESTIONS.filter((q) => q.part === 3).map((q, idx) => ({ ...q, id: `cp1-p3a-${idx + 1}`, audioGroupId: 'cp1-g3a' })),
  ...MT2_QUESTIONS.filter((q) => q.part === 3).map((q, idx) => ({ ...q, id: `cp1-p3b-${idx + 1}`, audioGroupId: 'cp1-g3b' })),
  // P4 (2 groups x 3q = 6q)
  ...MT1_QUESTIONS.filter((q) => q.part === 4).map((q, idx) => ({ ...q, id: `cp1-p4a-${idx + 1}`, audioGroupId: 'cp1-g4a' })),
  ...MT2_QUESTIONS.filter((q) => q.part === 4).map((q, idx) => ({ ...q, id: `cp1-p4b-${idx + 1}`, audioGroupId: 'cp1-g4b' })),
  // P5 (8q)
  ...PART5_QUESTIONS.slice(18, 26).map((q, idx) => toMiniQ(q, `cp1-p5-${idx + 1}`)),
  // P6 (4q - Passage 3 Workshop)
  ...PART6_QUESTIONS.slice(8, 12).map((q, idx) => toMiniQ(q, `cp1-p6-${idx + 1}`)),
  // P7 (4q - Article #6)
  ...PART7_QUESTIONS.slice(16, 20).map((q, idx) => toMiniQ(q, `cp1-p7-${idx + 1}`)),
];

export const TOEIC_MINI_TEST_CATALOG: ToeicCatalogTest[] = [
  {
    id: TOEIC_MINI_TEST_01.id,
    title: TOEIC_MINI_TEST_01.title,
    subtitle: 'Bài kiểm tra nhanh 14 câu (10 phút) — Giữ nguyên chuẩn Pha A cho người mới bắt đầu',
    badge: 'Diagnostic · 14 câu',
    durationSeconds: TOEIC_MINI_TEST_01.durationSeconds,
    questions: TOEIC_MINI_TEST_01.questions,
  },
  {
    id: 'toeic-mt-b1-01',
    title: 'Mini-Test B1 #1 · Nền tảng Văn phòng & Nhân sự (28 câu)',
    subtitle: 'Part 2 chuẩn 3 đáp án A/B/C + Part 3/4 nghe cụm 3 câu + Part 5–6–7 thực chiến',
    badge: 'Mini-Test 1 · 28 câu',
    durationSeconds: 20 * 60,
    questions: MT1_QUESTIONS,
  },
  {
    id: 'toeic-mt-b1-02',
    title: 'Mini-Test B1 #2 · Tài chính, Kho vận & Hội nghị (28 câu)',
    subtitle: 'Tăng cường bẫy đồng âm Part 2 (3 đáp án), đơn kép Part 7 và hóa đơn/vận chuyển',
    badge: 'Mini-Test 2 · 28 câu',
    durationSeconds: 20 * 60,
    questions: MT2_QUESTIONS,
  },
  {
    id: 'toeic-cp-b1-01',
    title: 'Checkpoint B1 Tổng hợp · Đánh giá 0 → 550+ (40 câu)',
    subtitle: 'Mô phỏng thu nhỏ đủ 7 Part trong 30 phút — kiểm tra tổng lực Listening + Reading',
    badge: 'Checkpoint B1 · 40 câu',
    durationSeconds: 30 * 60,
    questions: CP_B1_QUESTIONS,
  },
];

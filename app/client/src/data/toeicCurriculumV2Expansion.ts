import type {
  CurriculumExercise,
  CurriculumLesson,
} from './curriculumData';

function mkToeicMcq(
  id: string,
  difficulty: 'easy' | 'medium' | 'hard',
  partLabel: string,
  title: string,
  prompt: string,
  options: [string, string, string, string],
  correctIndex: number,
  optionExplanations: [string, string, string, string],
  hint: string,
  takeaway: string,
  passage?: string
): CurriculumExercise {
  const letter = ['A', 'B', 'C', 'D'][correctIndex] || 'A';
  return {
    id,
    difficulty,
    title,
    prompt,
    hint,
    solutionMarkdown: `**Đáp án đúng: ${letter}.** ${optionExplanations[correctIndex]}`,
    mcqExercise: {
      partLabel,
      ...(passage ? { passage } : {}),
      options,
      correctIndex,
      optionExplanations,
      takeaway,
    },
  };
}

/**
 * +36 bài luyện bổ sung trực tiếp vào 12 bài TOEIC hiện có (3 câu / bài),
 * chú trọng các bẫy thực chiến từ Master Spec V2: IPA/Reduced forms, Skip & Recover Part 3-4,
 * Paraphrase Part 7, Collocations & quản lý 75 phút Reading.
 */
export const TOEIC_LESSON_EXTRA_MCQS: Record<string, CurriculumExercise[]> = {
  'toeic-01-tenses-svo': [
    mkToeicMcq(
      'toeic-01-v2-q5',
      'easy',
      'Part 5 · S-V-O & Chủ ngữ thật',
      'Bẫy chủ ngữ đứng trước cụm giới từ "along with"',
      'The regional director, along with three senior engineers from Hanoi, ______ scheduled to tour the assembly plant tomorrow.',
      ['are', 'were', 'is', 'have been'],
      2,
      [
        'Sai: "along with..." chỉ là cụm bổ sung kẹp giữa hai dấu phẩy, không biến chủ ngữ thành số nhiều.',
        'Sai: Có dấu hiệu "tomorrow" (lịch trình sắp tới), không dùng quá khứ "were".',
        'Đúng: Chủ ngữ chính là danh từ số ít "The regional director" + "scheduled to..." mang nghĩa tương lai gần -> dùng "is".',
        'Sai: Sai cả về số ít và thì với "tomorrow".',
      ],
      'Che đi cụm nằm giữa hai dấu phẩy ", along with ... ," để nhìn thấy chủ ngữ chính.',
      'Các cụm `along with / as well as / together with + N` KHÔNG làm đổi số ít/nhiều của Chủ ngữ đầu câu.'
    ),
    mkToeicMcq(
      'toeic-01-v2-q6',
      'medium',
      'Part 5 · Hiện tại hoàn thành',
      'Dấu hiệu "Since + mốc thời gian quá khứ"',
      'Since Ms. Linh took over as logistics coordinator in 2024, on-time delivery rates ______ by nearly 18 percent.',
      ['rose', 'rise', 'have risen', 'will rise'],
      2,
      [
        'Sai: Mệnh đề sau "Since + Quá khứ đơn" diễn tả quá trình kéo dài đến hiện tại, không dùng quá khứ đơn.',
        'Sai: Thì hiện tại đơn chỉ thói quen chung, không phản ánh mốc "Since 2024".',
        'Đúng: Công thức chuẩn `Since + S + V(quá khứ đơn), S + have/has + V3/ed`.',
        'Sai: Không khớp ngữ cảnh thành quả đã đạt từ 2024 đến nay.',
      ],
      'Tìm cặp liên từ – thì cố định đi kèm với `Since + mốc quá khứ`.',
      '`Since + Mệnh đề Quá khứ đơn` $\\Rightarrow$ Mệnh đề chính chia **Hiện tại hoàn thành**.'
    ),
    mkToeicMcq(
      'toeic-01-v2-q7',
      'medium',
      'Part 5 · Tương lai hoàn thành',
      'Mốc "By the end of + tương lai"',
      'By the end of next quarter, the IT team ______ migrating all legacy databases to the cloud server.',
      ['completed', 'will have completed', 'completes', 'was completing'],
      1,
      [
        'Sai: Thời điểm là "next quarter" (tương lai), không dùng quá khứ.',
        'Đúng: `By the time / By + mốc tương lai` đi với Tương lai hoàn thành (`will have + V3`).',
        'Sai: Thiếu ý nhấn mạnh "sẽ hoàn tất trước một mốc trong tương lai".',
        'Sai: Thì quá khứ tiếp diễn.',
      ],
      'Nhìn cụm giới từ chỉ hạn chót tương lai ở đầu câu: `By the end of next quarter`.',
      '`By + mốc quá khứ` $\\Rightarrow$ `had V3`; `By + mốc tương lai` $\\Rightarrow$ `will have V3`.'
    ),
  ],
  'toeic-02-parts-of-speech-part5': [
    mkToeicMcq(
      'toeic-02-v2-q5',
      'easy',
      'Part 5 · Từ loại 5 giây',
      'Trạng từ bổ nghĩa Phân từ đóng vai trò Tính từ',
      'Our flagship accounting app offers a ______ designed dashboard that even first-time users can navigate easily.',
      ['care', 'careful', 'carefully', 'carefulness'],
      2,
      [
        'Sai: Danh từ/động từ nguyên mẫu.',
        'Sai: Tính từ không đứng trước để bổ nghĩa cho phân từ tính từ "designed".',
        'Đúng: Cấu trúc vàng `a/an + Adv (carefully) + V3/Adj (designed) + N (dashboard)`.',
        'Sai: Danh từ chỉ tính chất.',
      ],
      'Nhìn ngay sau chỗ trống là phân từ `designed` (được thiết kế), đứng trước danh từ `dashboard`.',
      'Giữa mạo từ `a/the` và một phân từ/tính từ (`designed / updated / reliable`) luôn điền **Trạng từ (-ly)**.'
    ),
    mkToeicMcq(
      'toeic-02-v2-q6',
      'medium',
      'Part 5 · Ngoại lệ đuôi -ly',
      'Tính từ đuôi -ly đứng trước Danh từ',
      'Employees receive a ______ allowance of $120 to cover high-speed home internet expenses.',
      ['month', 'monthly', 'months', 'monthlong'],
      1,
      [
        'Sai: Không dùng danh từ đơn làm định ngữ ở đây thay cho tính từ chỉ tần suất chuẩn.',
        'Đúng: `monthly`, `weekly`, `timely`, `costly` tuy có đuôi `-ly` nhưng là **Tính từ** bổ nghĩa cho danh từ `allowance`.',
        'Sai: Danh từ số nhiều không đứng sau mạo từ số ít `a`.',
        'Sai: Sai nghĩa ("kéo dài suốt 1 tháng"), không đi với phụ cấp định kỳ.',
      ],
      'Nhớ các từ đuôi `-ly` thực chất là Tính từ hay gặp trong công sở TOEIC.',
      'Nằm lòng nhóm 5 Tính từ đuôi `-ly` kinh điển: `timely, costly, monthly, weekly, friendly`.'
    ),
    mkToeicMcq(
      'toeic-02-v2-q7',
      'medium',
      'Part 5 · Danh từ ghép & Sở hữu',
      'Cụm Danh từ chỉ số lượng / kết cấu N + N',
      'All reimbursement forms require a supervisor\'s ______ before the finance office issues payment.',
      ['approve', 'approval', 'approved', 'approving'],
      1,
      [
        'Sai: Động từ nguyên mẫu.',
        'Đúng: Sau sở hữu cách `supervisor\'s` bắt buộc là Danh từ (`approval` - sự phê duyệt).',
        'Sai: Phân từ / động từ quá khứ.',
        'Sai: V-ing không phù hợp bằng danh từ gốc sẵn có `approval`.',
      ],
      'Sau dấu sở hữu cách `\'s` luôn cần loại từ nào? Nhớ đuôi danh từ đặc biệt `-al`.',
      'Cẩn thận các Danh từ đuôi `-al`: `approval, renewal, proposal, arrival, dismissal, withdrawal`.'
    ),
  ],
  'toeic-03-phonetics-part1-part2': [
    mkToeicMcq(
      'toeic-03-v2-q4',
      'easy',
      'Track A · Reduced Forms Nghe',
      'Nhận diện âm nuốt thực tế trong hội thoại công sở',
      'Trong audio Part 2/3 nói nhanh: *"We shood-uh confirmed the venue earlier — did-ja email Mr. Park?"*. Hai cụm gạch chân thực chất là gì?',
      [
        'would like / do you',
        'should have / did you',
        'should not / could you',
        'could have / had you',
      ],
      1,
      [
        'Sai: "would like" đọc gọn gần "wudda / wood-like", không có âm "sh".',
        'Đúng: `should have` nuốt thành `/ˈʃʊd.ə/` (*shood-uh*); `did you` nối âm `/d/` + `/j/` thành `/ˈdɪdʒ.ə/` (*did-ja*).',
        'Sai: Phủ định "shouldn\'t" vẫn bật âm `n` hoặc âm tắc `/t/`.',
        'Sai: "could have" bắt đầu bằng âm `/k/`.',
      ],
      'Tách âm đầu: `shood` = `should`, `-uh` = `have`; `did` + `ya/you` = `didja`.',
      'Luyện tai quen với 5 cặp Reduced Forms: `gonna, wanna, gotcha, shoulda (should have), didja (did you)`.'
    ),
    mkToeicMcq(
      'toeic-03-v2-q5',
      'easy',
      'Part 1 · Bẫy tả tranh vật',
      'Tránh bẫy "is being + V3" khi không có người',
      'Tranh Part 1 chụp một phòng họp trống trơn: ghế xếp ngay ngắn quanh bàn, không có ai trong ảnh. Phương án nào ĐÚNG về ngữ pháp & hình ảnh?',
      [
        'Chairs are being arranged around a conference table.',
        'The conference room is being cleaned by the staff.',
        'Chairs have been positioned around a table.',
        'Several people are gathering in the meeting room.',
      ],
      2,
      [
        'Sai: "are being arranged" diễn tả hành động ĐANG diễn ra (phải thấy người đang bê ghế).',
        'Sai: Không thấy nhân viên nào trong ảnh.',
        'Đúng: Trạng thái hoàn tất không có người $\\Rightarrow$ dùng Bị động hoàn thành (`have been + V3`) hoặc Bị động đơn (`are arranged`).',
        'Sai: Không có người.',
      ],
      'Không có người trong tranh $\\Rightarrow$ loại mọi câu có `being + V3` hoặc `people`.',
      'Mẹo 3 giây Part 1: Tranh chỉ có đồ vật $\\Rightarrow$ gạch ngay câu có `being + V3`.'
    ),
    mkToeicMcq(
      'toeic-03-v2-q6',
      'medium',
      'Part 2 · Câu trả lời gián tiếp',
      'Loại bẫy lặp từ & chọn câu trả lời vòng chuẩn 650+',
      'Audio Part 2: *"Where did they move the printer supplies?"* — Câu trả lời nào ĐÚNG chuẩn tự nhiên?',
      [
        'Yes, the supply room was moved last week.',
        'Actually, I was out of the office when they reorganized the storage.',
        'Yes, print twenty copies for me please.',
        'Because the paper cost too much.',
      ],
      1,
      [
        'Sai: Câu hỏi `Where` (Wh-question) KHÔNG bao giờ trả lời bằng `Yes/No`, lại dính bẫy lặp chữ `supply/moved`.',
        'Đúng: Câu trả lời kiểu "Tôi không biết / Tôi không có mặt lúc đó" là mẫu đáp án gián tiếp xuất hiện cực dày ở Part 2.',
        'Sai: Lặp từ `print` + trả lời `Yes`.',
        'Sai: `Because` dùng trả lời `Why`, không trả lời `Where`.',
      ],
      'Câu hỏi bắt đầu bằng `Where` nên loại ngay các câu mở bằng `Yes/No` hoặc `Because`.',
      'Part 2: Câu hỏi `Wh-` $\\Rightarrow$ gạch `Yes/No`. Câu `I was away / Ask Ms. Lan / Check the handbook` luôn là đáp án an toàn.'
    ),
  ],
  'toeic-04-relative-passive': [
    mkToeicMcq(
      'toeic-04-v2-q5',
      'medium',
      'Part 5 · Rút gọn mệnh đề quan hệ',
      'Chủ động (V-ing) vs Bị động (V3/ed)',
      'Passengers ______ on Flight 408 to Osaka should proceed immediately to Gate 19.',
      ['board', 'boarding', 'boarded', 'to be boarded'],
      1,
      [
        'Sai: Câu đã có động từ chính "should proceed", không thể đặt động từ chia thì `board` ngay sau chủ ngữ.',
        'Đúng: Rút gọn mệnh đề quan hệ chủ động (`who are boarding / who board`) $\\Rightarrow$ `boarding` (đã có tân ngữ "on Flight 408" hoặc tự thân hành khách tự lên máy bay).',
        'Sai: Hành khách là chủ thể tự bước lên máy bay (chủ động), không dùng bị động `boarded`.',
        'Sai: Không đúng cấu trúc miêu tả hành khách hiện tại.',
      ],
      'Tìm động từ chính của câu (`should proceed`) trước, rồi xét hành khách chủ động hay bị động lên tàu bay.',
      'Câu có sẵn động từ chính $\\Rightarrow$ chỗ trống bổ nghĩa cho danh từ thường là **V-ing (chủ động)** hoặc **V3/ed (bị động)**.'
    ),
    mkToeicMcq(
      'toeic-04-v2-q6',
      'medium',
      'Part 5 · Đại từ quan hệ có giới từ',
      'Bẫy whom / which đi sau giới từ',
      'The consulting firm ______ we outsourced our payroll audit delivered its preliminary report ahead of schedule.',
      ['to that', 'to which', 'which', 'whom'],
      1,
      [
        'Sai: Giới từ KHÔNG bao giờ đứng ngay trước `that` (`to that` là sai ngữ pháp tiếng Anh chuẩn).',
        'Đúng: Động từ `outsource X to [firm]` (chỉ công ty/tổ chức dùng `which`), đưa giới từ `to` lên trước thành `to which`.',
        'Sai: Thiếu giới từ `to` đi kèm `outsource ... to`.',
        'Sai: `whom` chỉ dùng cho người; hơn nữa thiếu giới từ `to`.',
      ],
      'Kiểm tra xem `firm` là vật/tổ chức và động từ `outsource [task] ___ [firm]` cần giới từ nào.',
      'Giới từ + Đại từ quan hệ: chỉ người dùng `prep + whom`, chỉ vật/tổ chức dùng `prep + which` (CẤM dùng `prep + that`).'
    ),
    mkToeicMcq(
      'toeic-04-v2-q7',
      'medium',
      'Part 5 · Sở hữu "whose"',
      'Cấu trúc Danh từ + whose + Danh từ',
      'Applicants ______ credentials have not yet been verified will receive an automated reminder by e-mail.',
      ['who', 'whom', 'whose', 'which'],
      2,
      [
        'Sai: Sau `who` thường là động từ, nhưng ở đây có danh từ `credentials` ("hồ sơ của ứng viên").',
        'Sai: `whom` thay thế cho tân ngữ, không mang nghĩa sở hữu.',
        'Đúng: `Applicants whose credentials...` = hồ sơ (credentials) thuộc về các ứng viên (Applicants).',
        'Sai: `which` dùng cho vật.',
      ],
      'Xét mối quan hệ sở hữu giữa 2 danh từ hai bên chỗ trống (`Applicants` và `credentials`).',
      'Thấy mẫu `[Danh từ 1] + ___ + [Danh từ 2 không có a/the]` mang nghĩa "Danh từ 2 của Danh từ 1" $\\Rightarrow$ chọn ngay `whose`.'
    ),
  ],
  'toeic-05-conjunctions-part6': [
    mkToeicMcq(
      'toeic-05-v2-q5',
      'easy',
      'Part 5 · Liên từ vs Giới từ',
      'Phân biệt Although và Despite / In spite of',
      '______ the strict deadline imposed by the client, the design team finalized every mockup two days early.',
      ['Although', 'Even though', 'Despite', 'Whereas'],
      2,
      [
        'Sai: `Although` cần cả mệnh đề (`S + V`), còn sau chỗ trống chỉ là cụm danh từ "the strict deadline (imposed by...)".',
        'Sai: Tương tự, cần `S + V`.',
        'Đúng: `Despite + Cụm Danh từ / V-ing`! Chú ý chữ `imposed` chỉ là phân từ rút gọn bổ nghĩa cho `deadline`, KHÔNG phải động từ chia thì chính của mệnh đề.',
        'Sai: `Whereas` là liên từ nối 2 mệnh đề đối lập.',
      ],
      'Kiểm tra xem `imposed` là động từ chia thì hay phân từ bị động rút gọn (`which was imposed`).',
      'Cẩn thận bẫy Part 5 kinh điển: `Cụm N + V3 rút gọn` vẫn là **Cụm Danh từ** $\\Rightarrow$ dùng Giới từ (`Despite / Because of / Due to`).'
    ),
    mkToeicMcq(
      'toeic-05-v2-q6',
      'medium',
      'Part 6 · Điền câu theo mạch văn',
      'Chọn câu nối giữ mạch logic đoạn thông báo',
      'Đoạn Email (Part 6): *"Starting Monday, the third-floor printer room will be closed for electrical rewiring. ______. Please send any urgent print jobs to the reception desk on Floor 1."*',
      [
        'The warranty on the old scanner expired last October.',
        'During this three-day renovation, all floor devices will be offline.',
        'Receptionists usually take lunch between noon and one o\'clock.',
        'We decided to hire three additional engineers for the summer.',
      ],
      1,
      [
        'Sai: Nói về bảo hành máy scan cũ từ tháng 10 năm ngoái — lệch chủ đề.',
        'Đúng: Giải thích hệ quả của việc sửa điện ("trong 3 ngày cải tạo này, máy tầng 3 tắt hết") làm cầu nối trực tiếp sang câu yêu cầu gửi in xuống Tầng 1.',
        'Sai: Lịch ăn trưa của lễ tân không liên quan tới hướng dẫn in ấn khẩn cấp.',
        'Sai: Tuyển thêm kỹ sư mùa hè không ăn nhập mạch email.',
      ],
      'Đọc kỹ câu trước ("đóng cửa phòng máy in để đi lại dây điện") và câu sau ("vui lòng gửi lệnh in xuống Tầng 1").',
      'Câu điền Part 6 luôn phải bám sát **cả câu trước (nguyên nhân) lẫn câu sau (hệ quả/hành động)**.'
    ),
    mkToeicMcq(
      'toeic-05-v2-q7',
      'medium',
      'Part 5 · Nghĩa Liên từ',
      'Phân biệt Provided that (miễn là) và Unless (trừ khi)',
      'Employees may work remotely on Fridays ______ all weekly sprint tickets have been updated by Thursday 5 P.M.',
      ['unless', 'provided that', 'otherwise', 'nevertheless'],
      1,
      [
        'Sai: Nếu dùng `unless` ("trừ khi đã cập nhật hết mới được làm từ xa") sẽ ngược nghĩa hoàn toàn.',
        'Đúng: `provided that / as long as` = miễn là / với điều kiện là.',
        'Sai: `otherwise` ("nếu không thì") đứng sau dấu phẩy/chấm phẩy với kết quả trái ngược.',
        'Sai: `nevertheless` ("tuy nhiên") là trạng từ nối.',
      ],
      'Dịch nhanh quan hệ điều kiện giữa vế 1 ("được làm remote thứ Sáu") và vế 2 ("đã cập nhật ticket trước thứ Năm").',
      'Nhóm liên từ điều kiện hay thi 650+: `provided (that) = as long as` (miễn là), `unless = if ... not` (trừ khi).'
    ),
  ],
  'toeic-06-part7-single-passage': [
    mkToeicMcq(
      'toeic-06-v2-q4',
      'medium',
      'Part 7 · Paraphrase từ đồng nghĩa',
      'Đọc thông báo tuyển dụng & nhận diện câu chuyển nghĩa',
      'What is stated as a requirement for the Data Analyst position?',
      [
        'Five years of experience managing retail stores',
        'Proficiency in database querying tools',
        'Willingness to travel internationally every week',
        'A doctoral degree in applied physics',
      ],
      1,
      [
        'Sai: Bài ghi "at least two years in business analytics" — không phải 5 năm quản lý cửa hàng.',
        'Đúng: Trong bài viết "strong command of SQL and PostgreSQL" — được Paraphrase thành "Proficiency in database querying tools".',
        'Sai: Bài chỉ nói "occasional client visits within the city".',
        'Sai: Chỉ yêu cầu Bachelor\'s degree.',
      ],
      'Tìm cặp từ đồng nghĩa giữa đoạn thông báo và 4 đáp án (`SQL` $\\leftrightarrow$ `database querying`).',
      'Trong Part 7, đáp án đúng hiếm khi lặp nguyên từ khóa trong bài mà luôn được **Paraphrase** sang nhóm từ tương đương.',
      '**Job Opening · Data Analyst (Horizon Logistics)**\nCandidates should hold a Bachelor\'s degree in Computer Science, Statistics, or a related field, with at least two years of experience in business analytics. A **strong command of SQL and PostgreSQL** is essential for daily reporting. Occasional client visits within the city may be required.'
    ),
    mkToeicMcq(
      'toeic-06-v2-q5',
      'medium',
      'Part 7 · Câu hỏi NOT / EXCEPT',
      'Quét phương pháp loại trừ cho câu hỏi phủ định',
      'Which of the following is NOT listed as a benefit for conference pass holders?',
      [
        'Access to recorded keynote sessions',
        'Complimentary lunch vouchers',
        'Reserved hotel accommodation',
        'Printed workshop materials',
      ],
      2,
      [
        'Sai: Có trong bài ("on-demand video replays of all keynotes").',
        'Sai: Có trong bài ("daily buffet lunch passes").',
        'Đúng: Bài viết rõ khách tham dự tự đặt khách sạn theo mã giảm giá ("attendees arrange their own lodging"), KHÔNG bao gồm phòng khách sạn sẵn trong vé.',
        'Sai: Có trong bài ("printed seminar workbooks").',
      ],
      'Dùng ngón tay dò đối chiếu 3 phương án CÓ xuất hiện trong đoạn văn rồi gạch đi.',
      'Câu hỏi `NOT / EXCEPT`: tuyệt đối đừng chọn theo trí nhớ — hãy kiểm chứng đủ **3 phương án đúng có trong bài** để loại trừ chắc chắn 100%.',
      '**Annual FinTech Summit · Registration Notice**\nYour full pass includes printed seminar workbooks, daily buffet lunch passes, and 60-day access to on-demand video replays of all keynotes. Note that attendees arrange their own lodging, though a 15% partner discount is offered at the Grand River Hotel.'
    ),
    mkToeicMcq(
      'toeic-06-v2-q6',
      'medium',
      'Part 7 · Đọc mục đích Email',
      'Tránh bẫy nhìn câu đầu mà bỏ qua yêu cầu chính',
      'Why did Mr. Tran write the e-mail?',
      [
        'To cancel an upcoming equipment lease',
        'To request an updated price quote for additional licenses',
        'To complain about slow internet installation',
        'To invite Ms. Sato to an annual trade show',
      ],
      1,
      [
        'Sai: Không phải hủy thuê thiết bị.',
        'Đúng: Dù câu 1 khen dịch vụ ổn định, câu mục đích cốt lõi ("Could you send us a revised quotation covering 25 extra seats?") là xin báo giá bổ sung cho 25 tài khoản mới.',
        'Sai: Không phàn nàn về mạng.',
        'Sai: Không đề cập hội chợ thương mại.',
      ],
      'Tập trung vào câu chứa động từ yêu cầu (`Could you...`, `Please send...`, `I am writing to...`).',
      'Câu hỏi "What is the purpose of this email?": thường nằm trong **2 câu đầu hoặc ngay câu mở đầu đoạn 2**.',
      '**To:** A. Sato <sato@cloudgrid.io>\n**From:** H. Tran <htran@viettune.vn>\n**Subject:** Enterprise Plan Expansion\nThank you for setting up our initial 40 accounts smoothly last month. Since our engineering team is expanding next Monday, **could you send us a revised quotation covering 25 extra user seats** by Friday afternoon?'
    ),
  ],
  'toeic-07-part3-part4-traps': [
    mkToeicMcq(
      'toeic-07-v2-q4',
      'medium',
      'Part 3-4 · Kỷ luật Skip & Recover',
      'Xử lý khẩn cấp khi lỡ mất câu đầu tiên trong đoạn',
      'Trong phòng thi Part 3, đoạn hội thoại vừa chạy qua nhưng bạn bị lỡ mất thông tin của Câu 32 (câu 1 trong cụm 3 câu). Cách xử lý tốt nhất để cứu Câu 33 và 34 là gì?',
      [
        'Dừng lại 15 giây cố nhớ lại xem người nói vừa nói gì ở câu 32',
        'Bỏ hẳn Câu 32 (chấp nhận mất tối đa 1 câu), dồn ngay ánh mắt xuống từ khóa của Câu 33 & 34 rồi giữ nhịp 8 giây đọc trước cho cụm 35-37 kế tiếp',
        'Nghe nốt hết đoạn rồi mới đọc câu hỏi 33-34',
        'Khoanh bừa cả 3 câu 32, 33, 34 để dành sức cho đoạn sau',
      ],
      1,
      [
        'Sai: Mải nghĩ lại câu 32 sẽ làm bạn mù thông tin toàn bộ câu 33, 34 và kéo sập luôn cụm 35-37!',
        'Đúng: Quy tắc sống còn **Skip & Recover**: mất 1 câu nhỏ không sao, bảo toàn 2 câu còn lại + 8 giây đọc trước cụm kế tiếp giữ vững điểm Listening 420+.',
        'Sai: Nghe mù không biết câu hỏi đang hỏi gì rất dễ quên chi tiết.',
        'Sai: Bỏ luôn cả 2 câu dễ phía sau là lãng phí điểm nặng.',
      ],
      'Nguyên tắc "cắt lỗ" ngay lập tức để không kéo sập dây chuyền (domino).',
      '**Skip & Recover Part 3–4:** Lỡ 1 câu $\\Rightarrow$ khoanh tạm 1 đáp án và chuyển mắt NGAY sang câu tiếp theo trong 1 giây.'
    ),
    mkToeicMcq(
      'toeic-07-v2-q5',
      'hard',
      'Part 3-4 · Bẫy đổi ý (Self-correction)',
      'Bẫy người nói nhắc tới 2–3 lựa chọn rồi mới chốt',
      'Transcript Part 4: *"Our training was originally booked for Room 204. Because the projector there is out of order, we planned to move to Room 310 — oh wait, Marketing just reserved 310, so please head straight to Auditorium B instead."* Học viên nên đi phòng nào?',
      ['Room 204', 'Room 310', 'Auditorium B', 'Marketing Office'],
      2,
      [
        'Sai: Máy chiếu ở Room 204 bị hỏng.',
        'Sai: Room 310 đã bị phòng Marketing đặt mất rồi ("oh wait...").',
        'Đúng: Trong Part 3–4, hễ nghe các từ lật kèo `oh wait / actually / instead / unfortunately`, đáp án thật nằm ngay SAU từ đó!',
        'Sai: Marketing là bộ phận đặt Room 310, không phải nơi học.',
      ],
      'Lắng nghe các từ tín hiệu đảo ngược ý ở cuối câu (`actually, wait, instead`).',
      'Bẫy kinh điển Part 3–4: Không dừng tai ngay khi mới nghe từ khóa đầu tiên — phải nghe hết cụm `actually / wait / instead`.'
    ),
    mkToeicMcq(
      'toeic-07-v2-q6',
      'medium',
      'Part 3-4 · Câu hỏi ngụ ý trong ngoặc kép',
      'Hiểu ý nghĩa ẩn câu nói "That makes two of us"',
      'Câu hỏi Part 3: *What does the woman mean when she says, "Tell me about it!"* sau khi đồng nghiệp than rằng phần mềm kế toán mới chạy quá chậm và rối?',
      [
        'She wants instructions on how to install the software.',
        'She completely agrees that the new software is frustrating.',
        'She already reported the issue to IT twice.',
        'She prefers writing reports by hand.',
      ],
      1,
      [
        'Sai: Bẫy dịch đen chữ "Tell me" ("Hãy kể cho tôi nghe").',
        'Đúng: Thành ngữ nói `"Tell me about it!"` hoặc `"That makes two of us."` nghĩa là **"Tôi đồng cảm / công nhận chuẩn luôn, tôi cũng thấy y như vậy!"**',
        'Sai: Không đề cập việc đã báo IT 2 lần.',
        'Sai: Suy diễn quá xa.',
      ],
      'Thành ngữ giao tiếp `"Tell me about it!"` không phải xin kể lể mà là đồng tình cảm xúc.',
      'Học thuộc 6 thành ngữ câu nói ngụ ý Part 3: `Tell me about it` (công nhận quá đúng), `Better late than never`, `I wouldn\'t count on it` (đừng trông chờ), `You can say that again` (tán thành hoàn toàn).'
    ),
  ],
  'toeic-08-part7-double-triple': [
    mkToeicMcq(
      'toeic-08-v2-q4',
      'hard',
      'Part 7 · Double Passage Cross-check',
      'Đối chiếu Bảng giá + Hóa đơn kiểm tra lỗi tính phí',
      'Based on the service chart and the customer receipt, how much should Ms. Ngo actually have been charged?',
      ['$45', '$55', '$60', '$75'],
      1,
      [
        'Sai: $45 là mức phí cho 12 trang chuẩn chưa cộng 2 trang phụ thu ($5/trang).',
        'Đúng: Phí gốc gói Express (up to 10 pages) = $45; 2 trang thêm x $5 = $10 -> Tổng đúng là **$55** (chứng tỏ trên hóa đơn $75 bị tính thừa mất $20!).',
        'Sai: Nếu tính 3 trang thêm mới là $60.',
        'Sai: $75 là số tiền sai bị thu trên hóa đơn cần khiếu nại.',
      ],
      'Đọc chéo 2 bảng: lấy số trang thực tế trên Biên lai (`12 pages`) đối chiếu vào bảng giá ở Thông báo 1.',
      'Câu hỏi nối 2–3 đoạn (Cross-reference): một đoạn cho **quy tắc/bảng giá**, đoạn kia cho **dữ kiện cá nhân** — phải ghép cả hai mới ra số.',
      '**Document 1 · PrintHub Rate Card**\nExpress Color Binding (up to 10 pages): **$45 flat fee**. Each extra page above 10: **+$5/page**.\n\n**Document 2 · Customer Receipt #884**\nCustomer: M. Ngo | Plan: Express Color Binding | Total pages printed: **12 pages** | Billed Amount: **$75**.'
    ),
    mkToeicMcq(
      'toeic-08-v2-q5',
      'medium',
      'Part 7 · Triple Passage Suy luận',
      'Tìm thời điểm thích hợp nhất cho người gửi',
      'Based on the schedule and email, on which day can Mr. Patel join the briefing without rescheduling his client call?',
      ['Tuesday', 'Wednesday', 'Thursday', 'Friday'],
      2,
      [
        'Sai: Thứ Ba có cuộc gọi với khách hàng ở Tokyo lúc 10:00 trùng giờ họp.',
        'Sai: Thứ Tư ông Patel đi công tác ngoài văn phòng cả sáng.',
        'Đúng: Lịch tuần cho thấy buổi họp briefing chỉ diễn ra vào Thứ Ba và Thứ Năm 10:00; Thứ Ba bị kẹt client call nên **Thứ Năm (Thursday)** là ngày duy nhất hợp lệ.',
        'Sai: Thứ Sáu không có lịch briefing.',
      ],
      'Loại trừ từng ngày vướng lịch trong ghi chú email.',
      'Gặp Triple Passage: đừng cố đọc thuộc lòng cả 3 đoạn ngay — hãy đọc **câu hỏi trước** để biết chỉ cần ghép 2 chi tiết nào.',
      '**Memo 1:** Mandatory Safety Briefings run **Tuesday and Thursday at 10:00 A.M.**\n**Email from R. Patel:** I am out of town all Wednesday morning, and I have a standing Tokyo client call every Tuesday from 9:45 to 11:00 A.M.'
    ),
    mkToeicMcq(
      'toeic-08-v2-q6',
      'hard',
      'Part 7 · Từ đồng nghĩa ngữ cảnh',
      'Đoán nghĩa từ "step" trong ngữ cảnh hướng dẫn kỹ thuật',
      'In the sentence *"Staff are urged to report suspicious links — this single step can prevent a network breach"*, the word **"step"** is closest in meaning to:',
      ['stair', 'measure', 'footpace', 'stage of growth'],
      1,
      [
        'Sai: Nghĩa đen "bậc thang".',
        'Đúng: `step` ở đây đồng nghĩa với `measure / action` (biện pháp / hành động phòng ngừa).',
        'Sai: Bước chân vật lý.',
        'Sai: Không chỉ giai đoạn tăng trưởng.',
      ],
      'Thay lần lượt 4 đáp án vào chỗ chữ `"this single ___ can prevent a network breach"`.',
      'Câu hỏi từ vựng Part 7: LUÔN thử lắp đáp án ngược lại vào đúng câu gốc để kiểm tra độ trôi nghĩa.'
    ),
  ],
  'toeic-09-business-collocations': [
    mkToeicMcq(
      'toeic-09-v2-q5',
      'medium',
      'Part 5-6 · Collocation Công sở',
      'Cụm động từ cố định với "compliance" (tuân thủ)',
      'All overseas suppliers must ______ strict environmental compliance guidelines before renewing annual contracts.',
      ['adhere to', 'listen', 'comply', 'approve for'],
      0,
      [
        'Đúng: `adhere to + guidelines/rules` = tuân thủ nghiêm ngặt quy định.',
        'Sai: Thiếu giới từ `to` và sai sắc thái nghĩa.',
        'Sai: `comply` PHẢI đi kèm giới từ `with` (`comply with`), không đứng trơ.',
        'Sai: Không dùng giới từ `for`.',
      ],
      'Kiểm tra xem sau chỗ trống KHÔNG có giới từ `with` hay `to`.',
      'Nhớ cặp đồng nghĩa hay bẫy giới từ nhất Part 5: `comply WITH = adhere TO = abide BY` (đều nghĩa là tuân thủ).'
    ),
    mkToeicMcq(
      'toeic-09-v2-q6',
      'medium',
      'Part 5 · Từ dễ nhầm công sở',
      'Phân biệt complementary vs complimentary',
      'Every attendee registering before May 1 will receive a ______ digital copy of the annual market forecast.',
      ['complementary', 'complimentary', 'comparable', 'competitive'],
      1,
      [
        'Sai: `complementary` (chữ `e`) = bổ sung cho nhau (như 2 màu bù trừ).',
        'Đúng: `complimentary` (chữ `i`) = miễn phí tặng kèm (`complimentary gift / breakfast / copy`).',
        'Sai: `comparable` = có thể so sánh / tương đương.',
        'Sai: `competitive` = có tính cạnh tranh.',
      ],
      'Chú ý chữ `e` vs `i`: cái nào mang nghĩa "biếu tặng miễn phí"?',
      'Mẹo nhớ: **ComplImentary = frEE? Không — chữ I như "gIft" (quà tặng miễn phí)**; `complEmentary` = `Extra` (bổ trợ).'
    ),
    mkToeicMcq(
      'toeic-09-v2-q7',
      'hard',
      'Part 5 · Cụm giới từ đặc biệt',
      'Phân biệt "in accordance with" & "regardless of"',
      'Bonus payouts are distributed fairly ______ each employee\'s individual performance metrics rather than tenure.',
      ['in spite of', 'in accordance with', 'in addition to', 'prior to'],
      1,
      [
        'Sai: Mang nghĩa nhượng bộ ("mặc dù").',
        'Đúng: `in accordance with` = phù hợp theo / căn cứ đúng theo (bộ tiêu chí).',
        'Sai: "bên cạnh / thêm vào đó".',
        'Sai: "trước khi".',
      ],
      'Dựa vào cấu trúc "phân bổ thưởng ___ chỉ số hiệu suất cá nhân chứ không dựa vào thâm niên".',
      '4 cụm giới từ 3 chữ hay xuất hiện ở mốc 750+: `in accordance with` (theo đúng), `on behalf of` (thay mặt), `in light of` (xét thấy), `with a view to` (nhằm mục đích).'
    ),
  ],
  'toeic-10-advanced-grammar-800': [
    mkToeicMcq(
      'toeic-10-v2-q5',
      'hard',
      'Part 5 · Thức giả định 800+',
      'Cấu trúc It is imperative / vital that + S + V nguyên mẫu',
      'It is imperative that the server administrator ______ the security patch prior to tonight\'s scheduled maintenance.',
      ['applies', 'applied', 'apply', 'applying'],
      2,
      [
        'Sai: Dễ mắc bẫy chia số ít `applies` theo "the server administrator" nhưng đây là Thức giả định!',
        'Sai: Không lùi về quá khứ.',
        'Đúng: `It is imperative / essential / vital / mandatory + that + S + (should) + V nguyên mẫu không to` -> chọn `apply`!',
        'Sai: V-ing không làm vị ngữ trong mệnh đề `that`.',
      ],
      'Nhìn tính từ chỉ sự cấp thiết ở đầu câu: `It is imperative that...`.',
      'Mẹo 3 giây 800+: Thấy `suggest / insist / recommend / urgent / imperative / vital + that + S + ___` $\\Rightarrow$ chọn **V nguyên mẫu** (hoặc `be + V3` nếu bị động).'
    ),
    mkToeicMcq(
      'toeic-10-v2-q6',
      'hard',
      'Part 5 · Đảo ngữ điều kiện loại 3',
      'Đảo ngữ "Had + S + V3" thay cho "If + S + had V3"',
      '______ the warehouse shipped the components two hours earlier, the assembly line would not have halted.',
      ['If', 'Had', 'Should', 'Were'],
      1,
      [
        'Sai: Nếu dùng `If` thì trợ động từ `had` phải đứng SAU chủ ngữ (`If the warehouse had shipped...`).',
        'Đúng: Đảo ngữ câu điều kiện loại 3: `Had + S (the warehouse) + V3 (shipped)..., S + would have V3`.',
        'Sai: `Should` là đảo ngữ loại 1 (`V nguyên mẫu`, phía sau không dùng `would have V3`).',
        'Sai: `Were` là đảo ngữ loại 2 (`Were + S + to V / Adj`).',
      ],
      'Chủ ngữ `the warehouse` đứng ngay trước động từ `shipped` -> thiếu `had` ở phía trước để hoàn thành quá khứ hoàn thành.',
      'Đảo ngữ điều kiện TOEIC: **Loại 1:** `Should + S + V`; **Loại 2:** `Were + S + to V`; **Loại 3:** `Had + S + V3`.'
    ),
    mkToeicMcq(
      'toeic-10-v2-q7',
      'hard',
      'Part 5 · Cụm danh từ phân tách "such...that / so...that"',
      'Phân biệt such + (a/an) + Adj + N với so + Adj',
      'The new packaging material proved ______ durable that zero shipping damage claims were filed last month.',
      ['such', 'so', 'too', 'very'],
      1,
      [
        'Sai: `such` phải đi theo sau bởi Danh từ (`such a durable material that...`), còn ở đây chỉ có mỗi tính từ `durable`.',
        'Đúng: Công thức `so + Adj/Adv + that + Mệnh đề kết quả` ("quá bền đến nỗi mà...").',
        'Sai: `too` đi với `to V`, không đi với `that`.',
        'Sai: `very` không nối được vế kết quả `that`.',
      ],
      'Quan sát giữa chỗ trống và chữ `that` chỉ có duy nhất tính từ `durable` hay cả cụm danh từ?',
      '`so + Adj/Adv + that` vs `such + (a/an) + Adj + N + that`.'
    ),
  ],
  'toeic-11-time-management-120min': [
    mkToeicMcq(
      'toeic-11-v2-q4',
      'medium',
      'Quản lý 75p Reading',
      'Phân bổ thời gian chuẩn chống cháy 15 câu cuối Part 7',
      'Để đạt mục tiêu Reading ≥ 380–420 mà KHÔNG bị hết giờ ở 3 đoạn kép/ba cuối bài (15 câu cuối), mốc thời gian tối đa dành cho toàn bộ Part 5 (30 câu) + Part 6 (16 câu) là bao nhiêu?',
      [
        '35 phút (chia đều mỗi phần ~17 phút)',
        'Tối đa 18 phút (Part 5: 9–10 phút; Part 6: 8 phút), giữ trọn ~55–57 phút cho Part 7',
        '45 phút cho Part 5–6 để lấy chắc 100% điểm ngữ pháp rồi làm Part 7 sau',
        'Làm Part 7 từ câu 200 ngược lên rồi mới quay về Part 5',
      ],
      1,
      [
        'Sai: Dành 35 phút cho 46 câu đầu chỉ còn 40 phút cho tận 54 câu đọc dài Part 7 -> cháy bài chắc chắn!',
        'Đúng: Theo Master Spec V2: Part 5 (10p) + Part 6 (8p) + Part 7 đơn (25p) + Part 7 kép/ba (30p) + soát tô (2p) = 75 phút vàng.',
        'Sai: Part 7 chiếm 54 câu (hơn nửa bài thi Reading).',
        'Sai: Làm ngược 200->176 khi đầu óc chưa quen nhịp dễ mất bình tĩnh và tô nhầm dòng phiếu trả lời.',
      ],
      'Part 7 có tận 54 câu đọc hiểu chiếm phần lớn thời gian đọc văn bản.',
      'Luật vàng 75p Reading: **Part 5 ≤ 10p · Part 6 ≤ 8p · Part 7 đơn 25p · Part 7 kép/ba 30p · Soát 2p**.'
    ),
    mkToeicMcq(
      'toeic-11-v2-q5',
      'medium',
      'Chiến thuật cắt lỗ Part 7',
      'Khi kẹt quá 90 giây ở một câu suy luận khó Part 7',
      'Đang làm Part 7 đoạn đôi, bạn đọc lại 2 lần mà vẫn phân vân giữa 2 đáp án B và D cho một câu suy luận (đã quá 90 giây). Nên xử lý thế nào?',
      [
        'Đọc kỹ thêm 3 phút nữa cho tới khi chắc 100% mới chuyển câu',
        'Chọn tạm đáp án hợp lý hơn (khoanh/đánh dấu nháp nhẹ), sang ngay câu kế tiếp để kịp ăn hết những câu tìm ý dễ ở các đoạn cuối',
        'Bỏ trống không tô gì vào phiếu trả lời',
        'Quay lại sửa các câu Part 5 đã làm',
      ],
      1,
      [
        'Sai: Mất 3–4 phút cho 1 câu suy luận khó sẽ làm bạn mất trắng 5–8 câu dễ ở đoạn ba cuối đề!',
        'Đúng: Mọi câu TOEIC đều có trọng số điểm tương đương nhau (~5 điểm). Cắt lỗ đúng lúc giúp tổng điểm vọt lên 800+.',
        'Sai: Không bao giờ để trống bất kỳ ô nào vì TOEIC không trừ điểm câu sai.',
        'Sai: Càng làm mất thời gian thêm.',
      ],
      'TOEIC KHÔNG trừ điểm câu trả lời sai, và câu khó hay dễ đều đáng giá điểm như nhau.',
      'Quy tắc 90 giây: Nếu câu suy luận không ra hướng sau 90 giây $\\Rightarrow$ chọn phương án hợp lý nhất rồi đi tiếp, tuyệt đối không để trống.'
    ),
    mkToeicMcq(
      'toeic-11-v2-q6',
      'medium',
      'Tối ưu Error Log → SM-2',
      'Quy trình sau khi chấm 1 đề Full Test 200 câu',
      'Để tăng điểm nhanh nhất sau khi làm xong một đề thi thử mà không bị "bội thực thẻ SM-2" (>100 thẻ/ngày), bước tiếp theo chuẩn là gì?',
      [
        'Nạp toàn bộ 300 từ mới xuất hiện khắp đề vào Flashcard ngay trong tối hôm đó',
        'Chỉ lọc **câu sai thật + câu đúng do đoán mò**, ghi đúng **1 dòng nguyên nhân sai (Error Log)** và nạp tối đa 12–15 thẻ/ngày ưu tiên Paraphrase & Bẫy sai',
        'Làm tiếp luôn 2 đề nữa trong ngày mà không cần xem giải thích',
        'Học thuộc lòng bảng chữ cái từ điển A–Z',
      ],
      1,
      [
        'Sai: Nạp 100–300 thẻ một lúc khiến hàng đợi SM-2 sập sau 2 tuần và gây nản bỏ app.',
        'Đúng: Đây chính là quy tắc Anti-Burnout V2: chất lượng Error Log + Daily Cap 12–15 thẻ mới/ngày đánh bật việc nhồi nhét số lượng.',
        'Sai: Lặp lại cùng lỗi sai mà không vá lỗ hổng sẽ dậm chân ở mức 500–600 mãi.',
        'Sai: Không gắn ngữ cảnh TOEIC.',
      ],
      'Nhớ trần an toàn SM-2 (Daily Cap) đã thống nhất trong giáo trình.',
      'Thi ít hơn một chút nhưng **chữa kỹ 100% Error Log** + giữ trần **12–15 thẻ mới/ngày** giúp điểm tăng bền vững.'
    ),
  ],
  'toeic-12-final-sprint-800-mock': [
    mkToeicMcq(
      'toeic-12-v2-q5',
      'hard',
      'Part 5 · Phân biệt thì bị động nâng cao',
      'Cụm phân từ rút gọn đầu câu cùng chủ ngữ',
      '______ for more than three decades, the historic terminal is now undergoing a complete structural restoration.',
      ['Operating', 'Having been operated', 'To operate', 'Having operated it'],
      1,
      [
        'Sai: Chủ ngữ sau dấu phẩy là vật (`the historic terminal` — nhà ga), nhà ga "được vận hành" chứ không tự vận hành.',
        'Đúng: Nhấn mạnh hành động bị động đã kéo dài trước đó >30 năm (`Having been + V3`) rồi nay đang tu sửa.',
        'Sai: Chỉ mục đích ("Để vận hành..."), không khớp với "hơn 3 thập kỷ".',
        'Sai: Dư tân ngữ `it` và sai chủ động.',
      ],
      'Nhìn danh từ ngay sau dấu phẩy (`the historic terminal`) xem nó tự làm hay được vận hành.',
      'Rút gọn mệnh đề trạng ngữ đầu câu: BẮT BUỘC 2 vế phải có **cùng Chủ ngữ** (`the historic terminal`).'
    ),
    mkToeicMcq(
      'toeic-12-v2-q6',
      'hard',
      'Part 6 · Lựa chọn từ vựng chuẩn 800+',
      'Cụm "be liable for" vs "subject to"',
      'Please note that international parcels delayed by severe weather conditions are not ______ compensation under our standard policy.',
      ['eligible for', 'liable to', 'dependent of', 'capable with'],
      0,
      [
        'Đúng: `be eligible for + [quyền lợi / hoàn tiền / bồi thường]` = đủ điều kiện được hưởng.',
        'Sai: `liable for` thường đi với `for` cho trách nhiệm pháp lý/phải trả; không dùng `liable to compensation`.',
        'Sai: `dependent` đi với `on`, không dùng `of`.',
        'Sai: `capable` đi với `of`.',
      ],
      'Cụm quen thuộc trong điều khoản hoàn tiền/khuyến mãi TOEIC: "không đủ điều kiện nhận bồi thường".',
      'Bộ đôi 800+ phải nhớ: `eligible FOR` (đủ điều kiện nhận) vs `subject TO` (chịu ảnh hưởng / phải tuân theo phí/lệ phí).'
    ),
    mkToeicMcq(
      'toeic-12-v2-q7',
      'hard',
      'Part 7 · Suy luận Imply 800+',
      'Suy luận từ chi tiết thời gian và điều khoản hoàn vé',
      'What can be inferred about Mr. Choi\'s ticket refund request?',
      [
        'He will receive 100% of his airfare back automatically.',
        'He is eligible only for a travel credit rather than a cash refund.',
        'His flight was canceled by the airline due to fog.',
        'He purchased a Business Flex ticket.',
      ],
      1,
      [
        'Sai: Hoàn 100% chỉ áp dụng nếu hủy trước >= 14 ngày hoặc vé Business Flex.',
        'Đúng: Vé Eco-Saver hủy trước 5 ngày khởi hành (nằm trong mốc 3–13 ngày trước giờ bay) $\\Rightarrow$ chỉ được cấp **voucher bay (travel credit)** chứ không hoàn tiền mặt!',
        'Sai: Chính sách tự hủy từ phía hành khách.',
        'Sai: Ông Choi mua vé Eco-Saver (nếu là Business Flex đã được hoàn tiền mặt 100%).',
      ],
      'Tính khoảng cách từ ngày 10 tháng 10 (ngày gửi yêu cầu) tới ngày 15 tháng 10 (ngày bay) = 5 ngày, rồi tra bảng Eco-Saver.',
      'Câu `What is implied / inferred?` thường bắt nối **hai con số hoặc hai điều kiện ngầm** nằm cách xa nhau trong văn bản.',
      '**Skyline Air Refund Policy:** *Eco-Saver tickets* canceled **14+ days** prior receive a 50% cash refund; those canceled **3–13 days** prior qualify for **flight credit only** (no cash); within 48 hours are non-refundable.\n**Support Ticket:** Passenger H. Choi (Fare: Eco-Saver) requested cancellation on Oct 10 for his Oct 15 departure.'
    ),
  ],
};

/**
 * 4 Bài Kiểm tra qua Chặng chính thức (Checkpoint Tests · 8 câu/bài)
 * bám sát tiêu chí Rubric & điểm mục tiêu 450 -> 650 -> 750 -> 800+ của Master Spec V2.
 */
export const TOEIC_STAGE_CHECKPOINT_LESSONS: CurriculumLesson[] = [
  {
    id: 'toeic-check-1',
    trackId: 'toeic',
    order: 13,
    title: 'Kiểm tra qua Chặng 1 · Mốc 450 TOEIC (8 câu Tổng hợp Nền tảng)',
    summary:
      'Bài sát hạch tổng hợp toàn bộ Chặng 1 (Thì cốt lõi, Hòa hợp S–V, Từ loại 5 giây, Part 1 Tranh & Part 2 Hỏi–Đáp). Đạt ≥ 6/8 (7.5/10) để mở khóa Chặng 2 vững vàng.',
    quickSummary: '8 câu kiểm tra toàn diện Chặng 1: Thì + Hòa hợp S–V + Từ loại + Part 1/2.',
    estimatedMinutes: 15,
    chapterId: 'toeic-ch1',
    chapterTitle: 'Chặng 1 — Lấy lại gốc & Xây nền (Mục tiêu 0 → 450)',
    chapterLabel: 'Chặng 1 · Kiểm tra qua mốc 450',
    chapterAccent: 'teal',
    difficulty: 'Cơ bản',
    commonPitfalls: [
      'Nhầm danh từ sau giới từ `of/for` làm Chủ ngữ chính.',
      'Quên phân biệt trạng từ bổ nghĩa cho tính từ vs tính từ đứng trước danh từ.',
      'Chọn câu `being + V3` khi trong tranh Part 1 hoàn toàn không có người.',
    ],
    theoryMarkdown: `# Sát hạch Chặng 1 · Mốc 450 TOEIC

Hoàn thành 8 câu dưới đây không tra từ điển rồi bấm **Chấm điểm** để đo độ sẵn sàng lên Chặng 2 (\`450 → 650\`).
- **Mục tiêu Rubric:** Đúng từ **6/8 câu (\`7.5/10\`)** trở lên.
- Nếu có câu sai, bấm ngay **"Lưu câu sai → Sổ lỗi sai & SM-2"** ngay cuối bài để vá đúng lỗ hổng đó.`,
    exercises: [
      mkToeicMcq(
        'toeic-chk1-q1',
        'easy',
        'Checkpoint 1 · Part 5 S–V',
        'Câu 1 · Hòa hợp chủ ngữ & thì',
        'A detailed list of all approved office renovations ______ posted on the company intranet yesterday.',
        ['were', 'are', 'was', 'have been'],
        2,
        [
          'Sai: Chủ ngữ thật là danh từ số ít "A detailed list", không phải "renovations".',
          'Sai: Vừa sai số ít vừa sai mốc thời gian quá khứ "yesterday".',
          'Đúng: Chủ ngữ "A detailed list" (số ít) + "yesterday" (quá khứ đơn bị động) -> `was posted`.',
          'Sai: Có mốc quá khứ xác định `yesterday` nên không dùng Hiện tại hoàn thành.',
        ],
        'Tách chủ ngữ trước giới từ `of` + xem trạng từ thời gian cuối câu.',
        'Gặp `yesterday / last week / ago` $\\Rightarrow$ dùng Quá khứ đơn, loại `have/has`.'
      ),
      mkToeicMcq(
        'toeic-chk1-q2',
        'easy',
        'Checkpoint 1 · Part 5 Từ loại',
        'Câu 2 · Trạng từ bổ nghĩa động từ',
        'Please review the attached safety guidelines ______ before operating the new laser cutter.',
        ['thorough', 'thoroughness', 'thoroughly', 'more thorough'],
        2,
        [
          'Sai: Tính từ không đứng cuối bổ nghĩa cho động từ "review".',
          'Sai: Danh từ chỉ sự kỹ lưỡng.',
          'Đúng: `review [Object] + Adv (thoroughly)` = xem xét một cách kỹ lưỡng.',
          'Sai: Dạng so sánh của tính từ.',
        ],
        'Cấu trúc `V + Noun Phrase + ___` cần từ loại gì bổ nghĩa cho động từ `review`?',
        'Đứng cuối mệnh đề sau tân ngữ hoàn chỉnh $\\Rightarrow$ thường điền **Trạng từ (-ly)**.'
      ),
      mkToeicMcq(
        'toeic-chk1-q3',
        'easy',
        'Checkpoint 1 · Part 5 Hiện tại hoàn thành',
        'Câu 3 · Dấu hiệu "Over the last decade"',
        'Over the last decade, global demand for renewable energy components ______ rapidly.',
        ['grown', 'has grown', 'grows', 'will growing'],
        1,
        [
          'Sai: V3 đứng một mình thiếu trợ động từ.',
          'Đúng: `Over / In / During + the last/past + khoảng thời gian` là dấu hiệu vàng của **Hiện tại hoàn thành (`has grown`)**.',
          'Sai: Không phản ánh quá trình xuyên suốt 10 năm vừa qua.',
          'Sai: Sai cấu trúc ngữ pháp (`will` + V nguyên mẫu).',
        ],
        'Nhìn cụm `Over the last decade` ở đầu câu.',
        '`Over the past X years` $\\Rightarrow$ **95% chia Hiện tại hoàn thành**.'
      ),
      mkToeicMcq(
        'toeic-chk1-q4',
        'easy',
        'Checkpoint 1 · Part 5 Danh từ',
        'Câu 4 · Mạo từ + Tính từ + Danh từ',
        'Ms. Kang showed remarkable ______ in resolving the billing dispute with our largest distributor.',
        ['patient', 'patiently', 'patience', 'impatient'],
        2,
        [
          'Sai: Tính từ / danh từ chỉ "bệnh nhân".',
          'Sai: Trạng từ.',
          'Đúng: Sau tính từ `remarkable` cần Danh từ (`patience` - sự kiên nhẫn).',
          'Sai: Tính từ trái nghĩa.',
        ],
        'Động từ `showed` cần một tân ngữ là Danh từ đứng sau tính từ `remarkable`.',
        'Tính từ + **Danh từ không đếm được (`patience, confidence, efficiency`)** không cần mạo từ `a/an`.'
      ),
      mkToeicMcq(
        'toeic-chk1-q5',
        'easy',
        'Checkpoint 1 · Part 1 Tranh',
        'Câu 5 · Mô tả tư thế / vị trí người',
        'Tranh Part 1: Một nhân viên kỹ thuật đang đứng trên thang để kiểm tra bóng đèn trần nhà, tay cầm tuốc-nơ-vít. Câu nào miêu tả chính xác?',
        [
          'A ladder has been folded against the wall.',
          'A technician is adjusting an overhead light fixture.',
          'Several bulbs are scattered across the floor.',
          'The man is sweeping beneath the staircase.',
        ],
        1,
        [
          'Sai: Cái thang đang được mở ra để người đứng lên, không phải "folded" (gấp gọn).',
          'Đúng: Mô tả đúng người (`A technician`), hành động hiện tại tiếp diễn (`is adjusting`) và đồ vật (`overhead light fixture`).',
          'Sai: Không có bóng đèn vỡ rơi trên sàn.',
          'Sai: Sai hành động ("đang quét dọn").',
        ],
        'Xác định đúng hành động đang diễn ra với tay và vật trên cao.',
        'Part 1 chú ý động từ mô tả thao tác tay: `adjusting, inspecting, reaching for, installing`.'
      ),
      mkToeicMcq(
        'toeic-chk1-q6',
        'medium',
        'Checkpoint 1 · Part 2 Hỏi–Đáp',
        'Câu 6 · Câu hỏi Who / Vị trí phòng ban',
        'Audio: *"Who is in charge of approving travel expense claims?"* — Đáp án chuẩn?',
        [
          'Around four hundred dollars.',
          'The flight leaves from Gate 7.',
          'You should send those directly to Hannah in Accounting.',
          'Yes, I traveled there last month.',
        ],
        2,
        [
          'Sai: Trả lời số tiền (bẫy của `How much` + từ khóa `expense`).',
          'Sai: Bẫy liên tưởng từ `travel`.',
          'Đúng: Câu hỏi `Who` $\\Rightarrow$ chỉ tên người (`Hannah`) hoặc phòng ban (`Accounting`).',
          'Sai: Câu hỏi `Who` không trả lời bằng `Yes/No`.',
        ],
        'Nghe rõ từ để hỏi đầu câu là `Who`.',
        'Câu hỏi `Who` hay đáp bằng Tên riêng / Chức danh / Phòng ban.'
      ),
      mkToeicMcq(
        'toeic-chk1-q7',
        'easy',
        'Checkpoint 1 · Track A IPA',
        'Câu 7 · Phát âm đuôi -ed chuẩn trong nói & nghe',
        'Từ nào dưới đây có đuôi `-ed` được phát âm thành một âm tiết riêng `/ɪd/` (như *wanted, needed*)?',
        ['worked', 'planned', 'submitted', 'closed'],
        2,
        [
          'Sai: Kết thúc bằng âm vô thanh `/k/` $\\Rightarrow$ đọc `/t/`.',
          'Sai: Kết thúc bằng âm hữu thanh `/n/` $\\Rightarrow$ đọc `/d/`.',
          'Đúng: Động từ gốc `submit` kết thúc bằng âm `/t/` $\\Rightarrow$ thêm `-ed` đọc `/ɪd/`.',
          'Sai: Kết thúc bằng âm `/z/` $\\Rightarrow$ đọc `/d/`.',
        ],
        'Đuôi `-ed` chỉ đọc thành `/ɪd/` khi tận cùng gốc là âm `/t/` hoặc `/d/`.',
        'Quy tắc vàng phát âm `-ed`: chỉ tách thành `/ɪd/` sau chữ **T** hoặc **D** (`submitted, updated, scheduled -> /d/, needed -> /ɪd/`).'
      ),
      mkToeicMcq(
        'toeic-chk1-q8',
        'medium',
        'Checkpoint 1 · Part 5 Giới từ',
        'Câu 8 · Giới từ thời gian at / on / in',
        'The quarterly town-hall webcast will begin promptly ______ 2:30 P.M. ______ Thursday.',
        ['in / at', 'at / on', 'on / in', 'at / in'],
        1,
        [
          'Sai: `in` không đi với giờ cụ thể.',
          'Đúng: Giờ cụ thể dùng **`at`** (`at 2:30 P.M.`); Thứ/Ngày cụ thể dùng **`on`** (`on Thursday`).',
          'Sai: Đảo ngược quy tắc.',
          'Sai: `in` dùng cho tháng/năm/mùa, không dùng cho thứ.',
        ],
        'Tam giác giới từ thời gian: Giờ (`at`) < Ngày (`on`) < Tháng/Năm (`in`).',
        'Luôn nhớ tam giác `AT (giờ) – ON (ngày/thứ) – IN (tháng/mùa/năm)`.'
      ),
    ],
  },
  {
    id: 'toeic-check-2',
    trackId: 'toeic',
    order: 14,
    title: 'Kiểm tra qua Chặng 2 · Mốc 650 TOEIC (8 câu Ngữ pháp khung & Đọc–Nghe)',
    summary:
      'Sát hạch tổng hợp toàn bộ Chặng 2: Mệnh đề quan hệ & Rút gọn, Bị động, Liên từ vs Giới từ, Reduced forms và kỹ năng Part 3–4 / Part 7 đơn.',
    quickSummary: '8 câu kiểm tra mốc 650: Mệnh đề quan hệ + Liên từ + Part 6 + Part 7 đơn.',
    estimatedMinutes: 16,
    chapterId: 'toeic-ch2',
    chapterTitle: 'Chặng 2 — Xây khung ngữ pháp & Phản xạ công sở (450 → 650)',
    chapterLabel: 'Chặng 2 · Kiểm tra qua mốc 650',
    chapterAccent: 'teal',
    difficulty: 'Trung bình',
    commonPitfalls: [
      'Nhầm phân từ rút gọn `V-ing` với `V3/ed` khi trong câu đã có động từ chính.',
      'Dùng nhầm `Because` thay cho `Because of` khi theo sau chỉ có cụm danh từ.',
      'Chủ quan đọc lướt câu `NOT` ở Part 7 đơn.',
    ],
    theoryMarkdown: `# Sát hạch Chặng 2 · Mốc 650 TOEIC

Mốc \`650\` đòi hỏi xử lý chắc chắn cấu trúc câu ghép/phức và không mắc bẫy rút gọn mệnh đề hay liên từ.
- **Mục tiêu Rubric:** Đạt tối thiểu **6/8 câu (\`7.5/10\`)** trước khi bước sang Chặng 3 (Paraphrase & Segment kép/ba).`,
    exercises: [
      mkToeicMcq(
        'toeic-chk2-q1',
        'medium',
        'Checkpoint 2 · Part 5 Quan hệ',
        'Câu 1 · Rút gọn bị động V3/ed',
        'All warranty claims ______ after the 30-day window will be evaluated on a case-by-case basis.',
        ['submit', 'submitting', 'submitted', 'to submit'],
        2,
        [
          'Sai: Câu đã có động từ chính "will be evaluated".',
          'Sai: `warranty claims` (đơn yêu cầu bảo hành) KHÔNG tự nộp được mà phải **được nộp (submitted)**.',
          'Đúng: Rút gọn bị động `[which are] submitted after...`.',
          'Sai: Diễn tả mục đích tương lai, không khớp nghĩa bổ ngữ quá khứ/điều kiện ở đây.',
        ],
        'Hỏi bản thân: "Đơn bảo hành tự đi nộp hay được khách hàng nộp?"',
        'Chủ ngữ là đồ vật/tài liệu đi kèm `after/by...` gần như luôn rút gọn dạng **bị động V3/ed**.'
      ),
      mkToeicMcq(
        'toeic-chk2-q2',
        'medium',
        'Checkpoint 2 · Part 5 Liên từ vs Giới từ',
        'Câu 2 · Because of + V-ing / Noun Phrase',
        '______ unexpected delays at the port of Busan, our winter shipment will arrive four days behind schedule.',
        ['Because', 'Due to', 'Although', 'In case'],
        1,
        [
          'Sai: `Because` phải có cả Chủ ngữ + Động từ phía sau.',
          'Đúng: Sau chỗ trống chỉ là cụm danh từ "unexpected delays at the port of Busan" $\\Rightarrow$ chọn giới từ `Due to` (Bởi vì / Do).',
          'Sai: Sai nghĩa nhượng bộ và sai ngữ pháp (thiếu V).',
          'Sai: "phòng khi", cần mệnh đề.',
        ],
        'Tìm xem trong cụm trước dấu phẩy có động từ chia thì nào không.',
        '`Because + S + V` $\\leftrightarrow$ `Because of / Due to / Owing to + Cụm Danh từ`.'
      ),
      mkToeicMcq(
        'toeic-chk2-q3',
        'medium',
        'Checkpoint 2 · Part 5 Bị động vs Chủ động',
        'Câu 3 · Động từ ngoại động từ thiếu tân ngữ',
        'Construction of the underground parking deck will ______ slightly until city safety inspectors sign the final permit.',
        ['be delayed', 'delay', 'delaying', 'have delayed'],
        0,
        [
          'Đúng: `delay` là ngoại động từ (cần tân ngữ nếu ở thể chủ động), nhưng ngay sau chỗ trống là trạng từ `slightly` (không có tân ngữ) $\\Rightarrow$ bắt buộc chia **Bị động (`will be delayed`)**.',
          'Sai: Thiếu tân ngữ phía sau (`delay WHAT?`).',
          'Sai: `will` không đi trực tiếp với `V-ing`.',
          'Sai: Vẫn là thể chủ động thiếu tân ngữ.',
        ],
        'Xem sau chỗ trống có danh từ tân ngữ nào bị tác động hay chỉ có trạng từ/giới từ.',
        'Mẹo 3 giây Chủ động vs Bị động: Sau động từ không thấy Danh từ tân ngữ $\\Rightarrow$ **85% chọn Bị động (`be + V3`)**.'
      ),
      mkToeicMcq(
        'toeic-chk2-q4',
        'medium',
        'Checkpoint 2 · Part 5 So sánh',
        'Câu 4 · Nhấn mạnh so sánh hơn bằng "much / significantly"',
        'Thanks to automated caching, the updated student portal loads ______ faster than the previous version.',
        ['very', 'significantly', 'more', 'as'],
        1,
        [
          'Sai: Tuyệt đối KHÔNG dùng `very` để nhấn mạnh so sánh hơn (`faster`).',
          'Đúng: Trước dạng so sánh hơn (`faster / more efficient`), chỉ dùng **`much / far / even / significantly / slightly`**.',
          'Sai: Không ghép `more faster` vì `fast` đã chia đuôi `-er`.',
          'Sai: `as ... as`, không dùng `than`.',
        ],
        'Đứng trước `faster than`, từ nào được phép nhấn mạnh mức độ nhiều/ít?',
        'CẤM `very + so sánh hơn`; chỉ dùng **`much / far / even / significantly`**.'
      ),
      mkToeicMcq(
        'toeic-chk2-q5',
        'medium',
        'Checkpoint 2 · Part 6 Mạch văn',
        'Câu 5 · Liên từ kết nối 2 câu độc lập',
        'Đoạn thông báo: *"We originally planned to hold Friday\'s workshop in the East Wing lounge. ______, rising registration numbers forced us to relocate to the Main Auditorium."*',
        ['Therefore', 'However', 'For instance', 'Similarly'],
        1,
        [
          'Sai: Câu 1 và câu 2 mang ý đối lập (dự kiến ở phòng nhỏ vs buộc phải dời sang hội trường lớn).',
          'Đúng: `However` ("Tuy nhiên") khớp hoàn toàn bước ngoặt chuyển địa điểm.',
          'Sai: Không phải ví dụ minh họa.',
          'Sai: Không phải tương đồng.',
        ],
        'So sánh 2 ý trước và sau dấu chấm: giống hướng hay đảo chiều?',
        'Part 6 hỏi 4 trạng từ nối đầu câu (`However / Therefore / Moreover / Otherwise`) -> chỉ cần dịch ý 2 câu liền kề.'
      ),
      mkToeicMcq(
        'toeic-chk2-q6',
        'medium',
        'Checkpoint 2 · Part 7 Đơn',
        'Câu 6 · Tìm chi tiết cụ thể trong thông báo bảo trì',
        'According to the facility notice, what must tenants do before Thursday evening?',
        [
          'Submit new parking pass applications',
          'Clear personal items from corridor lockers',
          'Turn off all air-conditioning units permanently',
          'Meet the cleaning contractor in the lobby',
        ],
        1,
        [
          'Sai: Thẻ xe không nhắc tới.',
          'Đúng: Câu "Please empty all hallway storage lockers by 6:00 P.M. Thursday" được paraphrase `hallway storage` = `corridor` và `empty` = `clear personal items`.',
          'Sai: Không có trong thông báo.',
          'Sai: Không yêu cầu gặp nhà thầu.',
        ],
        'Quét mốc thời gian `Thursday` trong đoạn văn ngắn.',
        'Đọc câu hỏi $\\Rightarrow$ tìm mốc danh từ/thời gian riêng (`Thursday`) $\\Rightarrow$ đọc cặp từ paraphrase.',
        '**Building Management Update:** Floor waxing is scheduled for Friday morning. To allow crews unobstructed access, please **empty all hallway storage lockers by 6:00 P.M. Thursday**.'
      ),
      mkToeicMcq(
        'toeic-chk2-q7',
        'medium',
        'Checkpoint 2 · Part 2 / Reduced Forms',
        'Câu 7 · Câu hỏi phủ định & câu trả lời gián tiếp',
        'Audio: *"Didn\'t Mr. Tan already send out the revised agenda?"* — Đáp án hợp lý?',
        [
          'Yes, it\'s on the second shelf.',
          'No, he was waiting for your section first.',
          'At three o\'clock yesterday.',
          'Sure, send him a reminder tomorrow.',
        ],
        1,
        [
          'Sai: Nhầm trả lời `Where`.',
          'Đúng: Câu hỏi `Didn\'t...?` mang nghĩa xác nhận; "Chưa đâu, anh ấy vẫn đang đợi phần của bạn trước khi gửi" khớp 100%.',
          'Sai: Nhầm trả lời `When`.',
          'Sai: Không khớp nội dung người được nhắc tới là anh Tan đã gửi hay chưa.',
        ],
        'Câu hỏi Yes/No phủ định (`Didn\'t...?`): chú ý nghĩa tiếng Việt — có thể trả lời `No, chưa gửi` hoặc `Yes, gửi rồi`.',
        'Với câu hỏi Yes/No phủ định (`Isn\'t / Didn\'t / Haven\'t...`), đừng phân tâm bởi dấu `n\'t`, chỉ dịch phần lõi: "Anh Tan gửi chưa?".'
      ),
      mkToeicMcq(
        'toeic-chk2-q8',
        'medium',
        'Checkpoint 2 · Track A Speaking',
        'Câu 8 · Describe a Picture theo cấu trúc chuẩn',
        'Khi làm bài TOEIC Speaking Question 3 (*Describe a picture* trong 45s), thứ tự triển khai giúp đạt Rubric ≥ 7.5/10 ổn định nhất là gì?',
        [
          'Liệt kê từng từ rời rạc cho tới hết 45 giây',
          'Tổng quan bối cảnh 1 câu -> Chi tiết nhân vật/hành động chính (tiền cảnh) -> Phông nền hậu cảnh -> Cảm nhận/dự đoán kết thúc',
          'Bịa ra câu chuyện quá khứ và tương lai không có trong ảnh',
          'Đọc thật nhanh để kết thúc ở giây thứ 12',
        ],
        1,
        [
          'Sai: Nói từ rời rạc bị trừ nặng điểm ngữ pháp và mạch lạc.',
          'Đúng: Khung **Overview -> Main Focus -> Background -> Wrap-up** giúp giữ nhịp 35–42s không bị vấp hay hụt giờ.',
          'Sai: TOEIC chấm mô tả sát bằng chứng thị giác đang có trong ảnh.',
          'Sai: Nói quá ngắn thiếu nội dung chi tiết.',
        ],
        'Nhớ khung 4 lớp từ rộng vào trọng tâm rồi ra hậu cảnh.',
        'Khung vàng Tả tranh 45s: **Bối cảnh chung (`This picture shows...`) $\\rightarrow$ Chủ thể chính (`In the center...`) $\\rightarrow$ Nền (`In the background...`) $\\rightarrow$ Khép câu (`Overall, the atmosphere looks...`)**.'
      ),
    ],
  },
  {
    id: 'toeic-check-3',
    trackId: 'toeic',
    order: 15,
    title: 'Kiểm tra qua Chặng 3 · Mốc 750 TOEIC (8 câu Paraphrase, Collocation & Part 3–7)',
    summary:
      'Sát hạch tổng hợp toàn bộ Chặng 3: Collocation thương mại, Paraphrase Part 7, Đoạn kép, Bẫy đảo chiều Part 3–4 và Nói phản xạ 3 câu hỏi.',
    quickSummary: '8 câu sát hạch mốc 750: Paraphrase Part 7 + Đoạn kép + Collocation + Part 3–4.',
    estimatedMinutes: 18,
    chapterId: 'toeic-ch3',
    chapterTitle: 'Chặng 3 — Bứt tốc Từ vựng & Paraphrase (650 → 750)',
    chapterLabel: 'Chặng 3 · Kiểm tra qua mốc 750',
    chapterAccent: 'teal',
    difficulty: 'Nâng cao',
    commonPitfalls: [
      'Dịch word-by-word từng chữ sang tiếng Việt dẫn đến chọn sai đáp án lặp từ bề mặt.',
      'Nhầm cặp từ gần giống trong thương mại (`complimentary/complementary`, `adhere to/comply with`).',
      'Thiếu kiểm chứng chéo hai văn bản ở Part 7 kép.',
    ],
    theoryMarkdown: `# Sát hạch Chặng 3 · Mốc 750 TOEIC

Ở ngưỡng \`750\`, bẫy ngữ pháp đơn giản không còn làm khó bạn — thử thách chính là **Collocation tự nhiên** và **Paraphrase ý nghĩa giữa câu hỏi và bài đọc**.
- **Mục tiêu Rubric:** Đạt tối thiểu **6.5/8 → 7/8 (\`≥ 8.0/10\`)** để tự tin sang giai đoạn Về đích \`800+\`.`,
    exercises: [
      mkToeicMcq(
        'toeic-chk3-q1',
        'medium',
        'Checkpoint 3 · Part 5 Collocation',
        'Câu 1 · Động từ cố định với "inventory / audit"',
        'To maintain accuracy before the fiscal year closes, the warehouse team will ______ a full physical inventory audit next week.',
        ['conduct', 'make', 'do', 'create'],
        0,
        [
          'Đúng: `conduct an audit / survey / inspection / research` là collocation thương mại chuẩn xác nhất.',
          'Sai: Không dùng `make an audit`.',
          'Sai: `do` quá thân mật, trong văn viết TOEIC chuẩn luôn chọn `conduct / perform / carry out`.',
          'Sai: Không đi với "audit".',
        ],
        'Động từ trang trọng chuyên dùng trước `survey / audit / inspection / investigation`.',
        'Ghi nhớ bộ **conduct = perform = carry out** khi đứng trước `audit, survey, study, inspection`.'
      ),
      mkToeicMcq(
        'toeic-chk3-q2',
        'hard',
        'Checkpoint 3 · Part 5 Từ nối nâng cao',
        'Câu 2 · Given + Danh từ (Xét đến việc...)',
        '______ the sharp increase in component shipping costs, maintaining last year\'s retail pricing is no longer sustainable.',
        ['Given', 'Unless', 'Regardless', 'Even if'],
        0,
        [
          'Đúng: `Given + Cụm Danh từ` = Xét đến / Dựa trên (thực tế là chi phí tăng mạnh...).',
          'Sai: `Unless` cần mệnh đề `S + V`.',
          'Sai: `Regardless` BẮT BUỘC phải có giới từ `of` (`Regardless of`).',
          'Sai: `Even if` là liên từ, cần mệnh đề `S + V`.',
        ],
        'Để ý `Regardless` có chữ `of` phía sau không; còn lại chỉ có duy nhất một từ đóng vai giới từ.',
        '`Given [N]` = `In light of [N]` (Xét thấy...); `Regardless OF [N]` (Bất chấp...).'
      ),
      mkToeicMcq(
        'toeic-chk3-q3',
        'hard',
        'Checkpoint 3 · Part 5 Danh từ dễ nhầm',
        'Câu 3 · Phân biệt reliability, reliance, reluctance, relevance',
        'Clients frequently praise Vertex Cloud for its 99.99% uptime ______ during peak holiday shopping periods.',
        ['reluctance', 'reliability', 'reliance', 'relevance'],
        1,
        [
          'Sai: `reluctance` = sự miễn cưỡng.',
          'Đúng: `reliability` = độ tin cậy / tính ổn định (rất hợp với khen hệ thống chạy uptime 99.99%).',
          'Sai: `reliance` = sự phụ thuộc.',
          'Sai: `relevance` = sự liên quan.',
        ],
        'Khách hàng khen hệ thống chạy suốt mùa cao điểm `99.99% uptime` vì đặc tính gì?',
        'Phân biệt bộ 4 danh từ gốc `rely/rel-`: `reliability` (độ tin cậy), `reliance` (sự phụ thuộc), `reluctance` (sự ngại ngần), `relevance` (mức độ liên quan).'
      ),
      mkToeicMcq(
        'toeic-chk3-q4',
        'medium',
        'Checkpoint 3 · Part 6 Ngữ cảnh Email',
        'Câu 4 · Chia thì & đại từ sở hữu chuẩn mạch Email',
        'Đoạn thư mời: *"We are thrilled to recognize Mr. Vu\'s ten years of service at tomorrow\'s luncheon. All department heads are invited to share a brief story celebrating ______ contributions."*',
        ['their', 'his', 'our', 'its'],
        1,
        [
          'Sai: Chỉ tôn vinh riêng `Mr. Vu` (1 người nam) nên không dùng `their`.',
          'Đúng: Đại từ sở hữu thay thế cho `Mr. Vu\'s` ở câu trước là **`his`**.',
          'Sai: Không phải đóng góp chung.',
          'Sai: Không dùng `its` cho người.',
        ],
        'Đọc lại câu trước để xem lễ tri ân vinh danh ai (`Mr. Vu`).',
        'Câu hỏi Đại từ trong Part 6 luôn phải lùi lại đúng danh từ tiền vị (`Mr. / Ms. / the company`) ở câu trước.'
      ),
      mkToeicMcq(
        'toeic-chk3-q5',
        'hard',
        'Checkpoint 3 · Part 7 Paraphrase',
        'Câu 5 · Tìm ý chuyển nghĩa trong quy định hoàn hàng',
        'Under the revised policy, what happens if an open electronics item is returned without original packaging?',
        [
          'The return is rejected outright.',
          'A restocking deduction is subtracted from the refund.',
          'Only a store credit voucher of 50% is granted.',
          'A supervisor must sign an exception form within 48 hours.',
        ],
        1,
        [
          'Sai: Không bị từ chối hoàn toàn ("still accepted").',
          'Đúng: Bài ghi "subject to a 15% handling fee deducted from your reimbursement" $\\leftrightarrow$ Paraphrase thành "A restocking deduction is subtracted from the refund".',
          'Sai: Không nói voucher 50%.',
          'Sai: Không nhắc giám sát ký đơn.',
        ],
        'Đối chiếu cụm `15% handling fee deducted from reimbursement` với 4 đáp án.',
        '`reimbursement` $\\leftrightarrow$ `refund`; `handling fee` $\\leftrightarrow$ `restocking deduction` — đây là cặp Paraphrase chuẩn 750+.',
        '**Customer Service Update:** Unboxed electronics without original cartons are still accepted within 14 days of purchase, though they are **subject to a 15% handling fee deducted from your reimbursement**.'
      ),
      mkToeicMcq(
        'toeic-chk3-q6',
        'hard',
        'Checkpoint 3 · Part 7 Double Cross-check',
        'Câu 6 · Đối chiếu 2 thông báo tìm nhân sự phụ trách',
        'Based on the two notices, who should Ms. Rivera contact about reserving the media projector?',
        ['K. Tanaka', 'D. Okafor', 'L. Mendez', 'S. Cho'],
        2,
        [
          'Sai: K. Tanaka phụ trách catering/đồ ăn.',
          'Sai: D. Okafor phụ trách cấp thẻ khách tham dự (badges).',
          'Đúng: Ghi chú 1 bảo mọi đặt thiết bị nghe nhìn (AV equipment) do nhân viên phụ trách IT Floor 2 xử lý; Bảng phân công ghi rõ IT Floor 2 là **L. Mendez**.',
          'Sai: S. Cho phụ trách bảo trì điều hòa.',
        ],
        'Ghép `AV equipment / projector` (Đoạn 1: giao cho IT Floor 2) với tên người giữ vai trò IT Floor 2 (Đoạn 2).',
        'Trong Double Passage, câu hỏi hỏi tên người thường phải qua 1 cầu nối: **Nhiệm vụ $\\rightarrow$ Phòng ban $\\rightarrow$ Tên nhân sự**.',
        '**Notice 1:** Conference rooms do not come with portable media projectors by default. Contact the **Floor 2 IT Coordinator** at least 24 hours in advance.\n**Directory:** Catering: K. Tanaka | Visitor Badges: D. Okafor | **Floor 2 IT Coordinator: L. Mendez** | HVAC: S. Cho.'
      ),
      mkToeicMcq(
        'toeic-chk3-q7',
        'medium',
        'Checkpoint 3 · Part 3-4 Accent & Strategy',
        'Câu 7 · Nhận diện khác biệt từ vựng Anh–Anh / Úc trong Audio',
        'Khi nghe giọng Anh hoặc Úc ở Part 3–4, người nói nhắc *"Check the timetable before catching the lift to the first floor"*. Cụm tương đương trong tiếng Anh-Mỹ là gì?',
        [
          'schedule / elevator / second floor',
          'calendar / stairs / basement',
          'map / escalator / ground floor',
          'receipt / truck / roof',
        ],
        0,
        [
          'Đúng: Ở UK/AU: `timetable` = `schedule` (lịch trình), `lift` = `elevator` (thang máy), và `first floor` (tầng trên tầng trệt) tương đương `second floor` ở Mỹ!',
          'Sai: `stairs` là cầu thang bộ.',
          'Sai: `escalator` là thang cuốn.',
          'Sai: Hoàn toàn lệch nghĩa.',
        ],
        'Nhớ 3 cặp từ UK/AU rất hay xuất hiện trong audio giọng Anh–Úc của đề mới ETS.',
        'Sổ tay UK/AU ↔ US: `lift ↔ elevator`, `timetable ↔ schedule`, `post ↔ mail`, `lorry ↔ truck`, `car park ↔ parking lot`.'
      ),
      mkToeicMcq(
        'toeic-chk3-q8',
        'hard',
        'Checkpoint 3 · Track A Speaking',
        'Câu 8 · Trả lời chuỗi 3 câu phỏng vấn ngắn (Respond to Questions)',
        'Khi gặp Question 7 (30s) yêu cầu *nêu lựa chọn và 2 lý do thực tế* về thói quen mua sắm/học tập, công thức mở rộng ý tránh hết từ ở giây thứ 10 là gì?',
        [
          'Chỉ trả lời "Yes, I like online courses." rồi im lặng chờ hết giờ.',
          'Áp dụng cấu trúc **Direct Answer + Reason 1 + Specific Example + Reason 2 (hoặc Trade-off nhỏ)**.',
          'Đọc lặp lại nguyên câu hỏi của giám khảo 3 lần.',
          'Trả lời toàn bộ bằng danh sách gạch đầu dòng không có động từ.',
        ],
        1,
        [
          'Sai: Nói 3 giây bị chấm điểm Phát triển ý cực thấp.',
          'Đúng: **A.R.E** (Answer - Reason - Example) vừa tròn 25–28 giây vừa thể hiện rõ liên từ mạch lạc (`First of all, For example, Besides`).',
          'Sai: Không ghi thêm nội dung mới.',
          'Sai: Mất điểm ngữ pháp câu hoàn chỉnh.',
        ],
        'Áp dụng công thức 3 bước Answer -> Reason -> Example cho câu 30s.',
        'Công thức 30s Speaking Q7: **Trả lời thẳng $\\rightarrow$ Lý do 1 + Ví dụ thật của bản thân $\\rightarrow$ Lý do 2 ngắn gọn**.'
      ),
    ],
  },
  {
    id: 'toeic-check-4',
    trackId: 'toeic',
    order: 16,
    title: 'Thi thử Về đích Chặng 4 · Mốc 800+ TOEIC (8 câu Nâng cao & Reading 75p)',
    summary:
      'Sát hạch cấp cao cho ngưỡng 800+ TOEIC: Thức giả định, Đảo ngữ phủ định, Phân từ, Liên từ kép, Suy luận Triple Passage và Speaking Rubric 8.5/10.',
    quickSummary: '8 câu sát hạch về đích 800+ TOEIC: Subjunctive + Đảo ngữ + Suy luận + Pacing.',
    estimatedMinutes: 18,
    chapterId: 'toeic-ch4',
    chapterTitle: 'Chặng 4 — Tổng ôn đề & Chiến thuật phòng thi (750 → 800+)',
    chapterLabel: 'Chặng 4 · Kiểm tra tốt nghiệp 800+',
    chapterAccent: 'teal',
    difficulty: 'Nâng cao',
    commonPitfalls: [
      'Quên bỏ `-s` sau động từ ở thức giả định (`suggest that he attend`).',
      'Sai cấu trúc đảo ngữ `Not only / Hardly / Rarely` (quên đảo trợ động từ lên trước Chủ ngữ).',
      'Sa lầy vào 1 câu suy luận khó Part 7 vượt quá 90 giây.',
    ],
    theoryMarkdown: `# Sát hạch Về đích Chặng 4 · Mốc 800+ TOEIC

Để khóa chắc **800+ TOEIC** trên phòng thi thật (\`L ≥ 420\`, \`R ≥ 380\`) và **Speaking Rubric ≥ 8.5/10**, bạn cần ăn trọn nhóm câu phân loại điểm 750–850.
- **Mục tiêu Rubric:** Đạt tối thiểu **7/8 câu (\`≥ 8.5/10\`)** trong lượt thi chuẩn không giở tài liệu.`,
    exercises: [
      mkToeicMcq(
        'toeic-chk4-q1',
        'hard',
        'Checkpoint 4 · Part 5 Subjunctive 800+',
        'Câu 1 · Thức giả định dạng Bị động',
        'The safety board insisted that all hazardous battery packs ______ in sealed fireproof containers before transit.',
        ['are stored', 'be stored', 'were stored', 'to be stored'],
        1,
        [
          'Sai: Dùng `are` là thì bình thường, không đúng thức giả định sau `insisted that`.',
          'Đúng: Thức giả định bị động: `insist / recommend / request + that + S + (should) + be + V3` $\\Rightarrow$ **`be stored`**!',
          'Sai: Dễ lừa chia quá khứ `were` ăn theo `insisted`, nhưng thức giả định luôn giữ nguyên mẫu `be`!',
          'Sai: Trong mệnh đề `that` không dùng `to be stored`.',
        ],
        'Sau `insisted that + Chủ ngữ`, động từ luôn ở dạng nguyên mẫu (nếu bị động là `be + V3`).',
        'Cẩn thận bẫy `are / were` giả dạng: sau `insist / demand / stipulate + that + S` bị động luôn là **`be + V3`**!'
      ),
      mkToeicMcq(
        'toeic-chk4-q2',
        'hard',
        'Checkpoint 4 · Part 5 Đảo ngữ',
        'Câu 2 · Đảo ngữ "Only after / Not until"',
        'Not until the automated backup script finished verifying all checksums ______ the deployment engineer restart the cluster.',
        ['the deployment engineer did', 'did', 'was', 'has'],
        1,
        [
          'Sai: Đảo ngữ với `Not until + mệnh đề...` nằm ở **mệnh đề chính phía sau** -> trợ động từ `did` phải đứng TRƯỚC chủ ngữ `the deployment engineer`.',
          'Đúng: Cấu trúc chuẩn `Not until + Mệnh đề 1 + Trợ động từ (did) + S + V nguyên mẫu (restart)`.',
          'Sai: Động từ chính là động từ thường nguyên mẫu `restart`, không dùng `was`.',
          'Sai: Không ghép `has + S + restart`.',
        ],
        'Chú ý cấu trúc `Not until + [mệnh đề phụ]` đặt đầu câu $\\Rightarrow$ đảo ngữ xảy ra ngay ở mệnh đề chính theo sau.',
        'Khác `Not only` (đảo ngay vế 1), `Not until / Only after / Only when` đảo ngữ ở **MỆNH ĐỀ CHÍNH PHÍA SAU**.'
      ),
      mkToeicMcq(
        'toeic-chk4-q3',
        'hard',
        'Checkpoint 4 · Part 5 Sắc thái từ',
        'Câu 3 · Phân biệt "as of" / "upon" / "once"',
        '______ receipt of your signed nondisclosure agreement, our onboarding portal will unlock access to the source repositories.',
        ['Upon', 'While', 'During', 'Whereas'],
        0,
        [
          'Đúng: `Upon + Danh từ (receipt / arrival / completion)` = Ngay khi nhận được / Ngay sau khi hoàn thành.',
          'Sai: `While` nối mệnh đề hoặc V-ing đồng thời.',
          'Sai: `During` chỉ khoảng thời gian kéo dài, không dùng với thời điểm nhận được biên nhận.',
          'Sai: `Whereas` chỉ sự tương phản giữa hai mệnh đề.',
        ],
        'Cụm cố định trong email xác nhận giao dịch / hợp đồng: "Ngay khi nhận được chữ ký...".',
        'Cặp giới từ ăn điểm 800+: **`Upon + N` (ngay khi xảy ra) · `As of + ngày` (kể từ ngày)**. '
      ),
      mkToeicMcq(
        'toeic-chk4-q4',
        'hard',
        'Checkpoint 4 · Part 5 Mệnh đề danh ngữ',
        'Câu 4 · Phân biệt Whether vs If đầu câu / sau giới từ',
        'The logistics committee has not yet reached a consensus on ______ the regional hub should operate 24 hours a day.',
        ['that', 'if', 'whether', 'what'],
        2,
        [
          'Sai: Không dùng `that` sau giới từ (`on that`) để mang nghĩa "liệu rằng... hay không".',
          'Sai: Giới từ `on` KHÔNG đi trực tiếp trước `if` trong tiếng Anh chuẩn (`on if` sai).',
          'Đúng: Sau giới từ (`on / about / regarding`), khi cần mệnh đề "liệu có nên... hay không" bắt buộc dùng **`whether`**.',
          'Sai: Phía sau đã đủ `S + V + O` trọn nghĩa.',
        ],
        'Đứng ngay sau giới từ `on`, cần từ nối mang nghĩa "liệu rằng".',
        '**Luật sắt:** Sau giới từ (`about / on / depend on`) hoặc ở đầu câu làm Chủ ngữ, luôn chọn **`whether`**, KHÔNG chọn `if` hoặc `that`.'
      ),
      mkToeicMcq(
        'toeic-chk4-q5',
        'hard',
        'Checkpoint 4 · Part 6 Độ chính xác',
        'Câu 5 · Tìm từ chính xác ngữ cảnh văn bản tài chính',
        'Đoạn báo cáo quý: *"Although raw material prices fluctuated sharply in Q2, strict cost controls enabled our manufacturing division to maintain a healthy profit ______ of 19 percent."*',
        ['margin', 'edge', 'border', 'limit'],
        0,
        [
          'Đúng: Thuật ngữ tài chính cố định: `profit margin` = biên lợi nhuận.',
          'Sai: `edge` mang nghĩa cạnh / lợi thế cạnh tranh (`competitive edge`).',
          'Sai: `border` = đường viền / biên giới.',
          'Sai: `limit` = giới hạn.',
        ],
        'Cụm từ chuyên ngành đi ngay sau `profit` kết hợp con số `%`.',
        'Ghi nhớ ngay bộ collocation tài chính TOEIC: **`profit margin` (biên lợi nhuận), `revenue growth`, `budget deficit` (thâm hụt ngân sách)**.'
      ),
      mkToeicMcq(
        'toeic-chk4-q6',
        'hard',
        'Checkpoint 4 · Part 7 Vị trí câu chèn',
        'Câu 6 · Kỹ năng Insert-the-sentence Part 7 [1] [2] [3] [4]',
        'Cần chèn câu: *"However, attendees wishing to join the hands-on robotics lab must pre-register separately due to limited bench space."* vào vị trí nào phù hợp nhất trong đoạn sau?',
        ['Vị trí [1]', 'Vị trí [2]', 'Vị trí [3]', 'Vị trí [4]'],
        2,
        [
          'Sai: [1] mới giới thiệu chung lịch khai mạc.',
          'Sai: [2] mới nói vé chung đã bao gồm các buổi talk.',
          'Đúng: Ở [3], câu trước vừa khẳng định vé chung cho phép tự do vào tất cả bài nói chuyện (`open to all badge holders`), câu cần chèn mở đầu bằng **`However`** ngoại lệ riêng cho `hands-on robotics lab`, và câu ngay sau [3] giải thích thêm hạn chót đăng ký riêng (`Registration for that lab closes Friday`).',
          'Sai: [4] đã chuyển sang hướng dẫn ăn trưa.',
        ],
        'Bám chặt chữ **`However`** (ngoại lệ cho `hands-on robotics lab`) và xem vị trí nào câu sau nhắc lại chữ **`that lab`**.',
        'Bài chèn câu Part 7 (`[1]..[4]`): Dùng **đại từ quy chiếu** (`that lab / this fee / such changes`) ở câu cần chèn VÀ câu liền sau nó để bắt dính như nam châm.',
        '[1] Welcome to the Annual Robotics & AI Expo at Hall C. [2] Your general admission badge grants entry to all keynote talks without prior reservation. [3] Waitlist registration for that lab closes Friday at 5:00 P.M. [4] Complimentary coffee and pastries will be served outside Room 102.'
      ),
      mkToeicMcq(
        'toeic-chk4-q7',
        'hard',
        'Checkpoint 4 · Part 7 Suy luận kép',
        'Câu 7 · Suy luận trạng thái dựa trên nhật ký cập nhật',
        'What is most likely true about Order #492 as of May 18?',
        [
          'It was canceled at the buyer\'s request.',
          'Its delivery was delayed past the original promise window.',
          'It was damaged during customs inspection.',
          'The supplier upgraded it to air freight free of charge.',
        ],
        1,
        [
          'Sai: Không hề hủy đơn.',
          'Đúng: Hóa đơn ghi giao trong vòng 5 ngày làm việc kể từ May 8 (tức chậm nhất May 15), nhưng email nhật ký ngày May 18 ghi kiện hàng vừa rời kho trung chuyển Đà Nẵng -> chắc chắn đã bị trễ so với hạn cam kết ban đầu!',
          'Sai: Không nhắc hư hỏng.',
          'Sai: Chỉ gửi đường bộ thông thường.',
        ],
        'Cộng 5 ngày làm việc vào ngày đặt `May 8` rồi so sánh với ngày gửi email `May 18`.',
        'Câu `What is most likely true...?` ở Part 7 kép thường giấu đáp án trong phép **so sánh 2 mốc ngày tháng** giữa hai văn bản.',
        '**Order Confirmation (#492):** Placed May 8 · Shipping method: Ground Standard (guaranteed delivery within **5 business days**).\n**Tracking Email (Sent May 18):** Dear Customer, Order #492 just cleared the Da Nang transit hub this morning and is expected at your address by May 20.'
      ),
      mkToeicMcq(
        'toeic-chk4-q8',
        'hard',
        'Checkpoint 4 · Track A Speaking 60s',
        'Câu 8 · Express an Opinion / Propose a Solution (60 giây)',
        'Trong câu Speaking 60s yêu cầu đề xuất giải pháp (*Propose a solution*) cho vấn đề kỹ thuật/khách hàng trong voicemail, cấu trúc 4 phần nào đạt chuẩn Rubric ≥ 8.5/10?',
        [
          'Trình bày dài dòng về hoàn cảnh cá nhân 40 giây rồi bỏ lửng giải pháp',
          'Chào xác nhận danh tính & tóm tắt vấn đề (10s) -> Xin lỗi/thể hiện đồng cảm (5s) -> Đề xuất 2 phương án cụ thể có lợi ích rõ (35s) -> Lời kết hẹn liên hệ lại (10s)',
          'Chỉ đưa ra đúng 1 câu "Sorry, call me back later."',
          'Trách móc lỗi thuộc về khách hàng để bảo vệ công ty',
        ],
        1,
        [
          'Sai: Không giải quyết được trọng tâm vấn đề được nêu trong voicemail.',
          'Đúng: Khung 10s–5s–35s–10s cân bằng hoàn hảo giữa nội dung chuyên nghiệp, ngữ điệu phục vụ và từ vựng rõ ràng.',
          'Sai: Quá ngắn, không có giải pháp.',
          'Sai: Trái nguyên tắc chăm sóc khách hàng chuyên nghiệp trong TOEIC Speaking.',
        ],
        'Nhớ khung thời gian 60 giây: Xác nhận vấn đề -> Thiện chí -> 2 Giải pháp rõ -> Hẹn phản hồi.',
        'TOEIC Speaking Q10 (60s): Luôn nhắc lại đúng **tên người gọi & vấn đề họ gặp** ở 10 giây đầu để ghi điểm trọn phần Nghe-Hiểu.'
      ),
    ],
  },
];

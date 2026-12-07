export interface TopicGuide {
  id: string;
  title: string;
  category: 'Ngữ âm & Chính tả' | 'Từ vựng & Ngữ nghĩa' | 'Ngữ pháp & Câu' | 'Văn học & Văn hóa';
  summary: string;
  coreRules: string[];
  examples: { context: string; analysis: string }[];
  nationalExamTips: string[];
  commonTraps: string[];
}

export interface ExamRoundInfo {
  id: string;
  roundNumber: string;
  title: string;
  traditionalName: string;
  targetTitle: string;
  minPassScore: number;
  levelWeights: { l1: number; l2: number; l3: number };
  description: string;
  structureNote: string;
}

export const EXAM_ROUNDS: ExamRoundInfo[] = [
  {
    id: 'Tự do',
    roundNumber: 'Vòng 1',
    title: 'Vòng Khởi động Tự do',
    traditionalName: 'Nhập Môn',
    targetTitle: 'Đồng Ấu Hiếu Học',
    minPassScore: 150,
    levelWeights: { l1: 75, l2: 25, l3: 0 },
    description: 'Làm quen thao tác 3 phần thi: Chuột vàng phân loại giỏ, Mèo con ghép cặp 10 ô và Trâu vàng sắp xếp câu – điền từ cơ bản.',
    structureNote: '30 câu · 30 phút · Tối đa 300 điểm'
  },
  {
    id: 'Điều kiện',
    roundNumber: 'Vòng 2–6',
    title: 'Vòng Tự luyện Điều kiện',
    traditionalName: 'Rèn Chí',
    targetTitle: 'Sĩ Tử Chuyên Cần',
    minPassScore: 180,
    levelWeights: { l1: 60, l2: 35, l3: 5 },
    description: 'Ôn tập hệ thống kiến thức Tiếng Việt lớp 5 theo tuần học: Chính tả âm vần, từ đồng nghĩa, trái nghĩa, từ loại và câu đơn.',
    structureNote: '30 câu · 30 phút · Tối đa 300 điểm'
  },
  {
    id: 'Trường',
    roundNumber: 'Vòng 7',
    title: 'Cấp Trường (Sơ khảo)',
    traditionalName: 'Thi Sơ Khảo',
    targetTitle: 'Tú Tài Nhí',
    minPassScore: 200,
    levelWeights: { l1: 45, l2: 45, l3: 10 },
    description: 'Kì thi tuyển chọn cấp Trường: Kiểm tra toàn diện chính tả phân biệt s/x, tr/ch, dấu hỏi/ngã, thành ngữ quen thuộc và cấu tạo câu.',
    structureNote: '30 câu · 30 phút · Danh hiệu Tú Tài Nhí (≥ 200 điểm)'
  },
  {
    id: 'Xã',
    roundNumber: 'Vòng 8',
    title: 'Cấp Xã / Phường / Huyện',
    traditionalName: 'Thi Hương',
    targetTitle: 'Cử Nhân',
    minPassScore: 230,
    levelWeights: { l1: 20, l2: 55, l3: 25 },
    description: 'Kì thi Hương: Nâng cao độ khó với từ đa nghĩa – từ đồng âm, câu ghép có cặp kết từ, phép liên kết câu và ca dao tục ngữ mở rộng.',
    structureNote: '30 câu · 30 phút · Danh hiệu Cử Nhân (≥ 230 điểm)'
  },
  {
    id: 'Tỉnh',
    roundNumber: 'Vòng 9',
    title: 'Cấp Tỉnh / Thành phố',
    traditionalName: 'Thi Hội',
    targetTitle: 'Tiến Sĩ',
    minPassScore: 250,
    levelWeights: { l1: 5, l2: 45, l3: 50 },
    description: 'Kì thi Hội: Phân hóa sâu với hiện tượng chuyển loại từ, biện pháp tu từ kép, luật thơ lục bát, đọc hiểu văn bản dài và giải đố chữ.',
    structureNote: '30 câu · 30 phút · Danh hiệu Tiến Sĩ (≥ 250 điểm)'
  },
  {
    id: 'Quốc gia',
    roundNumber: 'Vòng 10',
    title: 'Cấp Quốc gia (Chung kết)',
    traditionalName: 'Thi Đình',
    targetTitle: 'Trạng Nguyên',
    minPassScore: 270,
    levelWeights: { l1: 0, l2: 25, l3: 75 },
    description: 'Đỉnh cao Thi Đình Quốc gia: 75% câu hỏi vận dụng cao về ngữ pháp, cảm thụ văn học, yếu tố Hán Việt, lịch sử – di sản kết hợp phần Luyện viết tự luận 60 điểm.',
    structureNote: '30 câu (300đ) + Tự luận Thi Đình (60đ) · Danh hiệu Trạng Nguyên (≥ 270 điểm)'
  }
];

export const GAME_MODES = [
  {
    id: 'classify',
    title: 'Chuột Vàng Tài Ba',
    subtitle: 'Kéo thả phân loại 2–3 giỏ chủ đề',
    formatLabel: 'Dạng Phân loại (Classify)',
    description: 'Nhặt từng thẻ từ hoặc cụm từ trên khay gỗ và thả vào đúng giỏ kiến thức (Từ ghép / Từ láy, Danh từ / Động từ / Tính từ, Nghĩa gốc / Nghĩa chuyển...).',
    rules: 'Mỗi bảng gồm 6 thẻ từ và 2 hoặc 3 giỏ phân loại. Phải phân loại chính xác toàn bộ các thẻ mới đạt 10 điểm trọn vẹn.'
  },
  {
    id: 'match',
    title: 'Mèo Con Nhanh Nhẹn',
    subtitle: 'Ghép cặp bảng 10 ô (12 Con giáp)',
    formatLabel: 'Dạng Ghép cặp (Match)',
    description: 'Chọn một thẻ ở cột bên trái và ghép với thẻ tương ứng ở cột bên phải để nối thành cặp từ đồng nghĩa, trái nghĩa, thành ngữ – giải nghĩa hoặc hai vế câu ghép.',
    rules: 'Mỗi bàn chơi gồm 5 cặp (10 ô). Học sinh có thể nối lại cặp trước khi bấm Ghi đáp án.'
  },
  {
    id: 'order',
    title: 'Trâu Vàng Uyên Bác',
    subtitle: 'Sắp xếp từ ngữ, câu văn, thơ lục bát',
    formatLabel: 'Dạng Sắp xếp (Order)',
    description: 'Gắp lần lượt các thẻ từ/cụm từ bị xáo trộn để sắp xếp theo đúng trật tự Trạng ngữ – Chủ ngữ – Vị ngữ, câu tục ngữ hoặc cặp câu thơ lục bát.',
    rules: 'Chạm vào thẻ trên khay hoặc kéo thả xuống khay đáp án theo đúng thứ tự từ trái sang phải.'
  },
  {
    id: 'fill',
    title: 'Điền Khuyết & Giải Đố Chữ',
    subtitle: 'Gõ tiếng Việt có dấu & giải câu đố',
    formatLabel: 'Dạng Điền từ (Fill)',
    description: 'Điền trực tiếp tiếng hoặc từ còn thiếu vào chỗ trống trong câu ca dao, thành ngữ, câu ghép hoặc giải các câu đố chữ Tiếng Việt (thêm/bớt dấu thanh).',
    rules: 'Hệ thống tự động công nhận cả hai quy tắc bỏ dấu thanh (oà/òa, uỷ/ủy) và không phân biệt chữ hoa/thường.'
  },
  {
    id: 'choose',
    title: 'Chọn Từ Ngữ Cảnh',
    subtitle: 'Chọn từ chuẩn xác điền vào câu văn',
    formatLabel: 'Dạng Chọn từ (Choose)',
    description: 'Phân tích sắc thái biểu cảm của từ đồng nghĩa (biếu/tặng/cho, hi sinh/mất, xanh ngắt/xanh mướt...) và cặp kết từ để chọn phương án chính xác nhất.',
    rules: 'Đọc kĩ ngữ cảnh câu văn trước và sau chỗ trống trước khi chọn đáp án.'
  },
  {
    id: 'mcq',
    title: 'Trắc Nghiệm Tinh Hoa',
    subtitle: 'Đọc hiểu, cảm thụ & ngữ pháp nâng cao',
    formatLabel: 'Dạng Trắc nghiệm (MCQ)',
    description: 'Trả lời câu hỏi 4 phương án A, B, C, D bao quát toàn bộ 15 chuyên đề từ Cấp Trường đến Cấp Quốc gia.',
    rules: 'Mỗi câu đúng đạt 10 điểm. Trong chế độ luyện tập có lời giải chi tiết ngay sau khi ghi đáp án.'
  }
];

export const KNOWLEDGE_TOPICS: TopicGuide[] = [
  {
    id: 'chinh-ta',
    title: 'Chính tả, Âm vần, Viết hoa Cơ quan/Tổ chức & Tra từ điển',
    category: 'Ngữ âm & Chính tả',
    summary: 'Phân biệt chính xác các cặp phụ âm đầu dễ lẫn (s/x, tr/ch, l/n, r/d/gi), dấu hỏi/ngã, quy tắc viết hoa tên cơ quan – tổ chức – danh hiệu – tên riêng nước ngoài và kỹ năng tra từ điển Tiếng Việt (GDPT 2018).',
    coreRules: [
      'Cặp âm đầu s/x: “s” thường đi với các từ chỉ hiện tượng tự nhiên (sương mù, sấm sét, sông suối), tính chất cô đọng (súc tích, sâu sắc, sáng suốt); “x” thường đi với cảm xúc, hoạt động tách rời (xúc động, xao xuyến, xoay xở, xuất sắc, mổ xẻ).',
      'Cặp âm đầu tr/ch: “tr” xuất hiện trong các từ Hán Việt trang trọng (trân trọng, truyền thống, trung thực, trưởng thành, trau dồi); “ch” thường gặp trong từ thuần Việt chỉ hoạt động, phẩm chất gần gũi (chăm chỉ, chín chắn, che chở, chắt chiu).',
      'Quy tắc dùng thanh hỏi/ngã trong từ láy: Luật “Chị Huyền Anh Không Hỏi – Em Nặng Sắc Ngã” (Huyền – Không – Hỏi đi với nhau: bền bỉ, lặng lẽ -> ngoại lệ: ngoan ngoãn, sẵn sàng; Nặng – Sắc – Ngã đi với nhau: rực rỡ, sặc sỡ, sạch sẽ, đẹp đẽ, vững chãi).',
      'Quy tắc viết hoa tên cơ quan, tổ chức, danh hiệu, huân chương: Viết hoa chữ cái đầu của từ đầu tiên và chữ cái đầu của các bộ phận chỉ loại hình, chức năng hoặc tên riêng (Trường Tiểu học Chu Văn An, Bộ Giáo dục và Đào tạo, Huân chương Sao Vàng, Nghệ sĩ Nhân dân).',
      'Quy tắc viết hoa tên riêng nước ngoài & Tra từ điển: Tên phiên âm trực tiếp viết hoa chữ cái đầu mỗi bộ phận và có gạch nối (Mát-xcơ-va, Pa-ri); khi tra từ điển Tiếng Việt, sắp xếp mục từ theo thứ tự bảng chữ cái từ âm đầu → vần → dấu thanh.'
    ],
    examples: [
      { context: 'Phân biệt “súc tích” và “xúc động”', analysis: '“Súc tích” (ngắn gọn mà cô đọng nhiều ý) viết âm đầu s; “xúc động” (rung động trong lòng) viết âm đầu x.' },
      { context: 'Viết hoa tên cơ quan: “Trường Tiểu học Lê Quý Đôn”', analysis: 'Viết hoa chữ “Trường” (đầu tên), chữ “Tiểu” (loại hình) và “Lê Quý Đôn” (tên riêng danh nhân).' }
    ],
    nationalExamTips: [
      'Ở vòng Thi Hội – Thi Đình, đề thường hỏi các cặp từ gần âm khác nghĩa như “bàng quan” (thờ ơ, đứng ngoài cuộc) với “bàng quang”, hoặc thứ tự sắp xếp 4 từ trong từ điển Tiếng Việt.',
      'Kiểm tra kĩ dấu gạch nối khi gặp câu hỏi viết hoa tên người, tên địa lí nước ngoài và quy tắc viết hoa tên huân chương, danh hiệu.'
    ],
    commonTraps: [
      'Nhầm “năng suất” thành “năng xuất”, hoặc “xuất sắc” thành “suất sắc”.',
      'Viết hoa cả chữ “học” trong “Trường Tiểu học” (sai quy tắc: chỉ viết hoa chữ “Tiểu”, không viết hoa chữ “học”).'
    ]
  },
  {
    id: 'von-tu',
    title: 'Mở rộng vốn từ & Cấu tạo từ (Từ ghép – Từ láy – Hán Việt)',
    category: 'Từ vựng & Ngữ nghĩa',
    summary: 'Làm chủ vốn từ theo các chủ điểm lớp 5 (Công dân, Hòa bình, Hữu nghị, Bảo vệ môi trường, Truyền thống) và phân biệt sâu Từ ghép tổng hợp, Từ ghép phân loại, Từ láy và yếu tố Hán Việt.',
    coreRules: [
      'Từ đơn gồm một tiếng có nghĩa; từ phức gồm hai hay nhiều tiếng trở lên.',
      'Từ ghép được tạo ra bằng cách ghép các tiếng có nghĩa lại với nhau: Từ ghép tổng hợp (ruộng đồng, sách vở, tươi tốt) và Từ ghép phân loại (tàu hỏa, hoa hồng, xe đạp).',
      'Từ láy có các tiếng giống nhau ở phần âm đầu, phần vần hoặc cả âm đầu và vần (lung linh, mênh mông, bát ngát, xanh xanh) trong đó ít nhất một tiếng không có nghĩa riêng hoặc đã mờ nghĩa.',
      'Các yếu tố Hán Việt trọng tâm lớp 5: nhân (người/lòng thương người), quốc (nước), gia (nhà/chuyên gia), bảo (quý giá/giữ gìn), thiên (trời), địa (đất), thủy (nước), đồng (cùng nhau/trẻ em), hữu (bạn bè/có).'
    ],
    examples: [
      { context: 'Phân biệt “tươi tốt” và “lung linh”', analysis: '“Tươi tốt” là từ ghép tổng hợp vì cả “tươi” và “tốt” đều có nghĩa rõ ràng; “lung linh” là từ láy âm đầu l.' },
      { context: 'Yếu tố “hữu” trong “hữu nghị” và “hữu ích”', analysis: '“Hữu” trong “hữu nghị, bằng hữu” nghĩa là bạn bè; còn “hữu” trong “hữu ích, hữu hiệu” nghĩa là có.' }
    ],
    nationalExamTips: [
      'Cẩn thận với những từ có hai tiếng trùng âm đầu nhưng cả hai tiếng đều có nghĩa gốc (như “tươi tốt”, “buôn bán”, “nhỏ nhẹ”, “chùa chiền”, “núi non”) — theo chuẩn ngữ pháp, các từ có hai tiếng đều có nghĩa là TỪ GHÉP, không phải từ láy!'
    ],
    commonTraps: [
      'Xếp nhầm “tươi tốt”, “học hỏi”, “đi đứng” vào giỏ Từ láy chỉ vì thấy giống phụ âm đầu.'
    ]
  },
  {
    id: 'thanh-ngu',
    title: 'Thành ngữ, Tục ngữ & Ca dao Việt Nam',
    category: 'Văn học & Văn hóa',
    summary: 'Hiểu nghĩa đen, nghĩa bóng và bài học nhân sinh của kho tàng thành ngữ, tục ngữ, ca dao theo từng chủ điểm: Lòng biết ơn, Tôn sư trọng đạo, Ý chí nghị lực, Đoàn kết và Lao động.',
    coreRules: [
      'Thành ngữ là cụm từ cố định, giàu hình ảnh (Non xanh nước biếc, Chân cứng đá mềm, Đồng tâm hiệp lực, Một nắng hai sương).',
      'Tục ngữ là những câu nói ngắn gọn, có nhịp điệu, đúc kết kinh nghiệm về thiên nhiên, lao động sản xuất và đạo lí làm người.',
      'Ca dao là lời thơ trữ tình dân gian, thường viết theo thể lục bát, thể hiện đời sống tâm hồn, tình cảm gia đình và quê hương đất nước.'
    ],
    examples: [
      { context: '“Lửa thử vàng, gian nan thử sức.”', analysis: 'Dùng hình ảnh lửa thử độ nguyên chất của vàng để khuyên con người rèn bản lĩnh, ý chí kiên cường trước thử thách.' },
      { context: '“Ăn quả nhớ kẻ trồng cây / Uống nước nhớ nguồn.”', analysis: 'Nhắc nhở đạo lí biết ơn những người đã lao động, hi sinh tạo dựng thành quả cho thế hệ sau.' }
    ],
    nationalExamTips: [
      'Trong trò chơi Chuột vàng tài ba (Phân loại), hãy đọc kĩ từ khóa để phân biệt nhóm “Ý chí nghị lực” (Có chí thì nên, Thắng không kiêu bại không nản) với nhóm “Lao động cần cù” (Tay làm hàm nhai, Kiến tha lâu cũng đầy tổ).'
    ],
    commonTraps: [
      'Điền nhầm vế sau giữa hai câu gần nghĩa hoặc gõ thiếu dấu thanh ở từ khóa điền khuyết.'
    ]
  },
  {
    id: 'dong-nghia',
    title: 'Từ đồng nghĩa & Sắc thái biểu cảm của từ',
    category: 'Từ vựng & Ngữ nghĩa',
    summary: 'Nhận diện từ đồng nghĩa hoàn toàn và từ đồng nghĩa không hoàn toàn; lựa chọn từ đúng sắc thái biểu cảm trong ngữ cảnh giao tiếp và miêu tả.',
    coreRules: [
      'Từ đồng nghĩa là những từ có nghĩa giống nhau hoặc gần giống nhau.',
      'Đồng nghĩa hoàn toàn: có thể thay thế cho nhau trong hầu hết ngữ cảnh (hổ – cọp – hùm; máy bay – tàu bay).',
      'Đồng nghĩa không hoàn toàn: tuy cùng chỉ một hành động hay tính chất nhưng khác nhau về thái độ, tình cảm hoặc cách thức thực hiện (cho – tặng – biếu; chết – hi sinh – mất; mang – vác – khiêng – đội – xách).'
    ],
    examples: [
      { context: '“Em biếu ông ngoại hộp trà sen.”', analysis: 'Dùng “biếu” (thay vì “cho”) để thể hiện sự kính trọng của người nhỏ tuổi đối với ông bà, cha mẹ.' },
      { context: 'Các mức độ của màu xanh: xanh ngắt, xanh mướt, xanh rì, xanh biếc', analysis: '“Xanh ngắt” hợp với bầu trời thu cao rộng; “xanh mướt” hợp với bãi cỏ non sau mưa; “xanh rì” hợp với rặng tre, cánh rừng.' }
    ],
    nationalExamTips: [
      'Khi làm dạng Chọn từ điền khuyết (choose), hãy quan sát chủ thể thực hiện hành động (một người hay nhiều người, người dưới với người trên) để chọn từ đúng sắc thái nhất.'
    ],
    commonTraps: [
      'Nhầm từ trái nghĩa vào nhóm từ đồng nghĩa khi đọc lướt đề bài.'
    ]
  },
  {
    id: 'trai-nghia',
    title: 'Từ trái nghĩa & Phép đối trong câu',
    category: 'Từ vựng & Ngữ nghĩa',
    summary: 'Xác định các cặp từ có nghĩa trái ngược nhau trong hệ thống từ vựng và trong thành ngữ, tục ngữ để làm nổi bật đặc điểm sự vật.',
    coreRules: [
      'Từ trái nghĩa là những từ có nghĩa trái ngược nhau theo một tiêu chí nhất định (cao – thấp, đoàn kết – chia rẽ, tiết kiệm – lãng phí).',
      'Một từ nhiều nghĩa có thể thuộc nhiều cặp từ trái nghĩa khác nhau tùy theo ngữ cảnh (ví dụ: “nhạt” trong “canh nhạt” trái nghĩa với “mặn”; nhưng trong “áo màu nhạt” lại trái nghĩa với “đậm”).'
    ],
    examples: [
      { context: 'Cặp từ trái nghĩa trong tục ngữ: “Gần mực thì đen, gần đèn thì sáng.”', analysis: 'Sử dụng cặp từ trái nghĩa “đen – sáng” để đối lập hai môi trường ảnh hưởng đến việc rèn luyện nhân cách.' }
    ],
    nationalExamTips: [
      'Chú ý các câu hỏi tìm từ trái nghĩa với một từ đang mang nghĩa chuyển (ví dụ: “tính tình rất hiền” -> trái nghĩa là “dữ”; “rau già” -> trái nghĩa là “non”).'
    ],
    commonTraps: [
      'Chọn từ trái nghĩa theo nghĩa gốc trong khi từ trong câu đang dùng ở nghĩa chuyển.'
    ]
  },
  {
    id: 'da-nghia',
    title: 'Từ nhiều nghĩa (Nghĩa gốc & Nghĩa chuyển)',
    category: 'Từ vựng & Ngữ nghĩa',
    summary: 'Chuyên đề phân loại trọng tâm của vòng Thi Hương, Thi Hội và Thi Đình: nhận diện nghĩa gốc và các nghĩa chuyển của danh từ, động từ, tính từ nhiều nghĩa.',
    coreRules: [
      'Từ nhiều nghĩa (từ đa nghĩa) là từ có một nghĩa gốc (nghĩa ban đầu) và một hay một số nghĩa chuyển.',
      'Các nghĩa của từ nhiều nghĩa LUÔN CÓ MỐI LIÊN HỆ với nhau (thường dựa trên nét tương đồng về hình dáng, vị trí hoặc chức năng).'
    ],
    examples: [
      { context: 'Từ đa nghĩa: “chân bé” (nghĩa gốc) – “chân bàn, chân núi, chân mây” (nghĩa chuyển)', analysis: 'Đều có nét nghĩa chung là phần dưới cùng nâng đỡ hoặc tiếp giáp mặt đất.' },
      { context: 'Động từ đa nghĩa: “ăn cơm” (nghĩa gốc) – “tàu ăn than, da ăn nắng, hồ ăn thông ra sông” (nghĩa chuyển)', analysis: 'Đều mang nét nghĩa tiếp nhận hoặc lan tỏa vào bản thân.' }
    ],
    nationalExamTips: [
      'Trong trò chơi Chuột vàng tài ba, hãy đọc cả cụm từ đi kèm từ khóa để phân loại chính xác câu nào dùng nghĩa gốc, câu nào dùng nghĩa chuyển.'
    ],
    commonTraps: [
      'Nhầm các nghĩa chuyển xa của các động từ “ăn” (tàu ăn hàng, da ăn nắng), “chạy” (đồng hồ chạy), “chín” (nghĩ chín) thành từ đồng âm. Thực chất đó đều là TỪ ĐA NGHĨA!'
    ]
  },
  {
    id: 'dong-am',
    title: 'Từ đồng âm & Cách phân biệt với từ nhiều nghĩa',
    category: 'Từ vựng & Ngữ nghĩa',
    summary: 'Nhận diện các từ giống nhau hoàn toàn về âm thanh nhưng nghĩa hoàn toàn khác xa nhau và giải các câu đố chơi chữ bằng từ đồng âm.',
    coreRules: [
      'Từ đồng âm là những từ giống nhau hoàn toàn về âm thanh (cách phát âm, chữ viết) nhưng nghĩa hoàn toàn khác nhau, không có mối liên hệ nào với nhau.',
      'Từ đồng âm thường thuộc các từ loại khác nhau (ví dụ: một từ là danh từ chỉ sự vật, từ kia là động từ chỉ hoạt động hoặc tính từ chỉ tính chất).'
    ],
    examples: [
      { context: '“Chim đậu (1) trên cành” và “Nấu chè đậu (2) xanh”', analysis: '“Đậu (1)” là động từ chỉ hoạt động dừng lại của chim; “đậu (2)” là danh từ chỉ hạt thực phẩm.' },
      { context: '“Ngôi sao (1) trên bầu trời” và “Mẹ sao (2) chè khô trên chảo”', analysis: '“Sao (1)” là danh từ chỉ thiên thể; “sao (2)” là động từ chỉ việc rang khô trên chảo nóng.' }
    ],
    nationalExamTips: [
      'Mẹo vàng phân biệt ở vòng Tỉnh/Quốc gia: Hãy tự hỏi “Hai sự vật/hoạt động này có điểm gì giống nhau về hình dáng, vị trí, tính chất không?”. Nếu CÓ -> Từ nhiều nghĩa; nếu KHÔNG HỀ liên quan -> Từ đồng âm.'
    ],
    commonTraps: [
      'Nhầm từ đồng âm khác từ loại (như “cái bàn” và “bàn bạc công việc”) với từ nhiều nghĩa.'
    ]
  },
  {
    id: 'tu-loai',
    title: 'Từ loại: Danh từ – Động từ – Tính từ & Hiện tượng chuyển loại',
    category: 'Ngữ pháp & Câu',
    summary: 'Nhận diện chính xác Danh từ, Động từ, Tính từ dựa vào ý nghĩa và khả năng kết hợp từ trong câu văn cụ thể.',
    coreRules: [
      'Danh từ: chỉ người, vật, hiện tượng tự nhiên, khái niệm trừu tượng hoặc đơn vị. Thường kết hợp với các từ chỉ lượng ở phía trước (những, các, một, mọi...) và từ chỉ định ở phía sau (này, ấy, đó).',
      'Động từ: chỉ hoạt động (chạy, viết, xây dựng) hoặc trạng thái (ngủ, băn khoăn, xúc động, tự hào). Thường kết hợp với các phó từ: đã, đang, sẽ, hãy, đừng, chớ.',
      'Tính từ: chỉ đặc điểm, tính chất, màu sắc, hình dáng, phẩm chất. Thường kết hợp với các từ chỉ mức độ: rất, hơi, quá, lắm, cực kì.',
      'Dấu hiệu danh từ hóa: Khi động từ hoặc tính từ đứng sau các từ “sự, cuộc, nỗi, niềm, lòng” (như niềm vui, nỗi buồn, sự hi sinh, lòng tự hào) thì cả cụm đó đóng vai trò là cụm danh từ.'
    ],
    examples: [
      { context: 'Hiện tượng chuyển loại của từ “khoa học”', analysis: 'Trong “nghiên cứu khoa học”, “khoa học” là danh từ; nhưng trong “sắp xếp rất khoa học”, đứng sau phó từ “rất” nên “khoa học” chuyển thành tính từ.' }
    ],
    nationalExamTips: [
      'Luôn xét từ trong câu cụ thể, dùng phép thử kết hợp với “những/các” (danh từ), “đã/đang/hãy” (động từ) hoặc “rất/quá” (tính từ).'
    ],
    commonTraps: [
      'Nhầm động từ chỉ trạng thái tâm lí (như “lo lắng, băn khoăn, xúc động”) với tính từ hoặc danh từ.'
    ]
  },
  {
    id: 'dai-ket',
    title: 'Đại từ & Kết từ (Quan hệ từ)',
    category: 'Ngữ pháp & Câu',
    summary: 'Sử dụng chuẩn xác đại từ xưng hô, đại từ thay thế, đại từ nghi vấn và các kết từ / cặp kết từ biểu thị quan hệ ngữ pháp.',
    coreRules: [
      'Đại từ dùng để xưng hô (tôi, ta, chúng ta, họ, nó...), để trỏ/thay thế cho danh từ, động từ, tính từ hoặc cả cụm từ nhằm tránh lặp (thế, vậy, đó, ấy...) hoặc dùng để hỏi (ai, gì, nào, sao, bao nhiêu, bao giờ).',
      'Kết từ (Quan hệ từ) dùng để nối các từ ngữ hoặc các vế câu: và, với, hay, hoặc, nhưng, mà, thì, của, ở, tại, bằng, như, về, để...',
      'Các cặp kết từ thường gặp: Vì...nên... / Do...nên... / Nhờ...mà... (Nguyên nhân – Kết quả); Nếu...thì... / Hễ...thì... (Giả thiết/Điều kiện – Kết quả); Tuy...nhưng... / Mặc dù...nhưng... (Tương phản); Không những...mà còn... / Chẳng những...mà còn... (Tăng tiến).'
    ],
    examples: [
      { context: '“Lan rất thích vẽ tranh. Tôi cũng thế.”', analysis: 'Từ “thế” là đại từ thay thế cho cả cụm vị ngữ “rất thích vẽ tranh” ở câu trước.' }
    ],
    nationalExamTips: [
      'Phân biệt rõ cặp kết từ (Tuy...nhưng, Vì...nên) với cặp từ hô ứng (vừa...đã, chưa...đã, càng...càng, đâu...đấy, bao nhiêu...bấy nhiêu).'
    ],
    commonTraps: [
      'Dùng thiếu một vế của cặp kết từ hoặc ghép sai cặp (ví dụ: “Vì trời mưa nhưng em vẫn đi học” là sai ngữ pháp, phải sửa thành “Tuy trời mưa nhưng...”).'
    ]
  },
  {
    id: 'cau-don',
    title: 'Câu đơn – Trạng ngữ, Chủ ngữ & Vị ngữ',
    category: 'Ngữ pháp & Câu',
    summary: 'Phân tích cấu tạo nòng cốt của câu đơn (1 cụm Chủ ngữ – Vị ngữ) và nhận diện 6 loại trạng ngữ bổ sung ý nghĩa cho câu.',
    coreRules: [
      'Câu đơn là câu do một cụm Chủ ngữ – Vị ngữ (C–V) tạo thành (có thể có nhiều chủ ngữ hoặc nhiều vị ngữ song song nhưng không tạo thành hai cụm C–V độc lập).',
      'Chủ ngữ trả lời câu hỏi Ai? Con gì? Cái gì?; Vị ngữ trả lời câu hỏi Làm gì? Như thế nào? Là gì?.',
      'Sáu loại trạng ngữ: (1) Thời gian (Bao giờ? Khi nào?), (2) Nơi chốn (Ở đâu?), (3) Nguyên nhân (Vì sao? Nhờ đâu?), (4) Mục đích (Để làm gì? Nhằm mục đích gì?), (5) Phương tiện (Bằng cái gì? Với cái gì?), (6) Cách thức (Như thế nào?).'
    ],
    examples: [
      { context: '“Bằng đôi bàn tay khéo léo, nghệ nhân làng gốm đã tạo nên chiếc bình tinh xảo.”', analysis: 'Trạng ngữ chỉ phương tiện: “Bằng đôi bàn tay khéo léo”; Chủ ngữ: “nghệ nhân làng gốm”; Vị ngữ: “đã tạo nên chiếc bình tinh xảo”.' }
    ],
    nationalExamTips: [
      'Đừng nhầm trạng ngữ có cấu tạo giống cụm chủ – vị hoặc cụm giới từ dài thành một vế của câu ghép! Trạng ngữ ngăn cách với nòng cốt câu bằng dấu phẩy và trả lời cho các câu hỏi Khi nào / Ở đâu / Vì sao / Để làm gì / Bằng gì.'
    ],
    commonTraps: [
      'Nhầm trạng ngữ chỉ nguyên nhân (bắt đầu bằng “Vì + danh từ/cụm danh từ”, ví dụ: “Vì sương mù dày đặc, đoàn xe đi chậm”) với câu ghép nguyên nhân – kết quả.'
    ]
  },
  {
    id: 'cau-ghep',
    title: 'Câu ghép & Cách nối các vế câu ghép',
    category: 'Ngữ pháp & Câu',
    summary: 'Nhận diện các vế câu ghép (mỗi vế có đủ cấu trúc Chủ – Vị) và hai cách nối chính: nối bằng từ có tác dụng nối và nối trực tiếp bằng dấu câu.',
    coreRules: [
      'Câu ghép là câu do nhiều vế câu ghép lại; mỗi vế câu ghép thường có cấu tạo giống một câu đơn (có đủ Chủ ngữ và Vị ngữ riêng) và thể hiện một ý có quan hệ chặt chẽ với những vế câu khác.',
      'Cách 1 – Nối bằng những từ có tác dụng nối: (a) Nối bằng một kết từ; (b) Nối bằng một cặp kết từ; (c) Nối bằng một cặp từ hô ứng (vừa...đã, chưa...đã, mới...đã, càng...càng, đâu...đấy, nào...ấy).',
      'Cách 2 – Nối trực tiếp (không dùng từ nối): Giữa các vế câu cần có dấu phẩy (,), dấu chấm phẩy (;) hoặc dấu hai chấm (:).'
    ],
    examples: [
      { context: '“Mặt trời vừa nhô lên khỏi rặng tre, bầy chim đã ríu rít gọi bầy.”', analysis: 'Câu ghép gồm 2 vế C–V, nối với nhau bằng cặp phó từ hô ứng “vừa ... đã ...”.' }
    ],
    nationalExamTips: [
      'Trong cặp từ hô ứng, hai từ hô ứng (như “vừa”, “đã” hoặc “càng”, “càng”) luôn nằm ở vị trí ngay trước vị ngữ của từng vế câu (không đứng ở đầu câu như kết từ).'
    ],
    commonTraps: [
      'Nhầm câu đơn có 2 vị ngữ (1 Chủ ngữ + 2 Vị ngữ) thành câu ghép.'
    ]
  },
  {
    id: 'dau-cau',
    title: 'Dấu câu & Các phép liên kết câu trong đoạn văn',
    category: 'Ngữ pháp & Câu',
    summary: 'Nắm vững công dụng của 8 loại dấu câu và 3 phép liên kết câu cơ bản (Phép lặp từ ngữ, Phép thế, Phép nối).',
    coreRules: [
      'Dấu hai chấm (:): Báo hiệu bộ phận đứng sau là lời nói trực tiếp (dùng kèm ngoặc kép hoặc gạch đầu dòng) hoặc là lời giải thích, thuyết minh cho bộ phận đứng trước.',
      'Dấu ngoặc kép (“ ”): Đánh dấu lời dẫn trực tiếp, đánh dấu tên tác phẩm, hoặc đánh dấu từ ngữ được dùng với ý nghĩa đặc biệt.',
      'Dấu gạch ngang (-): Đặt ở đầu dòng để đánh dấu lời đối thoại hoặc các ý liệt kê; đặt ở giữa câu để đánh dấu bộ phận chú thích, giải thích.',
      'Ba phép liên kết câu: (1) Phép lặp từ ngữ (lặp lại từ đã dùng ở câu trước); (2) Phép thế (dùng đại từ hoặc từ ngữ đồng nghĩa thay cho từ ở câu trước); (3) Phép nối (dùng kết từ hoặc từ ngữ chuyển tiếp như “Tuy nhiên, Vì vậy, Ngoài ra, Thế nhưng...” ở đầu câu sau).'
    ],
    examples: [
      { context: '“Nguyễn Hiền đỗ Trạng nguyên năm mười ba tuổi. Vị trạng nguyên nhỏ tuổi ấy luôn khiêm tốn.”', analysis: 'Cụm từ “Vị trạng nguyên nhỏ tuổi ấy” ở câu 2 thay thế cho “Nguyễn Hiền” ở câu 1 -> Phép thế bằng từ ngữ đồng nghĩa.' }
    ],
    nationalExamTips: [
      'Khi đề bài hỏi một đoạn văn có những phép liên kết nào, hãy đối chiếu từng từ ở câu 2 với câu 1 để phát hiện trường hợp kết hợp cả Phép nối và Phép thế/Phép lặp.'
    ],
    commonTraps: [
      'Nhầm dấu gạch nối ngắn trong từ phiên âm (như Mát-xcơ-va) với dấu gạch ngang đánh dấu bộ phận chú thích.'
    ]
  },
  {
    id: 'tu-tu',
    title: 'Biện pháp tu từ: So sánh, Nhân hóa, Điệp ngữ',
    category: 'Văn học & Văn hóa',
    summary: 'Nhận diện dấu hiệu và phân tích tác dụng biểu đạt của biện pháp So sánh, 3 cách Nhân hóa và Điệp từ/Điệp ngữ trong thơ văn.',
    coreRules: [
      'So sánh: Đối chiếu sự vật, sự việc này với sự vật, sự việc khác có nét tương đồng. Gồm so sánh ngang bằng (như, tựa như, giống như, là) và so sánh không ngang bằng (hơn, kém, chẳng bằng, chưa bằng).',
      'Nhân hóa có 3 cách: (1) Gọi sự vật bằng từ vốn dùng để gọi người (ông, bà, bác, chị, cô, chú, nàng...); (2) Tả sự vật bằng từ vốn chỉ hoạt động, tính chất của người (thì thầm, trò chuyện, mặc áo, chải tóc, trầm ngâm...); (3) Trò chuyện, xưng hô thân mật với vật như với người (“Trâu ơi, ta bảo trâu này...”).',
      'Điệp từ / Điệp ngữ: Lặp lại có chủ đích một từ, cụm từ hoặc cả câu để nhấn mạnh ý, tạo nhịp điệu và cảm xúc.'
    ],
    examples: [
      { context: '“Mặt trời xuống biển như hòn lửa / Sóng đã cài then, đêm sập cửa.” (Huy Cận)', analysis: 'Câu 1 dùng biện pháp So sánh (“như hòn lửa”); câu 2 dùng biện pháp Nhân hóa (“cài then”, “sập cửa”) biến biển khơi thành ngôi nhà thân thuộc.' }
    ],
    nationalExamTips: [
      'Ở vòng Thi Hội – Thi Đình, các câu thơ thường kết hợp từ 2 biện pháp tu từ trở lên (vừa Nhân hóa vừa So sánh, hoặc vừa Nhân hóa vừa Điệp ngữ). Hãy đọc hết cả khổ thơ trước khi chốt đáp án.'
    ],
    commonTraps: [
      'Nhầm phép lặp liên kết giữa hai câu văn xuôi với biện pháp tu từ điệp ngữ trong một câu/khổ thơ.'
    ]
  },
  {
    id: 'sap-xep',
    title: 'Sắp xếp câu, đoạn văn & Luật thơ lục bát',
    category: 'Ngữ pháp & Câu',
    summary: 'Rèn luyện tư duy sắp xếp thẻ từ thành câu đúng ngữ pháp, sắp xếp câu thành đoạn văn logic và nắm vững quy tắc gieo vần, phối thanh của thơ lục bát.',
    coreRules: [
      'Trật tự chuẩn trong câu đơn có trạng ngữ: [Trạng ngữ] + , + [Chủ ngữ] + [Vị ngữ].',
      'Trật tự trong câu ghép có cặp kết từ: [Kết từ 1] + [Vế 1 (C1–V1)] + , + [Kết từ 2] + [Vế 2 (C2–V2)].',
      'Luật thơ lục bát truyền thống: Câu trên 6 tiếng (câu lục), câu dưới 8 tiếng (câu bát). Tiếng thứ 6 của câu lục (thanh bằng) hiệp vần với tiếng thứ 6 của câu bát (thanh bằng); tiếng thứ 8 của câu bát lại hiệp vần với tiếng thứ 6 của câu lục tiếp theo. Luật bằng – trắc ở các vị trí chẵn (2 – 4 – 6 – 8): Câu lục là Bằng – Trắc – Bằng; Câu bát là Bằng – Trắc – Bằng – Bằng.'
    ],
    examples: [
      { context: '“Trong đầm gì đẹp bằng sen / Lá xanh bông trắng lại chen nhị vàng.”', analysis: 'Tiếng thứ 6 câu lục là “sen” hiệp vần hoàn hảo với tiếng thứ 6 câu bát là “chen”.' }
    ],
    nationalExamTips: [
      'Khi chơi trò Trâu vàng uyên bác với câu thơ lục bát hoặc tục ngữ, hãy đếm số tiếng và tìm cặp từ hiệp vần để xếp đúng ngay trong 5 giây.'
    ],
    commonTraps: [
      'Đặt thẻ có dấu chấm kết thúc câu ở giữa hoặc đặt thẻ viết hoa đầu câu ở cuối.'
    ]
  },
  {
    id: 'van-hoa',
    title: 'Văn học, Lịch sử, Di sản Việt Nam & Giải đố chữ',
    category: 'Văn học & Văn hóa',
    summary: 'Tổng hợp kiến thức về các tác giả – tác phẩm lớp 5, gương các vị Trạng nguyên và danh nhân lịch sử, các Di sản thế giới tại Việt Nam và phương pháp giải câu đố chữ.',
    coreRules: [
      'Các vị Trạng nguyên tiêu biểu trong lịch sử: Nguyễn Hiền (Trạng nguyên nhỏ tuổi nhất – 13 tuổi, thời Trần), Mạc Đĩnh Chi (Lưỡng quốc Trạng nguyên – tác giả bài phú Bông sen trong giếng ngọc), Lương Thế Vinh (Trạng Lường – giỏi toán học, soạn Đại thành Toán pháp), Nguyễn Bỉnh Khiêm (Trạng Trình – dạy học ở am Bạch Vân).',
      'Các tác giả – tác phẩm tiêu biểu lớp 5: Tô Hoài (Dế Mèn phiêu lưu kí), Đoàn Giỏi (Đất rừng phương Nam), Trần Đăng Khoa (Hạt gạo làng ta), Nguyễn Đình Thi (Việt Nam thân yêu), Huy Cận (Đoàn thuyền đánh cá), Thép Mới (Cây tre Việt Nam).',
      'Phương pháp giải đố chữ: Đọc kĩ thao tác biến đổi trong câu đố (“Để nguyên... / Thêm sắc... / Bỏ huyền... / Thay nặng...”). Tìm từ thỏa mãn cả hai nghĩa ở hai dòng thơ rồi kiểm tra xem đề bài hỏi từ “khi để nguyên” hay từ “sau khi thêm/bớt dấu”.'
    ],
    examples: [
      { context: '“Để nguyên vằng vặc giữa trời / Thêm sắc hóa sắc màu tươi tinh khôi.”', analysis: 'Để nguyên là “trăng” (mặt trăng); thêm dấu sắc thành “trắng” (màu trắng).' }
    ],
    nationalExamTips: [
      'Khi giải đố chữ, luôn đọc câu hỏi cuối cùng của đề xem đề yêu cầu điền chữ “để nguyên” hay chữ “sau khi thêm dấu” để không điền ngược đáp án!'
    ],
    commonTraps: [
      'Điền thêm từ loại phía trước (như gõ “con cá” thay vì chỉ gõ chữ “cá”) — hệ thống của chúng ta đã hỗ trợ cả hai cách, nhưng khi thi thật chỉ nên gõ đúng 1 tiếng được đố.'
    ]
  },
  {
    id: 'doc-hieu',
    title: 'Đọc hiểu Ngữ liệu mới (Chuẩn Thông tư 27) & Cảm thụ văn học',
    category: 'Văn học & Văn hóa',
    summary: 'Phương pháp đọc hiểu đoạn văn xuôi và khổ thơ ngoài SGK (áp dụng chung cho cả 3 bộ sách Kết nối tri thức, Chân trời sáng tạo, Cánh diều): xác định câu chủ đề, phân tích từ loại – kết từ trong ngữ cảnh và cảm thụ hình ảnh nghệ thuật.',
    coreRules: [
      'Bước 1: Đọc toàn bộ ngữ liệu ngắn (80–150 chữ) để nắm nhân vật, cảnh vật được miêu tả và cảm xúc chủ đạo của tác giả.',
      'Bước 2: Xác định câu chủ đề (thường đứng ở đầu đoạn văn diễn dịch hoặc cuối đoạn văn quy nạp) nêu ý khái quát cho cả đoạn.',
      'Bước 3: Khi phân tích cảm thụ, luôn gắn biện pháp nghệ thuật (so sánh, nhân hóa, điệp từ/điệp ngữ, từ láy gợi hình) với nội dung/tình cảm mà tác giả muốn gửi gắm.'
    ],
    examples: [
      { context: 'Cảm thụ hình ảnh “Thân gầy guộc, lá mong manh / Mà sao nên lũy nên thành tre ơi?” (Nguyễn Duy)', analysis: 'Sự tương phản giữa vẻ ngoài mảnh mai (“gầy guộc, mong manh”) với sức mạnh kiên cố (“nên lũy nên thành”) tôn vinh sức mạnh của tinh thần đoàn kết Việt Nam.' }
    ],
    nationalExamTips: [
      'Với các câu hỏi suy luận ở vòng Tỉnh – Quốc gia, phương án đúng luôn là phương án khái quát được cả vẻ đẹp của sự vật lẫn tình cảm/thông điệp nhân văn của tác giả.'
    ],
    commonTraps: [
      'Chọn phương án chỉ nêu một chi tiết nhỏ lẻ hoặc hiểu câu thơ theo nghĩa đen máy móc.'
    ]
  },
  {
    id: 'do-chu',
    title: 'Giải đố chữ, Chiết tự tiếng Việt & Chơi chữ (Dự báo 2026)',
    category: 'Ngữ âm & Chính tả',
    summary: 'Tuyển tập câu đố chữ theo cấu tạo âm đầu – vần – dấu thanh (Để nguyên, Thêm sắc/huyền/hỏi/ngã/nặng, Bớt đầu, Thay vần) thường xuất hiện ở bài thi Điền khuyết Thi Hương, Thi Hội và Thi Đình.',
    coreRules: [
      'Quy tắc giải đố “Để nguyên – Thêm/Bớt dấu thanh”: Xác định nghĩa của từ gốc khi không thêm dấu (thanh ngang) hoặc có dấu gốc, sau đó thử ghép dấu thanh được nêu trong câu đố để kiểm tra nghĩa ở vế thứ hai.',
      'Quy tắc giải đố “Bớt đầu / Bớt đuôi / Thay phụ âm đầu”: Tách riêng phần phụ âm đầu và phần vần (ví dụ: chữ “Bàn” bỏ đầu “B” còn vần “an”; thay “Đ” thành “Đàn”).',
      'Quy tắc kiểm tra câu hỏi cuối: Luôn đọc kĩ dòng cuối xem đề hỏi “Từ để nguyên là chữ gì?” hay “Từ sau khi thêm dấu là chữ gì?” trước khi gõ đáp án.'
    ],
    examples: [
      { context: '“Để nguyên hạt ngọc nuôi người / Thêm nặng thành thứ dệt thời mịn êm.”', analysis: 'Để nguyên là “lúa” (hạt lúa nuôi người); thay dấu sắc bằng dấu nặng thành “lụa” (vải lụa mềm mịn).' },
      { context: '“Để nguyên tỏa sáng trời đêm / Thêm sắc tiếng sáo êm đềm ngân vang.”', analysis: 'Để nguyên là “sao” (ngôi sao); thêm dấu sắc thành “sáo” (tiếng sáo trúc / chim sáo).' }
    ],
    nationalExamTips: [
      'Nắm chắc 25 cặp đố chữ kinh điển của Trạng Nguyên Tiếng Việt: lúa/lụa, sao/sáo/sào, trăng/trắng, bàn/đàn/nhàn, mưa/dưa/thưa, cam/cám, đá/đà, mai/mài/mái, sen/sên, cò/cỏ/cọ, voi/vôi, gà/gạ, cau/cáu, tre/trẻ...'
    ],
    commonTraps: [
      'Đề hỏi “Từ để nguyên là từ gì?” nhưng học sinh lại gõ từ đã thêm dấu thanh.'
    ]
  },
  {
    id: 'sua-loi-cau',
    title: 'Sửa lỗi ngữ pháp câu & Tình huống Giao tiếp Thực tế (Dự báo 2026)',
    category: 'Ngữ pháp & Câu',
    summary: 'Phát hiện và chữa các lỗi câu thường gặp (câu thiếu chủ ngữ, thiếu vị ngữ, sai cặp quan hệ từ, lặp từ) và vận dụng thành ngữ, tục ngữ chuẩn mực vào tình huống giao tiếp học đường.',
    coreRules: [
      'Lỗi câu thiếu chủ ngữ hoặc thiếu vị ngữ: Thường xảy ra khi học sinh viết trạng ngữ quá dài rồi quên vị ngữ, hoặc dùng từ “qua, với, bằng” ở đầu câu khiến chủ ngữ bị biến thành trạng ngữ (VD sai: “Qua câu chuyện Dế Mèn cho em thấy bài học quý.” -> Sửa: Bỏ từ “Qua” hoặc thêm dấu phẩy và chủ ngữ “em”).',
      'Lỗi dùng sai cặp quan hệ từ: Dùng cặp từ không tương ứng với quan hệ ý nghĩa giữa hai vế câu (VD sai: “Mặc dù trời nắng to nên các bác nông dân vẫn ra đồng.” -> Sửa: Thay “nên” bằng “nhưng”).',
      'Ứng dụng thành ngữ, tục ngữ trong giao tiếp: Chọn câu tục ngữ/thành ngữ phù hợp với hoàn cảnh (khuyên bạn kiên trì: “Có công mài sắt, có ngày nên kim”; khuyên bạn đoàn kết: “Một cây làm chẳng nên non...”; khen người nói lời hay lẽ phải: “Lời nói chẳng mất tiền mua...”).'
    ],
    examples: [
      { context: 'Chữa câu sai: “Hình ảnh những bông lúa chín vàng rực trên cánh đồng.”', analysis: 'Đây mới chỉ là một cụm danh từ mở rộng, chưa có vị ngữ. Sửa lại: “Hình ảnh những bông lúa chín vàng rực trên cánh đồng thật trù phú, yên bình.”' },
      { context: 'Tình huống: Bạn Minh thấy bài tập khó muốn bỏ cuộc, em sẽ khuyên bạn câu tục ngữ nào?', analysis: 'Dùng câu “Chớ thấy sóng cả mà ngã tay chèo” hoặc “Có công mài sắt, có ngày nên kim”.' }
    ],
    nationalExamTips: [
      'Khi đề hỏi “Câu nào dưới đây viết đúng ngữ pháp?”, hãy gạch chân tìm đủ Chủ ngữ (Ai/Cái gì?) và Vị ngữ (Làm gì/Như thế nào?) cho từng phương án.'
    ],
    commonTraps: [
      'Nhầm một cụm danh từ rất dài (có định ngữ miêu tả phía sau từ “mà, đang, rất...”) là một câu hoàn chỉnh.'
    ]
  }
];

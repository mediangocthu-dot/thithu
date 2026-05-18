const fs = require("node:fs");
const path = require("node:path");

const typeDefs = [
  {
    subject: "Toán",
    gradeRange: [1, 1],
    category: "Số và phép tính",
    subcategory: "Cộng trong phạm vi 10",
    cognitiveSkill: "tính trực tiếp",
    answerFormat: "số",
    difficultyLevel: "basic",
    methodName: "Đếm thêm",
    recognitionRules: ["Có phép cộng hai số một chữ số", "Tổng không vượt quá 10", "Không có nhớ"],
    examplePrompt: "Tính 2 + 3.",
    exampleAnswer: "5",
    solutionSteps: ["Đếm từ số đầu tiên.", "Đếm thêm số đơn vị của số thứ hai.", "Dừng ở kết quả cuối.", "Viết phép tính hoàn chỉnh."],
    quickCheck: "Kết quả cộng phải lớn hơn hoặc bằng từng số hạng.",
    memoryTip: "Dùng que tính, chấm tròn hoặc ngón tay để đếm thêm."
  },
  {
    subject: "Toán",
    gradeRange: [1, 1],
    category: "Số và phép tính",
    subcategory: "Trừ trong phạm vi 20",
    cognitiveSkill: "tính trực tiếp",
    answerFormat: "số",
    difficultyLevel: "basic",
    methodName: "Bớt đi",
    recognitionRules: ["Có phép trừ hai số tự nhiên nhỏ", "Không yêu cầu mượn/chia/nhân"],
    examplePrompt: "Tính 9 - 2 và nói cách em làm.",
    exampleAnswer: "7",
    solutionSteps: ["Bắt đầu từ số bị trừ.", "Bớt đi số đơn vị của số trừ.", "Đếm số còn lại.", "Viết kết quả."],
    quickCheck: "Kết quả trừ phải nhỏ hơn hoặc bằng số bị trừ.",
    memoryTip: "Gạch bớt hoặc lùi trên trục số."
  },
  {
    subject: "Toán",
    gradeRange: [1, 1],
    category: "Số và phép tính",
    subcategory: "So sánh số trong phạm vi 20",
    cognitiveSkill: "nhận biết quan hệ",
    answerFormat: "dấu so sánh",
    difficultyLevel: "basic",
    methodName: "So vị trí khi đếm",
    recognitionRules: ["Có hai số tự nhiên nhỏ", "Yêu cầu điền dấu >, < hoặc ="],
    examplePrompt: "Dấu nào đúng: 8 ___ 5?",
    exampleAnswer: ">",
    solutionSteps: ["Đọc hai số cần so sánh.", "Xem số nào đứng sau khi đếm.", "Số đứng sau lớn hơn.", "Chọn dấu mở về phía số lớn."],
    quickCheck: "Miệng dấu lớn mở về phía số lớn.",
    memoryTip: "Cá sấu há miệng về phía số lớn."
  },
  {
    subject: "Toán",
    gradeRange: [1, 1],
    category: "Hình học",
    subcategory: "Nhận biết hình phẳng",
    cognitiveSkill: "nhận dạng",
    answerFormat: "tên hình hoặc ví dụ",
    difficultyLevel: "basic",
    methodName: "Quan sát cạnh và góc",
    recognitionRules: ["Yêu cầu nhận biết hình tròn, vuông, tam giác, chữ nhật", "Không yêu cầu tính chu vi/diện tích"],
    examplePrompt: "Kể tên 2 đồ vật có dạng hình tròn hoặc hình vuông.",
    exampleAnswer: "Đồng hồ hình tròn, ô gạch hình vuông.",
    solutionSteps: ["Nhìn hình dạng đồ vật.", "Đếm cạnh/góc nếu có.", "So với hình đã học.", "Gọi tên hình hoặc nêu ví dụ đúng."],
    quickCheck: "Hình tròn không có góc; hình vuông có 4 cạnh bằng nhau.",
    memoryTip: "Nhìn cạnh và góc trước khi gọi tên."
  },
  {
    subject: "Toán",
    gradeRange: [2, 2],
    category: "Số và phép tính",
    subcategory: "Cộng trừ trong phạm vi 100",
    cognitiveSkill: "đặt tính",
    answerFormat: "số",
    difficultyLevel: "basic",
    methodName: "Đặt tính thẳng cột",
    recognitionRules: ["Cộng hoặc trừ hai số hai chữ số", "Yêu cầu đặt tính hoặc tính theo hàng đơn vị/chục"],
    examplePrompt: "Đặt tính rồi tính 27 + 16.",
    exampleAnswer: "43",
    solutionSteps: ["Viết hàng đơn vị thẳng hàng đơn vị, hàng chục thẳng hàng chục.", "Tính hàng đơn vị trước.", "Nhớ/chuyển nếu cần.", "Tính hàng chục và viết kết quả."],
    quickCheck: "Cộng thì kết quả lớn hơn số hạng; trừ thì kết quả nhỏ hơn số bị trừ.",
    memoryTip: "Đơn vị thẳng đơn vị, chục thẳng chục."
  },
  {
    subject: "Toán",
    gradeRange: [2, 2],
    category: "Số và phép tính",
    subcategory: "Nhân là cộng lặp",
    cognitiveSkill: "chuyển biểu diễn",
    answerFormat: "phép nhân",
    difficultyLevel: "basic",
    methodName: "Nhóm bằng nhau",
    recognitionRules: ["Có nhiều nhóm bằng nhau", "Biểu thức cộng lặp cùng một số", "Không dùng phép nhân cho lớp 1"],
    examplePrompt: "3 + 3 + 3 + 3 bằng phép nhân nào?",
    exampleAnswer: "3 × 4",
    solutionSteps: ["Xác định số được lặp lại.", "Đếm số lần lặp.", "Viết số được lặp lại nhân với số lần.", "Kiểm tra bằng cộng lặp."],
    quickCheck: "a × b nghĩa là a được lấy b lần trong chương trình lớp 2.",
    memoryTip: "Cộng nhiều nhóm bằng nhau thì đổi sang nhân."
  },
  {
    subject: "Toán",
    gradeRange: [3, 3],
    category: "Số và phép tính",
    subcategory: "Bảng nhân chia",
    cognitiveSkill: "tính trực tiếp",
    answerFormat: "số",
    difficultyLevel: "basic",
    methodName: "Dùng bảng nhân/chia",
    recognitionRules: ["Có phép nhân/chia một chữ số", "Yêu cầu tính nhanh theo bảng"],
    examplePrompt: "Tính 6 × 4.",
    exampleAnswer: "24",
    solutionSteps: ["Nhận ra phép nhân trong bảng đã học.", "Nhớ bảng nhân tương ứng.", "Tính tích.", "So lại bằng cộng lặp nếu cần."],
    quickCheck: "Nếu hai số đều lớn hơn 2, tích thường lớn hơn tổng.",
    memoryTip: "Quên bảng nhân thì cộng lặp để kiểm tra."
  },
  {
    subject: "Toán",
    gradeRange: [3, 4],
    category: "Phân số",
    subcategory: "Nhận biết tử số mẫu số",
    cognitiveSkill: "nhận biết cấu trúc",
    answerFormat: "giải thích ngắn",
    difficultyLevel: "standard",
    methodName: "Đọc tử trên mẫu dưới",
    recognitionRules: ["Có phân số dạng a/b", "Hỏi ý nghĩa tử số hoặc mẫu số"],
    examplePrompt: "Trong phân số 2/5, số 5 cho biết điều gì?",
    exampleAnswer: "Mẫu số 5 cho biết đơn vị được chia thành 5 phần bằng nhau.",
    solutionSteps: ["Xác định số nằm dưới gạch phân số.", "Gọi đó là mẫu số.", "Mẫu số cho biết số phần bằng nhau của một đơn vị.", "Trả lời bằng câu đầy đủ."],
    quickCheck: "Mẫu số luôn nằm dưới gạch phân số.",
    memoryTip: "Mẫu ở dưới: chia cái bánh thành nhiều phần."
  },
  {
    subject: "Toán",
    gradeRange: [4, 6],
    category: "Phân số",
    subcategory: "Rút gọn phân số",
    cognitiveSkill: "biến đổi tương đương",
    answerFormat: "phân số tối giản",
    difficultyLevel: "standard",
    methodName: "Chia tử và mẫu cho UCLN",
    recognitionRules: ["Yêu cầu rút gọn phân số", "Có tử số và mẫu số cùng chia được cho một số lớn hơn 1"],
    examplePrompt: "Rút gọn phân số 18/24.",
    exampleAnswer: "3/4",
    solutionSteps: ["Tìm ước chung lớn nhất của tử và mẫu.", "Chia tử số cho ước chung lớn nhất.", "Chia mẫu số cho cùng ước đó.", "Kiểm tra tử và mẫu mới không còn ước chung lớn hơn 1."],
    quickCheck: "Rút gọn đúng thì giá trị không đổi và phân số phải tối giản.",
    memoryTip: "Tử và mẫu phải chia cùng một số."
  },
  {
    subject: "Toán",
    gradeRange: [4, 7],
    category: "Hình học",
    subcategory: "Chu vi diện tích hình chữ nhật",
    cognitiveSkill: "áp dụng công thức",
    answerFormat: "số kèm đơn vị",
    difficultyLevel: "standard",
    methodName: "Phân biệt chu vi và diện tích",
    recognitionRules: ["Có chiều dài và chiều rộng", "Hỏi chu vi hoặc diện tích hình chữ nhật"],
    examplePrompt: "Hình chữ nhật dài 8 cm, rộng 5 cm. Tính chu vi và diện tích.",
    exampleAnswer: "Chu vi 26 cm, diện tích 40 cm².",
    solutionSteps: ["Gạch chiều dài và chiều rộng.", "Chu vi = (dài + rộng) × 2.", "Diện tích = dài × rộng.", "Ghi đúng đơn vị cm và cm²."],
    quickCheck: "Chu vi đo đường bao quanh; diện tích đo phần mặt bên trong.",
    memoryTip: "Chu vi đi quanh mép, diện tích phủ kín mặt."
  },
  {
    subject: "Toán",
    gradeRange: [6, 9],
    category: "Đại số",
    subcategory: "Phương trình bậc nhất",
    cognitiveSkill: "giải phương trình",
    answerFormat: "x = ...",
    difficultyLevel: "standard",
    methodName: "Làm ngược phép tính quanh x",
    recognitionRules: ["Có ẩn x bậc nhất", "Có dấu bằng", "Yêu cầu giải phương trình"],
    examplePrompt: "Giải phương trình 3x + 5 = 20.",
    exampleAnswer: "x = 5",
    solutionSteps: ["Chuyển hằng số sang vế phải.", "Tính vế phải sau khi chuyển.", "Chia hai vế cho hệ số của x.", "Thử lại nghiệm vào phương trình ban đầu."],
    quickCheck: "Thay x vào đề, hai vế bằng nhau thì nghiệm đúng.",
    memoryTip: "Muốn tìm x, tháo các phép tính quanh x theo thứ tự ngược."
  },
  {
    subject: "Toán",
    gradeRange: [6, 9],
    category: "Thống kê",
    subcategory: "Nhận xét bảng số liệu",
    cognitiveSkill: "đọc và nhận xét",
    answerFormat: "nhận xét có số liệu",
    difficultyLevel: "standard",
    methodName: "Đọc bảng theo mốc",
    recognitionRules: ["Có bảng số liệu", "Yêu cầu nhận xét tăng/giảm/so sánh"],
    examplePrompt: "Dựa vào bảng dân số qua các năm, nhận xét xu hướng thay đổi.",
    exampleAnswer: "Dân số tăng/giảm theo số liệu trong bảng, cần dẫn mốc đầu và mốc cuối.",
    solutionSteps: ["Đọc tên bảng và đơn vị.", "So sánh mốc đầu với mốc cuối.", "Nêu xu hướng tăng, giảm hoặc ổn định.", "Dẫn số liệu cụ thể để chứng minh."],
    quickCheck: "Nhận xét bảng không có số liệu là nhận xét yếu.",
    memoryTip: "Đọc tên bảng, đơn vị, rồi mới nhận xét."
  },
  {
    subject: "Toán",
    gradeRange: [10, 12],
    category: "Hàm số",
    subcategory: "Tính giá trị hàm số",
    cognitiveSkill: "thay số",
    answerFormat: "giá trị số",
    difficultyLevel: "standard",
    methodName: "Thay x vào biểu thức",
    recognitionRules: ["Có ký hiệu f(x)", "Yêu cầu tính f(a)"],
    examplePrompt: "Cho f(x) = 2x + 3. Tính f(4).",
    exampleAnswer: "11",
    solutionSteps: ["Xác định giá trị x cần thay.", "Thay x vào biểu thức hàm số.", "Thực hiện phép tính theo thứ tự.", "Kết luận giá trị hàm số."],
    quickCheck: "Tính f(a) là thay a vào x, không phải giải phương trình.",
    memoryTip: "Thấy f(số) thì thay số đó vào x."
  },
  {
    subject: "Văn",
    gradeRange: [1, 5],
    category: "Đọc hiểu",
    subcategory: "Ý chính và chi tiết",
    cognitiveSkill: "tìm thông tin",
    answerFormat: "câu trả lời ngắn",
    difficultyLevel: "basic",
    methodName: "Ai làm gì",
    recognitionRules: ["Có đoạn kể chuyện ngắn", "Hỏi nhân vật, sự việc, ý chính"],
    examplePrompt: "Đọc đoạn kể về một bạn nhỏ giúp mẹ. Nêu việc tốt bạn nhỏ đã làm.",
    exampleAnswer: "Bạn nhỏ đã giúp mẹ bằng việc được nêu trong đoạn.",
    solutionSteps: ["Đọc hết đoạn.", "Tìm nhân vật chính.", "Tìm việc nhân vật đã làm.", "Trả lời bằng một câu đủ ý."],
    quickCheck: "Câu trả lời phải nhắc đúng nhân vật và việc làm.",
    memoryTip: "Hỏi đọc hiểu tiểu học thường xoay quanh: ai, làm gì, ở đâu, vì sao."
  },
  {
    subject: "Văn",
    gradeRange: [6, 12],
    category: "Đọc hiểu",
    subcategory: "Luận điểm và thông điệp",
    cognitiveSkill: "khái quát",
    answerFormat: "đoạn trả lời ngắn",
    difficultyLevel: "standard",
    methodName: "Tìm câu chủ đề",
    recognitionRules: ["Có văn bản nghị luận hoặc đoạn trích", "Hỏi luận điểm, thông điệp, tác dụng"],
    examplePrompt: "Đọc đoạn văn nghị luận ngắn. Xác định luận điểm chính.",
    exampleAnswer: "Luận điểm chính là ý kiến trung tâm được các câu còn lại làm rõ.",
    solutionSteps: ["Đọc nhan đề và câu mở đoạn.", "Gạch câu nêu ý kiến chính.", "Phân biệt luận điểm với dẫn chứng.", "Viết lại ý chính bằng lời của mình."],
    quickCheck: "Luận điểm trả lời câu hỏi: tác giả muốn khẳng định điều gì?",
    memoryTip: "Luận điểm là xương sống của đoạn văn."
  },
  {
    subject: "Văn",
    gradeRange: [2, 5],
    category: "Tập làm văn",
    subcategory: "Viết đoạn 3-5 câu",
    cognitiveSkill: "diễn đạt",
    answerFormat: "đoạn văn ngắn",
    difficultyLevel: "basic",
    methodName: "Mở - kể - cảm nghĩ",
    recognitionRules: ["Yêu cầu viết 3-5 câu", "Chủ đề gần gũi gia đình, bạn bè, trường lớp"],
    examplePrompt: "Viết 3-5 câu kể về một người bạn tốt.",
    exampleAnswer: "Đoạn có câu giới thiệu, chi tiết về bạn và câu nêu tình cảm.",
    solutionSteps: ["Chọn người hoặc sự việc muốn kể.", "Viết câu giới thiệu.", "Kể 1-2 chi tiết cụ thể.", "Viết câu kết nêu cảm nghĩ."],
    quickCheck: "Đoạn văn phải xoay quanh một người/sự việc chính.",
    memoryTip: "Mỗi câu nói một ý nhỏ."
  },
  {
    subject: "Văn",
    gradeRange: [6, 12],
    category: "Tập làm văn",
    subcategory: "Đoạn văn nghị luận",
    cognitiveSkill: "lập luận",
    answerFormat: "đoạn văn",
    difficultyLevel: "standard",
    methodName: "Luận điểm - lý lẽ - dẫn chứng",
    recognitionRules: ["Yêu cầu trình bày ý kiến", "Cần lý lẽ và dẫn chứng"],
    examplePrompt: "Viết đoạn văn trình bày vì sao cần tự học.",
    exampleAnswer: "Đoạn có luận điểm, lý lẽ, dẫn chứng và kết luận.",
    solutionSteps: ["Viết câu nêu luận điểm.", "Đưa lý do thứ nhất.", "Thêm dẫn chứng hoặc ví dụ.", "Giải thích dẫn chứng.", "Kết đoạn bằng câu khẳng định."],
    quickCheck: "Thiếu dẫn chứng thì lập luận yếu.",
    memoryTip: "Luận điểm - lý lẽ - dẫn chứng - kết luận."
  },
  {
    subject: "Anh",
    gradeRange: [1, 5],
    category: "Từ vựng",
    subcategory: "Từ quen thuộc",
    cognitiveSkill: "nhận biết nghĩa",
    answerFormat: "từ tiếng Anh",
    difficultyLevel: "basic",
    methodName: "Ghép nghĩa",
    recognitionRules: ["Hỏi nghĩa từ cơ bản", "Chủ đề màu sắc, đồ vật, gia đình, trường học"],
    examplePrompt: "Which word means 'màu đỏ'?",
    exampleAnswer: "red",
    solutionSteps: ["Đọc nghĩa tiếng Việt.", "Nhớ từ tiếng Anh tương ứng.", "So với các lựa chọn.", "Chọn từ khớp nghĩa."],
    quickCheck: "Từ đúng phải khớp nghĩa cơ bản trong chủ đề.",
    memoryTip: "Học từ theo nhóm màu sắc, đồ vật, hành động."
  },
  {
    subject: "Anh",
    gradeRange: [6, 12],
    category: "Ngữ pháp",
    subcategory: "Thì và hòa hợp chủ ngữ",
    cognitiveSkill: "chọn cấu trúc",
    answerFormat: "đáp án trắc nghiệm hoặc câu sửa",
    difficultyLevel: "standard",
    methodName: "Chủ ngữ - thì - động từ",
    recognitionRules: ["Có chỗ trống động từ", "Có dấu hiệu thì", "Cần hòa hợp chủ ngữ"],
    examplePrompt: "Choose the correct answer: She ___ English every evening.",
    exampleAnswer: "studies",
    solutionSteps: ["Xác định chủ ngữ.", "Tìm dấu hiệu thì.", "Chọn dạng động từ phù hợp với chủ ngữ.", "Đọc lại cả câu để kiểm tra nghĩa."],
    quickCheck: "She/he/it ở hiện tại đơn thường thêm s/es.",
    memoryTip: "She studies, I study."
  },
  {
    subject: "Lý",
    gradeRange: [6, 12],
    category: "Vật lý",
    subcategory: "Bài toán công thức",
    cognitiveSkill: "áp dụng công thức",
    answerFormat: "số kèm đơn vị",
    difficultyLevel: "standard",
    methodName: "Dữ kiện - công thức - thay số",
    recognitionRules: ["Có đại lượng vật lý và đơn vị", "Yêu cầu tính một đại lượng"],
    examplePrompt: "Một vật đi được 60 m trong 10 s. Tính vận tốc trung bình.",
    exampleAnswer: "6 m/s",
    solutionSteps: ["Gạch đại lượng đã cho.", "Chọn công thức phù hợp.", "Thay số vào công thức.", "Tính và ghi đơn vị."],
    quickCheck: "Kết quả vật lý thiếu đơn vị thường chưa đủ điểm.",
    memoryTip: "Luôn viết dữ kiện trước công thức."
  },
  {
    subject: "Hóa",
    gradeRange: [8, 12],
    category: "Hóa học",
    subcategory: "Cân bằng phương trình",
    cognitiveSkill: "bảo toàn nguyên tử",
    answerFormat: "phương trình cân bằng",
    difficultyLevel: "standard",
    methodName: "Đếm nguyên tử hai vế",
    recognitionRules: ["Có phương trình phản ứng", "Yêu cầu cân bằng hệ số"],
    examplePrompt: "Cân bằng phương trình H2 + O2 → H2O.",
    exampleAnswer: "2H2 + O2 → 2H2O",
    solutionSteps: ["Đếm số nguyên tử mỗi nguyên tố ở hai vế.", "Cân bằng nguyên tố xuất hiện ít chất trước.", "Thêm hệ số, không đổi chỉ số dưới.", "Kiểm tra lại số nguyên tử hai vế."],
    quickCheck: "Cân bằng phương trình không được thay chỉ số hóa học.",
    memoryTip: "Chỉ thêm hệ số phía trước chất."
  },
  {
    subject: "Sinh",
    gradeRange: [6, 12],
    category: "Sinh học",
    subcategory: "Giải thích hiện tượng",
    cognitiveSkill: "nguyên nhân - kết quả",
    answerFormat: "giải thích ngắn",
    difficultyLevel: "standard",
    methodName: "Cấu tạo gắn chức năng",
    recognitionRules: ["Hỏi vì sao hoặc giải thích hiện tượng sinh học", "Cần nêu cơ chế hoặc chức năng"],
    examplePrompt: "Vì sao cây xanh cần ánh sáng?",
    exampleAnswer: "Ánh sáng cần cho quang hợp, giúp cây tạo chất hữu cơ.",
    solutionSteps: ["Nêu hiện tượng được hỏi.", "Xác định quá trình sinh học liên quan.", "Giải thích vai trò của quá trình đó.", "Kết luận quan hệ nguyên nhân - kết quả."],
    quickCheck: "Câu sinh học tốt phải có chức năng hoặc cơ chế.",
    memoryTip: "Hỏi vì sao thì trả lời bằng nguyên nhân sinh học."
  },
  {
    subject: "Sử",
    gradeRange: [4, 12],
    category: "Lịch sử",
    subcategory: "Nguyên nhân - kết quả",
    cognitiveSkill: "phân tích sự kiện",
    answerFormat: "ý ngắn có dẫn chứng",
    difficultyLevel: "standard",
    methodName: "Trước - sau sự kiện",
    recognitionRules: ["Hỏi nguyên nhân, kết quả, ý nghĩa của sự kiện", "Cần phân biệt trước và sau"],
    examplePrompt: "Nêu một nguyên nhân và một kết quả của sự kiện lịch sử em đang học.",
    exampleAnswer: "Có nguyên nhân xảy ra trước và kết quả xảy ra sau sự kiện.",
    solutionSteps: ["Xác định sự kiện.", "Tìm yếu tố xảy ra trước làm nguyên nhân.", "Tìm thay đổi sau sự kiện làm kết quả.", "Viết thành hai ý rõ ràng."],
    quickCheck: "Nguyên nhân xảy ra trước, kết quả xảy ra sau.",
    memoryTip: "Trước là nguyên nhân, sau là kết quả."
  },
  {
    subject: "Địa",
    gradeRange: [4, 12],
    category: "Địa lý",
    subcategory: "Nhận xét bảng số liệu/bản đồ",
    cognitiveSkill: "đọc dữ liệu",
    answerFormat: "nhận xét có số liệu/vị trí",
    difficultyLevel: "standard",
    methodName: "Tên bảng - đơn vị - xu hướng",
    recognitionRules: ["Có bảng số liệu, bản đồ hoặc lược đồ", "Yêu cầu nhận xét phân bố/xu hướng"],
    examplePrompt: "Dựa vào bảng dân số qua các năm, nhận xét xu hướng thay đổi.",
    exampleAnswer: "Nêu tăng/giảm/ổn định và dẫn số liệu.",
    solutionSteps: ["Đọc tên bảng hoặc bản đồ.", "Đọc đơn vị/chú giải.", "So sánh các mốc hoặc vùng.", "Nêu nhận xét kèm số liệu/vị trí."],
    quickCheck: "Nhận xét địa lý phải có số liệu hoặc vị trí.",
    memoryTip: "Không có dẫn chứng thì nhận xét chưa chắc."
  },
  {
    subject: "Tin học",
    gradeRange: [3, 12],
    category: "Tư duy máy tính",
    subcategory: "Thuật toán và điều kiện",
    cognitiveSkill: "mô tả quy trình",
    answerFormat: "mô tả bước hoặc chọn đáp án",
    difficultyLevel: "standard",
    methodName: "Bước tuần tự và rẽ nhánh",
    recognitionRules: ["Hỏi thuật toán, if, lặp, điều kiện", "Cần mô tả các bước xử lý"],
    examplePrompt: "Trong thuật toán, cấu trúc if dùng để làm gì?",
    exampleAnswer: "Rẽ nhánh theo điều kiện.",
    solutionSteps: ["Xác định vấn đề cần xử lý.", "Tìm điều kiện đúng/sai.", "Nêu hành động khi điều kiện đúng.", "Nêu hành động khi điều kiện sai nếu có."],
    quickCheck: "Thuật toán phải là các bước rõ ràng để giải quyết việc gì đó.",
    memoryTip: "If nghĩa là nếu."
  },
  {
    subject: "GDCD",
    gradeRange: [1, 12],
    category: "Đạo đức và pháp luật",
    subcategory: "Xử lý tình huống",
    cognitiveSkill: "ra quyết định đúng",
    answerFormat: "phương án và lý do",
    difficultyLevel: "standard",
    methodName: "An toàn - tôn trọng - trách nhiệm",
    recognitionRules: ["Có tình huống ứng xử", "Yêu cầu nêu nên làm gì và vì sao"],
    examplePrompt: "Nếu thấy bạn xả rác trong lớp, em nên làm gì?",
    exampleAnswer: "Nhắc bạn bỏ rác đúng nơi và cùng giữ lớp sạch.",
    solutionSteps: ["Nhận ra hành vi chưa đúng.", "Chọn cách xử lý an toàn và tôn trọng.", "Nêu hành động cụ thể.", "Giải thích vì sao nên làm như vậy."],
    quickCheck: "Cách xử lý đúng phải an toàn, tôn trọng và có trách nhiệm.",
    memoryTip: "Thấy sai: dừng lại, nghĩ hậu quả, rồi hành động đúng."
  }
  ,
  {
    subject: "Toán",
    gradeRange: [6, 9],
    category: "Olympic Toán",
    subcategory: "Bất đẳng thức số học",
    cognitiveSkill: "chứng minh và đánh giá cực trị",
    answerFormat: "lời chứng minh",
    difficultyLevel: "olympiad",
    methodName: "Biến đổi tương đương và AM-GM/Cauchy",
    recognitionRules: ["Có yêu cầu chứng minh bất đẳng thức", "Biểu thức đối xứng hoặc có điều kiện dương", "Không chỉ thay số trực tiếp"],
    examplePrompt: "Cho a, b > 0. Chứng minh a/b + b/a ≥ 2.",
    exampleAnswer: "Theo AM-GM, a/b + b/a ≥ 2√((a/b)(b/a)) = 2.",
    solutionSteps: ["Xác định điều kiện dương.", "Tìm cấu trúc có thể áp dụng AM-GM hoặc Cauchy.", "Biến đổi để tích/căn triệt tiêu.", "Nêu dấu bằng xảy ra khi nào."],
    quickCheck: "Nếu có dạng x + 1/x với x > 0, nghĩ ngay đến AM-GM.",
    memoryTip: "Olympic bất đẳng thức: nhìn điều kiện dương và điểm rơi dấu bằng."
  },
  {
    subject: "Toán",
    gradeRange: [7, 10],
    category: "Olympic Toán",
    subcategory: "Số học chia hết",
    cognitiveSkill: "phân tích modulo",
    answerFormat: "lời chứng minh",
    difficultyLevel: "olympiad",
    methodName: "Xét đồng dư và phân tích trường hợp",
    recognitionRules: ["Có từ khóa chia hết, số nguyên, dư", "Yêu cầu chứng minh không tồn tại hoặc tìm điều kiện", "Cần xét modulo"],
    examplePrompt: "Chứng minh rằng n² + n luôn chia hết cho 2 với mọi số nguyên n.",
    exampleAnswer: "n² + n = n(n+1), tích hai số nguyên liên tiếp nên có một số chẵn.",
    solutionSteps: ["Nhận ra biểu thức có thể phân tích nhân tử.", "Viết n² + n = n(n+1).", "Hai số nguyên liên tiếp có một số chẵn.", "Tích chứa một thừa số chẵn nên chia hết cho 2."],
    quickCheck: "Gặp số nguyên và chia hết, thử phân tích nhân tử hoặc xét modulo.",
    memoryTip: "Hai số liên tiếp luôn một chẵn một lẻ."
  },
  {
    subject: "Toán",
    gradeRange: [8, 12],
    category: "Olympic Toán",
    subcategory: "Hình học phụ trợ",
    cognitiveSkill: "dựng hình phụ",
    answerFormat: "lời chứng minh hình học",
    difficultyLevel: "olympiad",
    methodName: "Tìm tam giác bằng nhau/đồng dạng qua đường phụ",
    recognitionRules: ["Có hình học chứng minh", "Dữ kiện góc/cạnh chưa đủ nếu không kẻ thêm", "Cần tìm quan hệ đồng dạng, đường tròn, trung điểm hoặc đường cao"],
    examplePrompt: "Trong tam giác ABC, M là trung điểm BC. Gợi ý kiểu giải khi cần chứng minh hai đoạn thẳng bằng nhau.",
    exampleAnswer: "Thường nối AM hoặc dựng điểm phụ để tạo hai tam giác bằng nhau/đồng dạng.",
    solutionSteps: ["Vẽ hình chính xác và đánh dấu dữ kiện.", "Tìm cặp tam giác có thể so sánh.", "Kẻ đường phụ tạo cạnh/góc tương ứng.", "Chứng minh bằng nhau/đồng dạng rồi suy ra kết luận."],
    quickCheck: "Nếu dữ kiện rời rạc, đường phụ thường nhằm gom chúng vào hai tam giác.",
    memoryTip: "Hình Olympic thường cần thêm một nét vẽ đúng chỗ."
  },
  {
    subject: "Anh",
    gradeRange: [8, 12],
    category: "English International",
    subcategory: "Inference Reading",
    cognitiveSkill: "infer unstated meaning",
    answerFormat: "best answer with evidence",
    difficultyLevel: "international",
    methodName: "Evidence elimination",
    recognitionRules: ["Question asks imply, infer, suggest, author's attitude", "Answer is not copied word-for-word", "Needs evidence from surrounding sentences"],
    examplePrompt: "In a reading passage, the author says the plan was 'ambitious but fragile'. What can be inferred?",
    exampleAnswer: "The plan had a high goal but could easily fail; choose the option supported by context.",
    solutionSteps: ["Locate the sentence with the clue.", "Read one sentence before and after.", "Paraphrase the implied meaning.", "Eliminate options too strong or unsupported.", "Choose the option backed by textual evidence."],
    quickCheck: "Inference answers must be supported, not merely possible.",
    memoryTip: "International reading: prove every answer with a line in the text."
  },
  {
    subject: "Lý",
    gradeRange: [9, 12],
    category: "Science Olympiad",
    subcategory: "Multi-step mechanics",
    cognitiveSkill: "model physical system",
    answerFormat: "derivation and numeric result",
    difficultyLevel: "olympiad",
    methodName: "Free-body diagram and conservation laws",
    recognitionRules: ["Có nhiều giai đoạn chuyển động/lực", "Không thể giải bằng một công thức duy nhất", "Cần chọn hệ, vẽ lực hoặc dùng bảo toàn"],
    examplePrompt: "Một vật trượt trên mặt phẳng nghiêng rồi đi vào đoạn ngang có ma sát. Nêu chiến lược giải.",
    exampleAnswer: "Chia bài thành từng giai đoạn, vẽ lực, dùng định luật II Newton hoặc bảo toàn năng lượng có công ma sát.",
    solutionSteps: ["Tách các giai đoạn chuyển động.", "Vẽ lực tác dụng ở từng giai đoạn.", "Chọn định luật phù hợp: Newton hoặc năng lượng.", "Liên kết vận tốc/điều kiện cuối giai đoạn trước với giai đoạn sau.", "Kiểm tra đơn vị và dấu của công/lực."],
    quickCheck: "Bài nhiều giai đoạn cần biến trung gian như vận tốc ở điểm nối.",
    memoryTip: "Khó vật lý: vẽ lực trước khi bấm máy."
  }
];

function gradeBucket([min, max]) {
  if (min === max) return `Lớp ${min}`;
  return `Lớp ${min}-${max}`;
}

function educationLevel([min, max]) {
  if (max <= 5) return "Tiểu học";
  if (min >= 10) return "THPT";
  if (min >= 6 && max <= 9) return "THCS";
  return "Liên cấp";
}

function signatureOf(def) {
  return [
    def.subject,
    def.gradeRange.join("-"),
    def.category,
    def.subcategory,
    def.cognitiveSkill,
    def.answerFormat,
    def.difficultyLevel,
    def.methodName
  ].join("|").toLowerCase();
}

const seen = new Set();
const items = [];

for (const def of typeDefs) {
  const signature = signatureOf(def);
  if (seen.has(signature)) {
    throw new Error(`Duplicate question type signature: ${signature}`);
  }
  seen.add(signature);
  items.push({
    id: signature
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, ""),
    signature,
    subject: def.subject,
    gradeRange: def.gradeRange,
    gradeLabel: gradeBucket(def.gradeRange),
    educationLevel: educationLevel(def.gradeRange),
    category: def.category,
    subcategory: def.subcategory,
    cognitiveSkill: def.cognitiveSkill,
    answerFormat: def.answerFormat,
    difficultyLevel: def.difficultyLevel,
    methodName: def.methodName,
    recognitionRules: def.recognitionRules,
    examplePrompt: def.examplePrompt,
    exampleAnswer: def.exampleAnswer,
    solutionSteps: def.solutionSteps,
    quickCheck: def.quickCheck,
    memoryTip: def.memoryTip,
    rubric: [
      "Nhận diện đúng kiểu câu hỏi",
      "Chọn đúng phương pháp giải",
      "Trình bày đủ bước chính",
      "Kết luận đúng định dạng đáp án"
    ],
    status: "base"
  });
}

const library = {
  version: 3,
  generatedAt: new Date().toISOString(),
  description: "Thư viện canonical các kiểu câu hỏi thi không trùng nhau. Mỗi item là một kiểu, ví dụ chỉ để minh họa.",
  items
};

const dataPath = path.join(__dirname, "..", "data", "question-bank.json");
const publicPath = path.join(__dirname, "..", "public", "data", "question-bank.json");
fs.writeFileSync(dataPath, `${JSON.stringify(library, null, 2)}\n`);
fs.mkdirSync(path.dirname(publicPath), { recursive: true });
fs.writeFileSync(publicPath, `${JSON.stringify(library, null, 2)}\n`);
console.log(`Wrote ${items.length} canonical question types.`);

const { readBaseLibrary, readQuestionBank, getMethod, pickBlueprints, pickQuestionBankItems } = require("./library");

function buildExamPrompt({ subject, grade, difficulty, questionCount, additions }) {
  const library = readBaseLibrary();
  const questionBank = readQuestionBank();
  const count = Number(questionCount || 8);
  const blueprints = pickBlueprints({ library, additions, subject, grade, difficulty, count });
  const bankItems = pickQuestionBankItems({ bank: questionBank, subject, grade, difficulty, count: Math.max(18, count * 3) });
  const methods = blueprints.map((blueprint) => ({
    blueprint,
    method: getMethod(library, blueprint.methodId)
  }));
  return {
    methods,
    prompt: [
      "Bạn là hệ thống tạo đề thi giáo dục Việt Nam cho học sinh lớp 1-12.",
      "Chỉ trả về JSON hợp lệ. Không markdown. Không giải thích ngoài JSON.",
      "Tạo một đề thi THẬT, biến đổi so với thư viện bằng bối cảnh/số liệu/câu chữ mới mỗi lần.",
      "Bắt buộc dùng kho KIỂU CÂU HỎI canonical bên dưới làm nguồn. Ví dụ trong kho chỉ là minh họa, không được copy y nguyên nếu không cần.",
      "Đề phải bám recognitionRules, methodName, solutionSteps, quickCheck và gradeRange của kiểu câu hỏi.",
      "Khi tạo câu cụ thể, hãy biến đổi số liệu/ngữ cảnh/câu chữ nhưng không vượt lớp.",
      "Mỗi câu phải có đáp án đúng, rubric, lời giải từng bước, mẹo nhận diện đúng/sai nhanh.",
      "Hỗ trợ trắc nghiệm, tự luận, đọc hiểu, bảng số liệu, sơ đồ/hình vẽ bằng mô tả text nếu cần.",
      "Schema JSON bắt buộc:",
      JSON.stringify({
        exam: {
          title: "string",
          subject: "string",
          grade: "number",
          durationMinutes: "number",
          antiCheat: { requireAllRequiredAnswers: true, randomizedFrom: "string" },
          questions: [
            {
              id: "string",
              type: "multiple-choice|open|essay|reading|science|data-table|diagram",
              kind: "string",
              prompt: "string",
              options: ["string"],
              answer: "string",
              table: [["string"]],
              diagramSpec: "string",
              methodId: "string",
              solutionSteps: ["string"],
              quickCheck: "string",
              memoryTip: "string",
              rubric: ["string"]
            }
          ],
          libraryFindings: [
            {
              isNewType: false,
              proposedId: "string",
              subject: "string",
              gradeRange: [1, 3],
              category: "string",
              subcategory: "string",
              cognitiveSkill: "string",
              answerFormat: "string",
              difficultyLevel: "basic|standard|advanced|olympiad|international",
              methodName: "string",
              recognitionRules: ["string"],
              examplePrompt: "string",
              exampleAnswer: "string",
              solutionSteps: ["string"],
              quickCheck: "string",
              memoryTip: "string",
              reason: "string"
            }
          ]
        }
      }),
      `Yêu cầu: môn ${subject}, lớp ${grade}, độ khó ${difficulty || "normal"}, số câu ${count}.`,
      "Kho đề cụ thể được phép dùng và biến đổi:",
      JSON.stringify(bankItems),
      "Thư viện dạng đề + phương pháp:",
      JSON.stringify(methods)
    ].join("\n")
  };
}

function buildGradePrompt({ exam, answers }) {
  return [
    "Bạn là hệ thống chấm bài tự động. Chỉ trả về JSON hợp lệ, không markdown.",
    "Chấm trắc nghiệm, tự luận, bài luận, tiếng Anh, khoa học và xã hội theo rubric trong đề.",
    "Phải nêu rõ đúng/sai, lý do sai, lời giải từng bước, ví dụ đúng-sai và mẹo ghi nhớ.",
    "Schema JSON:",
    JSON.stringify({
      result: {
        score: 0,
        summary: "string",
        details: [
          {
            questionId: "string",
            number: 1,
            kind: "string",
            correct: true,
            points: 1,
            feedback: "string",
            solution: "string",
            wrongReason: "string",
            correctExample: "string",
            wrongExample: "string",
            memoryTip: "string",
            flashcard: { front: "string", back: "string" }
          }
        ],
        badges: ["string"]
      }
    }),
    "Đề thi:",
    JSON.stringify(exam),
    "Bài làm:",
    JSON.stringify(answers)
  ].join("\n");
}

function buildFlashcardPrompt({ subject, grade, weakQuestions, additions }) {
  const library = readBaseLibrary();
  const questionBank = readQuestionBank();
  const blueprints = pickBlueprints({ library, additions, subject, grade, difficulty: "normal", count: 8 });
  const bankItems = pickQuestionBankItems({ bank: questionBank, subject, grade, difficulty: "normal", count: 12 });
  return [
    "Bạn là hệ thống tạo flashcards ôn luyện. Chỉ trả về JSON hợp lệ.",
    "Mỗi thẻ phải có mặt trước là câu hỏi/dấu hiệu nhận diện dạng đề, mặt sau là đáp án + mẹo nhanh.",
    "Ưu tiên câu sai nếu có, sau đó bổ sung từ thư viện dạng đề.",
    "Schema JSON:",
    JSON.stringify({ cards: [{ id: "string", front: "string", back: "string", tag: "string" }] }),
    `Môn ${subject}, lớp ${grade}.`,
    "Câu sai:",
    JSON.stringify(weakQuestions || []),
    "Thư viện liên quan:",
    JSON.stringify({ blueprints, bankItems })
  ].join("\n");
}

function buildOcrPrompt({ fileName, subject, grade }) {
  return [
    "Bạn là OCR giáo dục nâng cao. Đọc tài liệu đề thi và chuyển thành đề thi webapp.",
    "Nhận dạng văn bản, phân số, ký hiệu toán, bảng biểu, sơ đồ/hình vẽ bằng mô tả text nếu không thể vẽ.",
    "Chỉ trả về JSON hợp lệ. Không markdown.",
    "Schema JSON:",
    JSON.stringify({
      exam: {
        title: "string",
        subject: "string",
        grade: "number",
        durationMinutes: "number",
        antiCheat: { requireAllRequiredAnswers: true, randomizedFrom: "OCR thật từ tài liệu" },
        questions: [
          {
            id: "string",
            type: "multiple-choice|open|essay|reading|science|data-table|diagram",
            kind: "string",
            prompt: "string",
            options: ["string"],
            answer: "string",
            table: [["string"]],
            diagramSpec: "string",
            methodId: "string",
            solutionSteps: ["string"],
            quickCheck: "string",
            memoryTip: "string",
            rubric: ["string"]
          }
        ],
        ocr: { confidence: 0.9, detected: ["string"], note: "string" },
        libraryFindings: [
          { isNewType: false, proposedId: "string", subject: "string", gradeRange: [1, 3], category: "string", subcategory: "string", cognitiveSkill: "string", answerFormat: "string", difficultyLevel: "basic|standard|advanced|olympiad|international", methodName: "string", recognitionRules: ["string"], examplePrompt: "string", exampleAnswer: "string", solutionSteps: ["string"], quickCheck: "string", memoryTip: "string", reason: "string" }
        ]
      }
    }),
    `File: ${fileName}. Môn mặc định: ${subject}. Lớp mặc định: ${grade}.`
  ].join("\n");
}

function buildQuestionTypeAnalysisPrompt({ fileName, subject, grade, extractedText }) {
  return [
    "Bạn là hệ thống phân tích đề thi thành THƯ VIỆN KIỂU CÂU HỎI.",
    "Nhiệm vụ: đọc các câu hỏi thực tế trong tài liệu, gom những câu cùng bản chất thành kiểu canonical.",
    "Không lưu từng câu cụ thể thành kiểu riêng. Ví dụ thực tế chỉ đặt trong examplePrompt/sourceExample.",
    "Phải phân loại độ khó: basic, standard, advanced, olympiad, international.",
    "Nếu là dạng khó kiểu Olympic/quốc tế, phải ghi rõ kỹ thuật giải nâng cao.",
    "Chỉ trả JSON hợp lệ.",
    "Schema:",
    JSON.stringify({
      findings: [
        {
          isNewType: true,
          proposedId: "string",
          subject: "string",
          gradeRange: [1, 3],
          category: "string",
          subcategory: "string",
          cognitiveSkill: "string",
          answerFormat: "string",
          difficultyLevel: "basic|standard|advanced|olympiad|international",
          methodName: "string",
          recognitionRules: ["string"],
          examplePrompt: "câu hỏi thực tế tiêu biểu trích từ tài liệu",
          exampleAnswer: "đáp án hoặc hướng đáp án nếu có thể suy ra",
          solutionSteps: ["string"],
          quickCheck: "string",
          memoryTip: "string",
          reason: "vì sao đây là kiểu mới hoặc kiểu đã có"
        }
      ],
      stats: {
        sourceQuestionCount: 0,
        canonicalTypeCount: 0,
        notes: "string"
      }
    }),
    `File: ${fileName || "text input"}. Môn gợi ý: ${subject || "không rõ"}. Lớp gợi ý: ${grade || "không rõ"}.`,
    extractedText ? `Văn bản đã trích:\n${extractedText}` : "Nếu có file đính kèm, hãy đọc file."
  ].join("\n");
}

module.exports = {
  buildExamPrompt,
  buildGradePrompt,
  buildFlashcardPrompt,
  buildOcrPrompt,
  buildQuestionTypeAnalysisPrompt
};

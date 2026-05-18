const { sendJson, readJson, methodNotAllowed } = require("../lib/http");
const { readBaseLibrary, readQuestionBank, expandBlueprints, signatureForType, hasQuestionType } = require("../lib/library");
const { getDynamicAdditions, saveDynamicAddition } = require("../lib/store");
const { getCredits, spendCredit, resetCredits } = require("../lib/credits");
const { requireOpenAI, openAIResponse, uploadOpenAIFile } = require("../lib/openai");
const { buildExamPrompt, buildGradePrompt, buildFlashcardPrompt, buildOcrPrompt, buildQuestionTypeAnalysisPrompt } = require("../lib/prompts");

function clientId(req) {
  return req.headers["x-client-id"] || req.headers["X-Client-Id"] || "anonymous";
}

function normalizeExam(rawExam) {
  const exam = rawExam.exam || rawExam;
  exam.id = exam.id || `exam-${Date.now()}`;
  exam.grade = Number(exam.grade || 6);
  exam.durationMinutes = Number(exam.durationMinutes || 45);
  exam.antiCheat = {
    requireAllRequiredAnswers: true,
    randomizedFrom: exam.antiCheat?.randomizedFrom || "Thư viện kiểu câu hỏi thi + AI biến đổi thật"
  };
  exam.questions = (exam.questions || []).map((question, index) => ({
    id: question.id || `q-${index + 1}-${Date.now()}`,
    type: question.type || "open",
    kind: question.kind || "Câu hỏi",
    prompt: question.prompt || "",
    options: Array.isArray(question.options) ? question.options : [],
    answer: question.answer || "",
    table: question.table,
    diagramSpec: question.diagramSpec,
    methodId: question.methodId,
    solutionSteps: question.solutionSteps || [],
    quickCheck: question.quickCheck || "",
    memoryTip: question.memoryTip || "",
    rubric: question.rubric || []
  }));
  exam.generatedAt = new Date().toISOString();
  return exam;
}

async function persistNewFindings(findings = []) {
  const saved = [];
  const duplicates = [];
  const bank = readQuestionBank();
  const existingAdditions = await getDynamicAdditions();
  for (const finding of findings) {
    if (!finding?.isNewType || !finding.proposedId) continue;
    const candidate = {
      subject: finding.subject,
      gradeRange: finding.gradeRange || [Number(finding.grade || 1), Number(finding.grade || 12)],
      category: finding.category,
      subcategory: finding.subcategory,
      cognitiveSkill: finding.cognitiveSkill || finding.skill,
      answerFormat: finding.answerFormat || finding.type,
      difficultyLevel: finding.difficultyLevel || finding.difficulty || "standard",
      methodName: finding.methodName || finding.methodId
    };
    const signature = signatureForType(candidate);
    if (hasQuestionType({ bank, additions: existingAdditions, candidate })) {
      duplicates.push({ ...finding, signature });
      continue;
    }
    const addition = {
      id: finding.proposedId || signature.replace(/[^a-z0-9]+/g, "-"),
      signature,
      subject: finding.subject,
      gradeRange: candidate.gradeRange,
      gradeLabel: Array.isArray(candidate.gradeRange) ? `Lớp ${candidate.gradeRange[0]}-${candidate.gradeRange[1]}` : "",
      category: finding.category || "AI phát hiện",
      subcategory: finding.subcategory || finding.skill || "Kiểu mới",
      cognitiveSkill: candidate.cognitiveSkill,
      answerFormat: candidate.answerFormat,
      difficultyLevel: candidate.difficultyLevel,
      methodName: candidate.methodName,
      recognitionRules: finding.recognitionRules || [],
      examplePrompt: finding.examplePrompt || "",
      exampleAnswer: finding.exampleAnswer || "",
      solutionSteps: finding.solutionSteps || [],
      quickCheck: finding.quickCheck || "",
      memoryTip: finding.memoryTip || "",
      methodId: finding.methodId || "essay-claim-evidence",
      status: "dynamic",
      reason: finding.reason || "Model phát hiện dạng đề chưa có trong thư viện nền"
    };
    saved.push(addition);
    await saveDynamicAddition(addition);
  }
  return { saved, duplicates };
}

async function handleLibrary(req, res) {
  if (req.method !== "GET") return methodNotAllowed(res);
  const url = new URL(req.url || "/api/library", `http://${req.headers.host || "localhost"}`);
  const library = readBaseLibrary();
  const questionBank = readQuestionBank();
  const dynamicAdditions = await getDynamicAdditions();
  const expandedCount = expandBlueprints(library).length + dynamicAdditions.length;
  const subject = url.searchParams.get("subject");
  const grade = url.searchParams.get("grade");
  const type = url.searchParams.get("type");
  const category = url.searchParams.get("category");
  const subcategory = url.searchParams.get("subcategory");
  const difficultyLevel = url.searchParams.get("difficultyLevel");
  const search = (url.searchParams.get("q") || "").toLowerCase();
  const limit = Math.min(Number(url.searchParams.get("limit") || 60), 200);
  const offset = Math.max(Number(url.searchParams.get("offset") || 0), 0);
  let items = questionBank.items;
  if (subject) items = items.filter((item) => item.subject === subject);
  if (grade) items = items.filter((item) => Number(item.gradeRange?.[0] ?? item.grade) <= Number(grade) && Number(item.gradeRange?.[1] ?? item.grade) >= Number(grade));
  if (type) items = items.filter((item) => (item.answerFormat === type || item.cognitiveSkill === type));
  if (category) items = items.filter((item) => item.category === category);
  if (subcategory) items = items.filter((item) => item.subcategory === subcategory);
  if (difficultyLevel) items = items.filter((item) => item.difficultyLevel === difficultyLevel);
  if (search) {
    items = items.filter((item) =>
      [item.methodName, item.cognitiveSkill, item.examplePrompt, item.exampleAnswer, item.category, item.subcategory].some((value) => String(value || "").toLowerCase().includes(search))
    );
  }
  const types = Array.from(new Set(questionBank.items.map((item) => item.answerFormat || item.cognitiveSkill))).sort();
  const categories = Array.from(new Set(questionBank.items.map((item) => item.category))).sort();
  const subcategories = Array.from(new Set(questionBank.items.map((item) => item.subcategory))).sort();
  const difficultyLevels = Array.from(new Set(questionBank.items.map((item) => item.difficultyLevel))).filter(Boolean).sort();
  sendJson(res, 200, {
    library,
    questionBank: {
      version: questionBank.version,
      generatedAt: questionBank.generatedAt,
      itemCount: questionBank.items.length,
      types,
      categories,
      subcategories,
      difficultyLevels,
      items: items.slice(offset, offset + limit),
      filteredCount: items.length,
      limit,
      offset
    },
    dynamicAdditions,
    expandedCount,
    totalLibraryItems: expandedCount + questionBank.items.length
  });
}

async function handleCredits(req, res) {
  const id = clientId(req);
  if (req.method === "GET") {
    sendJson(res, 200, await getCredits(id));
    return;
  }
  if (req.method === "POST") {
    sendJson(res, 200, await resetCredits(id));
    return;
  }
  methodNotAllowed(res);
}

async function handleGenerateExam(req, res) {
  if (req.method !== "POST") return methodNotAllowed(res);
  const body = await readJson(req);
  const id = clientId(req);
  requireOpenAI();
  const additions = await getDynamicAdditions();
  const { prompt } = buildExamPrompt({
    subject: body.subject || "Toán",
    grade: Number(body.grade || 6),
    difficulty: body.difficulty || "normal",
    questionCount: body.questionCount || 8,
    additions
  });
  const ai = await openAIResponse({ input: prompt, json: true, maxOutputTokens: 6500 });
  const exam = normalizeExam(ai.exam || ai);
  const libraryUpdate = await persistNewFindings(ai.exam?.libraryFindings || ai.libraryFindings);
  const credits = await spendCredit(id, "Tạo đề");
  sendJson(res, 200, { credits, exam, libraryUpdate });
}

async function handleGrade(req, res) {
  if (req.method !== "POST") return methodNotAllowed(res);
  const body = await readJson(req);
  requireOpenAI();
  const ai = await openAIResponse({
    input: buildGradePrompt({ exam: body.exam, answers: body.answers }),
    json: true,
    maxOutputTokens: 6500
  });
  const credits = await spendCredit(clientId(req), "Nộp bài");
  sendJson(res, 200, { credits, result: ai.result || ai });
}

async function handleFlashcards(req, res) {
  if (req.method !== "POST") return methodNotAllowed(res);
  const body = await readJson(req);
  requireOpenAI();
  const additions = await getDynamicAdditions();
  const ai = await openAIResponse({
    input: buildFlashcardPrompt({
      subject: body.subject || "Toán",
      grade: Number(body.grade || 6),
      weakQuestions: body.weakQuestions || [],
      additions
    }),
    json: true,
    maxOutputTokens: 3200
  });
  const credits = await spendCredit(clientId(req), "Tạo flashcards");
  sendJson(res, 200, { credits, cards: ai.cards || [] });
}

async function handleOcr(req, res) {
  if (req.method !== "POST") return methodNotAllowed(res);
  const body = await readJson(req);
  requireOpenAI();
  if (!body.base64 || !body.mimeType) {
    throw new Error("Thiếu dữ liệu file OCR. Frontend phải gửi base64 và mimeType.");
  }
  const prompt = buildOcrPrompt({
    fileName: body.fileName || "upload",
    subject: body.subject || "Toán",
    grade: Number(body.grade || 6)
  });
  let input;
  if (String(body.mimeType).startsWith("image/")) {
    input = [{
      role: "user",
      content: [
        { type: "input_text", text: prompt },
        { type: "input_image", image_url: `data:${body.mimeType};base64,${body.base64}` }
      ]
    }];
  } else {
    const fileId = await uploadOpenAIFile({
      name: body.fileName,
      mimeType: body.mimeType,
      base64: body.base64
    });
    input = [{
      role: "user",
      content: [
        { type: "input_text", text: prompt },
        { type: "input_file", file_id: fileId }
      ]
    }];
  }
  const ai = await openAIResponse({ input, json: true, maxOutputTokens: 8000 });
  const exam = normalizeExam(ai.exam || ai);
  const libraryUpdate = await persistNewFindings(ai.exam?.libraryFindings || ai.libraryFindings);
  const credits = await spendCredit(clientId(req), "OCR tài liệu");
  sendJson(res, 200, { credits, exam, libraryUpdate });
}

async function handleAnalyzeTypes(req, res) {
  if (req.method !== "POST") return methodNotAllowed(res);
  const body = await readJson(req);
  requireOpenAI();
  const prompt = buildQuestionTypeAnalysisPrompt({
    fileName: body.fileName,
    subject: body.subject,
    grade: body.grade,
    extractedText: body.text
  });
  let input = prompt;
  if (body.base64 && body.mimeType) {
    if (String(body.mimeType).startsWith("image/")) {
      input = [{
        role: "user",
        content: [
          { type: "input_text", text: prompt },
          { type: "input_image", image_url: `data:${body.mimeType};base64,${body.base64}` }
        ]
      }];
    } else {
      const fileId = await uploadOpenAIFile({
        name: body.fileName,
        mimeType: body.mimeType,
        base64: body.base64
      });
      input = [{
        role: "user",
        content: [
          { type: "input_text", text: prompt },
          { type: "input_file", file_id: fileId }
        ]
      }];
    }
  }
  const ai = await openAIResponse({ input, json: true, maxOutputTokens: 6500 });
  const libraryUpdate = await persistNewFindings(ai.findings || []);
  const credits = await spendCredit(clientId(req), "Phân tích kiểu câu hỏi");
  sendJson(res, 200, { credits, analysis: ai, libraryUpdate });
}

async function withErrors(req, res, handler) {
  try {
    await handler(req, res);
  } catch (error) {
    const status = error.code === "CONFIG_MISSING" ? 503 : error.code === "NO_CREDITS" ? 402 : 500;
    sendJson(res, status, { error: error.message, code: error.code || "SERVER_ERROR" });
  }
}

module.exports = {
  withErrors,
  handleLibrary,
  handleCredits,
  handleGenerateExam,
  handleGrade,
  handleFlashcards,
  handleOcr,
  handleAnalyzeTypes
};

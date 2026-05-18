const fs = require("node:fs");
const path = require("node:path");

const LIBRARY_PATH = path.join(__dirname, "..", "data", "exam-library.json");
const QUESTION_BANK_PATH = path.join(__dirname, "..", "data", "question-bank.json");

function readBaseLibrary() {
  return JSON.parse(fs.readFileSync(LIBRARY_PATH, "utf8"));
}

function readQuestionBank() {
  return JSON.parse(fs.readFileSync(QUESTION_BANK_PATH, "utf8"));
}

function getGradeBand(library, grade) {
  return library.gradeBands.find((band) => grade >= band.min && grade <= band.max) || library.gradeBands[0];
}

function expandBlueprints(library = readBaseLibrary()) {
  const blueprints = [];
  for (const seed of library.questionTypeSeeds) {
    for (let grade = 1; grade <= 12; grade += 1) {
      const gradeBand = getGradeBand(library, grade);
      for (const mode of ["kiểm tra nhanh", "thi giữa kỳ", "thi cuối kỳ", "ôn chuyên đề", "đề nâng cao"]) {
        blueprints.push({
          id: `${seed.id}-g${grade}-${mode}`.toLowerCase().replaceAll(" ", "-"),
          seedId: seed.id,
          subject: seed.subject,
          grade,
          gradeBand: gradeBand.id,
          mode,
          type: seed.type,
          skill: seed.skill,
          methodId: seed.methodId,
          difficulty: seed.difficulty
        });
      }
    }
  }
  return blueprints;
}

function getMethod(library, methodId) {
  return library.methods.find((method) => method.id === methodId) || library.methods[0];
}

function pickBlueprints({ library, additions = [], subject, grade, difficulty, count = 8 }) {
  const all = [...expandBlueprints(library), ...additions];
  const filtered = all.filter((item) =>
    item.subject === subject &&
    Number(item.grade) === Number(grade) &&
    (!difficulty || difficulty === "normal" || item.difficulty === difficulty || item.difficulty === "normal")
  );
  const pool = filtered.length ? filtered : all.filter((item) => item.subject === subject);
  return shuffle(pool, `${Date.now()}-${subject}-${grade}-${difficulty}`).slice(0, count);
}

function pickQuestionBankItems({ bank = readQuestionBank(), subject, grade, difficulty, count = 16 }) {
  const normalizedGrade = Number(grade);
  const exact = bank.items.filter((item) =>
    item.subject === subject &&
    Number(item.gradeRange?.[0] ?? item.grade) <= normalizedGrade &&
    Number(item.gradeRange?.[1] ?? item.grade) >= normalizedGrade &&
    (!difficulty || difficulty === "normal" || item.difficulty === difficulty || item.difficulty === "normal")
  );
  const subjectPool = bank.items.filter((item) => item.subject === subject);
  const pool = exact.length ? exact : subjectPool;
  return shuffle(pool, `${Date.now()}-${subject}-${grade}-${difficulty}-bank`).slice(0, count);
}

function signatureForType(type) {
  const gradeRange = type.gradeRange || [type.grade || 1, type.grade || 12];
  return [
    type.subject,
    Array.isArray(gradeRange) ? gradeRange.join("-") : String(gradeRange),
    type.category,
    type.subcategory,
    type.cognitiveSkill || type.skill,
    type.answerFormat || type.type,
    type.difficultyLevel || type.difficulty || "",
    type.methodName || type.methodId
  ].map((part) => String(part || "").trim().toLowerCase()).join("|");
}

function hasQuestionType({ bank = readQuestionBank(), additions = [], candidate }) {
  const signature = signatureForType(candidate);
  return [...bank.items, ...additions].some((item) => (item.signature || signatureForType(item)) === signature);
}

function shuffle(items, seed) {
  const copy = [...items];
  let state = hash(seed);
  for (let i = copy.length - 1; i > 0; i -= 1) {
    state = (state * 1664525 + 1013904223) >>> 0;
    const j = state % (i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function hash(text) {
  let value = 2166136261;
  for (const char of String(text)) {
    value ^= char.charCodeAt(0);
    value = Math.imul(value, 16777619);
  }
  return value >>> 0;
}

module.exports = {
  readBaseLibrary,
  readQuestionBank,
  expandBlueprints,
  getMethod,
  pickBlueprints,
  pickQuestionBankItems,
  signatureForType,
  hasQuestionType
};

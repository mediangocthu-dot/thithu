const fs = require("node:fs");

const bank = JSON.parse(fs.readFileSync("data/question-bank.json", "utf8"));
const errors = [];
const warnings = [];

function addError(item, message) {
  errors.push({ id: item.id, subject: item.subject, grade: item.grade, prompt: item.prompt, message });
}

function addWarning(item, message) {
  warnings.push({ id: item.id, subject: item.subject, grade: item.grade, prompt: item.prompt, message });
}

function gcd(a, b) {
  while (b) [a, b] = [b, a % b];
  return Math.abs(a);
}

function assertMultipleChoice(item) {
  if (!/trắc nghiệm|chọn đáp án/i.test(item.answerFormat || "")) return;
  if (!item.exampleAnswer) addError(item, "Choice-like type needs exampleAnswer.");
}

function assertGradeAlignment(item) {
  const [min, max] = item.gradeRange || [item.grade, item.grade];
  if (item.subject === "Toán" && min === 1 && max === 1) {
    if (item.examplePrompt.includes(String.fromCharCode(215)) || /nhân|chia|phân số|phương trình|diện tích/i.test(item.examplePrompt)) {
      addError(item, "Math grade 1 contains content above grade level.");
    }
  }
}

function assertMathAnswers(item) {
  if (item.subject !== "Toán") return;

  let match = item.examplePrompt.match(/^Tính (\d+) \+ (\d+)\.$/);
  if (match) {
    const expected = Number(match[1]) + Number(match[2]);
    if (String(expected) !== String(item.exampleAnswer)) addError(item, `Expected ${expected}, got ${item.exampleAnswer}.`);
  }

  match = item.examplePrompt.match(/^Tính (\d+) - (\d+) và nói cách em làm\.$/);
  if (match) {
    const expected = Number(match[1]) - Number(match[2]);
    if (String(expected) !== String(item.exampleAnswer)) addError(item, `Expected ${expected}, got ${item.exampleAnswer}.`);
  }

  match = item.examplePrompt.match(/^Tính (\d+) × (\d+)\.$/);
  if (match) {
    const expected = Number(match[1]) * Number(match[2]);
    if (String(expected) !== String(item.exampleAnswer)) addError(item, `Expected ${expected}, got ${item.exampleAnswer}.`);
  }

  match = item.examplePrompt.match(/^Rút gọn phân số (\d+)\/(\d+)\.$/);
  if (match) {
    const n = Number(match[1]);
    const d = Number(match[2]);
    const g = gcd(n, d);
    const expected = `${n / g}/${d / g}`;
    if (String(item.exampleAnswer) !== expected) addError(item, `Expected simplified fraction ${expected}, got ${item.exampleAnswer}.`);
  }

  match = item.examplePrompt.match(/^Hình chữ nhật.*dài (\d+) cm.*rộng (\d+) cm.*Tính chu vi và diện tích\.$/);
  if (match) {
    const l = Number(match[1]);
    const w = Number(match[2]);
    const perimeter = (l + w) * 2;
    const area = l * w;
    if (!String(item.exampleAnswer).includes(String(perimeter)) || !String(item.exampleAnswer).includes(String(area))) {
      addError(item, `Expected perimeter ${perimeter} and area ${area}, got ${item.exampleAnswer}.`);
    }
  }

  match = item.examplePrompt.match(/^Giải phương trình (\d+)x \+ (\d+) = (\d+)\.$/);
  if (match) {
    const a = Number(match[1]);
    const b = Number(match[2]);
    const c = Number(match[3]);
    const expected = (c - b) / a;
    if (!Number.isInteger(expected)) addWarning(item, `Equation has non-integer answer ${expected}.`);
    if (!String(item.exampleAnswer).includes(String(expected))) addError(item, `Expected x = ${expected}, got ${item.exampleAnswer}.`);
  }
}

const signatures = new Set();
for (const item of bank.items) {
  if (signatures.has(item.signature)) addError(item, "Duplicate signature.");
  signatures.add(item.signature);
  assertMultipleChoice(item);
  assertGradeAlignment(item);
  assertMathAnswers(item);
  if (!item.category || !item.subcategory) addError(item, "Missing category/subcategory.");
  if (!item.gradeRange || item.gradeRange.length !== 2) addError(item, "Missing gradeRange.");
  if (!["basic", "standard", "advanced", "olympiad", "international"].includes(item.difficultyLevel)) addError(item, "Invalid or missing difficultyLevel.");
  if (!item.recognitionRules || item.recognitionRules.length < 2) addError(item, "Needs recognitionRules.");
  if (!item.examplePrompt || !item.exampleAnswer) addError(item, "Needs examplePrompt/exampleAnswer.");
  if (!Array.isArray(item.solutionSteps) || item.solutionSteps.length < 3) addError(item, "Needs at least 3 solution steps.");
  if (!item.quickCheck) addError(item, "Missing quickCheck.");
  if (!item.memoryTip) addError(item, "Missing memoryTip.");
}

if (warnings.length) {
  console.warn(`Warnings: ${warnings.length}`);
  for (const warning of warnings.slice(0, 10)) console.warn(warning);
}

if (errors.length) {
  console.error(`Question bank validation failed: ${errors.length} errors`);
  for (const error of errors.slice(0, 20)) console.error(error);
  process.exit(1);
}

console.log(`Question bank validation passed: ${bank.items.length} items checked.`);

const subjects = [
  { id: "Toán", icon: "∑" },
  { id: "Văn", icon: "V" },
  { id: "Anh", icon: "EN" },
  { id: "Lý", icon: "F" },
  { id: "Hóa", icon: "H" },
  { id: "Sinh", icon: "S" },
  { id: "Sử", icon: "LS" },
  { id: "Địa", icon: "ĐL" },
  { id: "Tin học", icon: "IT" },
  { id: "GDCD", icon: "CD" }
];

const appState = {
  credits: null,
  selectedSubject: "Toán",
  currentExam: null,
  ocrExam: null,
  timerId: null,
  remainingSeconds: 0,
  gradeResult: null,
  flashcards: [],
  gameScore: 0,
  badges: [],
  scratchHistory: [],
  activeAnswerBox: null
};

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => Array.from(document.querySelectorAll(selector));
const CLIENT_ID_KEY = "edutouch-client-id";

function getClientId() {
  let id = localStorage.getItem(CLIENT_ID_KEY);
  if (!id) {
    id = crypto.randomUUID ? crypto.randomUUID() : `client-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    localStorage.setItem(CLIENT_ID_KEY, id);
  }
  return id;
}

for (let grade = 1; grade <= 12; grade += 1) {
  const option = document.createElement("option");
  option.value = String(grade);
  option.textContent = `Lớp ${grade}`;
  if (grade === 6) option.selected = true;
  $("#gradeSelect").append(option);
}

function initLibraryControls() {
  $("#librarySubject").innerHTML = `<option value="">Tất cả môn</option>` + subjects.map((subject) => `<option value="${subject.id}">${subject.id}</option>`).join("");
  $("#libraryGrade").innerHTML = `<option value="">Tất cả lớp</option>` + Array.from({ length: 12 }, (_, index) => `<option value="${index + 1}">Lớp ${index + 1}</option>`).join("");
  $("#libraryType").innerHTML = `<option value="">Tất cả dạng</option>`;
  $("#libraryCategory").innerHTML = `<option value="">Tất cả phân loại lớn</option>`;
  $("#librarySubcategory").innerHTML = `<option value="">Tất cả phân loại nhỏ</option>`;
  $("#libraryDifficulty").innerHTML = `<option value="">Tất cả độ khó</option>`;
}

$("#subjectPills").innerHTML = subjects.map((subject) => `
  <button class="subject-pill ${subject.id === appState.selectedSubject ? "active" : ""}" data-subject="${subject.id}">
    ${subject.icon} ${subject.id}
  </button>
`).join("");

async function api(path, payload) {
  const response = await fetch(path, {
    method: payload ? "POST" : "GET",
    headers: {
      "X-Client-Id": getClientId(),
      ...(payload ? { "Content-Type": "application/json" } : {})
    },
    body: payload ? JSON.stringify(payload) : undefined
  });
  const body = await response.json();
  if (!response.ok) throw new Error(body.error || "Có lỗi xảy ra");
  return body;
}

function showError(error) {
  const message = error?.message || String(error);
  if (message.includes("OPENAI_API_KEY")) {
    alert("OCR thật cần cấu hình OPENAI_API_KEY trên máy local hoặc Vercel. Hiện chưa có key nên hệ thống không chạy mock.");
    return;
  }
  if (message.includes("KV")) {
    alert("Tính năng này cần cấu hình KV_REST_API_URL và KV_REST_API_TOKEN để lưu credits/thư viện động.");
    return;
  }
  alert(message);
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error);
    reader.onload = () => {
      const dataUrl = String(reader.result || "");
      resolve(dataUrl.split(",")[1] || "");
    };
    reader.readAsDataURL(file);
  });
}

function showScreen(id) {
  $$(".screen").forEach((screen) => screen.classList.toggle("active", screen.id === id));
  if (id === "exam") validateSubmission();
}

async function loadCredits() {
  appState.credits = await api("/api/credits");
  renderCredits();
}

async function loadLibraryStats() {
  try {
    const body = await api("/api/library");
    const stat = document.querySelector(".hero-stats div:nth-child(2) strong");
    if (stat) stat.textContent = `${body.totalLibraryItems || body.expandedCount}+`;
    hydrateLibraryFacets(body.questionBank || {});
  } catch {
    // Library stats are non-critical; generation API still reports configuration issues directly.
  }
}

function hydrateSelect(id, label, values) {
  const select = $(`#${id}`);
  const current = select.value;
  select.innerHTML = `<option value="">${label}</option>` + values.map((value) => `<option value="${escapeHtml(value)}">${escapeHtml(value)}</option>`).join("");
  select.value = values.includes(current) ? current : "";
}

function hydrateLibraryFacets(bank) {
  hydrateSelect("libraryType", "Tất cả dạng", bank.types || []);
  hydrateSelect("libraryCategory", "Tất cả phân loại lớn", bank.categories || []);
  hydrateSelect("librarySubcategory", "Tất cả phân loại nhỏ", bank.subcategories || []);
  hydrateSelect("libraryDifficulty", "Tất cả độ khó", bank.difficultyLevels || []);
}

async function loadQuestionLibrary() {
  const params = new URLSearchParams();
  const subject = $("#librarySubject").value;
  const grade = $("#libraryGrade").value;
  const type = $("#libraryType").value;
  const category = $("#libraryCategory").value;
  const subcategory = $("#librarySubcategory").value;
  const difficultyLevel = $("#libraryDifficulty").value;
  const q = $("#librarySearch").value.trim();
  if (subject) params.set("subject", subject);
  if (grade) params.set("grade", grade);
  if (type) params.set("type", type);
  if (category) params.set("category", category);
  if (subcategory) params.set("subcategory", subcategory);
  if (difficultyLevel) params.set("difficultyLevel", difficultyLevel);
  if (q) params.set("q", q);
  params.set("limit", "80");
  try {
    const body = await api(`/api/library?${params.toString()}`);
    hydrateLibraryFacets(body.questionBank || {});
    const bank = body.questionBank;
  $("#libraryCount").textContent = `${bank.filteredCount}/${bank.itemCount} kiểu câu hỏi thi`;
    renderLibraryCards(bank.items || []);
  } catch {
    const bank = await fetch("/data/question-bank.json", { cache: "no-store" }).then((res) => {
      if (!res.ok) throw new Error("Không tải được question-bank.json");
      return res.json();
    });
    const subject = $("#librarySubject").value;
    const grade = $("#libraryGrade").value;
    const type = $("#libraryType").value;
    const q = $("#librarySearch").value.trim().toLowerCase();
    const facets = {
      types: Array.from(new Set(bank.items.map((item) => item.answerFormat || item.cognitiveSkill))).sort(),
      categories: Array.from(new Set(bank.items.map((item) => item.category))).sort(),
      subcategories: Array.from(new Set(bank.items.map((item) => item.subcategory))).sort(),
      difficultyLevels: Array.from(new Set(bank.items.map((item) => item.difficultyLevel))).filter(Boolean).sort()
    };
    hydrateLibraryFacets(facets);
    let items = bank.items;
    if (subject) items = items.filter((item) => item.subject === subject);
    if (grade) items = items.filter((item) => Number(item.gradeRange?.[0] ?? item.grade) <= Number(grade) && Number(item.gradeRange?.[1] ?? item.grade) >= Number(grade));
    if (type) items = items.filter((item) => (item.answerFormat === type || item.cognitiveSkill === type));
    if (category) items = items.filter((item) => item.category === category);
    if (subcategory) items = items.filter((item) => item.subcategory === subcategory);
    if (difficultyLevel) items = items.filter((item) => item.difficultyLevel === difficultyLevel);
    if (q) items = items.filter((item) => [item.methodName, item.cognitiveSkill, item.examplePrompt, item.exampleAnswer, item.category, item.subcategory].some((value) => String(value || "").toLowerCase().includes(q)));
    $("#libraryCount").textContent = `${items.length}/${bank.items.length} kiểu câu hỏi thi`;
    renderLibraryCards(items.slice(0, 80));
  }
}

function renderLibraryCards(items) {
  $("#libraryGrid").innerHTML = items.length
    ? items.map((item) => `
      <article class="library-card">
        <div class="library-meta">
          <span>${escapeHtml(item.subject)}</span>
          <span>${escapeHtml(item.gradeLabel || `Lớp ${item.grade}`)}</span>
          <span>${escapeHtml(item.educationLevel || "")}</span>
          <span>${escapeHtml(item.category || "")}</span>
          <span>${escapeHtml(item.subcategory || "")}</span>
          <span>${escapeHtml(item.difficultyLevel || "")}</span>
          <span>${escapeHtml(item.answerFormat || "")}</span>
        </div>
        <h3>${escapeHtml(item.subcategory || "")} · ${escapeHtml(item.cognitiveSkill || "")}</h3>
        <div class="library-answer"><b>Dấu hiệu nhận diện kiểu:</b><br>${(item.recognitionRules || []).map(escapeHtml).join("<br>")}</div>
        <p class="library-prompt"><b>Ví dụ minh họa:</b> ${renderFractions(escapeHtml(item.examplePrompt || ""))}</p>
        <div class="library-answer"><b>Đáp án ví dụ:</b> ${renderFractions(escapeHtml(item.exampleAnswer || ""))}</div>
        <div class="library-answer"><b>Phương pháp:</b> ${escapeHtml(item.methodName || "")}</div>
        <div class="library-method">
          <b>Cách giải từng bước:</b>
          <ol>${(item.solutionSteps || []).map((step) => `<li>${escapeHtml(step)}</li>`).join("")}</ol>
        </div>
        <p class="library-tip">Nhận biết nhanh: ${escapeHtml(item.quickCheck || "")}</p>
        <p class="library-tip">Mẹo: ${escapeHtml(item.memoryTip || "")}</p>
      </article>
    `).join("")
    : `<section class="sheet-card"><p class="microcopy">Không có kiểu câu hỏi thi khớp bộ lọc hiện tại.</p></section>`;
}

function renderCredits() {
  const credits = appState.credits;
  if (!credits) return;
  const text = `${credits.remaining}/${credits.total} lượt`;
  $("#heroCredits").textContent = credits.remaining;
  $("#creditChip").textContent = text;
  $("#ocrCreditChip").textContent = text;
  const low = credits.remaining <= 3;
  $("#creditChip").classList.toggle("warning", low);
  $("#ocrCreditChip").classList.toggle("warning", low);
}

function updateCreditsFromResponse(body) {
  if (body.credits) {
    appState.credits = body.credits;
    renderCredits();
  }
}

function renderLatestExam() {
  const exam = appState.currentExam || appState.ocrExam;
  $("#continueExam").disabled = !exam;
  if (!exam) return;
  $("#latestExamCard").classList.remove("empty");
  $("#latestExamCard").innerHTML = `
    <div>
      <span class="tag">${escapeHtml(exam.subject)} · Lớp ${exam.grade}</span>
      <h3>${escapeHtml(exam.title)}</h3>
      <p>${exam.questions.length} câu · ${exam.durationMinutes} phút · ${escapeHtml(exam.antiCheat.randomizedFrom)}</p>
    </div>
  `;
}

function renderExam(exam) {
  appState.currentExam = exam;
  $("#examTitle").textContent = exam.title;
  const groups = groupQuestions(exam.questions);
  $("#paper").innerHTML = `
    <header class="paper-header">
      <span class="grade-chip">${escapeHtml(exam.grade)} · ${escapeHtml(exam.subject)}</span>
      <h2>${escapeHtml(exam.title)}</h2>
      <p>Thời gian: ${exam.durationMinutes} phút · Nộp bài sau khi trả lời đủ câu</p>
      <p class="student-line">Họ và tên: ............................... Lớp: .......... Điểm: ..........</p>
    </header>
    ${groups.map((group) => `
      <section>
        <div class="section-band">
          <strong>${escapeHtml(group.title)}</strong>
          <span>${escapeHtml(group.description)}</span>
        </div>
        ${group.questions.map((question, index) => renderQuestion(question, index + group.start)).join("")}
      </section>
    `).join("")}
  `;
  startTimer(exam.durationMinutes * 60);
  renderLatestExam();
  showScreen("exam");
  validateSubmission();
}

function groupQuestions(questions) {
  const mc = questions.filter((question) => question.type === "multiple-choice");
  const written = questions.filter((question) => question.type !== "multiple-choice");
  const groups = [];
  if (mc.length) {
    groups.push({ title: "Phần I. Trắc nghiệm", description: "Chọn một đáp án đúng nhất.", questions: mc, start: 1 });
  }
  if (written.length) {
    groups.push({ title: "Phần II. Tự luận / đọc hiểu / bảng số liệu", description: "Trình bày rõ dữ kiện, bước làm và kết luận.", questions: written, start: mc.length + 1 });
  }
  return groups;
}

function renderQuestion(question, number) {
  const prompt = renderFractions(escapeHtml(question.prompt));
  if (question.type === "multiple-choice") {
    const options = question.options.map((option, optionIndex) => `
      <label>
        <input type="radio" name="${question.id}" value="${escapeHtml(option)}" data-question="${question.id}">
        <span><b>${String.fromCharCode(65 + optionIndex)}.</b> ${renderFractions(escapeHtml(option))}</span>
      </label>
    `).join("");
    return `
      <article class="question-card" data-required="true">
        <div class="question-head">
          <p class="question-title"><b>Câu ${number}:</b> ${prompt}</p>
          <span class="points-pill">1đ</span>
        </div>
        <div class="option-list">${options}</div>
      </article>
    `;
  }
  const table = question.type === "data-table"
    ? `<table class="data-table">${question.table.map((row) => `<tr>${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join("")}</tr>`).join("")}</table>`
    : "";
  return `
    <article class="question-card" data-required="true">
      <div class="question-head">
        <p class="question-title"><b>Câu ${number}:</b> ${prompt}</p>
        <span class="points-pill">2đ</span>
      </div>
      ${table}
      <textarea class="answer-box" data-question="${question.id}" placeholder="Viết lời giải vào đây..."></textarea>
      <button class="add-lines" type="button">＋ Thêm 3 dòng</button>
    </article>
  `;
}

function renderFractions(text) {
  return text.replace(/(\d+)\/(\d+)/g, '<span class="fraction-stack"><span class="num">$1</span><span class="den">$2</span></span>');
}

function collectAnswers() {
  const answers = {};
  if (!appState.currentExam) return answers;
  for (const question of appState.currentExam.questions) {
    if (question.type === "multiple-choice") {
      const checked = document.querySelector(`input[name="${question.id}"]:checked`);
      answers[question.id] = checked ? checked.value : "";
    } else {
      const input = document.querySelector(`[data-question="${question.id}"]`);
      answers[question.id] = input ? input.value.trim() : "";
    }
  }
  return answers;
}

function validateSubmission() {
  const exam = appState.currentExam;
  if (!exam) {
    $("#submitExam").disabled = true;
    $("#submitExam").textContent = "Nộp bài 0/0";
    $("#examProgressText").textContent = "0/0 câu đã trả lời";
    $("#examProgressBar").style.width = "0%";
    return;
  }
  const answers = collectAnswers();
  const answered = exam.questions.filter((question) => String(answers[question.id] || "").trim().length > 0).length;
  const total = exam.questions.length;
  const complete = answered === total;
  $("#submitExam").disabled = !complete;
  $("#submitExam").textContent = complete ? `Nộp bài (${answered}/${total})` : `Làm tiếp ${answered}/${total}`;
  $("#examProgressText").textContent = `${answered}/${total} câu đã trả lời`;
  $("#examProgressBar").style.width = `${Math.round((answered / Math.max(total, 1)) * 100)}%`;
}

function startTimer(seconds) {
  clearInterval(appState.timerId);
  appState.remainingSeconds = seconds;
  renderTimer();
  appState.timerId = setInterval(() => {
    appState.remainingSeconds = Math.max(0, appState.remainingSeconds - 1);
    renderTimer();
    if (appState.remainingSeconds === 0) clearInterval(appState.timerId);
  }, 1000);
}

function renderTimer() {
  const minutes = String(Math.floor(appState.remainingSeconds / 60)).padStart(2, "0");
  const seconds = String(appState.remainingSeconds % 60).padStart(2, "0");
  $("#timer").textContent = `${minutes}:${seconds}`;
}

async function generateExam() {
  try {
    const body = await api("/api/exams/generate", {
      subject: appState.selectedSubject,
      grade: Number($("#gradeSelect").value),
      difficulty: $("#difficultySelect").value
    });
    updateCreditsFromResponse(body);
    renderExam(body.exam);
  } catch (error) {
    showError(error);
  }
}

async function submitExam() {
  if (!appState.currentExam) return;
  validateSubmission();
  if ($("#submitExam").disabled) {
    alert("Bé cần trả lời đủ câu trước khi nộp bài.");
    return;
  }
  try {
    const body = await api("/api/grade", {
      exam: appState.currentExam,
      answers: collectAnswers()
    });
    updateCreditsFromResponse(body);
    appState.gradeResult = body.result;
    appState.badges = Array.from(new Set([...appState.badges, ...body.result.badges]));
    appState.gameScore += Math.round(body.result.score * 12);
    appState.flashcards = body.result.details.filter((item) => !item.correct).map((item) => item.flashcard);
    renderGrade(body.result);
    renderGamification();
    renderFlashcards(appState.flashcards);
  } catch (error) {
    showError(error);
  }
}

function renderGrade(result) {
  $("#gradeResult").innerHTML = `
    <section class="grade-hero">
      <span>Kết quả bài thi</span>
      <strong>${result.score}/10</strong>
      <p>${escapeHtml(result.summary)}</p>
    </section>
    ${result.details.map((item) => `
      <section class="grade-card">
        <strong>Câu ${item.number} · ${escapeHtml(item.kind)} · ${item.points} điểm</strong>
        <p>${escapeHtml(item.feedback)}</p>
        <p><b>Giải thích:</b> ${escapeHtml(item.solution)}</p>
      </section>
    `).join("")}
  `;
  $("#gradeDialog").showModal();
}

async function runOcr() {
  const file = $("#ocrFile").files[0];
  if (!file) {
    alert("Chọn ảnh, PDF hoặc Word trước đã.");
    return;
  }
  const maxBytes = 9 * 1024 * 1024;
  if (file.size > maxBytes) {
    alert("File đang lớn hơn 9MB. Hãy nén/chia nhỏ PDF trước khi OCR để tránh vượt giới hạn request khi gửi lên serverless.");
    return;
  }
  try {
    const base64 = await fileToBase64(file);
    const body = await api("/api/ocr", {
      fileName: file.name,
      mimeType: file.type || "application/octet-stream",
      base64,
      subject: appState.selectedSubject,
      grade: Number($("#gradeSelect").value)
    });
    updateCreditsFromResponse(body);
    appState.ocrExam = body.exam;
    $("#useOcrExam").disabled = false;
    $("#ocrResult").textContent = [
      `Đã tạo đề từ: ${file.name}`,
      `Độ tin cậy OCR: ${Math.round(body.exam.ocr.confidence * 100)}%`,
      `Nhận diện: ${body.exam.ocr.detected.join(", ")}`,
      body.exam.ocr.note,
      "",
      `Đề: ${body.exam.title}`,
      `Số câu: ${body.exam.questions.length}`
    ].join("\n");
    renderLatestExam();
  } catch (error) {
    showError(error);
  }
}

async function makeFlashcards() {
  try {
    const body = await api("/api/flashcards", {
      subject: appState.selectedSubject,
      grade: Number($("#gradeSelect").value),
      weakQuestions: appState.flashcards
    });
    updateCreditsFromResponse(body);
    appState.flashcards = body.cards;
    renderFlashcards(body.cards);
    showScreen("practice");
  } catch (error) {
    showError(error);
  }
}

function renderFlashcards(cards) {
  $("#flashcards").innerHTML = cards.length
    ? cards.map((card) => `
      <button class="flashcard" type="button" aria-label="Lật thẻ">
        <span class="flashcard-inner">
          <span class="flash-face"><strong>Câu hỏi</strong><span>${escapeHtml(card.front)}</span><small>Bấm để lật</small></span>
          <span class="flash-face flash-back"><strong>Mẹo / đáp án</strong><span>${escapeHtml(card.back)}</span><small>Bấm để quay lại</small></span>
        </span>
      </button>
    `).join("")
    : `<p class="microcopy">Chưa có flashcards. Hãy chấm bài hoặc tạo thẻ từ môn/lớp đang chọn.</p>`;
  $$(".flashcard").forEach((card) => {
    card.addEventListener("click", () => {
      card.classList.toggle("flipped");
      appState.gameScore += 5;
      renderGamification();
    });
  });
}

function renderGamification() {
  $("#gameScore").textContent = String(appState.gameScore);
  $("#badges").innerHTML = appState.badges.map((badge) => `<span class="badge">${escapeHtml(badge)}</span>`).join("");
}

function initScratchCanvas() {
  const canvas = $("#scratchCanvas");
  const context = canvas.getContext("2d");
  let drawing = false;

  function point(event) {
    const rect = canvas.getBoundingClientRect();
    const source = event.touches ? event.touches[0] : event;
    return {
      x: (source.clientX - rect.left) * (canvas.width / rect.width),
      y: (source.clientY - rect.top) * (canvas.height / rect.height)
    };
  }

  function begin(event) {
    drawing = true;
    appState.scratchHistory.push(canvas.toDataURL());
    if (appState.scratchHistory.length > 20) appState.scratchHistory.shift();
    const p = point(event);
    context.beginPath();
    context.moveTo(p.x, p.y);
    event.preventDefault();
  }

  function move(event) {
    if (!drawing) return;
    const p = point(event);
    context.lineWidth = 4;
    context.lineCap = "round";
    context.lineJoin = "round";
    context.strokeStyle = "#111827";
    context.lineTo(p.x, p.y);
    context.stroke();
    event.preventDefault();
  }

  function end() {
    drawing = false;
  }

  canvas.addEventListener("pointerdown", begin);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", end);
  canvas.addEventListener("pointerleave", end);

  $("#clearScratch").addEventListener("click", () => {
    appState.scratchHistory = [];
    context.clearRect(0, 0, canvas.width, canvas.height);
  });
  $("#undoScratch").addEventListener("click", () => {
    const last = appState.scratchHistory.pop();
    context.clearRect(0, 0, canvas.width, canvas.height);
    if (!last) return;
    const img = new Image();
    img.onload = () => context.drawImage(img, 0, 0);
    img.src = last;
  });
}

function insertMath(kind) {
  const editor = $("#mathEditor");
  editor.focus();
  const snippets = {
    frac: `<span class="fraction"><span contenteditable="true">tử</span><span contenteditable="true">mẫu</span></span>&nbsp;`,
    pow: `<span class="sup-template"><span contenteditable="true">x</span><sup contenteditable="true">n</sup></span>&nbsp;`,
    sub: `<span class="sub-template"><span contenteditable="true">x</span><sub contenteditable="true">n</sub></span>&nbsp;`,
    "√": `<span class="root-template">√<span class="radicand" contenteditable="true">x</span></span>&nbsp;`,
    nthroot: `<span class="root-template"><sup contenteditable="true">n</sup>√<span class="radicand" contenteditable="true">x</span></span>&nbsp;`,
    "∑": `<span class="sum-template"><span>∑</span><span class="math-small-stack"><span contenteditable="true">n</span><span contenteditable="true">i=1</span></span></span>&nbsp;`,
    "∫": `<span class="int-template"><span>∫</span><span class="math-small-stack"><span contenteditable="true">b</span><span contenteditable="true">a</span></span><span contenteditable="true">f(x)dx</span></span>&nbsp;`,
    lim: `<span class="lim-template"><span>lim</span><sub contenteditable="true">x→a</sub><span contenteditable="true">f(x)</span></span>&nbsp;`,
    matrix: `<span class="matrix-template"><span class="row"><span contenteditable="true">a</span><span contenteditable="true">b</span></span><span class="row"><span contenteditable="true">c</span><span contenteditable="true">d</span></span></span>&nbsp;`,
    vector: `<span class="vector-template"><span class="arrowed" contenteditable="true">AB</span></span>&nbsp;`,
    chem: `<span class="sub-template"><span>H</span><sub contenteditable="true">2</sub><span>O</span></span>&nbsp;`,
    "()": "( )"
  };
  if (snippets[kind]) {
    document.execCommand("insertHTML", false, snippets[kind]);
    return;
  }
  document.execCommand("insertText", false, kind);
}

function mathEditorToPlainText() {
  const editor = $("#mathEditor").cloneNode(true);
  editor.querySelectorAll(".fraction").forEach((node) => {
    const parts = Array.from(node.children).map((child) => child.textContent.trim());
    node.replaceWith(`(${parts[0] || "?"})/(${parts[1] || "?"})`);
  });
  editor.querySelectorAll(".sup-template").forEach((node) => {
    const base = node.querySelector("span")?.textContent.trim() || "x";
    const power = node.querySelector("sup")?.textContent.trim() || "n";
    node.replaceWith(`${base}^(${power})`);
  });
  editor.querySelectorAll(".sub-template").forEach((node) => node.replaceWith(node.textContent.trim()));
  editor.querySelectorAll(".root-template").forEach((node) => {
    const index = node.querySelector("sup")?.textContent.trim();
    const radicand = node.querySelector(".radicand")?.textContent.trim() || "x";
    node.replaceWith(index ? `root_${index}(${radicand})` : `sqrt(${radicand})`);
  });
  editor.querySelectorAll(".sum-template,.int-template,.lim-template,.matrix-template,.vector-template").forEach((node) => {
    node.replaceWith(node.textContent.trim().replace(/\s+/g, " "));
  });
  return editor.textContent.trim();
}

function insertMathIntoAnswer() {
  const target = appState.activeAnswerBox;
  const text = mathEditorToPlainText();
  if (!target || !text) return;
  const start = target.selectionStart ?? target.value.length;
  const end = target.selectionEnd ?? target.value.length;
  target.value = `${target.value.slice(0, start)}${text}${target.value.slice(end)}`;
  target.dispatchEvent(new Event("input", { bubbles: true }));
  target.focus();
  target.selectionStart = target.selectionEnd = start + text.length;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function bindEvents() {
  $$(".subject-pill").forEach((button) => {
    button.addEventListener("click", () => {
      appState.selectedSubject = button.dataset.subject;
      $$(".subject-pill").forEach((item) => item.classList.toggle("active", item === button));
    });
  });
  $("#openGenerator").addEventListener("click", () => $("#generatorPanel").scrollIntoView({ behavior: "smooth", block: "center" }));
  $("#openOcr").addEventListener("click", () => showScreen("ocr"));
  $("#openPractice").addEventListener("click", () => showScreen("practice"));
  $("#openLibrary").addEventListener("click", async () => {
    showScreen("library");
    await loadQuestionLibrary();
  });
  $("#reloadLibrary").addEventListener("click", loadQuestionLibrary);
  ["librarySubject", "libraryGrade", "libraryType", "libraryCategory", "librarySubcategory", "libraryDifficulty"].forEach((id) => {
    $(`#${id}`).addEventListener("change", loadQuestionLibrary);
  });
  $("#librarySearch").addEventListener("input", () => {
    clearTimeout(appState.librarySearchTimer);
    appState.librarySearchTimer = setTimeout(loadQuestionLibrary, 250);
  });
  $("#backHome").addEventListener("click", () => showScreen("home"));
  $$("[data-go='home']").forEach((button) => button.addEventListener("click", () => showScreen("home")));
  $("#continueExam").addEventListener("click", () => {
    const exam = appState.currentExam || appState.ocrExam;
    if (exam) renderExam(exam);
  });
  $("#generateExam").addEventListener("click", generateExam);
  $("#submitExam").addEventListener("click", submitExam);
  $("#printExam").addEventListener("click", () => window.print());
  $("#paper").addEventListener("input", validateSubmission);
  $("#paper").addEventListener("change", validateSubmission);
  $("#paper").addEventListener("focusin", (event) => {
    if (event.target.matches("textarea.answer-box")) {
      appState.activeAnswerBox = event.target;
    }
  });
  $("#paper").addEventListener("click", (event) => {
    if (event.target.classList.contains("add-lines")) {
      const textarea = event.target.parentElement.querySelector("textarea");
      textarea.rows = Math.min(22, (textarea.rows || 5) + 3);
      textarea.focus();
    }
  });
  $("#toggleMath").addEventListener("click", () => $("#mathPanel").hidden = !$("#mathPanel").hidden);
  $("#closeMath").addEventListener("click", () => $("#mathPanel").hidden = true);
  $("#insertMathToAnswer").addEventListener("click", insertMathIntoAnswer);
  $("#clearMathEditor").addEventListener("click", () => {
    $("#mathEditor").innerHTML = "";
    $("#mathEditor").focus();
  });
  $$(".math-toolbar button").forEach((button) => button.addEventListener("click", () => insertMath(button.dataset.insert)));
  $("#openScratch").addEventListener("click", () => $("#scratchOverlay").hidden = false);
  $("#closeScratch").addEventListener("click", () => $("#scratchOverlay").hidden = true);
  $("#runOcr").addEventListener("click", runOcr);
  $("#useOcrExam").addEventListener("click", () => {
    if (appState.ocrExam) renderExam(appState.ocrExam);
  });
  $("#makeFlashcards").addEventListener("click", makeFlashcards);
  $("#repeatHard").addEventListener("click", () => {
    appState.gameScore += appState.flashcards.length * 10;
    renderGamification();
  });
  $("#closeGrade").addEventListener("click", () => $("#gradeDialog").close());
  $("#resetCredits").addEventListener("click", async () => {
    appState.credits = await api("/api/credits/reset", {});
    renderCredits();
  });
}

function initInstallPrompt() {
  let installPrompt = null;
  const button = $("#installBtn");
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    installPrompt = event;
    button.hidden = false;
  });
  button.addEventListener("click", async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    await installPrompt.userChoice;
    installPrompt = null;
    button.hidden = true;
  });
}

async function boot() {
  initLibraryControls();
  bindEvents();
  initScratchCanvas();
  initInstallPrompt();
  renderFlashcards([]);
  renderGamification();
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js");
  await loadCredits();
  await loadLibraryStats();
}

boot();

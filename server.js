const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const {
  withErrors,
  handleLibrary,
  handleCredits,
  handleGenerateExam,
  handleGrade,
  handleFlashcards,
  handleOcr,
  handleAnalyzeTypes
} = require("./api/_core");

const PORT = Number(process.env.PORT || 4173);
const PUBLIC_DIR = path.join(__dirname, "public");
const DATA_DIR = path.join(__dirname, "data");

const routes = new Map([
  ["/api/library", handleLibrary],
  ["/api/credits", handleCredits],
  ["/api/credits/reset", handleCredits],
  ["/api/exams/generate", handleGenerateExam],
  ["/api/grade", handleGrade],
  ["/api/flashcards", handleFlashcards],
  ["/api/ocr", handleOcr]
  ,
  ["/api/question-types/analyze", handleAnalyzeTypes]
]);

function serveStatic(req, res) {
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  const isData = url.pathname.startsWith("/data/");
  const root = isData ? DATA_DIR : PUBLIC_DIR;
  const safePath = url.pathname === "/" ? "/index.html" : isData ? url.pathname.replace(/^\/data/, "") : url.pathname;
  const filePath = path.normalize(path.join(root, safePath));
  if (!filePath.startsWith(root)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }
  fs.readFile(filePath, (error, data) => {
    if (error) {
      res.writeHead(404);
      res.end("Not found");
      return;
    }
    const ext = path.extname(filePath);
    const type = {
      ".html": "text/html; charset=utf-8",
      ".css": "text/css; charset=utf-8",
      ".js": "text/javascript; charset=utf-8",
      ".json": "application/json; charset=utf-8",
      ".webmanifest": "application/manifest+json; charset=utf-8",
      ".svg": "image/svg+xml; charset=utf-8",
      ".jpg": "image/jpeg"
    }[ext] || "application/octet-stream";
    res.writeHead(200, { "Content-Type": type });
    res.end(data);
  });
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  const handler = routes.get(url.pathname);
  if (handler) {
    withErrors(req, res, handler);
    return;
  }
  serveStatic(req, res);
});

server.listen(PORT, () => {
  console.log(`EduTouch running at http://localhost:${PORT}`);
});

const fs = require("node:fs");
const path = require("node:path");

const required = [
  "public/index.html",
  "public/app.js",
  "public/styles.css",
  "public/manifest.webmanifest",
  "public/sw.js",
  "api/exams/generate.js",
  "api/grade.js",
  "api/ocr.js",
  "data/exam-library.json",
  "data/question-bank.json",
  "public/data/question-bank.json"
];

for (const file of required) {
  const fullPath = path.join(__dirname, "..", file);
  if (!fs.existsSync(fullPath)) {
    console.error(`Missing required build file: ${file}`);
    process.exit(1);
  }
}

console.log("Static PWA and Vercel API files verified.");

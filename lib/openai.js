const DEFAULT_MODEL = process.env.OPENAI_MODEL || "gpt-5.2";

function requireOpenAI() {
  if (!process.env.OPENAI_API_KEY) {
    throw Object.assign(new Error("Thiếu OPENAI_API_KEY. API thật không chạy khi chưa cấu hình key."), {
      code: "CONFIG_MISSING"
    });
  }
}

async function openAIResponse({ input, model = DEFAULT_MODEL, json = true, maxOutputTokens = 4500 }) {
  requireOpenAI();
  const payload = {
    model,
    input,
    max_output_tokens: maxOutputTokens
  };
  if (json) {
    payload.text = { format: { type: "json_object" } };
  }
  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(payload)
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error?.message || `OpenAI error ${response.status}`);
  }
  const text = data.output_text || extractOutputText(data);
  if (!json) return text;
  try {
    return JSON.parse(text);
  } catch (error) {
    throw new Error(`OpenAI did not return valid JSON: ${error.message}`);
  }
}

function extractOutputText(data) {
  const chunks = [];
  for (const item of data.output || []) {
    for (const content of item.content || []) {
      if (content.type === "output_text" && content.text) chunks.push(content.text);
      if (content.type === "text" && content.text) chunks.push(content.text);
    }
  }
  return chunks.join("\n").trim();
}

async function uploadOpenAIFile({ name, mimeType, base64 }) {
  requireOpenAI();
  const bytes = Buffer.from(base64, "base64");
  const form = new FormData();
  form.append("purpose", "user_data");
  form.append("file", new Blob([bytes], { type: mimeType || "application/octet-stream" }), name || "upload.bin");
  const response = await fetch("https://api.openai.com/v1/files", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
    body: form
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error?.message || `OpenAI file upload failed ${response.status}`);
  }
  return data.id;
}

module.exports = {
  DEFAULT_MODEL,
  requireOpenAI,
  openAIResponse,
  uploadOpenAIFile
};

const { hasWritableStore } = require("./store");

const TOTAL_CREDITS = Number(process.env.DEFAULT_AI_CREDITS || 50);
const memoryCredits = new Map();

function allowMemoryStore() {
  return process.env.ALLOW_IN_MEMORY_STORE === "true" || process.env.NODE_ENV !== "production";
}

function requireCreditStore() {
  if (!hasWritableStore() && !allowMemoryStore()) {
    throw Object.assign(new Error("Thiếu KV store để quản lý AI credits bền vững trên Vercel."), {
      code: "CONFIG_MISSING"
    });
  }
}

async function kvPipeline(commands) {
  const response = await fetch(`${process.env.KV_REST_API_URL}/pipeline`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.KV_REST_API_TOKEN}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(commands)
  });
  if (!response.ok) throw new Error(`KV credits request failed: ${response.status}`);
  return response.json();
}

function creditKey(clientId) {
  return `exam-touch:credits:${clientId || "anonymous"}`;
}

async function getCredits(clientId) {
  requireCreditStore();
  if (!hasWritableStore()) {
    if (!memoryCredits.has(clientId)) memoryCredits.set(clientId, { total: TOTAL_CREDITS, remaining: TOTAL_CREDITS, usage: [] });
    return memoryCredits.get(clientId);
  }
  const key = creditKey(clientId);
  const data = await kvPipeline([["GET", key]]);
  const raw = data[0]?.result;
  if (raw) return JSON.parse(raw);
  const credits = { total: TOTAL_CREDITS, remaining: TOTAL_CREDITS, usage: [] };
  await kvPipeline([["SET", key, JSON.stringify(credits)]]);
  return credits;
}

async function saveCredits(clientId, credits) {
  if (!hasWritableStore()) {
    memoryCredits.set(clientId, credits);
    return credits;
  }
  await kvPipeline([["SET", creditKey(clientId), JSON.stringify(credits)]]);
  return credits;
}

async function spendCredit(clientId, type) {
  const credits = await getCredits(clientId);
  if (credits.remaining <= 0) {
    throw Object.assign(new Error("Hết lượt AI. Không thể thực hiện thao tác này."), { code: "NO_CREDITS" });
  }
  credits.remaining -= 1;
  credits.usage.unshift({ type, at: new Date().toISOString() });
  credits.usage = credits.usage.slice(0, 50);
  return saveCredits(clientId, credits);
}

async function resetCredits(clientId) {
  const credits = { total: TOTAL_CREDITS, remaining: TOTAL_CREDITS, usage: [] };
  return saveCredits(clientId, credits);
}

module.exports = {
  getCredits,
  spendCredit,
  resetCredits
};

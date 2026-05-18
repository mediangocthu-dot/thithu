const ADDITIONS_KEY = "exam-touch:library:additions";

function hasWritableStore() {
  return Boolean(process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN);
}

async function kvRequest(command) {
  if (!hasWritableStore()) {
    throw Object.assign(new Error("Thiếu KV_REST_API_URL hoặc KV_REST_API_TOKEN để lưu thư viện động."), {
      code: "CONFIG_MISSING"
    });
  }
  const response = await fetch(`${process.env.KV_REST_API_URL}/pipeline`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.KV_REST_API_TOKEN}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify([command])
  });
  if (!response.ok) {
    throw new Error(`KV request failed: ${response.status}`);
  }
  const data = await response.json();
  return data[0]?.result;
}

async function getDynamicAdditions() {
  if (!hasWritableStore()) return [];
  const raw = await kvRequest(["GET", ADDITIONS_KEY]);
  if (!raw) return [];
  try {
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

async function saveDynamicAddition(addition) {
  const additions = await getDynamicAdditions();
  if (!additions.some((item) => item.id === addition.id)) {
    additions.push({ ...addition, addedAt: new Date().toISOString() });
  }
  await kvRequest(["SET", ADDITIONS_KEY, JSON.stringify(additions)]);
  return additions;
}

module.exports = {
  hasWritableStore,
  getDynamicAdditions,
  saveDynamicAddition
};

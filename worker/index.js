const VERSION = "1.1.0";
// Start with the lightweight model for short response times; keep Flash as fallback.
const MODELS = ["gemini-3.1-flash-lite", "gemini-3.8-flash"];

function corsHeaders(request, env) {
  const origin = request.headers.get("Origin") || "";
  const allowed = (env.ALLOWED_ORIGINS || "").split(",").map(x => x.trim()).filter(Boolean);
  const allow = allowed.includes("*") ? origin : (allowed.includes(origin) ? origin : "");
  return {
    "Access-Control-Allow-Origin": allow,
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type,X-App-Token",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin"
  };
}
function json(data, status, cors, extra = {}) {
  return new Response(JSON.stringify(data), {
    status, headers: { ...cors, ...extra, "Content-Type": "application/json; charset=utf-8" }
  });
}
function cleanHistory(history) {
  return (Array.isArray(history) ? history : []).slice(-12).map(m => ({
    role: m?.role === "assistant" ? "model" : "user",
    parts: [{ text: String(m?.content || "").slice(0, 12000) }]
  })).filter(m => m.parts[0].text);
}
export default {
  async fetch(request, env) {
    const cors = corsHeaders(request, env);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    const url = new URL(request.url);
    if (url.pathname === "/health" && request.method === "GET") {
      return json({ ok: true, version: VERSION, providers: { gemini: Boolean(env.GEMINI_API_KEY) } }, 200, cors);
    }
    if (request.method === "GET" && env.ASSETS) return env.ASSETS.fetch(request);
    if (request.method !== "POST") return json({ error: "Not found" }, 404, cors);
    if (!cors["Access-Control-Allow-Origin"]) return json({ error: "Origin not allowed" }, 403, cors);
    if (env.APP_TOKEN && request.headers.get("X-App-Token") !== env.APP_TOKEN) {
      return json({ error: "Invalid app token" }, 401, cors);
    }
    if (!env.GEMINI_API_KEY) return json({ error: "Cloudflare Worker secret GEMINI_API_KEY is not configured" }, 503, cors);
    let body;
    try { body = await request.json(); } catch { return json({ error: "Invalid JSON body" }, 400, cors); }
    const prompt = String(body?.prompt || "").trim();
    if (!prompt) return json({ error: "Prompt is required" }, 400, cors);
    if (prompt.length > 30000) return json({ error: "Prompt is too long" }, 413, cors);
    const history = Array.isArray(body.history) ? body.history : [];
    const attachments = Array.isArray(body.attachments) ? body.attachments : [];
    // Instant greeting response: no upstream model round-trip needed.
    if (!history.length && !attachments.length && /^(hi|hello|hey|hiya|namaste|नमस्ते|नमस्कार|हेलो|हाय)[.!?\s🙏😊]*$/i.test(prompt)) {
      return json({ reply: "नमस्ते! 😊 बताइए, मैं आपकी क्या मदद करूँ?", sources: [], notice: "" }, 200, cors, {
        "X-AI-Provider": "instant",
        "X-AI-Model": "greeting-fast-path"
      });
    }
    const contents = cleanHistory(history);
    const parts = [{ text: prompt }];
    for (const attachment of (attachments.slice(0, 3))) {
      if (attachment?.type === "image" && typeof attachment.data === "string" &&
          attachment.data.length <= 8_000_000 &&
          ["image/jpeg", "image/png", "image/webp"].includes(attachment.mimeType)) {
        parts.push({ inlineData: { mimeType: attachment.mimeType, data: attachment.data } });
      } else if (attachment?.type === "pdf_text" && typeof attachment.text === "string") {
        parts.push({ text: "\\n\\nPDF " + String(attachment.name || "attachment").slice(0, 120) + ":\\n" + attachment.text.slice(0, 60000) });
      }
    }
    contents.push({ role: "user", parts });
    let upstream;
    let data = {};
    let usedModel = "";
    for (const model of MODELS) {
      const endpoint = "https://generativelanguage.googleapis.com/v1beta/models/" + model + ":generateContent?key=" + encodeURIComponent(env.GEMINI_API_KEY);
      try {
        upstream = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: AbortSignal.timeout(8000),
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: "You are Gopal Tiwari Nohar AI. Reply naturally in the language used by the user (Hindi, English, or Hinglish). Be accurate. Never invent live prices or facts. Finance and forex content is educational, not financial advice. Never ask for passwords, OTPs, or bank details." }] },
            contents,
            generationConfig: { temperature: 0.5, maxOutputTokens: 768 }
          })
        });
      } catch {
        if (model !== MODELS[MODELS.length - 1]) continue;
        return json({ error: "AI provider could not be reached" }, 502, cors);
      }
      data = await upstream.json().catch(() => ({}));
      if (upstream.ok) {
        usedModel = model;
        break;
      }
      if (![429, 500, 502, 503, 504].includes(upstream.status) || model === MODELS[MODELS.length - 1]) {
        const message = data?.error?.message || "AI provider request failed";
        return json({ error: message.slice(0, 500) }, upstream.status === 429 ? 429 : 502, cors);
      }
    }
    if (!usedModel) {
      const message = data?.error?.message || "AI provider is temporarily unavailable";
      return json({ error: message.slice(0, 500) }, 503, cors);
    }
    const reply = (data?.candidates?.[0]?.content?.parts || []).map(p => p.text || "").join("").trim();
    if (!reply) return json({ error: "AI provider returned an empty response" }, 502, cors);
    return json({ reply, sources: [], notice: body.webSearch ? "इस Worker में web search अभी configure नहीं है।" : "" }, 200, cors, {
      "X-AI-Provider": "gemini",
      "X-AI-Model": usedModel
    });
  }
};
